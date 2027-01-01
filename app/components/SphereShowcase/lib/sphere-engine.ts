import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { RGBShiftShader } from "three/examples/jsm/shaders/RGBShiftShader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

import {
  CAMERA_FAR,
  CAMERA_FOV,
  CAMERA_NEAR,
  DATA_CAMERA_3D,
  DATA_SPHERE_3D,
  DATA_VR_MASK_3D,
  HEADSET_VISOR_MESH_NAME,
  RGB_SHIFT_ANGLE,
} from "./constants";
import {
  clamp01,
  computeFibonacciLattice,
  computeMouseParallaxAngle,
  computePanelVertexZ,
  computeRgbShiftAmount,
  easeInQuad,
  easeOutQuad,
  lerpTuple3,
  quadBezierTuple3,
  rangeProgress,
  resolveSlideTextures,
  SPHERE_CLICK_ENGINE_END,
  SPHERE_CLICK_ENGINE_START,
} from "./sphere-math";
import type {
  SphereEngineHandle,
  SpherePanelClickPayload,
  SphereShowcaseConfig,
  SphereSlideItem,
} from "./types";

// --- INTERNAL TYPES ---
interface EngineCallbacks {
  onReady?: () => void;
  onWebGLError?: (reason: string) => void;
  onPanelClick?: (payload: SpherePanelClickPayload) => void;
  onPanelHoverChange?: (hovering: boolean) => void;
  visibilityTarget?: HTMLElement | null;
}

const TEXTURE_SLOTS = [
  "map",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "aoMap",
  "emissiveMap",
] as const;
// --- INTERNAL TYPES (END) ---

// --- THREE.JS SPHERE ENGINE ---
export function createSphereEngine(
  canvas: HTMLCanvasElement,
  initialConfig: SphereShowcaseConfig,
  callbacks: EngineCallbacks = {}
): SphereEngineHandle {
  let config = initialConfig;
  let disposed = false;
  let booting = false;
  let booted = false;
  let bootTimerId: number | null = null;
  let webglFailed = false;
  let reducedMotion = false;
  let slidesRequested = false;

  const visibilityTarget: HTMLElement =
    callbacks.visibilityTarget ??
    (canvas.closest(".ss-immersion-track") as HTMLElement | null) ??
    canvas.parentElement ??
    canvas;

  const getInitialBounds = () => {
    if (typeof window === "undefined") {
      return { prewarm: false, renderZone: false, core: false };
    }
    const rect = visibilityTarget.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    if (rect.width === 0 && rect.height === 0) {
      return { prewarm: true, renderZone: true, core: true };
    }
    return {
      prewarm: rect.bottom >= -800 && rect.top <= vh + 800,
      renderZone: rect.bottom >= -150 && rect.top <= vh + 150,
      core: rect.bottom >= 0 && rect.top <= vh,
    };
  };

  const initialBounds = getInitialBounds();
  let isInPrewarmZone = initialBounds.prewarm;
  let isInRenderZone = initialBounds.renderZone;
  let isInCoreViewport = initialBounds.core;
  let isTabVisible =
    typeof document === "undefined"
      ? true
      : document.visibilityState === "visible";

  let targetProgress = 0;
  let currentProgress = 0;
  let spinY = 0;
  let currentSpinSpeed = 0;
  let isPaused = false;
  let isInteractive = true;
  let lastProgressChangeAt = 0;
  let needsImmediateSnap = true;
  let needsRender = false;
  let hadVisibleObjects = false;
  let currentAspect = 1;

  const raycaster = new THREE.Raycaster();
  const ndcPointer = new THREE.Vector2();
  const cornerVec = new THREE.Vector3();
  let currentResolvedSlides: SphereSlideItem[] = resolveSlideTextures(
    config.slides,
    config.panelCount
  );
  let pointerDownPos: { x: number; y: number } | null = null;
  let isHoveringPanel = false;

  let targetParallaxX = 0;
  let targetParallaxY = 0;
  let currentParallaxX = 0;
  let currentParallaxY = 0;
  let rafId = 0;
  let lastTime = typeof performance !== "undefined" ? performance.now() : 0;

  // Booted WebGL resources
  let renderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.PerspectiveCamera | null = null;
  let baseCameraRotX = 0;
  let baseCameraRotY = 0;
  let baseCameraRotZ = 0;

  let renderTarget: THREE.WebGLRenderTarget | null = null;
  let composer: EffectComposer | null = null;
  let rgbShiftPass: ShaderPass | null = null;
  let rgbShiftActive = false;

  let sphereGroup: THREE.Group | null = null;
  let panelGeometry: THREE.PlaneGeometry | null = null;
  let lattice: Float32Array | null = null;
  const panelMeshes: THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.MeshStandardMaterial
  >[] = [];
  let placeholderPanelMaterial: THREE.MeshStandardMaterial | null = null;
  const materialByUrl = new Map<string, THREE.MeshStandardMaterial>();
  let activePanelMaterials: THREE.MeshStandardMaterial[] = [];
  let lastPanelTransparent = false;

  const loadedTextures = new Map<string, THREE.Texture>();
  let maxAnisotropy = 1;
  let slideLoadEpoch = 0;

  let hdrTexture: THREE.DataTexture | null = null;
  let dracoLoader: DRACOLoader | null = null;
  let headsetRoot: THREE.Group | null = null;
  const headsetBodyMaterials: THREE.Material[] = [];
  let visorMaterial: THREE.MeshPhysicalMaterial | null = null;
  let lastHeadsetTransparent = false;
  let lastHeadsetDepthWrite = true;

  const getIsMobile = () =>
    typeof window !== "undefined" && window.innerWidth < 768;
  const getIsLowSpec = () =>
    typeof navigator !== "undefined" &&
    typeof navigator.hardwareConcurrency === "number" &&
    navigator.hardwareConcurrency <= 4;
  const getDpr = () => {
    const cap = getIsMobile() || getIsLowSpec() ? 1.5 : 2;
    return Math.min(
      typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
      cap
    );
  };

  const getSize = () => {
    const parent = canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    return {
      width: Math.max(1, width),
      height: Math.max(1, height),
    };
  };

  function ensureComposer() {
    if (composer || !renderer || !scene || !camera) return;
    const size = getSize();
    const maxMsaa = getIsLowSpec() ? 0 : 2;
    const msaaSamples = Math.min(
      maxMsaa,
      renderer.capabilities.maxSamples || 0
    );
    renderTarget = new THREE.WebGLRenderTarget(size.width, size.height, {
      samples: msaaSamples,
      type: THREE.HalfFloatType,
    });
    composer = new EffectComposer(renderer, renderTarget);
    composer.setPixelRatio(getDpr());
    composer.setSize(size.width, size.height);

    const renderPass = new RenderPass(scene, camera);
    rgbShiftPass = new ShaderPass(RGBShiftShader);
    rgbShiftPass.uniforms.angle.value = RGB_SHIFT_ANGLE;
    rgbShiftPass.uniforms.amount.value = 0;
    rgbShiftPass.enabled = false;
    composer.addPass(renderPass);
    composer.addPass(rgbShiftPass);
  }

  function loadAndApplySlides(slides: SphereSlideItem[]) {
    if (!booted || !renderer || !placeholderPanelMaterial || disposed) return;
    const r = renderer;
    const resolved = resolveSlideTextures(slides, config.panelCount);
    currentResolvedSlides = resolved;
    const uniqueUrls = Array.from(new Set(resolved.map((item) => item.src)));
    const uniqueSet = new Set(uniqueUrls);
    const epoch = ++slideLoadEpoch;

    Promise.all(
      uniqueUrls.map(
        (url) =>
          new Promise<void>((resolve) => {
            if (loadedTextures.has(url)) {
              resolve();
              return;
            }
            const loader = new THREE.TextureLoader();
            loader.load(
              url,
              (tex) => {
                if (disposed || epoch !== slideLoadEpoch) {
                  tex.dispose();
                  resolve();
                  return;
                }
                tex.colorSpace = THREE.SRGBColorSpace;
                tex.wrapS = THREE.ClampToEdgeWrapping;
                tex.wrapT = THREE.ClampToEdgeWrapping;
                tex.minFilter = THREE.LinearMipmapLinearFilter;
                tex.magFilter = THREE.LinearFilter;
                tex.generateMipmaps = true;
                tex.anisotropy = maxAnisotropy;
                loadedTextures.set(url, tex);
                resolve();
              },
              undefined,
              () => resolve()
            );
          })
      )
    ).then(() => {
      if (disposed || epoch !== slideLoadEpoch) return;

      // Pool one MeshStandardMaterial per unique slide texture to avoid 80x state churn
      const nextActiveMaterials: THREE.MeshStandardMaterial[] = [];
      for (const url of uniqueUrls) {
        let mat = materialByUrl.get(url);
        const tex = loadedTextures.get(url);
        if (!mat) {
          mat = new THREE.MeshStandardMaterial({
            map: tex ?? null,
            side: THREE.DoubleSide,
            transparent: lastPanelTransparent,
            opacity: 1,
            depthWrite: !lastPanelTransparent,
            roughness: 0.42,
            metalness: 0.05,
          });
          materialByUrl.set(url, mat);
        } else if (tex && mat.map !== tex) {
          mat.map = tex;
          mat.needsUpdate = true;
        }
        nextActiveMaterials.push(mat);
      }

      for (let i = 0; i < panelMeshes.length; i++) {
        const slide = resolved[i];
        const pooledMat =
          materialByUrl.get(slide.src) ?? placeholderPanelMaterial!;
        panelMeshes[i].material = pooledMat;
      }

      // Evict obsolete textures & materials from previous slide sets
      for (const [url, mat] of materialByUrl.entries()) {
        if (!uniqueSet.has(url)) {
          mat.dispose();
          materialByUrl.delete(url);
        }
      }
      for (const [url, tex] of loadedTextures.entries()) {
        if (!uniqueSet.has(url)) {
          tex.dispose();
          loadedTextures.delete(url);
        }
      }

      activePanelMaterials =
        nextActiveMaterials.length > 0
          ? nextActiveMaterials
          : [placeholderPanelMaterial!];

      if (scene && camera) {
        r.compile(scene, camera);
      }
      applyProgress(currentProgress);
      needsRender = true;
      renderFrame();
    });
  }

  function ensureSlidesLoaded() {
    if (slidesRequested || !booted || disposed) return;
    slidesRequested = true;
    loadAndApplySlides(config.slides);
  }

  function applyProgress(raw: number) {
    if (!booted || !camera || !sphereGroup || !lattice) return;
    const p = clamp01(raw);

    if (p >= 0.05 && !slidesRequested) {
      ensureSlidesLoaded();
    }

    const portraitPullback = currentAspect < 1 ? (1 - currentAspect) * 20 : 0;
    camera.position.set(
      DATA_CAMERA_3D.p7[0] - portraitPullback,
      DATA_CAMERA_3D.p7[1],
      DATA_CAMERA_3D.p7[2]
    );

    const shiftAmount = computeRgbShiftAmount(p, config.rgbShiftSphereAmount);
    rgbShiftActive = shiftAmount > 0.00001;
    if (rgbShiftActive) {
      ensureComposer();
    }
    if (rgbShiftPass) {
      rgbShiftPass.uniforms.amount.value = shiftAmount;
      rgbShiftPass.enabled = rgbShiftActive;
    }

    if (headsetRoot) {
      const visible = p < 0.28;
      headsetRoot.visible = visible;

      if (visible) {
        let hp: [number, number, number];
        if (p < 0.16) {
          const t = easeOutQuad(rangeProgress(p, 0, 0.16));
          hp = quadBezierTuple3(
            DATA_VR_MASK_3D.p0,
            DATA_VR_MASK_3D.p1,
            DATA_VR_MASK_3D.p2,
            t
          );
          const hr = quadBezierTuple3(
            DATA_VR_MASK_3D.r0,
            DATA_VR_MASK_3D.r1,
            DATA_VR_MASK_3D.r2,
            t
          );
          headsetRoot.rotation.set(hr[0], hr[1], hr[2]);
        } else {
          // C1-continuous acceleration out of p2 (0 velocity at p=0.16) into the visor dive
          const t = easeInQuad(rangeProgress(p, 0.16, 0.28));
          hp = quadBezierTuple3(
            DATA_VR_MASK_3D.p2,
            DATA_VR_MASK_3D.p3,
            DATA_VR_MASK_3D.p5,
            t
          );
          headsetRoot.rotation.set(0, 0, 0);
        }

        const portraitLift =
          currentAspect < 1
            ? 2.5 * (1 - easeOutQuad(rangeProgress(p, 0, 0.16)))
            : 0;
        headsetRoot.position.set(hp[0], hp[1] + portraitLift, hp[2]);

        const fadeT = rangeProgress(p, 0.18, 0.27);
        const bodyOpacity = 1 - fadeT * fadeT;
        const visorOpacity = 0.36 * (1 - fadeT) ** 3;
        const shouldUseTransparent = bodyOpacity < 0.999;
        const shouldWriteDepth = bodyOpacity >= 0.85;

        if (
          shouldUseTransparent !== lastHeadsetTransparent ||
          shouldWriteDepth !== lastHeadsetDepthWrite
        ) {
          lastHeadsetTransparent = shouldUseTransparent;
          lastHeadsetDepthWrite = shouldWriteDepth;
          for (let i = 0; i < headsetBodyMaterials.length; i++) {
            headsetBodyMaterials[i].transparent = shouldUseTransparent;
            headsetBodyMaterials[i].depthWrite = shouldWriteDepth;
          }
        }

        for (let i = 0; i < headsetBodyMaterials.length; i++) {
          headsetBodyMaterials[i].opacity = bodyOpacity;
        }
        if (visorMaterial) {
          visorMaterial.opacity = visorOpacity;
        }
      }
    }

    const sphereActive = p >= 0.24 && p < 0.78;
    sphereGroup.visible = sphereActive;

    if (sphereActive) {
      const scaleT = easeOutQuad(rangeProgress(p, 0.24, 0.44));
      const s = lerpTuple3(DATA_SPHERE_3D.s0, DATA_SPHERE_3D.s1, scaleT);
      sphereGroup.scale.set(s[0], s[1], s[2]);

      if (p < 0.44) {
        const arriveT = easeOutQuad(rangeProgress(p, 0.24, 0.44));
        const sp = lerpTuple3(DATA_SPHERE_3D.p0, DATA_SPHERE_3D.p1, arriveT);
        sphereGroup.position.set(sp[0], sp[1], sp[2]);
      } else {
        const passT = rangeProgress(p, 0.44, 0.78);
        const zoomT = passT * (0.35 + 0.65 * passT);
        const sp = lerpTuple3(DATA_SPHERE_3D.p1, DATA_SPHERE_3D.p2, zoomT);
        sphereGroup.position.set(sp[0], sp[1], sp[2]);
      }

      const explodeT = easeInQuad(rangeProgress(p, 0.48, 0.78));
      const mult = 1 + (DATA_SPHERE_3D.explosionMultiplier - 1) * explodeT;
      for (let i = 0; i < panelMeshes.length; i++) {
        const bx = lattice[i * 3];
        const by = lattice[i * 3 + 1];
        const bz = lattice[i * 3 + 2];
        panelMeshes[i].position.set(bx * mult, by * mult, bz * mult);
      }

      const panelFadeT = rangeProgress(p, 0.56, 0.78);
      const panelOpacity = (1 - panelFadeT) * (1 - panelFadeT);
      const useTransparentPanels = panelOpacity < 0.999;

      if (useTransparentPanels !== lastPanelTransparent) {
        lastPanelTransparent = useTransparentPanels;
        for (let i = 0; i < activePanelMaterials.length; i++) {
          activePanelMaterials[i].transparent = useTransparentPanels;
          activePanelMaterials[i].depthWrite = !useTransparentPanels;
        }
      }
      for (let i = 0; i < activePanelMaterials.length; i++) {
        activePanelMaterials[i].opacity = panelOpacity;
      }
    }

    const hasVisibleObjects =
      Boolean(headsetRoot?.visible) || sphereGroup.visible;
    if (hasVisibleObjects || hadVisibleObjects) {
      needsRender = true;
    }
  }

  function renderFrame() {
    if (disposed || !booted || !renderer || !scene || !camera || !sphereGroup)
      return;
    if (rgbShiftActive && composer && rgbShiftPass?.enabled) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
    hadVisibleObjects = Boolean(headsetRoot?.visible) || sphereGroup.visible;
    needsRender = false;
  }

  function hasActiveMotion(): boolean {
    if (!booted || disposed || !isInRenderZone || !isTabVisible) return false;
    const progressSettled = Math.abs(targetProgress - currentProgress) <= 1e-4;
    const spinActive =
      !isPaused &&
      Boolean(sphereGroup?.visible) &&
      (Math.abs(currentSpinSpeed) > 1e-4 ||
        (isInCoreViewport && config.idleSpinSpeed !== 0));
    const parallaxActive =
      Math.abs(targetParallaxX - currentParallaxX) > 1e-5 ||
      Math.abs(targetParallaxY - currentParallaxY) > 1e-5;
    return !progressSettled || spinActive || parallaxActive || needsRender;
  }

  function syncLoopState() {
    if (hasActiveMotion()) {
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function ensureBooted() {
    if (booted || booting || disposed || webglFailed) return;

    let glRenderer: THREE.WebGLRenderer;
    try {
      glRenderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
        alpha: true,
      });
    } catch (err) {
      webglFailed = true;
      callbacks.onWebGLError?.(
        err instanceof Error ? err.message : "WebGL unavailable"
      );
      return;
    }

    booting = true;
    renderer = glRenderer;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(getDpr());

    maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    scene = new THREE.Scene();

    const initialSize = getSize();
    currentAspect = initialSize.width / initialSize.height;
    camera = new THREE.PerspectiveCamera(
      CAMERA_FOV,
      currentAspect,
      CAMERA_NEAR,
      CAMERA_FAR
    );
    camera.position.set(
      DATA_CAMERA_3D.p7[0],
      DATA_CAMERA_3D.p7[1],
      DATA_CAMERA_3D.p7[2]
    );
    camera.lookAt(0, 0, 0);
    baseCameraRotX = camera.rotation.x;
    baseCameraRotY = camera.rotation.y;
    baseCameraRotZ = camera.rotation.z;
    scene.add(camera);

    renderer.setSize(initialSize.width, initialSize.height, false);

    // Macrotask-chunked WebGL boot: split stage geometry and network loaders
    // across separate ticks so initial 3D setup does not create one Long Task.
    const startNetworkLoaders = () => {
      bootTimerId = null;
      if (disposed || !scene || !renderer || !camera) return;

      // HDR Environment Map
      const hdrLoader = new HDRLoader();
      hdrLoader.load(
        config.hdrUrl,
        (envTex) => {
          if (disposed || !scene) {
            envTex.dispose();
            return;
          }
          envTex.mapping = THREE.EquirectangularReflectionMapping;
          hdrTexture = envTex;
          scene.environment = envTex;
          if (visorMaterial) {
            visorMaterial.envMap = envTex;
            visorMaterial.envMapIntensity = 1.2;
            visorMaterial.needsUpdate = true;
          }
          needsRender = true;
          renderFrame();
          syncLoopState();
        },
        undefined,
        () => {
          if (disposed || !scene) return;
          const ambient = new THREE.AmbientLight(0xffffff, 1.5);
          scene.add(ambient);
          needsRender = true;
          renderFrame();
        }
      );

      // Lightweight Draco GLB Headset
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(config.dracoDecoderPath);

      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);

      gltfLoader.load(
        config.headsetModelUrl,
        (gltf) => {
          if (disposed || !scene || !renderer || !camera) {
            gltf.scene.traverse((child) => {
              if (!(child instanceof THREE.Mesh)) return;
              child.geometry?.dispose();
              const mats = Array.isArray(child.material)
                ? child.material
                : [child.material];
              for (const mat of mats) {
                if (!mat) continue;
                const record = mat as unknown as Record<string, unknown>;
                for (const slot of TEXTURE_SLOTS) {
                  const tex = record[slot];
                  if (tex instanceof THREE.Texture) {
                    tex.dispose();
                  }
                }
                mat.dispose();
              }
            });
            return;
          }
          const root = gltf.scene;
          root.scale.set(
            DATA_VR_MASK_3D.s0[0],
            DATA_VR_MASK_3D.s0[1],
            DATA_VR_MASK_3D.s0[2]
          );
          root.traverse((child) => {
            if (!(child instanceof THREE.Mesh)) return;

            if (child.name === HEADSET_VISOR_MESH_NAME) {
              if (Array.isArray(child.material)) {
                child.material.forEach((m) => m.dispose());
              } else {
                child.material?.dispose();
              }
              const physical = new THREE.MeshPhysicalMaterial({
                color: 0x0d0b1a,
                metalness: 0.15,
                roughness: 0.08,
                transparent: true,
                opacity: 0.36,
                envMap: hdrTexture,
                envMapIntensity: hdrTexture ? 1.2 : 0.4,
                clearcoat: 1,
                clearcoatRoughness: 0.06,
                depthWrite: false,
                side: THREE.DoubleSide,
              });
              child.material = physical;
              visorMaterial = physical;
              return;
            }

            const mats = Array.isArray(child.material)
              ? child.material
              : [child.material];
            for (const m of mats) {
              if (!m) continue;
              m.transparent = false;
              m.depthWrite = true;
              headsetBodyMaterials.push(m);
            }
          });

          headsetRoot = root;
          scene.add(root);
          applyProgress(currentProgress);
          renderer.compile(scene, camera);
          needsRender = true;
          renderFrame();
          syncLoopState();
          callbacks.onReady?.();
        },
        undefined,
        () => {
          if (disposed) return;
          callbacks.onReady?.();
        }
      );

      // Pre-warm slide textures & shader compilation during +400px prewarm so scrolling never stalls mid-headset
      ensureSlidesLoaded();

      applyProgress(currentProgress);
      renderFrame();
      syncLoopState();
    };

    const buildSphereStage = () => {
      bootTimerId = null;
      if (disposed || !scene || !renderer || !camera) return;

      if (config.rgbShiftSphereAmount > 0) {
        ensureComposer();
      }

      // Fibonacci Slide Sphere geometry + pooled placeholder material
      sphereGroup = new THREE.Group();
      sphereGroup.visible = false;
      scene.add(sphereGroup);

      panelGeometry = new THREE.PlaneGeometry(
        DATA_SPHERE_3D.panelWidth,
        DATA_SPHERE_3D.panelHeight,
        5,
        3
      );
      const posAttr = panelGeometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        posAttr.setZ(
          i,
          computePanelVertexZ(vx, vy, DATA_SPHERE_3D.curvatureFactor)
        );
      }
      panelGeometry.computeVertexNormals();

      lattice = computeFibonacciLattice(config.panelCount, config.sphereRadius);
      placeholderPanelMaterial = new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        transparent: false,
        opacity: 1,
        depthWrite: true,
        roughness: 0.42,
        metalness: 0.05,
      });
      activePanelMaterials = [placeholderPanelMaterial];

      const lookMat = new THREE.Matrix4();
      const upVec = new THREE.Vector3(0, 1, 0);
      const posVec = new THREE.Vector3();
      const targetVec = new THREE.Vector3();
      const normVec = new THREE.Vector3();
      const eulerScratch = new THREE.Euler();

      for (let i = 0; i < config.panelCount; i++) {
        const mesh = new THREE.Mesh(panelGeometry, placeholderPanelMaterial);
        mesh.name = `IMAGE_3D[${i}]`;
        mesh.userData.slotIndex = i;

        const lx = lattice[i * 3];
        const ly = lattice[i * 3 + 1];
        const lz = lattice[i * 3 + 2];
        posVec.set(lx, ly, lz);
        normVec.copy(posVec).normalize();
        targetVec.copy(posVec).add(normVec);
        lookMat.lookAt(posVec, targetVec, upVec);
        eulerScratch.setFromRotationMatrix(lookMat);

        mesh.position.copy(posVec);
        mesh.rotation.copy(eulerScratch);
        sphereGroup.add(mesh);
        panelMeshes.push(mesh);
      }

      booting = false;
      booted = true;

      if (typeof window !== "undefined") {
        bootTimerId = window.setTimeout(startNetworkLoaders, 0);
      } else {
        startNetworkLoaders();
      }
    };

    if (typeof window !== "undefined") {
      bootTimerId = window.setTimeout(buildSphereStage, 0);
    } else {
      buildSphereStage();
    }
  }

  function setPanelHover(next: boolean) {
    if (isHoveringPanel === next) return;
    isHoveringPanel = next;
    callbacks.onPanelHoverChange?.(next);
  }

  function raycastPanelAt(clientX: number, clientY: number): THREE.Mesh | null {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const isSettled =
      Math.abs(targetProgress - currentProgress) <= 0.002 &&
      now - lastProgressChangeAt >= 120;
    if (
      disposed ||
      !booted ||
      isPaused ||
      !isInteractive ||
      !isSettled ||
      !sphereGroup?.visible ||
      !camera ||
      !isInCoreViewport ||
      currentProgress < SPHERE_CLICK_ENGINE_START ||
      currentProgress > SPHERE_CLICK_ENGINE_END ||
      panelMeshes.length === 0
    ) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }

    ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    camera.updateMatrixWorld();
    sphereGroup.updateMatrixWorld(true);
    raycaster.setFromCamera(ndcPointer, camera);

    const hits = raycaster.intersectObjects(panelMeshes, false);
    return (hits[0]?.object as THREE.Mesh | undefined) ?? null;
  }

  function computePanelOriginRect(mesh: THREE.Mesh) {
    const rect = canvas.getBoundingClientRect();
    const halfW = DATA_SPHERE_3D.panelWidth * 0.5;
    const halfH = DATA_SPHERE_3D.panelHeight * 0.5;
    const cornerZ = computePanelVertexZ(
      halfW,
      halfH,
      DATA_SPHERE_3D.curvatureFactor
    );
    const localCorners: readonly [number, number, number][] = [
      [-halfW, -halfH, cornerZ],
      [halfW, -halfH, cornerZ],
      [halfW, halfH, cornerZ],
      [-halfW, halfH, cornerZ],
    ];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const [cx, cy, cz] of localCorners) {
      cornerVec.set(cx, cy, cz).applyMatrix4(mesh.matrixWorld);
      cornerVec.project(camera!);
      const sx = rect.left + (cornerVec.x + 1) * 0.5 * rect.width;
      const sy = rect.top + (1 - cornerVec.y) * 0.5 * rect.height;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    return {
      left: minX,
      top: minY,
      width: Math.max(16, maxX - minX),
      height: Math.max(16, maxY - minY),
    };
  }

  function handlePointerMove(e: PointerEvent) {
    if (!isTabVisible || !booted || !isInCoreViewport || isPaused) {
      setPanelHover(false);
      return;
    }
    if (!getIsMobile() && !reducedMotion) {
      const { width, height } = getSize();
      targetParallaxX = computeMouseParallaxAngle(
        e.clientY / Math.max(1, height)
      );
      targetParallaxY = computeMouseParallaxAngle(
        e.clientX / Math.max(1, width)
      );
      syncLoopState();
    }
    setPanelHover(Boolean(raycastPanelAt(e.clientX, e.clientY)));
  }

  function handlePointerDown(e: PointerEvent) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (isPaused || !isInCoreViewport || !booted) return;
    pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  function handlePointerUp(e: PointerEvent) {
    const down = pointerDownPos;
    pointerDownPos = null;
    if (!down || isPaused || !isInCoreViewport || !booted) return;

    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    if (dx * dx + dy * dy > 64) return;

    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button, [role='dialog']")) return;

    const hitMesh = raycastPanelAt(e.clientX, e.clientY);
    if (!hitMesh) return;

    const slotIndex =
      typeof hitMesh.userData.slotIndex === "number"
        ? hitMesh.userData.slotIndex
        : 0;
    const slide = currentResolvedSlides[slotIndex] ?? config.slides[0];
    if (!slide) return;

    isPaused = true;
    currentSpinSpeed = 0;
    targetParallaxX = currentParallaxX;
    targetParallaxY = currentParallaxY;
    setPanelHover(false);
    syncLoopState();

    callbacks.onPanelClick?.({
      slide,
      slotIndex,
      originRect: computePanelOriginRect(hitMesh),
    });
  }

  function handlePointerBlur() {
    pointerDownPos = null;
    setPanelHover(false);
    if (targetParallaxX === 0 && targetParallaxY === 0) return;
    targetParallaxX = 0;
    targetParallaxY = 0;
    syncLoopState();
  }

  function handleVisibilityChange() {
    isTabVisible = document.visibilityState === "visible";
    if (!isTabVisible) {
      currentSpinSpeed = 0;
    }
    syncLoopState();
  }

  let lastWidth = 0;
  let lastHeight = 0;
  let lastDpr = 0;
  let resizeRafId = 0;

  function resize() {
    if (disposed || !booted || !renderer || !camera) return;
    const { width, height } = getSize();
    const dpr = getDpr();
    if (width === lastWidth && height === lastHeight && dpr === lastDpr) {
      return;
    }
    lastWidth = width;
    lastHeight = height;
    lastDpr = dpr;
    currentAspect = width / height;

    camera.aspect = currentAspect;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    if (composer) {
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);
    }

    applyProgress(currentProgress);
    needsRender = true;
    renderFrame();
    syncLoopState();
  }

  function scheduleResize() {
    if (disposed || resizeRafId !== 0) return;
    if (typeof requestAnimationFrame === "undefined") {
      resize();
      return;
    }
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = 0;
      resize();
    });
  }

  // Three-zone visibility lifecycle:
  // 1) Prewarm (+800px top & bottom): boot WebGL/GLB/HDR/slides for both forward & backward scroll
  // 2) Render zone (+150px): smooth fan coast-down before hard pause
  // 3) Core viewport (0px): active full-speed idle spin & pointer parallax
  const prewarmObserver = new IntersectionObserver(
    (entries) => {
      isInPrewarmZone = entries[0]?.isIntersecting ?? false;
      if (isInPrewarmZone) {
        ensureBooted();
      }
    },
    { rootMargin: "800px 0px", threshold: 0 }
  );

  const renderZoneObserver = new IntersectionObserver(
    (entries) => {
      isInRenderZone = entries[0]?.isIntersecting ?? false;
      if (!isInRenderZone) {
        currentSpinSpeed = 0;
        targetParallaxX = 0;
        targetParallaxY = 0;
      } else {
        ensureBooted();
      }
      syncLoopState();
    },
    { rootMargin: "150px 0px", threshold: 0 }
  );

  const coreViewportObserver = new IntersectionObserver(
    (entries) => {
      isInCoreViewport = entries[0]?.isIntersecting ?? false;
      if (!isInCoreViewport) {
        targetParallaxX = 0;
        targetParallaxY = 0;
      } else {
        ensureBooted();
      }
      syncLoopState();
    },
    { rootMargin: "0px", threshold: 0 }
  );

  prewarmObserver.observe(visibilityTarget);
  renderZoneObserver.observe(visibilityTarget);
  coreViewportObserver.observe(visibilityTarget);

  const resizeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => scheduleResize())
      : null;
  if (resizeObserver && canvas.parentElement) {
    resizeObserver.observe(canvas.parentElement);
  }

  if (typeof window !== "undefined") {
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    window.addEventListener("pointerup", handlePointerUp, {
      passive: true,
    });
    window.addEventListener("blur", handlePointerBlur);
    window.addEventListener("resize", scheduleResize, { passive: true });
    window.addEventListener("orientationchange", scheduleResize, {
      passive: true,
    });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("mouseleave", handlePointerBlur);
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }

  function tick(now: number) {
    if (!hasActiveMotion()) {
      if (needsRender) {
        renderFrame();
      }
      rafId = 0;
      return;
    }

    const rawDelta = lastTime === 0 ? 0 : (now - lastTime) / 1000;
    const delta = Math.max(0, Math.min(rawDelta, 0.05));
    lastTime = now;

    if (needsImmediateSnap) {
      currentProgress = targetProgress;
      needsImmediateSnap = false;
      applyProgress(currentProgress);
    } else if (Math.abs(targetProgress - currentProgress) > 1e-4) {
      const progressSmooth = 1 - Math.exp(-24 * delta);
      currentProgress += (targetProgress - currentProgress) * progressSmooth;
      if (Math.abs(targetProgress - currentProgress) <= 1e-4) {
        currentProgress = targetProgress;
      }
      applyProgress(currentProgress);
    }

    // Fan coast-down / ramp-up: velocity eases naturally to 0 instead of snapping
    if (sphereGroup) {
      const desiredSpin =
        !isPaused &&
        !reducedMotion &&
        sphereGroup.visible &&
        isInCoreViewport &&
        isTabVisible
          ? config.idleSpinSpeed
          : 0;
      if (Math.abs(desiredSpin - currentSpinSpeed) > 1e-4) {
        const spinSmooth = 1 - Math.exp(-5.5 * delta);
        currentSpinSpeed += (desiredSpin - currentSpinSpeed) * spinSmooth;
        if (Math.abs(desiredSpin - currentSpinSpeed) <= 1e-4) {
          currentSpinSpeed = desiredSpin;
        }
      } else {
        currentSpinSpeed = desiredSpin;
      }

      if (sphereGroup.visible && Math.abs(currentSpinSpeed) > 1e-5) {
        spinY += delta * currentSpinSpeed;
        sphereGroup.rotation.set(0, spinY, 0);
        needsRender = true;
      }
    }

    // Smooth pointer parallax settle (coasts back to 0 when reducedMotion or offscreen)
    const desiredPx = reducedMotion ? 0 : targetParallaxX;
    const desiredPy = reducedMotion ? 0 : targetParallaxY;
    if (
      Math.abs(desiredPx - currentParallaxX) > 1e-5 ||
      Math.abs(desiredPy - currentParallaxY) > 1e-5
    ) {
      const parallaxSmooth = 1 - Math.exp(-6 * delta);
      currentParallaxX += (desiredPx - currentParallaxX) * parallaxSmooth;
      currentParallaxY += (desiredPy - currentParallaxY) * parallaxSmooth;
      if (Math.abs(desiredPx - currentParallaxX) <= 1e-5)
        currentParallaxX = desiredPx;
      if (Math.abs(desiredPy - currentParallaxY) <= 1e-5)
        currentParallaxY = desiredPy;
      needsRender = true;
    }

    if (camera) {
      camera.rotation.set(
        baseCameraRotX + currentParallaxX,
        baseCameraRotY + currentParallaxY,
        baseCameraRotZ
      );
    }

    if (needsRender) {
      renderFrame();
    }

    if (hasActiveMotion()) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  if (isInPrewarmZone) {
    ensureBooted();
  }

  return {
    setProgress(next: number, immediate: boolean = false) {
      if (disposed) return;
      const clamped = clamp01(next);
      if (Math.abs(clamped - targetProgress) > 0.0005) {
        lastProgressChangeAt =
          typeof performance !== "undefined" ? performance.now() : 0;
        setPanelHover(false);
      }
      targetProgress = clamped;
      if (targetProgress >= 0.05 && booted) {
        ensureSlidesLoaded();
      }
      if (!booted) {
        currentProgress = targetProgress;
        return;
      }
      if (immediate) {
        currentProgress = targetProgress;
        needsImmediateSnap = false;
        applyProgress(currentProgress);
        if (!isInRenderZone || !isTabVisible) {
          renderFrame();
          return;
        }
        renderFrame();
        syncLoopState();
        return;
      }
      if (!isInRenderZone || !isTabVisible) {
        currentProgress = targetProgress;
        applyProgress(currentProgress);
        renderFrame();
        return;
      }
      syncLoopState();
    },
    setReducedMotion(reduced: boolean) {
      reducedMotion = reduced;
      if (reduced) {
        targetParallaxX = 0;
        targetParallaxY = 0;
        currentSpinSpeed = 0;
        needsImmediateSnap = true;
      }
      syncLoopState();
    },
    setPaused(paused: boolean) {
      isPaused = paused;
      if (paused) {
        currentSpinSpeed = 0;
        targetParallaxX = currentParallaxX;
        targetParallaxY = currentParallaxY;
        setPanelHover(false);
      }
      syncLoopState();
    },
    setInteractive(enabled: boolean) {
      isInteractive = enabled;
      if (!enabled) {
        setPanelHover(false);
      }
    },
    updateSlides(nextSlides: SphereSlideItem[]) {
      if (disposed) return;
      config = { ...config, slides: nextSlides };
      if (booted && (slidesRequested || targetProgress >= 0.05)) {
        slidesRequested = true;
        loadAndApplySlides(nextSlides);
      }
    },
    updateConfig(
      partial: Pick<
        SphereShowcaseConfig,
        "idleSpinSpeed" | "rgbShiftSphereAmount"
      >
    ) {
      if (disposed) return;
      config = {
        ...config,
        idleSpinSpeed: partial.idleSpinSpeed,
        rgbShiftSphereAmount: partial.rgbShiftSphereAmount,
      };
      if (booted) {
        applyProgress(currentProgress);
        syncLoopState();
      }
    },
    resize,
    destroy() {
      if (disposed) return;
      disposed = true;
      booting = false;
      if (bootTimerId !== null && typeof window !== "undefined") {
        window.clearTimeout(bootTimerId);
        bootTimerId = null;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (resizeRafId !== 0) {
        cancelAnimationFrame(resizeRafId);
        resizeRafId = 0;
      }
      prewarmObserver.disconnect();
      renderZoneObserver.disconnect();
      coreViewportObserver.disconnect();
      resizeObserver?.disconnect();

      if (typeof window !== "undefined") {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerdown", handlePointerDown);
        window.removeEventListener("pointerup", handlePointerUp);
        window.removeEventListener("blur", handlePointerBlur);
        window.removeEventListener("resize", scheduleResize);
        window.removeEventListener("orientationchange", scheduleResize);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("mouseleave", handlePointerBlur);
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );
      }

      panelGeometry?.dispose();
      placeholderPanelMaterial?.dispose();
      for (const mat of materialByUrl.values()) {
        mat.dispose();
      }
      materialByUrl.clear();

      for (const tex of loadedTextures.values()) {
        tex.dispose();
      }
      loadedTextures.clear();

      // Dispose GLB headset geometries and embedded textures cleanly
      if (headsetRoot) {
        headsetRoot.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose();
          }
        });
      }
      for (const mat of headsetBodyMaterials) {
        const record = mat as unknown as Record<string, unknown>;
        for (const slot of TEXTURE_SLOTS) {
          const tex = record[slot];
          if (tex instanceof THREE.Texture) {
            tex.dispose();
          }
        }
        mat.dispose();
      }
      if (visorMaterial) {
        visorMaterial.dispose();
      }
      hdrTexture?.dispose();

      dracoLoader?.dispose();
      renderTarget?.dispose();
      composer?.dispose();
      renderer?.dispose();
    },
  };
}
// --- THREE.JS SPHERE ENGINE (END) ---
