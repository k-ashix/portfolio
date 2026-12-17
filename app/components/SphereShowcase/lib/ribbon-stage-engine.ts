import * as THREE from 'three';
import {
  RIBBON_CAMERA,
  RIBBON_MESH_SEGMENTS,
  type DomRectLike,
  type FlightFrameOutput,
  type MutableFlightRect,
  type ResolvedRibbonConfig,
  type RibbonViewport,
  type SphareRibbonConfig,
  type WorldPose,
  computeCardHorizontalOffset,
  computeFlightFrame,
  computeHeroRect,
  computeRibbonViewport,
  createEmptyFlightFrameOutput,
  dampScalar,
  domRectToWorldPose,
  quinticStep,
  resolveRibbonConfig,
  solvePointerSurfaceUv,
  stepScrollEnergy,
} from './ribbon-math';
import { RIBBON_FRAGMENT_SHADER, RIBBON_VERTEX_SHADER } from './ribbon-shaders';

export interface SphareLenisLike {
  readonly scroll?: number;
  readonly targetScroll?: number;
  readonly velocity?: number;
  on?: (event: 'scroll', handler: () => void) => void;
  off?: (event: 'scroll', handler: () => void) => void;
}

export interface SphareCustomScrollSource {
  getScroll: () => number;
  getVelocity?: () => number;
  subscribe?: (listener: () => void) => () => void;
}

export type SphareScrollSource = SphareLenisLike | SphareCustomScrollSource;

export interface CardFlightConfig {
  readonly mode: 'opening' | 'closing';
  readonly originRect: DomRectLike | null;
  readonly heroReveal?: boolean;
  readonly onHeroSettleStart?: () => void;
  readonly onOpenComplete?: () => void;
  readonly onCloseComplete?: () => void;
}

export interface CardRegistrationInput {
  readonly id: string;
  readonly slotEl: HTMLElement;
  readonly hitEl: HTMLElement;
  readonly src: string;
  readonly borderRadius?: number;
  readonly onGlStateChange: (active: boolean) => void;
  readonly initialFlight?: CardFlightConfig | null;
}

interface FlightRuntimeState {
  mode: 'opening' | 'closing';
  progress: number;
  prevEased: number;
  originRect: DomRectLike | null;
  heroReveal: boolean;
  heroSettleNotified: boolean;
  openNotified: boolean;
  onHeroSettleStart?: () => void;
  onOpenComplete?: () => void;
  onCloseComplete?: () => void;
  completed: boolean;
}

interface CardRecord {
  id: string;
  slotEl: HTMLElement;
  hitEl: HTMLElement;
  src: string;
  borderRadiusOverride?: number;
  onGlStateChange: (active: boolean) => void;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  uniforms: Record<string, THREE.IUniform>;
  rect: MutableFlightRect;
  cachedSlotRect: MutableFlightRect;
  slotRectDirty: boolean;
  heroRectBuf: MutableFlightRect;
  flightOut: FlightFrameOutput;
  pose: WorldPose;
  appliedDx: number;
  drawn: boolean;
  glActiveReported: boolean;
  hasTexture: boolean;
  pointer: { x: number; y: number } | null;
  hoverTarget: number;
  hoverValue: number;
  flight: FlightRuntimeState | null;
  cleanupListeners: () => void;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const param = debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

function isCustomScrollSource(source: SphareScrollSource): source is SphareCustomScrollSource {
  return typeof (source as SphareCustomScrollSource).getScroll === 'function';
}

function applySharedUniforms(
  shared: Record<string, THREE.IUniform>,
  config: ResolvedRibbonConfig,
): void {
  shared.u_sheetT.value = config.span;
  shared.u_sheetC.value = config.curveBlend;
  shared.u_bank.value = config.bank;
  shared.u_rearY.value = config.rearSweepY;
  shared.u_rearZ.value = config.rearSweepZ;
  shared.u_vtwist.value = config.velocityTwist;
  shared.u_tail.value = config.tailDecay;
  shared.u_shift.value = config.shift;
  shared.u_diagX.value = config.diagonalShear;
  shared.u_shade.value = config.shading ? config.shadeStrength : 0;
  shared.u_shadeS.value = config.shadeSpread;
  (shared.u_shadeColor.value as THREE.Vector3).set(
    config.shadeColor[0],
    config.shadeColor[1],
    config.shadeColor[2],
  );
  shared.u_sheen.value = config.sheen ? 1 : 0;
  shared.u_dent.value = config.hoverDentDepth;
  shared.u_dentR.value = config.hoverDentRadius;
  shared.u_dentLit.value = config.hoverDentRelief;
  (shared.u_lightDir.value as THREE.Vector3)
    .set(config.lightDir[0], config.lightDir[1], config.lightDir[2])
    .normalize();
  shared.u_gloss.value = config.specularGloss;
  shared.u_spec.value = config.specularStrength;
  shared.u_diff.value = config.diffuseStrength;

  const [tr, tg, tb] = config.sheenTint;
  const warmth = config.sheenWarmth;
  (shared.u_specTint.value as THREE.Vector3).set(
    1 + (tr - 1) * warmth,
    1 + (tg - 1) * warmth,
    1 + (tb - 1) * warmth,
  );
  (shared.u_diffTint.value as THREE.Vector3).set(1 - 0.45 * warmth, 1, 1);
}

/**
 * Single shared WebGL2 stage runtime synchronizing mounted `SphareShowcaseCard`
 * slots (both scroll-driven inline cards and sphere-click pop-up showcase
 * flights) to one fixed perspective Three.js scene.
 */
export class RibbonStageEngine {
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private sharedGeometry: THREE.PlaneGeometry | null = null;
  private sharedUniforms: Record<string, THREE.IUniform> | null = null;
  private textureLoader: THREE.TextureLoader | null = null;
  private textureCache = new Map<string, Promise<THREE.Texture | null>>();
  private loadedTextures = new Set<THREE.Texture>();
  private cards = new Map<string, CardRecord>();

  private viewport: RibbonViewport = computeRibbonViewport(1440, 900);
  private configOverrides?: SphareRibbonConfig;
  private config: ResolvedRibbonConfig = resolveRibbonConfig(1440);
  private scrollSource: SphareScrollSource | null = null;
  private unsubscribeScrollSource: (() => void) | null = null;

  private isSoftwareGl = false;
  private reducedMotion = false;
  private contextLost = false;
  private disposed = false;

  private scrollEnergy = 0;
  private lastScrollY = 0;
  private lastTimestamp = 0;
  private nativeScrollLag = 0;
  private idleFrames = 0;

  private rafId: number | null = null;
  private timerId: number | null = null;
  private preloadTimerId: number | null = null;
  private loopActive = false;

  private resizeObserver: ResizeObserver | null = null;
  private cleanupGlobals: (() => void) | null = null;

  constructor(options?: {
    scrollSource?: SphareScrollSource | null;
    config?: SphareRibbonConfig;
  }) {
    this.configOverrides = options?.config;
    this.scrollSource = options?.scrollSource ?? null;
  }

  public init(): boolean {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }
    if (this.renderer && !this.disposed) return !this.contextLost;

    // Reset lifecycle flags so React 19 StrictMode remounts re-initialize WebGL2 cleanly.
    this.disposed = false;
    this.contextLost = false;
    this.scrollEnergy = 0;
    this.nativeScrollLag = 0;
    this.lastTimestamp = 0;
    this.idleFrames = 0;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('data-testid', 'sphare-ribbon-canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '20';

    this.isSoftwareGl = detectSoftwareWebGL();

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: !this.isSoftwareGl,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    });

    if (!gl) {
      return false;
    }

    document.body.appendChild(canvas);
    this.canvas = canvas;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const initialW = Math.max(1, window.innerWidth);
    const initialH = Math.max(1, window.innerHeight);
    const dprCap = initialW < 1024 ? 1.25 : 2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearAlpha(0);
    renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(initialW, initialH, false);

    const camera = new THREE.PerspectiveCamera(
      RIBBON_CAMERA.fovDeg,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      RIBBON_CAMERA.near,
      RIBBON_CAMERA.far,
    );
    camera.position.z = RIBBON_CAMERA.z;

    const scene = new THREE.Scene();
    const sharedGeometry = new THREE.PlaneGeometry(
      1,
      1,
      RIBBON_MESH_SEGMENTS.x,
      RIBBON_MESH_SEGMENTS.y,
    );

    const sharedUniforms: Record<string, THREE.IUniform> = {
      u_sheetW: { value: 0 },
      u_leanW: { value: 0 },
      u_leanA: { value: 0 },
      u_sheetT: { value: 0 },
      u_sheetC: { value: 1 },
      u_bank: { value: 0 },
      u_rearY: { value: 0 },
      u_rearZ: { value: 0 },
      u_vtwist: { value: 0 },
      u_tail: { value: 1 },
      u_shift: { value: 0 },
      u_diagX: { value: 0 },
      u_shade: { value: 0 },
      u_shadeS: { value: 3 },
      u_sheen: { value: 0 },
      u_dent: { value: 0 },
      u_dentR: { value: 0.24 },
      u_dentLit: { value: 0 },
      u_shadeColor: { value: new THREE.Vector3(0, 0, 0) },
      u_lightDir: { value: new THREE.Vector3(-0.09, 1, 0.61).normalize() },
      u_gloss: { value: 48 },
      u_spec: { value: 0.31 },
      u_diff: { value: 0.3 },
      u_specTint: { value: new THREE.Vector3(1, 1, 1) },
      u_diffTint: { value: new THREE.Vector3(1, 1, 1) },
    };

    this.viewport = computeRibbonViewport(initialW, initialH);
    this.config = resolveRibbonConfig(initialW, this.configOverrides);
    applySharedUniforms(sharedUniforms, this.config);

    const warmupMaterial = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERTEX_SHADER,
      fragmentShader: RIBBON_FRAGMENT_SHADER,
      uniforms: {
        ...sharedUniforms,
        u_sheetD: { value: 0 },
        u_sheetP: { value: 0 },
        u_sheetV: { value: 0 },
        u_texture: { value: null },
        u_size: { value: new THREE.Vector2(1, 1) },
        u_res: { value: new THREE.Vector2(1, 1) },
        u_alpha: { value: 0 },
        u_flat: { value: 1 },
        u_lift: { value: 0 },
        u_stretch: { value: new THREE.Vector2(0, 0) },
        u_corner: { value: 0 },
        u_hover: { value: 0 },
        u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const warmupMesh = new THREE.Mesh(sharedGeometry, warmupMaterial);
    scene.add(warmupMesh);
    renderer.compile(scene, camera);
    scene.remove(warmupMesh);
    warmupMaterial.dispose();

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');

    this.renderer = renderer;
    this.camera = camera;
    this.scene = scene;
    this.sharedGeometry = sharedGeometry;
    this.sharedUniforms = sharedUniforms;
    this.textureLoader = textureLoader;
    this.lastScrollY = this.readScrollY();

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = reducedMq.matches;
    const onReducedChange = (e: MediaQueryListEvent) => {
      this.reducedMotion = e.matches;
      this.wake();
    };
    reducedMq.addEventListener('change', onReducedChange);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      this.contextLost = true;
      this.cancelScheduledFrame();
      for (const card of this.cards.values()) {
        this.reportGlActive(card, false);
        card.hitEl.style.transform = '';
        card.appliedDx = 0;
      }
    };

    const onContextRestored = () => {
      this.contextLost = false;
      this.wake();
    };

    const onResize = () => {
      this.handleResize();
    };

    const onNativeScroll = () => {
      let hasInline = false;
      for (const card of this.cards.values()) {
        if (!card.flight) {
          card.slotRectDirty = true;
          hasInline = true;
        }
      }
      if (hasInline) {
        this.wake();
      }
    };

    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onNativeScroll, { passive: true });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          for (const card of this.cards.values()) {
            if (card.slotEl === entry.target) {
              card.slotRectDirty = true;
            }
          }
        }
        this.wake();
      });
    }

    this.bindScrollSource();

    this.cleanupGlobals = () => {
      reducedMq.removeEventListener('change', onReducedChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onNativeScroll);
    };

    this.wake();
    return true;
  }

  public setConfig(config?: SphareRibbonConfig): void {
    this.configOverrides = config;
    if (typeof window !== 'undefined') {
      this.config = resolveRibbonConfig(window.innerWidth, this.configOverrides);
      if (this.sharedUniforms) {
        applySharedUniforms(this.sharedUniforms, this.config);
      }
      this.wake();
    }
  }

  public setScrollSource(scrollSource?: SphareScrollSource | null): void {
    const next = scrollSource ?? null;
    if (this.scrollSource === next) return;
    this.unsubscribeScrollSource?.();
    this.unsubscribeScrollSource = null;
    this.scrollSource = next;
    this.bindScrollSource();
    this.lastScrollY = this.readScrollY();
    this.wake();
  }

  public registerCard(input: CardRegistrationInput): () => void {
    if (!this.renderer && !this.init()) {
      input.onGlStateChange(false);
      return () => {};
    }
    if (!this.scene || !this.sharedGeometry || !this.sharedUniforms) {
      input.onGlStateChange(false);
      return () => {};
    }

    const uniforms: Record<string, THREE.IUniform> = {
      ...this.sharedUniforms,
      u_sheetD: { value: 0 },
      u_sheetP: { value: 1 },
      u_sheetV: { value: 0 },
      u_texture: { value: null },
      u_size: { value: new THREE.Vector2(1, 1) },
      u_res: { value: new THREE.Vector2(1, 1) },
      u_alpha: { value: 1 },
      u_flat: { value: 0 },
      u_lift: { value: 0 },
      u_stretch: { value: new THREE.Vector2(0, 0) },
      u_corner: { value: 0 },
      u_hover: { value: 0 },
      u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERTEX_SHADER,
      fragmentShader: RIBBON_FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(this.sharedGeometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    this.scene.add(mesh);

    const initialFlight: FlightRuntimeState | null = input.initialFlight
      ? {
          mode: input.initialFlight.mode,
          progress: input.initialFlight.mode === 'opening' ? 0 : 1,
          prevEased: input.initialFlight.mode === 'opening' ? 0 : 1,
          originRect: input.initialFlight.originRect,
          heroReveal: Boolean(input.initialFlight.heroReveal),
          heroSettleNotified: false,
          openNotified: false,
          onHeroSettleStart: input.initialFlight.onHeroSettleStart,
          onOpenComplete: input.initialFlight.onOpenComplete,
          onCloseComplete: input.initialFlight.onCloseComplete,
          completed: false,
        }
      : null;

    const record: CardRecord = {
      id: input.id,
      slotEl: input.slotEl,
      hitEl: input.hitEl,
      src: input.src,
      borderRadiusOverride: input.borderRadius,
      onGlStateChange: input.onGlStateChange,
      mesh,
      uniforms,
      rect: { left: 0, top: 0, width: 0, height: 0 },
      cachedSlotRect: { left: 0, top: 0, width: 0, height: 0 },
      slotRectDirty: true,
      heroRectBuf: { left: 0, top: 0, width: 0, height: 0 },
      flightOut: createEmptyFlightFrameOutput(),
      pose: { x: 0, y: 0, w: 0, h: 0 },
      appliedDx: 0,
      drawn: false,
      glActiveReported: false,
      hasTexture: false,
      pointer: null,
      hoverTarget: 0,
      hoverValue: 0,
      flight: initialFlight,
      cleanupListeners: () => {},
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || this.reducedMotion) return;
      if (record.flight?.mode === 'closing') return;
      record.pointer = { x: event.clientX, y: event.clientY };
      if (record.hoverValue < 0.05) {
        const uv = this.solveCardPointerUv(record, event.clientX, event.clientY);
        if (uv) {
          (record.uniforms.u_mouse.value as THREE.Vector2).set(uv.x, uv.y);
        }
      }
      record.hoverTarget = 1;
      this.wake();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || this.reducedMotion) return;
      if (record.flight?.mode === 'closing') return;
      record.pointer = { x: event.clientX, y: event.clientY };
      if (record.hoverTarget < 1) {
        record.hoverTarget = 1;
      }
      this.wake();
    };

    const onPointerLeave = () => {
      record.pointer = null;
      record.hoverTarget = 0;
      this.wake();
    };

    input.hitEl.addEventListener('pointerenter', onPointerEnter);
    input.hitEl.addEventListener('pointermove', onPointerMove);
    input.hitEl.addEventListener('pointerleave', onPointerLeave);
    this.resizeObserver?.observe(input.slotEl);

    record.cleanupListeners = () => {
      input.hitEl.removeEventListener('pointerenter', onPointerEnter);
      input.hitEl.removeEventListener('pointermove', onPointerMove);
      input.hitEl.removeEventListener('pointerleave', onPointerLeave);
      this.resizeObserver?.unobserve(input.slotEl);
    };

    this.cards.set(input.id, record);
    this.loadCardTexture(record, input.src);
    this.wake();

    return () => {
      this.unregisterCard(input.id);
    };
  }

  public updateCard(
    id: string,
    updates: { src: string; borderRadius?: number },
  ): void {
    const record = this.cards.get(id);
    if (!record) return;
    record.borderRadiusOverride = updates.borderRadius;
    if (record.src !== updates.src) {
      record.src = updates.src;
      record.hasTexture = false;
      this.loadCardTexture(record, updates.src);
    }
    this.wake();
  }

  public setCardFlight(id: string, flight: CardFlightConfig | null): void {
    const record = this.cards.get(id);
    if (!record) return;

    record.slotRectDirty = true;

    if (!flight) {
      record.flight = null;
      record.uniforms.u_alpha.value = 1;
      record.uniforms.u_flat.value = 0;
      record.uniforms.u_lift.value = 0;
      (record.uniforms.u_stretch.value as THREE.Vector2).set(0, 0);
      this.wake();
      return;
    }

    if (record.flight) {
      const modeChanged = record.flight.mode !== flight.mode;
      record.flight.mode = flight.mode;
      record.flight.originRect = flight.originRect;
      record.flight.heroReveal = Boolean(flight.heroReveal);
      record.flight.onHeroSettleStart = flight.onHeroSettleStart;
      record.flight.onOpenComplete = flight.onOpenComplete;
      record.flight.onCloseComplete = flight.onCloseComplete;
      record.flight.completed = false;
      if (modeChanged && flight.mode === 'opening') {
        record.flight.heroSettleNotified = false;
        record.flight.openNotified = false;
      }
      if (flight.mode === 'closing') {
        record.pointer = null;
        record.hoverTarget = 0;
        record.flight.prevEased = quinticStep(record.flight.progress);
      }
    } else {
      record.flight = {
        mode: flight.mode,
        progress: flight.mode === 'opening' ? 0 : 1,
        prevEased: flight.mode === 'opening' ? 0 : 1,
        originRect: flight.originRect,
        heroReveal: Boolean(flight.heroReveal),
        heroSettleNotified: false,
        openNotified: false,
        onHeroSettleStart: flight.onHeroSettleStart,
        onOpenComplete: flight.onOpenComplete,
        onCloseComplete: flight.onCloseComplete,
        completed: false,
      };
    }

    this.wake();
  }

  public isWebGLAvailable(): boolean {
    return Boolean(this.renderer && !this.contextLost);
  }

  public preload(srcs: readonly string[]): void {
    if (this.disposed || !this.textureLoader || !this.renderer) return;
    const queue = srcs.filter(Boolean);
    if (queue.length === 0) return;

    const loadNext = (index: number) => {
      if (this.disposed || index >= queue.length) return;
      this.ensureTextureLoaded(queue[index]).finally(() => {
        if (!this.disposed) {
          loadNext(index + 1);
        }
      });
    };

    if (this.preloadTimerId !== null) {
      window.clearTimeout(this.preloadTimerId);
    }
    this.preloadTimerId = window.setTimeout(() => {
      this.preloadTimerId = null;
      loadNext(0);
    }, 120);
  }

  public getCardCount(): number {
    return this.cards.size;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.preloadTimerId !== null) {
      window.clearTimeout(this.preloadTimerId);
      this.preloadTimerId = null;
    }
    this.cancelScheduledFrame();

    this.unsubscribeScrollSource?.();
    this.unsubscribeScrollSource = null;
    this.cleanupGlobals?.();
    this.cleanupGlobals = null;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    for (const id of [...this.cards.keys()]) {
      this.unregisterCard(id);
    }

    for (const tex of this.loadedTextures) {
      tex.dispose();
    }
    this.loadedTextures.clear();
    this.textureCache.clear();

    this.sharedGeometry?.dispose();
    this.sharedGeometry = null;

    this.renderer?.dispose();
    this.renderer = null;

    this.canvas?.remove();
    this.canvas = null;
    this.scene = null;
    this.camera = null;
    this.sharedUniforms = null;
    this.textureLoader = null;
  }

  private unregisterCard(id: string): void {
    const record = this.cards.get(id);
    if (!record) return;
    record.cleanupListeners();
    record.hitEl.style.transform = '';
    this.reportGlActive(record, false);
    this.scene?.remove(record.mesh);
    record.mesh.material.dispose();
    this.cards.delete(id);
    if (this.renderer && this.scene && this.camera && !this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }
    this.wake();
  }

  private markInlineSlotsDirty(): void {
    for (const card of this.cards.values()) {
      if (!card.flight) {
        card.slotRectDirty = true;
      }
    }
  }

  private bindScrollSource(): void {
    const source = this.scrollSource;
    if (!source) return;

    const onScroll = () => {
      this.markInlineSlotsDirty();
      this.wake();
    };

    if (isCustomScrollSource(source)) {
      if (source.subscribe) {
        this.unsubscribeScrollSource = source.subscribe(onScroll);
      }
      return;
    }

    if (typeof source.on === 'function') {
      source.on('scroll', onScroll);
      this.unsubscribeScrollSource = () => {
        source.off?.('scroll', onScroll);
      };
    }
  }

  private readScrollY(): number {
    const source = this.scrollSource;
    if (source) {
      if (isCustomScrollSource(source)) {
        return source.getScroll();
      }
      if (typeof source.scroll === 'number') {
        return source.scroll;
      }
    }
    return typeof window !== 'undefined' ? window.scrollY : 0;
  }

  private sampleRawScrollLag(frameUnits: number): number {
    const currentScrollY = this.readScrollY();
    const deltaY = currentScrollY - this.lastScrollY;
    this.lastScrollY = currentScrollY;

    const source = this.scrollSource;
    if (source) {
      if (isCustomScrollSource(source)) {
        const velocity = source.getVelocity?.();
        if (typeof velocity === 'number') {
          return Math.abs(velocity) * 18;
        }
      } else {
        const hasTarget =
          typeof source.targetScroll === 'number' && typeof source.scroll === 'number';
        const targetLag = hasTarget
          ? Math.abs((source.targetScroll as number) - (source.scroll as number))
          : 0;
        const velLag =
          typeof source.velocity === 'number' ? Math.abs(source.velocity) * 18 : 0;
        if (targetLag > 0 || velLag > 0) {
          return Math.max(targetLag, velLag);
        }
      }
    }

    const instantLag = Math.min(
      480,
      (Math.abs(deltaY) / Math.max(0.5, frameUnits)) * 1.15,
    );
    if (instantLag > this.nativeScrollLag) {
      const riseAlpha = 1 - Math.pow(0.62, frameUnits);
      this.nativeScrollLag += (instantLag - this.nativeScrollLag) * riseAlpha;
    } else {
      const decay = Math.pow(0.86, frameUnits);
      this.nativeScrollLag *= decay;
      if (this.nativeScrollLag < 0.5) this.nativeScrollLag = 0;
    }
    return this.nativeScrollLag;
  }

  private ensureTextureLoaded(src: string): Promise<THREE.Texture | null> {
    const existing = this.textureCache.get(src);
    if (existing) return existing;
    if (!this.textureLoader || !this.renderer) {
      return Promise.resolve(null);
    }

    const loader = this.textureLoader;
    const renderer = this.renderer;
    const maxAnisotropy = this.isSoftwareGl
      ? 1
      : Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const pending = loader
      .loadAsync(src)
      .then(async (texture) => {
        texture.colorSpace = THREE.NoColorSpace;
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = maxAnisotropy;
        texture.needsUpdate = true;

        const img = texture.image as HTMLImageElement | undefined;
        if (img && typeof img.decode === 'function') {
          await img.decode().catch(() => {});
        }
        if (this.disposed) {
          texture.dispose();
          return null;
        }
        this.loadedTextures.add(texture);
        renderer.initTexture(texture);
        return texture;
      })
      .catch(() => null);
    this.textureCache.set(src, pending);
    return pending;
  }

  private loadCardTexture(record: CardRecord, src: string): void {
    const pending = this.ensureTextureLoaded(src);

    pending.then((texture) => {
      if (this.disposed || !this.cards.has(record.id) || record.src !== src) return;
      if (!texture) {
        record.hasTexture = false;
        this.reportGlActive(record, false);
        return;
      }
      const img = texture.image as { width?: number; height?: number } | undefined;
      const width = img?.width || 1;
      const height = img?.height || 1;
      record.uniforms.u_texture.value = texture;
      (record.uniforms.u_size.value as THREE.Vector2).set(width, height);
      record.hasTexture = true;
      this.wake();
    });
  }

  private handleResize(): void {
    if (this.disposed || !this.renderer || !this.camera || !this.sharedUniforms) return;
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const dprCap = width < 1024 ? 1.25 : 2;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.setSize(width, height, false);

    this.viewport = computeRibbonViewport(width, height);
    this.config = resolveRibbonConfig(width, this.configOverrides);
    applySharedUniforms(this.sharedUniforms, this.config);

    for (const record of this.cards.values()) {
      record.slotRectDirty = true;
      if (width < this.config.mobileBreakpoint) {
        record.pointer = null;
        record.hoverTarget = 0;
      }
    }

    this.wake();
  }

  private solveCardPointerUv(
    record: CardRecord,
    clientX: number,
    clientY: number,
  ): { x: number; y: number } | null {
    const mouse = record.uniforms.u_mouse.value as THREE.Vector2;
    return solvePointerSurfaceUv(
      {
        pose: record.pose,
        viewport: this.viewport,
        config: this.config,
        scrollEnergy: record.uniforms.u_sheetV.value as number,
        sheetPower: record.uniforms.u_sheetP.value as number,
        flat: record.uniforms.u_flat.value as number,
        hoverStrength: record.hoverValue,
        mouseUv: { x: mouse.x, y: mouse.y },
      },
      record.rect,
      record.appliedDx,
      clientX,
      clientY,
      record.drawn,
    );
  }

  private reportGlActive(record: CardRecord, active: boolean): void {
    if (record.glActiveReported === active) return;
    record.glActiveReported = active;
    record.onGlStateChange(active);
  }

  private wake(): void {
    if (this.disposed || this.contextLost || !this.renderer) return;
    this.idleFrames = 0;
    if (!this.loopActive) {
      this.loopActive = true;
      this.lastTimestamp = 0;
      this.scheduleNextFrame();
    }
  }

  private cancelScheduledFrame(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.loopActive = false;
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.contextLost) {
      this.loopActive = false;
      return;
    }
    if (this.isSoftwareGl) {
      this.afterSoftwareDraw(() => {
        if (!this.disposed && this.loopActive) {
          this.tick(performance.now());
        }
      });
      return;
    }
    this.rafId = requestAnimationFrame((now) => {
      this.rafId = null;
      this.tick(now);
    });
  }

  private afterSoftwareDraw(cb: () => void): void {
    if (!this.renderer) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.timerId = window.setTimeout(poll, 4);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timerId = window.setTimeout(cb, 16);
      }
    };
    this.timerId = window.setTimeout(poll, 4);
  }

  private tick(timestamp: number): void {
    if (this.disposed || this.contextLost || !this.renderer || !this.scene || !this.camera || !this.sharedUniforms) {
      this.loopActive = false;
      return;
    }

    const maxDeltaMs = this.isSoftwareGl ? 400 : 50;
    const elapsedMs =
      this.lastTimestamp > 0 ? Math.min(maxDeltaMs, Math.max(4, timestamp - this.lastTimestamp)) : 16.667;
    const frameUnits = (elapsedMs / 1000) * 60;
    this.lastTimestamp = timestamp;

    const rawLag = this.sampleRawScrollLag(frameUnits);
    this.scrollEnergy = stepScrollEnergy(
      this.scrollEnergy,
      rawLag,
      frameUnits,
      this.config,
      this.reducedMotion,
    );

    const { frustumHalfH, height, pxPerWorld } = this.viewport;
    const baseSheetPower = this.reducedMotion ? 0 : 1;

    this.sharedUniforms.u_sheetW.value = frustumHalfH;
    this.sharedUniforms.u_leanW.value = frustumHalfH;
    this.sharedUniforms.u_leanA.value = frustumHalfH * this.config.doorLean;

    let anyCardAnimating = false;
    const marginAbove = -0.6 * height;
    const marginBelow = 1.6 * height;
    const deferredCallbacks: Array<() => void> = [];

    for (const record of this.cards.values()) {
      if (record.slotRectDirty) {
        const domRect = record.slotEl.getBoundingClientRect();
        record.cachedSlotRect.left = domRect.left;
        record.cachedSlotRect.top = domRect.top;
        record.cachedSlotRect.width = domRect.width;
        record.cachedSlotRect.height = domRect.height;
        record.slotRectDirty = false;
      }

      const targetDomRect = record.cachedSlotRect;
      let activeRect: DomRectLike = targetDomRect;
      let alpha = 1;
      let flat = 0;
      let sheetPower = baseSheetPower;
      let sheetEnergy = this.scrollEnergy;
      let waveDepth =
        frustumHalfH * this.config.depth * (1 + this.config.velocityBulge * sheetEnergy);
      let lift = 0;
      let stretchX = 0;
      let stretchY = 0;

      if (record.flight) {
        const fl = record.flight;
        // Guard: Keep closing flight capped at 1120ms base so mobile/tablet close choreography stays unchanged.
        const baseFlyMs =
          fl.mode === 'opening' && fl.heroReveal
            ? Math.max(300, this.config.flyDurationMs)
            : Math.max(
                280,
                Math.round(Math.min(this.config.flyDurationMs, 1120) * 0.68),
              );
        const durationMs = this.reducedMotion ? 180 : baseFlyMs;
        const step = elapsedMs / durationMs;

        if (fl.mode === 'opening') {
          if (record.hasTexture) {
            fl.progress = Math.min(1, fl.progress + step);
          }
          if (fl.progress >= 0.6 && !fl.heroSettleNotified) {
            fl.heroSettleNotified = true;
            if (fl.onHeroSettleStart) {
              deferredCallbacks.push(fl.onHeroSettleStart);
            }
          }
          if (fl.progress < 1) {
            anyCardAnimating = true;
          } else if (!fl.openNotified) {
            fl.openNotified = true;
            if (fl.onOpenComplete) {
              deferredCallbacks.push(fl.onOpenComplete);
            }
          }
        } else {
          fl.progress = Math.max(0, fl.progress - step);
          if (fl.progress > 0) {
            anyCardAnimating = true;
          } else if (!fl.completed) {
            fl.completed = true;
            if (fl.onCloseComplete) {
              deferredCallbacks.push(fl.onCloseComplete);
            }
          }
        }

        const heroRect =
          fl.mode === 'opening' && fl.heroReveal
            ? computeHeroRect(this.viewport, targetDomRect, record.heroRectBuf)
            : null;

        const frame = computeFlightFrame(
          {
            progress: fl.progress,
            prevEased: fl.prevEased,
            closing: fl.mode === 'closing',
            originRect: fl.originRect,
            heroRect,
            targetRect: targetDomRect,
            viewport: this.viewport,
            config: this.config,
            frameUnits,
            reducedMotion: this.reducedMotion,
          },
          record.flightOut,
        );
        fl.prevEased = frame.eased;

        activeRect = frame.rect;
        alpha = frame.alpha;
        flat = frame.flat;
        sheetPower = frame.sheetPower;
        sheetEnergy = frame.flightWaveEnergy;
        waveDepth =
          frustumHalfH *
          this.config.flyWaveDepth *
          (1 + this.config.velocityBulge * sheetEnergy);
        lift = frame.lift;
        stretchX = frame.stretchX;
        stretchY = frame.stretchY;
      }

      record.rect.left = activeRect.left;
      record.rect.top = activeRect.top;
      record.rect.width = activeRect.width;
      record.rect.height = activeRect.height;

      const visibleInBand =
        record.hasTexture &&
        alpha > 0.002 &&
        activeRect.width > 0 &&
        activeRect.height > 0 &&
        activeRect.top < marginBelow &&
        activeRect.top + activeRect.height > marginAbove;

      record.mesh.visible = visibleInBand;
      record.drawn = visibleInBand;

      if (!visibleInBand) {
        if (!record.hasTexture) {
          this.reportGlActive(record, false);
        }
        continue;
      }

      domRectToWorldPose(this.viewport, record.rect, record.pose);

      record.mesh.position.set(record.pose.x, record.pose.y, 0);
      record.mesh.scale.set(record.pose.w, record.pose.h, 1);
      (record.uniforms.u_res.value as THREE.Vector2).set(record.pose.w, record.pose.h);

      record.uniforms.u_alpha.value = alpha;
      record.uniforms.u_flat.value = flat;
      record.uniforms.u_sheetP.value = sheetPower;
      record.uniforms.u_sheetV.value = sheetEnergy;
      record.uniforms.u_sheetD.value = waveDepth;
      record.uniforms.u_lift.value = lift;
      (record.uniforms.u_stretch.value as THREE.Vector2).set(stretchX, stretchY);

      const radiusPx = record.borderRadiusOverride ?? this.config.borderRadius;
      record.uniforms.u_corner.value = radiusPx / Math.max(1, record.rect.height);

      const targetDx =
        sheetPower > 0 && flat < 0.99
          ? computeCardHorizontalOffset(this.config.diagonalShear, record.pose.y, pxPerWorld) *
            (1 - flat)
          : 0;
      if (targetDx !== record.appliedDx) {
        record.appliedDx = targetDx;
        record.hitEl.style.transform = targetDx ? `translate3d(${targetDx}px, 0, 0)` : '';
      }

      const hoverTarget =
        this.reducedMotion || record.flight?.mode === 'closing' ? 0 : record.hoverTarget;
      record.hoverValue = dampScalar(record.hoverValue, hoverTarget, 0.14, frameUnits);
      record.uniforms.u_hover.value = record.hoverValue;

      if (Math.abs(record.hoverValue - hoverTarget) > 0.001) {
        anyCardAnimating = true;
      }

      if (record.pointer && record.hoverValue > 0.001) {
        const solvedUv = this.solveCardPointerUv(record, record.pointer.x, record.pointer.y);
        if (solvedUv) {
          const mouse = record.uniforms.u_mouse.value as THREE.Vector2;
          const nextX = dampScalar(mouse.x, solvedUv.x, this.config.hoverDentFollow, frameUnits);
          const nextY = dampScalar(mouse.y, solvedUv.y, this.config.hoverDentFollow, frameUnits);
          if (Math.abs(nextX - mouse.x) > 0.0005 || Math.abs(nextY - mouse.y) > 0.0005) {
            anyCardAnimating = true;
          }
          mouse.set(nextX, nextY);
        }
      }
    }

    this.renderer.render(this.scene, this.camera);

    for (const record of this.cards.values()) {
      if (record.hasTexture) {
        this.reportGlActive(record, true);
      }
    }

    for (const cb of deferredCallbacks) {
      cb();
    }

    const motionSettled =
      this.scrollEnergy === 0 &&
      this.nativeScrollLag === 0 &&
      rawLag < 0.5 &&
      !anyCardAnimating;

    if (motionSettled) {
      this.idleFrames += 1;
      if (this.idleFrames >= 3) {
        this.loopActive = false;
        return;
      }
    } else {
      this.idleFrames = 0;
    }

    this.scheduleNextFrame();
  }
}

let sharedDefaultEngine: RibbonStageEngine | null = null;
let sharedDefaultRefCount = 0;

export function acquireDefaultRibbonEngine(): {
  engine: RibbonStageEngine;
  release: () => void;
} {
  if (!sharedDefaultEngine) {
    sharedDefaultEngine = new RibbonStageEngine();
  }
  sharedDefaultRefCount += 1;
  let released = false;
  return {
    engine: sharedDefaultEngine,
    release: () => {
      if (released) return;
      released = true;
      sharedDefaultRefCount = Math.max(0, sharedDefaultRefCount - 1);
      if (sharedDefaultRefCount === 0 && sharedDefaultEngine) {
        sharedDefaultEngine.dispose();
        sharedDefaultEngine = null;
      }
    },
  };
}
