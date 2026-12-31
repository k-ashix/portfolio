import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  sampleSphereColor,
  worldPointToLocalNormal,
} from "../colorMapping/colorMath";
import { SphereGestureController } from "../gestures/gestureController";
import {
  SPHERE_FRAGMENT_SHADER,
  SPHERE_VERTEX_SHADER,
} from "../shaders/sphereShaders";
import { Vec3 } from "../types";

// Shared Resource Caching & Imperative Frame Updates: pre-allocated scratch math helpers at module scope for zero GC in render/raycast loops
const _ndcPointer = new THREE.Vector2();
const _euler = new THREE.Euler(0, 0, 0, "XYZ");
const _rotMatrix4 = new THREE.Matrix4();
const _invRotMatrix3 = new THREE.Matrix3();
const _closestPoint = new THREE.Vector3();
const _worldHitPoint = new THREE.Vector3();
const _projectedVec = new THREE.Vector3();

// Shared Resource Caching: reuse a single immutable bounding sphere BufferGeometry across all SphereSceneManager lifecycles
let _sharedBoundingSphereGeometry: THREE.SphereGeometry | null = null;
function getSharedBoundingSphereGeometry(): THREE.SphereGeometry {
  if (!_sharedBoundingSphereGeometry) {
    _sharedBoundingSphereGeometry = new THREE.SphereGeometry(1.08, 96, 96);
  }
  return _sharedBoundingSphereGeometry;
}

/**
 * Device Tier Profiling: detects software WebGL (SwiftShader, llvmpipe, softpipe, Basic Render)
 * from the GPU renderer string to support Same Look, Different Delivery and Frame Pacing.
 */
export const isSoftwareGl = (() => {
  if (typeof document === "undefined") return true;
  try {
    const probeCanvas = document.createElement("canvas");
    const gl =
      probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

export interface SurfacePickResult {
  hit: boolean;
  hexColor: string | null;
  localNormal: Vec3 | null;
  stageX: number;
  stageY: number;
}

export interface ProjectedSurfacePoint {
  visible: boolean;
  stageX: number;
  stageY: number;
}

/**
 * Manages the Single-Hero Scene Invariant and Deterministic Scene Composition for ColorSphere.
 * Enforces Render-Everywhere Principle, Demand-Driven Rendering, Render Invalidation,
 * Imperative Frame Updates, Visibility-Aware Rendering, State-Preserving Suspension,
 * Responsive Canvas Sizing and DPR-Aware Rendering, Shader Pre-Compilation,
 * Shared Resource Caching, Draw-Call Minimization, and Resource Lifecycle Management.
 */
export class SphereSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envTexture: THREE.Texture | null = null;

  private sphereGroup: THREE.Group;
  private shaderMaterial: THREE.ShaderMaterial;
  private raycaster: THREE.Raycaster;

  private gestureController: SphereGestureController;
  private isActive = false;
  private isDocumentVisible = true;
  private isContainerIntersecting = true;
  private isContextLost = false;
  private frameId = 0;
  private lastTickTimeMs = 0;

  // Render Invalidation & Demand-Driven Rendering state tracking
  private needsRender = true;
  private lastRenderedRotX = NaN;
  private lastRenderedRotY = NaN;
  private lastWidth = 0;
  private lastHeight = 0;
  private lastPixelRatio = 0;

  private closingScale = 1;
  private closingOpacity = 1;
  private closingExtraRotationY = 0;
  private onFrameUpdate?: () => void;

  private disposableMaterials: THREE.Material[] = [];
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  private readonly handleVisibilityChange = (): void => {
    if (typeof document === "undefined") return;
    const visible = document.visibilityState !== "hidden";
    if (this.isDocumentVisible === visible) return;
    this.isDocumentVisible = visible;
    this.syncExecutionState();
  };

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault();
    this.isContextLost = true;
    this.stopLoop();
  };

  private readonly handleContextRestored = (): void => {
    this.isContextLost = false;
    if (!isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.invalidate();
    this.syncExecutionState();
  };

  constructor(
    container: HTMLElement,
    gestureController: SphereGestureController,
    onFrameUpdate?: () => void
  ) {
    this.container = container;
    this.gestureController = gestureController;
    this.onFrameUpdate = onFrameUpdate;

    // 1. Initialize WebGLRenderer with antialiasing enabled and clean alpha channel
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    const targetDpr = isSoftwareGl
      ? 1.5
      : Math.min(window.devicePixelRatio || 1, 2.5);
    this.renderer.setPixelRatio(targetDpr);
    this.lastPixelRatio = targetDpr;
    this.renderer.shadowMap.enabled = false;
    this.renderer.setClearColor(0x000000, 0);

    const rect = container.getBoundingClientRect();
    const width = Math.max(container.clientWidth || rect.width || 380, 1);
    const height = Math.max(container.clientHeight || rect.height || 380, 1);
    this.lastWidth = width;
    this.lastHeight = height;

    const canvas = this.renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    this.renderer.setSize(width, height, false);
    canvas.style.touchAction = "none";
    canvas.style.userSelect = "none";
    canvas.setAttribute("data-testid", "color-sphere-canvas");
    canvas.addEventListener("webglcontextlost", this.handleContextLost, false);
    canvas.addEventListener(
      "webglcontextrestored",
      this.handleContextRestored,
      false
    );
    container.appendChild(canvas);

    // 2. Deterministic Scene Composition & Studio Environment Reflection (RoomEnvironment + PMREMGenerator)
    this.scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.envTexture;
    pmremGenerator.dispose();
    roomEnv.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    // 3. Balanced Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e1b4b, 0.85);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(2.5, 3.2, 4.0);
    this.scene.add(keyLight);

    // 4. Camera framing the Single-Hero Scene Invariant cleanly
    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 25);
    this.camera.position.set(0, 0, 3.65);
    this.camera.lookAt(0, 0, 0);

    // 5. Build Analytical Bounding Sphere Assembly (Draw-Call Minimization: 1 mesh draw call)
    this.sphereGroup = new THREE.Group();
    const { shaderMat } = this.buildSphereAssembly();
    this.shaderMaterial = shaderMat;
    this.scene.add(this.sphereGroup);

    // 6. Raycaster for analytical surface picking
    this.raycaster = new THREE.Raycaster();

    // 7. Shader Pre-Compilation on hardware WebGL so the first interactive frame never stalls
    if (!isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 8. Visibility-Aware Rendering & Responsive Canvas Sizing observers
    if (typeof document !== "undefined") {
      this.isDocumentVisible = document.visibilityState !== "hidden";
      document.addEventListener(
        "visibilitychange",
        this.handleVisibilityChange
      );
    }

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.resize();
      });
      this.resizeObserver.observe(this.container);
    }

    if (typeof IntersectionObserver !== "undefined") {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          const intersecting = entry.isIntersecting;
          if (this.isContainerIntersecting === intersecting) return;
          this.isContainerIntersecting = intersecting;
          this.syncExecutionState();
        },
        { threshold: 0.01 }
      );
      this.intersectionObserver.observe(this.container);
    }
  }

  private buildSphereAssembly(): {
    shaderMat: THREE.ShaderMaterial;
  } {
    // Shared Resource Caching: reuse module-level SphereGeometry(1.08, 96, 96)
    const boundingGeo = getSharedBoundingSphereGeometry();
    const shaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 1.0 },
        uRadius: { value: 1.0 },
        uInvRotationMatrix: { value: new THREE.Matrix3() },
      },
      vertexShader: SPHERE_VERTEX_SHADER,
      fragmentShader: SPHERE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const outerMesh = new THREE.Mesh(boundingGeo, shaderMat);
    outerMesh.frustumCulled = false;
    this.sphereGroup.add(outerMesh);
    this.disposableMaterials.push(shaderMat);

    return { shaderMat };
  }

  public getCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  /**
   * Render Invalidation: marks the scene dirty so the next Demand-Driven Rendering tick draws a fresh frame.
   */
  public invalidate(): void {
    this.needsRender = true;
  }

  /**
   * Updates closing animation transform state.
   * Scale and opacity transitions are handled cleanly on the DOM stage via Framer Motion / CSS compositor
   * so the WebGL analytical sphere always remains at crisp full radius (1.0) and full opacity (1.0).
   */
  public setClosingTransform(
    scale: number,
    opacity: number,
    extraRotationY: number
  ): void {
    if (
      this.closingScale === scale &&
      this.closingOpacity === opacity &&
      this.closingExtraRotationY === extraRotationY
    ) {
      return;
    }
    this.closingScale = scale;
    this.closingOpacity = opacity;
    this.closingExtraRotationY = extraRotationY;
    this.shaderMaterial.uniforms.uOpacity.value = 1.0;
    this.shaderMaterial.uniforms.uRadius.value = 1.0;
    this.needsRender = true;
    this.applyCurrentTransforms();
  }

  private applyCurrentTransforms(): { rx: number; ry: number } {
    const rot = this.gestureController.getRotation();
    const rx = rot.x;
    const ry = rot.y + this.closingExtraRotationY;

    _euler.set(rx, ry, 0, "XYZ");
    _rotMatrix4.makeRotationFromEuler(_euler);
    _invRotMatrix3.setFromMatrix4(_rotMatrix4).invert();

    this.shaderMaterial.uniforms.uInvRotationMatrix.value.copy(_invRotMatrix3);
    this.shaderMaterial.uniforms.uRadius.value = 1.0;
    return { rx, ry };
  }

  /**
   * Analytically intersects the camera ray at `(clientX, clientY)` with the mathematical 3D sphere
   * of radius 1.0, accounting for the sphere's current X and Y rotation.
   */
  public pickColorAtClientPoint(
    clientX: number,
    clientY: number
  ): SurfacePickResult {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return {
        hit: false,
        hexColor: null,
        localNormal: null,
        stageX: 0,
        stageY: 0,
      };
    }

    const stageX = clientX - rect.left;
    const stageY = clientY - rect.top;

    _ndcPointer.x = (stageX / rect.width) * 2 - 1;
    _ndcPointer.y = -(stageY / rect.height) * 2 + 1;

    this.applyCurrentTransforms();
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(_ndcPointer, this.camera);

    const rayOrigin = this.raycaster.ray.origin;
    const rayDir = this.raycaster.ray.direction;
    const radius = 1.0;

    const proj = -rayOrigin.dot(rayDir);
    _closestPoint.copy(rayOrigin).addScaledVector(rayDir, proj);
    const distFromCenter = _closestPoint.length();
    const normalizedDist = distFromCenter / radius;

    // Allow subtle anti-aliased rim tolerance (1.035) so clicking right on the sphere edge never misses
    if (normalizedDist > 1.035) {
      return { hit: false, hexColor: null, localNormal: null, stageX, stageY };
    }

    const clampedDist = Math.min(normalizedDist, 0.9995);
    const halfChord =
      radius * Math.sqrt(Math.max(0, 1.0 - clampedDist * clampedDist));
    _worldHitPoint
      .copy(rayOrigin)
      .addScaledVector(rayDir, proj - halfChord)
      .normalize();

    const rot = this.gestureController.getRotation();
    const localNormal = worldPointToLocalNormal(
      { x: _worldHitPoint.x, y: _worldHitPoint.y, z: _worldHitPoint.z },
      rot.x,
      rot.y + this.closingExtraRotationY
    );

    const hexColor = sampleSphereColor(localNormal);
    return {
      hit: true,
      hexColor,
      localNormal,
      stageX,
      stageY,
    };
  }

  /**
   * Projects a 3D local surface normal onto 2D stage pixel coordinates `(stageX, stageY)`
   * so the callout dot and leader line stay locked to the selected surface point.
   */
  public projectLocalNormalToStage(localNormal: Vec3): ProjectedSurfacePoint {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { visible: false, stageX: 0, stageY: 0 };
    }

    const rot = this.gestureController.getRotation();
    _euler.set(rot.x, rot.y + this.closingExtraRotationY, 0, "XYZ");
    _rotMatrix4.makeRotationFromEuler(_euler);

    const radius = 1.0;
    _projectedVec
      .set(localNormal.x, localNormal.y, localNormal.z)
      .normalize()
      .multiplyScalar(radius)
      .applyMatrix4(_rotMatrix4);

    // Visible on the front hemisphere facing the camera
    const visible = _projectedVec.z > 0.08;

    this.camera.updateMatrixWorld();
    _projectedVec.project(this.camera);
    const stageX = (_projectedVec.x + 1) * 0.5 * rect.width;
    const stageY = (-_projectedVec.y + 1) * 0.5 * rect.height;

    return { visible, stageX, stageY };
  }

  /**
   * Responsive Canvas Sizing and DPR-Aware Rendering: updates camera aspect and renderer dimensions
   * only when the container size or capped devicePixelRatio actually changes.
   */
  public resize(): void {
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(this.container.clientWidth || rect.width || 380, 1);
    const height = Math.max(
      this.container.clientHeight || rect.height || 380,
      1
    );
    const targetDpr = isSoftwareGl
      ? 1.5
      : Math.min(window.devicePixelRatio || 1, 2.5);

    if (
      Math.abs(width - this.lastWidth) < 0.5 &&
      Math.abs(height - this.lastHeight) < 0.5 &&
      Math.abs(targetDpr - this.lastPixelRatio) < 0.01
    ) {
      return;
    }

    this.lastWidth = width;
    this.lastHeight = height;
    if (Math.abs(targetDpr - this.lastPixelRatio) >= 0.01) {
      this.renderer.setPixelRatio(targetDpr);
      this.lastPixelRatio = targetDpr;
    }

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.needsRender = true;

    if (this.shouldRunLoop()) {
      this.renderFrameOnce();
    }
  }

  private shouldRunLoop(): boolean {
    return (
      this.isActive &&
      this.isDocumentVisible &&
      this.isContainerIntersecting &&
      !this.isContextLost
    );
  }

  /**
   * Visibility-Aware Rendering & State-Preserving Suspension:
   * suspends or resumes the frame loop without losing current EulerRotation or shader uniform state.
   */
  private syncExecutionState(): void {
    if (!this.shouldRunLoop()) {
      this.stopLoop();
      if (!this.isActive && !this.isContextLost) {
        this.renderer.clear();
      }
      return;
    }

    if (this.frameId === 0) {
      this.needsRender = true;
      this.lastTickTimeMs = performance.now();
      this.scheduleNextTick();
    }
  }

  public setActive(active: boolean): void {
    if (this.isActive === active) return;
    this.isActive = active;
    if (active) {
      this.needsRender = true;
    }
    this.syncExecutionState();
  }

  private stopLoop(): void {
    if (this.frameId !== 0) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext | null;
    if (!gl || typeof gl.fenceSync !== "function") {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!this.shouldRunLoop()) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextTick(): void {
    if (!this.shouldRunLoop()) return;

    const tick = () => {
      if (!this.shouldRunLoop()) {
        this.frameId = 0;
        return;
      }
      const now = performance.now();
      const dt = Math.min((now - this.lastTickTimeMs) / 1000, 0.1);
      this.lastTickTimeMs = now;

      this.gestureController.step(dt, Date.now());
      const { rx, ry } = this.applyCurrentTransforms();

      // Demand-Driven Rendering & Render Invalidation: only submit GPU draw call when rotation or invalidation state changed
      const rotationChanged =
        Math.abs(rx - this.lastRenderedRotX) > 1e-6 ||
        Math.abs(ry - this.lastRenderedRotY) > 1e-6;

      if (this.needsRender || rotationChanged) {
        this.needsRender = false;
        this.lastRenderedRotX = rx;
        this.lastRenderedRotY = ry;
        this.renderer.render(this.scene, this.camera);
        this.onFrameUpdate?.();
      }

      if (!this.shouldRunLoop()) {
        this.frameId = 0;
        return;
      }
      if (isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  public renderFrameOnce(): void {
    if (this.isContextLost) return;
    const { rx, ry } = this.applyCurrentTransforms();
    this.needsRender = false;
    this.lastRenderedRotX = rx;
    this.lastRenderedRotY = ry;
    this.renderer.render(this.scene, this.camera);
    this.onFrameUpdate?.();
  }

  /**
   * Resource Lifecycle Management: releases all per-instance GPU materials, textures, observers,
   * and WebGL contexts while keeping the shared SphereGeometry cached for subsequent mounts.
   */
  public dispose(): void {
    this.isActive = false;
    this.stopLoop();

    if (typeof document !== "undefined") {
      document.removeEventListener(
        "visibilitychange",
        this.handleVisibilityChange
      );
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }

    const canvas = this.renderer.domElement;
    canvas.removeEventListener(
      "webglcontextlost",
      this.handleContextLost,
      false
    );
    canvas.removeEventListener(
      "webglcontextrestored",
      this.handleContextRestored,
      false
    );

    for (const mat of this.disposableMaterials) {
      mat.dispose();
    }
    this.disposableMaterials.length = 0;

    if (this.envTexture) {
      this.envTexture.dispose();
      this.envTexture = null;
    }

    this.renderer.forceContextLoss?.();
    this.renderer.dispose();
    if (canvas.parentNode === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
