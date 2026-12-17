export interface RibbonCameraSpec {
  readonly fovDeg: number;
  readonly near: number;
  readonly far: number;
  readonly z: number;
}

export interface RibbonViewport {
  readonly frustumHalfW: number;
  readonly frustumHalfH: number;
  readonly width: number;
  readonly height: number;
  readonly pxPerWorld: number;
}

export interface DomRectLike {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface WorldPose {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Vec2Like {
  x: number;
  y: number;
}

/**
 * Full physical calibration of the 3D ribbon wave, depth shading, specular
 * sheen, flight deformation, and desktop hover-dent relief.
 */
export interface ResolvedRibbonConfig {
  readonly velocityNorm: number;
  readonly velocitySmooth: number;
  readonly velocityTwist: number;
  readonly velocityBulge: number;
  readonly rearSweepY: number;
  readonly rearSweepZ: number;
  readonly depth: number;
  readonly span: number;
  readonly shift: number;
  readonly bank: number;
  readonly doorLean: number;
  readonly tailDecay: number;
  readonly curveBlend: number;
  readonly diagonalShear: number;
  readonly shading: boolean;
  readonly shadeStrength: number;
  readonly shadeSpread: number;
  readonly shadeColor: readonly [number, number, number];
  readonly sheen: boolean;
  readonly sheenWarmth: number;
  readonly sheenTint: readonly [number, number, number];
  readonly lightDir: readonly [number, number, number];
  readonly specularStrength: number;
  readonly diffuseStrength: number;
  readonly specularGloss: number;
  readonly borderRadius: number;
  readonly hoverDentDepth: number;
  readonly hoverDentRadius: number;
  readonly hoverDentFollow: number;
  readonly hoverDentRelief: number;
  readonly dentEdgeBand: number;
  readonly dentNearBand: number;
  readonly flyLift: number;
  readonly flyStretch: number;
  readonly flyWaveDepth: number;
  readonly flyDurationMs: number;
  readonly mobileBreakpoint: number;
}

/**
 * Optional public overrides exposed on `SphareShowcaseStage` / `SphareShowcaseCard`.
 */
export interface SphareRibbonConfig {
  depth?: number;
  velocityBulge?: number;
  velocityTwist?: number;
  diagonalShear?: number;
  hoverDentDepth?: number;
  hoverDentRadius?: number;
  borderRadius?: number;
  shading?: boolean;
  sheen?: boolean;
  flyLift?: number;
  flyStretch?: number;
  flyWaveDepth?: number;
  flyDurationMs?: number;
  mobileBreakpoint?: number;
}

export const RIBBON_CAMERA: RibbonCameraSpec = {
  fovDeg: 45,
  near: 0.1,
  far: 100,
  z: 5,
};

export const RIBBON_MESH_SEGMENTS = {
  x: 32,
  y: 22,
} as const;

export const DESKTOP_RIBBON_CONFIG: ResolvedRibbonConfig = {
  velocityNorm: 400,
  velocitySmooth: 0.35,
  velocityTwist: 0.9,
  velocityBulge: 0.5,
  rearSweepY: 0.05,
  rearSweepZ: 0.1,
  depth: 0.12,
  span: 1.15,
  shift: -0.2,
  bank: -0.1,
  doorLean: -0.06,
  tailDecay: 1.0,
  curveBlend: 1.0,
  diagonalShear: 0.18,
  shading: true,
  shadeStrength: 0.5,
  shadeSpread: 3.0,
  shadeColor: [0, 0, 0],
  sheen: true,
  sheenWarmth: 0.16,
  sheenTint: [1, 1, 1],
  lightDir: [-0.09, 1.0, 0.61],
  specularStrength: 0.31,
  diffuseStrength: 0.3,
  specularGloss: 48,
  borderRadius: 16,
  hoverDentDepth: 0.065,
  hoverDentRadius: 0.24,
  hoverDentFollow: 0.41,
  hoverDentRelief: 0.55,
  dentEdgeBand: 0.22,
  dentNearBand: 0.35,
  flyLift: 0.048,
  flyStretch: 0.12,
  flyWaveDepth: 0.14,
  flyDurationMs: 1120,
  mobileBreakpoint: 1024,
};

export const MOBILE_RIBBON_CONFIG: ResolvedRibbonConfig = {
  ...DESKTOP_RIBBON_CONFIG,
  diagonalShear: 0,
  bank: 0,
  rearSweepY: 0,
  velocityTwist: 0.22,
  depth: 0.08,
  doorLean: -0.03,
  flyWaveDepth: 0.1,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Quintic C2-continuous easing ramp used by the hover dent edge mask so surface
 * curvature never exhibits a visual Mach band near card borders.
 */
export function quinticStep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * c * (c * (6 * c - 15) + 10);
}

export function easeOutCubic(t: number): number {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function dentEdgeMask(coord: number, span: number, band: number): number {
  const safeBand = Math.max(1e-5, band);
  return (
    quinticStep((coord * span) / safeBand) *
    quinticStep(((1 - coord) * span) / safeBand)
  );
}

// Guard: Locked mobile & tablet ribbon calibration and launch curve. Do not alter without explicit user confirmation.
export function resolveRibbonConfig(
  viewportWidth: number,
  overrides?: SphareRibbonConfig,
): ResolvedRibbonConfig {
  const breakpoint = overrides?.mobileBreakpoint ?? DESKTOP_RIBBON_CONFIG.mobileBreakpoint;
  const isMobile = viewportWidth < breakpoint;
  const isTablet = viewportWidth >= 768 && viewportWidth < breakpoint;
  const base = isMobile ? MOBILE_RIBBON_CONFIG : DESKTOP_RIBBON_CONFIG;
  const defaultFlyDurationMs = isTablet ? 1560 : base.flyDurationMs;
  const defaultFlyStretch = isTablet ? 0.08 : base.flyStretch;
  const defaultFlyLift = isTablet ? 0.038 : base.flyLift;

  if (!overrides) {
    return isTablet
      ? {
          ...base,
          flyDurationMs: defaultFlyDurationMs,
          flyStretch: defaultFlyStretch,
          flyLift: defaultFlyLift,
        }
      : base;
  }

  return {
    ...base,
    depth: overrides.depth ?? base.depth,
    velocityBulge: overrides.velocityBulge ?? base.velocityBulge,
    velocityTwist: overrides.velocityTwist ?? base.velocityTwist,
    diagonalShear: isMobile ? 0 : (overrides.diagonalShear ?? base.diagonalShear),
    hoverDentDepth: overrides.hoverDentDepth ?? base.hoverDentDepth,
    hoverDentRadius: overrides.hoverDentRadius ?? base.hoverDentRadius,
    borderRadius: overrides.borderRadius ?? base.borderRadius,
    shading: overrides.shading ?? base.shading,
    sheen: overrides.sheen ?? base.sheen,
    flyLift: overrides.flyLift ?? defaultFlyLift,
    flyStretch: overrides.flyStretch ?? defaultFlyStretch,
    flyWaveDepth: overrides.flyWaveDepth ?? base.flyWaveDepth,
    flyDurationMs: overrides.flyDurationMs ?? defaultFlyDurationMs,
    mobileBreakpoint: breakpoint,
  };
}

export function computeRibbonViewport(
  viewportWidth: number,
  viewportHeight: number,
  camera: RibbonCameraSpec = RIBBON_CAMERA,
): RibbonViewport {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const frustumHalfH = Math.tan((camera.fovDeg * Math.PI) / 360) * camera.z;
  const frustumHalfW = (frustumHalfH * safeW) / safeH;
  return {
    frustumHalfW,
    frustumHalfH,
    width: safeW,
    height: safeH,
    pxPerWorld: safeW / (2 * frustumHalfW),
  };
}

export function domRectToWorldPose(
  viewport: RibbonViewport,
  rect: DomRectLike,
  out: WorldPose = { x: 0, y: 0, w: 0, h: 0 },
): WorldPose {
  const { frustumHalfW, frustumHalfH, width, height } = viewport;
  out.w = (2 * frustumHalfW * rect.width) / width;
  out.h = (2 * frustumHalfH * rect.height) / height;
  out.x = -frustumHalfW + out.w / 2 + (rect.left / width) * 2 * frustumHalfW;
  out.y = frustumHalfH - out.h / 2 - (rect.top / height) * 2 * frustumHalfH;
  return out;
}

export function computeCardHorizontalOffset(
  diagonalShear: number,
  poseY: number,
  pxPerWorld: number,
): number {
  if (Math.abs(diagonalShear) < 1e-5) return 0;
  return Math.round(diagonalShear * poseY * pxPerWorld * 10) / 10;
}

/**
 * Normalizes raw scroll energy into [0, 1] and applies frame-rate-independent
 * exponential smoothing.
 */
export function stepScrollEnergy(
  currentEnergy: number,
  rawScrollLag: number,
  frameUnits: number,
  config: Pick<ResolvedRibbonConfig, 'velocityNorm' | 'velocitySmooth'>,
  reducedMotion: boolean,
): number {
  const target = reducedMotion
    ? 0
    : Math.min(1, Math.tanh(Math.abs(rawScrollLag) / Math.max(1, config.velocityNorm)) ** 2);
  const alpha = 1 - Math.pow(1 - clamp(config.velocitySmooth, 0.01, 0.99), Math.max(0.05, frameUnits));
  const next = currentEnergy + (target - currentEnergy) * alpha;
  return next < 0.0004 ? 0 : next;
}

export function dampScalar(
  current: number,
  target: number,
  smoothingPer60Hz: number,
  frameUnits: number,
): number {
  const alpha = 1 - Math.pow(1 - clamp(smoothingPer60Hz, 0.01, 0.99), Math.max(0.05, frameUnits));
  const next = current + (target - current) * alpha;
  return Math.abs(target - next) < 0.0005 ? target : next;
}

export interface MutableFlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlightFrameOutput {
  readonly rect: MutableFlightRect;
  alpha: number;
  flat: number;
  sheetPower: number;
  flightWaveEnergy: number;
  lift: number;
  stretchX: number;
  stretchY: number;
  eased: number;
}

export function createEmptyFlightFrameOutput(): FlightFrameOutput {
  return {
    rect: { left: 0, top: 0, width: 0, height: 0 },
    alpha: 0,
    flat: 1,
    sheetPower: 0,
    flightWaveEnergy: 0,
    lift: 0,
    stretchX: 0,
    stretchY: 0,
    eased: 0,
  };
}

/**
 * Computes the centered prominent hero rect where a clicked sphere card first
 * reveals itself cleanly before gliding into its settled split/top position.
 */
export function computeHeroRect(
  viewport: RibbonViewport,
  targetRect: DomRectLike,
  out: MutableFlightRect = { left: 0, top: 0, width: 0, height: 0 },
): MutableFlightRect {
  const aspect =
    targetRect.width > 0 && targetRect.height > 0
      ? clamp(targetRect.width / targetRect.height, 1.25, 2.0)
      : 16 / 9;

  const isTabletOrMobile = viewport.width < 1024;
  const maxW = isTabletOrMobile
    ? Math.min(viewport.width * 0.92, viewport.height * 0.56 * aspect, 720)
    : Math.min(viewport.width * 0.88, viewport.height * 0.82 * aspect, 1280);
  const w = Math.max(200, maxW);
  const h = w / aspect;

  out.width = w;
  out.height = h;
  out.left = (viewport.width - w) * 0.5;
  out.top = isTabletOrMobile
    ? Math.max(60, (viewport.height - h) * 0.42)
    : (viewport.height - h) * 0.5;
  return out;
}

/**
 * Computes the complete per-frame 3D webby flight state:
 * - Opening (`!closing`): launches from `originRect` with the 3D ribbon wave
 *   to `heroRect` (stage 1), then smoothly glides & resizes from `heroRect` to
 *   `targetRect` (stage 2) to open space for the explanation text.
 * - Closing (`closing`): lifts smoothly from `targetRect` back toward
 *   `originRect` with an S-curve wave and refined mobile/desktop fade-out.
 */
export function computeFlightFrame(
  params: {
    progress: number;
    prevEased: number;
    closing: boolean;
    originRect: DomRectLike | null;
    heroRect?: DomRectLike | null;
    targetRect: DomRectLike;
    viewport: RibbonViewport;
    config: ResolvedRibbonConfig;
    frameUnits: number;
    reducedMotion: boolean;
  },
  out: FlightFrameOutput = createEmptyFlightFrameOutput(),
): FlightFrameOutput {
  const {
    progress,
    prevEased,
    closing,
    originRect,
    heroRect,
    targetRect,
    viewport,
    config,
    frameUnits,
    reducedMotion,
  } = params;

  const p = clamp(progress, 0, 1);
  const isTabletOrMobile = viewport.width < 1024;
  const isTablet = viewport.width >= 768 && viewport.width < config.mobileBreakpoint;
  const origin: DomRectLike =
    originRect && originRect.width > 4 && originRect.height > 4
      ? originRect
      : {
          left: targetRect.left + targetRect.width * 0.42,
          top: targetRect.top + targetRect.height * 0.42,
          width: Math.max(64, targetRect.width * 0.16),
          height: Math.max(36, targetRect.height * 0.16),
        };

  if (closing) {
    const eased = quinticStep(p);
    out.rect.left = origin.left + (targetRect.left - origin.left) * eased;
    out.rect.top = origin.top + (targetRect.top - origin.top) * eased;
    out.rect.width = origin.width + (targetRect.width - origin.width) * eased;
    out.rect.height = origin.height + (targetRect.height - origin.height) * eased;

    out.alpha = isTabletOrMobile ? smoothstep(0.0, 0.9, p) : smoothstep(0.0, 0.8, p);
    out.eased = eased;

    if (reducedMotion) {
      out.flat = 1;
      out.sheetPower = 0;
      out.flightWaveEnergy = 0;
      out.lift = 0;
      out.stretchX = 0;
      out.stretchY = 0;
      return out;
    }

    const bell = Math.sin(Math.PI * eased);
    out.sheetPower = bell;
    out.flat = 1 - bell;
    out.flightWaveEnergy = 0.78 * bell;
    out.lift =
      4 *
      config.flyLift *
      eased *
      (1 - eased) *
      ((2 * viewport.frustumHalfH * out.rect.height) / viewport.height);

    const speed = (eased - prevEased) / Math.max(0.25, frameUnits);
    const originCx = origin.left + origin.width * 0.5;
    const originCy = origin.top + origin.height * 0.5;
    const targetCx = targetRect.left + targetRect.width * 0.5;
    const targetCy = targetRect.top + targetRect.height * 0.5;
    out.stretchX = ((targetCx - originCx) * speed * config.flyStretch) / viewport.pxPerWorld;
    out.stretchY = (-(targetCy - originCy) * speed * config.flyStretch) / viewport.pxPerWorld;
    return out;
  }

  const hasHeroStage = Boolean(heroRect && heroRect.width > 4 && heroRect.height > 4);
  const heroArrivePoint = hasHeroStage ? 0.46 : 1.0;
  const settleStartPoint = hasHeroStage ? 0.6 : 1.0;

  if (p <= heroArrivePoint || !hasHeroStage || !heroRect) {
    const u1 = clamp(p / heroArrivePoint, 0, 1);
    // Guard: Locked tablet C2-smooth launch curve; do not alter without explicit user confirmation.
    const e1 = isTablet ? quinticStep(u1) : easeInOutCubic(u1);
    const dest = hasHeroStage && heroRect ? heroRect : targetRect;

    out.rect.left = origin.left + (dest.left - origin.left) * e1;
    out.rect.top = origin.top + (dest.top - origin.top) * e1;
    out.rect.width = origin.width + (dest.width - origin.width) * e1;
    out.rect.height = origin.height + (dest.height - origin.height) * e1;
    out.alpha = isTabletOrMobile ? smoothstep(0.0, 0.52, u1) : smoothstep(0.0, 0.36, u1);
    out.eased = e1;

    if (reducedMotion) {
      out.flat = 1;
      out.sheetPower = 0;
      out.flightWaveEnergy = 0;
      out.lift = 0;
      out.stretchX = 0;
      out.stretchY = 0;
      return out;
    }

    const bell1 = Math.sin(Math.PI * e1);
    out.sheetPower = bell1;
    out.flat = 1 - bell1;
    out.flightWaveEnergy = 0.78 * bell1;
    out.lift =
      4 *
      config.flyLift *
      e1 *
      (1 - e1) *
      ((2 * viewport.frustumHalfH * out.rect.height) / viewport.height);

    const speed = (e1 - prevEased) / Math.max(0.25, frameUnits);
    const originCx = origin.left + origin.width * 0.5;
    const originCy = origin.top + origin.height * 0.5;
    const destCx = dest.left + dest.width * 0.5;
    const destCy = dest.top + dest.height * 0.5;
    out.stretchX = ((destCx - originCx) * speed * config.flyStretch) / viewport.pxPerWorld;
    out.stretchY = (-(destCy - originCy) * speed * config.flyStretch) / viewport.pxPerWorld;
    return out;
  }

  if (p < settleStartPoint) {
    out.rect.left = heroRect.left;
    out.rect.top = heroRect.top;
    out.rect.width = heroRect.width;
    out.rect.height = heroRect.height;
    out.alpha = 1;
    out.flat = 1;
    out.sheetPower = 0;
    out.flightWaveEnergy = 0;
    out.lift = 0;
    out.stretchX = 0;
    out.stretchY = 0;
    out.eased = 1;
    return out;
  }

  const u2 = clamp((p - settleStartPoint) / (1 - settleStartPoint), 0, 1);
  const e2 = quinticStep(u2);

  out.rect.left = heroRect.left + (targetRect.left - heroRect.left) * e2;
  out.rect.top = heroRect.top + (targetRect.top - heroRect.top) * e2;
  out.rect.width = heroRect.width + (targetRect.width - heroRect.width) * e2;
  out.rect.height = heroRect.height + (targetRect.height - heroRect.height) * e2;
  out.alpha = 1;
  out.eased = 1 + e2;

  if (reducedMotion) {
    out.flat = 1;
    out.sheetPower = 0;
    out.flightWaveEnergy = 0;
    out.lift = 0;
    out.stretchX = 0;
    out.stretchY = 0;
    return out;
  }

  const gentleWave = Math.sin(Math.PI * e2);
  out.sheetPower = 0.14 * gentleWave;
  out.flat = 1 - out.sheetPower;
  out.flightWaveEnergy = 0.18 * gentleWave;
  out.lift =
    0.2 *
    4 *
    config.flyLift *
    e2 *
    (1 - e2) *
    ((2 * viewport.frustumHalfH * out.rect.height) / viewport.height);

  const speed = (out.eased - prevEased) / Math.max(0.25, frameUnits);
  const heroCx = heroRect.left + heroRect.width * 0.5;
  const heroCy = heroRect.top + heroRect.height * 0.5;
  const targetCx = targetRect.left + targetRect.width * 0.5;
  const targetCy = targetRect.top + targetRect.height * 0.5;
  out.stretchX = ((targetCx - heroCx) * speed * config.flyStretch * 0.45) / viewport.pxPerWorld;
  out.stretchY = (-(targetCy - heroCy) * speed * config.flyStretch * 0.45) / viewport.pxPerWorld;
  return out;
}

export interface SurfaceProjectionState {
  readonly pose: WorldPose;
  readonly viewport: RibbonViewport;
  readonly config: ResolvedRibbonConfig;
  readonly scrollEnergy: number;
  readonly sheetPower: number;
  readonly flat?: number;
  readonly hoverStrength: number;
  readonly mouseUv: Vec2Like;
  readonly cameraZ?: number;
}

/**
 * Evaluates the exact GLSL ribbon + lean + hover-dent vertex transformation on
 * the CPU and projects the displaced 3D surface point into viewport CSS pixels.
 */
export function projectRibbonSurfaceToScreen(
  state: SurfaceProjectionState,
  u: number,
  v: number,
  out: Vec2Like = { x: 0, y: 0 },
): Vec2Like {
  const { pose, viewport, config, scrollEnergy, sheetPower, hoverStrength, mouseUv } = state;
  const flatBlend = state.flat ?? 0;
  const cameraZ = state.cameraZ ?? RIBBON_CAMERA.z;
  const { frustumHalfW, frustumHalfH, width, height } = viewport;

  let z = 0;
  if (hoverStrength > 1e-4 && config.hoverDentDepth > 1e-5) {
    const aspect = pose.w / Math.max(pose.h, 1e-4);
    const r2 = Math.max(config.hoverDentRadius * config.hoverDentRadius, 1e-4);
    const dx = (u - mouseUv.x) * aspect;
    const dy = v - mouseUv.y;
    const nearAmp =
      0.5 +
      0.5 *
        dentEdgeMask(mouseUv.x, aspect, config.dentNearBand) *
        dentEdgeMask(mouseUv.y, 1, config.dentNearBand);
    const edgeMask =
      dentEdgeMask(u, aspect, config.dentEdgeBand) *
      dentEdgeMask(v, 1, config.dentEdgeBand);
    const gaussian = Math.exp(-(dx * dx + dy * dy) / r2);
    z -= hoverStrength * config.hoverDentDepth * pose.h * nearAmp * gaussian * edgeMask;
  }

  const dentWorldZ = z;
  const flatX = pose.x + (u - 0.5) * pose.w;
  const flatY = pose.y + (v - 0.5) * pose.h;

  const rx = -flatY;
  let ry = flatX;

  const sheetW = frustumHalfH;
  const sheetD = frustumHalfH * config.depth * (1 + config.velocityBulge * scrollEnergy);
  const leanW = frustumHalfH;
  const leanA = frustumHalfH * config.doorLean;

  const q = (rx / Math.max(sheetW, 1e-4)) * config.span + config.shift;
  const expTail = Math.exp(-config.tailDecay * q * q);

  const sinPiQ = Math.sin(Math.PI * q);
  const cosPiQ = Math.cos(Math.PI * q);
  const shapeSlope =
    (-2 * q * (1 + config.tailDecay * (1 - q * q)) * (1 - config.curveBlend) +
      config.curveBlend * (Math.PI * cosPiQ - 2 * config.tailDecay * q * sinPiQ)) *
    expTail;

  let rollAngle =
    sheetW < 0.001
      ? 0
      : ((config.bank * shapeSlope) / Math.PI) * config.curveBlend * sheetPower;

  if (scrollEnergy > 0.001 && sheetW > 0.001 && sheetPower > 0.001) {
    const qe = rx / sheetW;
    rollAngle +=
      config.velocityTwist *
      scrollEnergy *
      smoothstep(0.3, 0.9, Math.abs(qe)) *
      Math.sign(qe) *
      sheetPower;
  }

  if (Math.abs(rollAngle) >= 1e-4) {
    const sinA = Math.sin(rollAngle);
    const cosA = Math.cos(rollAngle);
    const prevY = ry;
    ry = prevY * cosA - z * sinA;
    z = prevY * sinA + z * cosA;
  }

  const shape =
    ((1 - config.curveBlend) * (1 - q * q) + config.curveBlend * sinPiQ) * expTail;
  z += -shape * sheetD * sheetPower;

  if (sheetW > 0.001 && scrollEnergy > 0.001) {
    const rearMask = 1 - smoothstep(-1.0, 0.3, rx / sheetW);
    ry += config.rearSweepY * sheetW * scrollEnergy * rearMask * sheetPower;
    z += config.rearSweepZ * sheetW * scrollEnergy * rearMask * sheetPower;
  }

  if (leanW > 0.001 && sheetPower > 0.001) {
    const s = clamp(rx / leanW, -1, 1);
    z += leanA * s * (1.5 - 0.5 * s * s) * sheetPower;
  }

  const worldY = -rx;
  const worldX = ry + config.diagonalShear * worldY * sheetPower;
  const finalX = worldX + (flatX - worldX) * flatBlend;
  const finalY = worldY + (flatY - worldY) * flatBlend;
  const finalZ = z + (dentWorldZ - z) * flatBlend;
  const perspective = Math.max(0.05, 1 - finalZ / cameraZ);

  out.x = (finalX / (frustumHalfW * perspective) + 1) * 0.5 * width;
  out.y = (1 - finalY / (frustumHalfH * perspective)) * 0.5 * height;
  return out;
}

const _p0: Vec2Like = { x: 0, y: 0 };
const _pu: Vec2Like = { x: 0, y: 0 };
const _pv: Vec2Like = { x: 0, y: 0 };

/**
 * 4-iteration Newton-Raphson inverse solver mapping viewport pointer pixels
 * onto the deformed 3D card surface so the hover dent stays locked directly
 * beneath the cursor even under strong S-curve & perspective displacement.
 */
export function solvePointerSurfaceUv(
  state: SurfaceProjectionState,
  rect: DomRectLike,
  horizontalOffsetPx: number,
  clientX: number,
  clientY: number,
  isGlDrawn: boolean,
): Vec2Like | null {
  if (rect.width <= 0 || rect.height <= 0) return null;

  let u = (clientX - rect.left - horizontalOffsetPx) / rect.width;
  let v = 1 - (clientY - rect.top) / rect.height;

  if (isGlDrawn) {
    const eps = 0.01;
    for (let iter = 0; iter < 4; iter++) {
      projectRibbonSurfaceToScreen(state, u, v, _p0);
      const errX = _p0.x - clientX;
      const errY = _p0.y - clientY;
      if (errX * errX + errY * errY < 0.01) break;

      projectRibbonSurfaceToScreen(state, u + eps, v, _pu);
      projectRibbonSurfaceToScreen(state, u, v + eps, _pv);

      const j00 = (_pu.x - _p0.x) / eps;
      const j10 = (_pu.y - _p0.y) / eps;
      const j01 = (_pv.x - _p0.x) / eps;
      const j11 = (_pv.y - _p0.y) / eps;
      const det = j00 * j11 - j01 * j10;
      if (Math.abs(det) < 1e-6) break;

      u = clamp(u - (j11 * errX - j01 * errY) / det, -0.5, 1.5);
      v = clamp(v - (j00 * errY - j10 * errX) / det, -0.5, 1.5);
    }
  }

  return {
    x: clamp(u, 0, 1),
    y: clamp(v, 0, 1),
  };
}
