import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { RGBShiftShader } from "three/examples/jsm/shaders/RGBShiftShader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

// --- INTERNAL TYPES ---
export interface SphereSlideItem {
  id: string;
  src: string;
  alt: string;
}

export interface SphereEngineConfig {
  slides: SphereSlideItem[];
  headsetModelUrl?: string;
  dracoDecoderPath?: string;
  hdrUrl?: string;
  rgbShiftSphereAmount: number;
  panelCount: number;
  sphereRadius: number;
  idleSpinSpeed: number;
}

export interface SphereEngineHandle {
  setProgress: (progress: number, immediate?: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  updateSlides: (slides: SphereSlideItem[]) => void;
  updateConfig: (partial: Pick<SphereEngineConfig, "idleSpinSpeed" | "rgbShiftSphereAmount">) => void;
  resize: () => void;
  destroy: () => void;
}

interface EngineCallbacks {
  onReady?: () => void;
  onWebGLError?: (reason: string) => void;
  visibilityTarget?: HTMLElement | null;
}
// --- INTERNAL TYPES (END) ---

// --- GEOMETRY & KEYFRAME CONSTANTS ---
const CAMERA_FOV = 45;
const CAMERA_NEAR = 0.1;
const CAMERA_FAR = 500;
const CAMERA_POSITION: readonly [number, number, number] = [-20, 0, 0];

const HEADSET_KEYFRAMES = {
  p0: [17, -29.8, 0] as const,
  r0: [0, 0, Math.PI / 2 - 0.32] as const,
  s0: [50, 50, 50] as const,
  p1: [17, -25.5, 0] as const,
  r1: [0, 0, Math.PI / 2 - 0.48] as const,
  p2: [-10.5, -2.1, 0.35] as const,
  r2: [0, 0, 0] as const,
  p3: [-25.5, -1.7, 0.2] as const,
  p5: [-40, -1.7, 0] as const,
};

const SPHERE_KEYFRAMES = {
  p0: [68, 0, 0.3] as const,
  p1: [9.5, 0, 0] as const,
  p2: [-4, 0, 0] as const,
  s0: [0, 0, 0] as const,
  s1: [1, 1, 1] as const,
  panelWidth: 3,
  panelHeight: (3 * 9) / 16,
  curvatureFactor: 0.1,
  explosionMultiplier: 1.75,
};

const HEADSET_VISOR_MESH_NAME = "Object_195";
const RGB_SHIFT_ANGLE = 2;
const TEXTURE_SLOTS = ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"] as const;
// --- GEOMETRY & KEYFRAME CONSTANTS (END) ---

// --- PURE MATH & NORMALIZATION HELPERS ---
export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function rangeProgress(progress: number, start: number, end: number): number {
  if (end <= start) return progress >= end ? 1 : 0;
  return clamp01((progress - start) / (end - start));
}

function lerpTuple3(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  t: number
): [number, number, number] {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ];
}

function easeOutQuad(t: number): number {
  const inv = 1 - clamp01(t);
  return 1 - inv * inv;
}

function easeInQuad(t: number): number {
  const c = clamp01(t);
  return c * c;
}

function computeMouseParallaxAngle(normalizedCoord: number): number {
  const e = clamp01(normalizedCoord);
  const signed = e < 0.5 ? (e * 2) ** 2 - 1 : 1 - (1 - (e - 0.5) * 2) ** 2;
  return signed * 0.001;
}

function computeRgbShiftAmount(progress: number, sphereAmount: number): number {
  if (progress < 0.24 || progress >= 0.78) return 0;
  const fadeIn = rangeProgress(progress, 0.24, 0.34);
  const fadeOut = 1 - rangeProgress(progress, 0.56, 0.78);
  return sphereAmount * Math.min(fadeIn, fadeOut);
}

function computeFibonacciLattice(count: number, radius: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const denom = Math.max(1, count - 1);

  for (let i = 0; i < count; i++) {
    const yNorm = 1 - (i / denom) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
    const theta = goldenAngle * i;

    positions[i * 3] = Math.cos(theta) * radiusAtY * radius;
    positions[i * 3 + 1] = yNorm * radius;
    positions[i * 3 + 2] = Math.sin(theta) * radiusAtY * radius;
  }
  return positions;
}

function computePanelVertexZ(x: number, y: number, curvatureFactor: number): number {
  return Math.sqrt(x * x + y * y) * curvatureFactor;
}

function tileSlides(slides: SphereSlideItem[], slotCount: number): SphereSlideItem[] {
  if (slides.length === 0) return [];
  const result: SphereSlideItem[] = [];
  for (let i = 0; i < slotCount; i++) {
    result.push(slides[i % slides.length]);
  }
  return result;
}
// --- PURE MATH & NORMALIZATION HELPERS (END) ---

// --- THREE.JS SPHERE ENGINE ---
export function createSphereEngine(
  canvas: HTMLCanvasElement,
  initialConfig: SphereEngineConfig,
  callbacks: EngineCallbacks = {}
): SphereEngineHandle {
  let config = initialConfig;
  let disposed = false;
  let booted = false;
  let webglFailed = false;
  let reducedMotion = false;
  let slidesRequested = false;

  const visibilityTarget: HTMLElement =
    callbacks.visibilityTarget ??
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
      prewarm: rect.bottom >= -400 && rect.top <= vh + 400,
      renderZone: rect.bottom >= -150 && rect.top <= vh + 150,
      core: rect.bottom >= 0 && rect.top <= vh,
    };
  };

  const initialBounds = getInitialBounds();
  let isInPrewarmZone = initialBounds.prewarm;
  let isInRenderZone = initialBounds.renderZone;
  let isInCoreViewport = initialBounds.core;
  let isTabVisible =
    typeof document === "undefined" ? true : document.visibilityState === "visible";

  let targetProgress = 0;
  let currentProgress = 0;
  let spinY = 0;
  let currentSpinSpeed = 0;
  let needsImmediateSnap = true;
  let needsRender = false;
  let hadVisibleObjects = false;
  let currentAspect = 1;

  let targetParallaxX = 0;
  let targetParallaxY = 0;
  let currentParallaxX = 0;
  let currentParallaxY = 0;
  let rafId = 0;
  let lastTime = typeof performance !== "undefined" ? performance.now() : 0;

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
  const panelMeshes: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>[] = [];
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

  const getIsMobile = () => typeof window !== "undefined" && window.innerWidth < 768;
  const getDpr = () => {
    const cap = getIsMobile() ? 1.5 : 2;
    return Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, cap);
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

  function addFallbackLighting(targetScene: THREE.Scene) {
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(-18, 12, 16);
    targetScene.add(ambient, keyLight);
  }

  function ensureComposer() {
    if (composer || !renderer || !scene || !camera) return;
    const size = getSize();
    const msaaSamples = Math.min(4, renderer.capabilities.maxSamples || 0);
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
    const resolved = tileSlides(slides, config.panelCount);
    const epoch = ++slideLoadEpoch;

    if (resolved.length === 0) {
      for (let i = 0; i < panelMeshes.length; i++) {
        panelMeshes[i].material = placeholderPanelMaterial;
      }
      for (const mat of materialByUrl.values()) {
        mat.dispose();
      }
      materialByUrl.clear();
      for (const tex of loadedTextures.values()) {
        tex.dispose();
      }
      loadedTextures.clear();
      activePanelMaterials = [placeholderPanelMaterial];
      needsRender = true;
      renderFrame();
      return;
    }

    const uniqueUrls = Array.from(new Set(resolved.map((item) => item.src)));
    const uniqueSet = new Set(uniqueUrls);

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
                if (disposed) {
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

      const nextActiveMaterials: THREE.MeshStandardMaterial[] = [];
      for (const url of uniqueUrls) {
        let mat = materialByUrl.get(url);
        const tex = loadedTextures.get(url);
        if (!mat) {
          mat = new THREE.MeshStandardMaterial({
            map: tex ?? null,
            color: tex ? 0xffffff : 0x1e1836,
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
          mat.color.setHex(0xffffff);
          mat.needsUpdate = true;
        }
        nextActiveMaterials.push(mat);
      }

      for (let i = 0; i < panelMeshes.length; i++) {
        const slide = resolved[i];
        const pooledMat = materialByUrl.get(slide.src) ?? placeholderPanelMaterial!;
        panelMeshes[i].material = pooledMat;
      }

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
        nextActiveMaterials.length > 0 ? nextActiveMaterials : [placeholderPanelMaterial!];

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
      CAMERA_POSITION[0] - portraitPullback,
      CAMERA_POSITION[1],
      CAMERA_POSITION[2]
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
        if (p < 0.06) {
          const t = rangeProgress(p, 0, 0.06);
          hp = lerpTuple3(HEADSET_KEYFRAMES.p0, HEADSET_KEYFRAMES.p1, t);
          const hr = lerpTuple3(HEADSET_KEYFRAMES.r0, HEADSET_KEYFRAMES.r1, t);
          headsetRoot.rotation.set(hr[0], hr[1], hr[2]);
        } else if (p < 0.15) {
          const t = easeOutQuad(rangeProgress(p, 0.06, 0.15));
          hp = lerpTuple3(HEADSET_KEYFRAMES.p1, HEADSET_KEYFRAMES.p2, t);
          const hr = lerpTuple3(HEADSET_KEYFRAMES.r1, HEADSET_KEYFRAMES.r2, t);
          headsetRoot.rotation.set(hr[0], hr[1], hr[2]);
        } else if (p < 0.22) {
          const t = rangeProgress(p, 0.15, 0.22);
          hp = lerpTuple3(HEADSET_KEYFRAMES.p2, HEADSET_KEYFRAMES.p3, t);
          headsetRoot.rotation.set(0, 0, 0);
        } else {
          const t = rangeProgress(p, 0.22, 0.28);
          hp = lerpTuple3(HEADSET_KEYFRAMES.p3, HEADSET_KEYFRAMES.p5, t);
          headsetRoot.rotation.set(0, 0, 0);
        }

        const portraitLift = currentAspect < 1 ? 2.5 * (1 - rangeProgress(p, 0, 0.16)) : 0;
        headsetRoot.position.set(hp[0], hp[1] + portraitLift, hp[2]);

        const fadeT = rangeProgress(p, 0.18, 0.27);
        const bodyOpacity = 1 - fadeT * fadeT;
        const visorOpacity = 0.36 * (1 - fadeT) ** 3;
        const shouldUseTransparent = bodyOpacity < 0.999;

        if (shouldUseTransparent !== lastHeadsetTransparent) {
          lastHeadsetTransparent = shouldUseTransparent;
          for (let i = 0; i < headsetBodyMaterials.length; i++) {
            headsetBodyMaterials[i].transparent = shouldUseTransparent;
            headsetBodyMaterials[i].depthWrite = !shouldUseTransparent;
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
      const s = lerpTuple3(SPHERE_KEYFRAMES.s0, SPHERE_KEYFRAMES.s1, scaleT);
      sphereGroup.scale.set(s[0], s[1], s[2]);

      if (p < 0.44) {
        const arriveT = easeOutQuad(rangeProgress(p, 0.24, 0.44));
        const sp = lerpTuple3(SPHERE_KEYFRAMES.p0, SPHERE_KEYFRAMES.p1, arriveT);
        sphereGroup.position.set(sp[0], sp[1], sp[2]);
      } else {
        const passT = rangeProgress(p, 0.44, 0.78);
        const zoomT = passT * (0.35 + 0.65 * passT);
        const sp = lerpTuple3(SPHERE_KEYFRAMES.p1, SPHERE_KEYFRAMES.p2, zoomT);
        sphereGroup.position.set(sp[0], sp[1], sp[2]);
      }

      const explodeT = easeInQuad(rangeProgress(p, 0.48, 0.78));
      const mult = 1 + (SPHERE_KEYFRAMES.explosionMultiplier - 1) * explodeT;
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

    const hasVisibleObjects = Boolean(headsetRoot?.visible) || sphereGroup.visible;
    if (hasVisibleObjects || hadVisibleObjects) {
      needsRender = true;
    }
  }

  function renderFrame() {
    if (disposed || !booted || !renderer || !scene || !camera || !sphereGroup) return;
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
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function ensureBooted() {
    if (booted || disposed || webglFailed) return;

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
      callbacks.onWebGLError?.(err instanceof Error ? err.message : "WebGL unavailable");
      return;
    }

    booted = true;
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
    camera.position.set(CAMERA_POSITION[0], CAMERA_POSITION[1], CAMERA_POSITION[2]);
    camera.lookAt(0, 0, 0);
    baseCameraRotX = camera.rotation.x;
    baseCameraRotY = camera.rotation.y;
    baseCameraRotZ = camera.rotation.z;
    scene.add(camera);

    renderer.setSize(initialSize.width, initialSize.height, false);
    if (config.rgbShiftSphereAmount > 0) {
      ensureComposer();
    }

    sphereGroup = new THREE.Group();
    sphereGroup.visible = false;
    scene.add(sphereGroup);

    panelGeometry = new THREE.PlaneGeometry(
      SPHERE_KEYFRAMES.panelWidth,
      SPHERE_KEYFRAMES.panelHeight,
      5,
      3
    );
    const posAttr = panelGeometry.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      posAttr.setZ(i, computePanelVertexZ(vx, vy, SPHERE_KEYFRAMES.curvatureFactor));
    }
    panelGeometry.computeVertexNormals();

    lattice = computeFibonacciLattice(config.panelCount, config.sphereRadius);
    placeholderPanelMaterial = new THREE.MeshStandardMaterial({
      color: 0x24174a,
      side: THREE.DoubleSide,
      transparent: false,
      opacity: 1,
      depthWrite: true,
      roughness: 0.42,
      metalness: 0.08,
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

    if (config.hdrUrl) {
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
          addFallbackLighting(scene);
          needsRender = true;
          renderFrame();
        }
      );
    } else {
      addFallbackLighting(scene);
    }

    if (config.headsetModelUrl) {
      const gltfLoader = new GLTFLoader();
      if (config.dracoDecoderPath) {
        dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath(config.dracoDecoderPath);
        gltfLoader.setDRACOLoader(dracoLoader);
      }

      gltfLoader.load(
        config.headsetModelUrl,
        (gltf) => {
          if (disposed || !scene || !renderer || !camera) return;
          const root = gltf.scene;
          root.scale.set(
            HEADSET_KEYFRAMES.s0[0],
            HEADSET_KEYFRAMES.s0[1],
            HEADSET_KEYFRAMES.s0[2]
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

            const mats = Array.isArray(child.material) ? child.material : [child.material];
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
          callbacks.onReady?.();
        }
      );
    } else {
      callbacks.onReady?.();
    }

    if (slidesRequested || targetProgress >= 0.05 || currentProgress >= 0.05) {
      ensureSlidesLoaded();
    }

    applyProgress(currentProgress);
    renderFrame();
    syncLoopState();
  }

  function handlePointerMove(e: PointerEvent) {
    if (getIsMobile() || reducedMotion || !isInCoreViewport || !isTabVisible || !booted) return;
    const { width, height } = getSize();
    targetParallaxX = computeMouseParallaxAngle(e.clientY / Math.max(1, height));
    targetParallaxY = computeMouseParallaxAngle(e.clientX / Math.max(1, width));
    syncLoopState();
  }

  function handlePointerBlur() {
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

  function resize() {
    if (disposed || !booted || !renderer || !camera) return;
    const { width, height } = getSize();
    currentAspect = width / height;
    const dpr = getDpr();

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

  const prewarmObserver = new IntersectionObserver(
    (entries) => {
      isInPrewarmZone = entries[0]?.isIntersecting ?? false;
      if (isInPrewarmZone) {
        ensureBooted();
      }
    },
    { rootMargin: "400px 0px", threshold: 0 }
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
      ? new ResizeObserver(() => resize())
      : null;
  if (resizeObserver && canvas.parentElement) {
    resizeObserver.observe(canvas.parentElement);
  }

  if (typeof window !== "undefined") {
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("blur", handlePointerBlur);
    window.addEventListener("resize", resize, { passive: true });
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

    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (needsImmediateSnap) {
      currentProgress = targetProgress;
      needsImmediateSnap = false;
      applyProgress(currentProgress);
    } else if (Math.abs(targetProgress - currentProgress) > 1e-4) {
      const progressSmooth = 1 - Math.exp(-14 * delta);
      currentProgress += (targetProgress - currentProgress) * progressSmooth;
      if (Math.abs(targetProgress - currentProgress) <= 1e-4) {
        currentProgress = targetProgress;
      }
      applyProgress(currentProgress);
    }

    if (sphereGroup) {
      const desiredSpin =
        sphereGroup.visible && isInCoreViewport && isTabVisible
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

    const desiredPx = reducedMotion ? 0 : targetParallaxX;
    const desiredPy = reducedMotion ? 0 : targetParallaxY;
    if (
      Math.abs(desiredPx - currentParallaxX) > 1e-5 ||
      Math.abs(desiredPy - currentParallaxY) > 1e-5
    ) {
      const parallaxSmooth = 1 - Math.exp(-6 * delta);
      currentParallaxX += (desiredPx - currentParallaxX) * parallaxSmooth;
      currentParallaxY += (desiredPy - currentParallaxY) * parallaxSmooth;
      if (Math.abs(desiredPx - currentParallaxX) <= 1e-5) currentParallaxX = desiredPx;
      if (Math.abs(desiredPy - currentParallaxY) <= 1e-5) currentParallaxY = desiredPy;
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
      targetProgress = clamp01(next);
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
      }
      syncLoopState();
    },
    updateSlides(nextSlides: SphereSlideItem[]) {
      if (disposed) return;
      config = { ...config, slides: nextSlides };
      if (booted && (slidesRequested || targetProgress >= 0.05)) {
        slidesRequested = true;
        loadAndApplySlides(nextSlides);
      }
    },
    updateConfig(partial: Pick<SphereEngineConfig, "idleSpinSpeed" | "rgbShiftSphereAmount">) {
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
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      prewarmObserver.disconnect();
      renderZoneObserver.disconnect();
      coreViewportObserver.disconnect();
      resizeObserver?.disconnect();

      if (typeof window !== "undefined") {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("blur", handlePointerBlur);
        window.removeEventListener("resize", resize);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("mouseleave", handlePointerBlur);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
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
