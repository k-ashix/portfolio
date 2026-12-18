export interface MeshPalette {
  crestColor: readonly [number, number, number];
  troughColor: readonly [number, number, number];
  warmColor: readonly [number, number, number];
}

export const DARK_MESH_PALETTE: MeshPalette = {
  // Reference 3-stop palette: cream #f1eee8, sand #bda58d, warm amber #d4743c
  crestColor: [241, 238, 232],
  troughColor: [189, 165, 141],
  warmColor: [212, 116, 60],
};

export const LIGHT_MESH_PALETTE: MeshPalette = {
  crestColor: [22, 20, 18],
  troughColor: [110, 92, 73],
  warmColor: [186, 78, 24],
};

export function readMeshThemePalette(): MeshPalette {
  if (typeof document === "undefined") return DARK_MESH_PALETTE;
  return document.documentElement.dataset.theme === "light"
    ? LIGHT_MESH_PALETTE
    : DARK_MESH_PALETTE;
}

export type MeshSignalId = "structure" | "ripples" | "constellation";

export const MESH_SIGNAL_ORDER: readonly MeshSignalId[] = [
  "structure",
  "ripples",
  "constellation",
] as const;

export const GRID_SIDE = 45;
export const PARTICLE_COUNT = GRID_SIDE * GRID_SIDE; // 2,025 particles

const RIPPLE_RINGS = 27;
const RIPPLE_SPOKES = 75; // 27 * 75 = 2,025 particles
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export interface ParticleTarget3D {
  x: number;
  y: number;
  z: number;
  intensity: number; // [0..1] trough -> crest brightness
  warmth: number; // [0..1] warm terracotta/amber highlight
  alpha: number; // [0..1] opacity
  scale: number; // point size multiplier
}

export interface SignalSampleContext {
  timeSeconds: number;
  pointerX: number; // local 3D cursor X in world units
  pointerY: number; // local 3D cursor Y in world units
  pointerActive: number; // [0..1]
  pointerSpeed: number; // [0..1.5]
}

export interface SignalSpec {
  baseRotX: number;
  baseRotY: number;
  parallaxX: number;
  parallaxY: number;
  compute: (
    index: number,
    ctx: SignalSampleContext,
    out: ParticleTarget3D
  ) => void;
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function getNextSignal(current: MeshSignalId): MeshSignalId {
  const idx = MESH_SIGNAL_ORDER.indexOf(current);
  return MESH_SIGNAL_ORDER[(idx + 1) % MESH_SIGNAL_ORDER.length];
}

// Precompute unit Fibonacci sphere coordinates once for all 2,025 particles
const SPHERE_POINTS: ReadonlyArray<readonly [number, number, number]> =
  Array.from({ length: PARTICLE_COUNT }, (_, i) => {
    const y = 1 - (i / (PARTICLE_COUNT - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN_ANGLE * i;
    return [Math.cos(theta) * radiusAtY, y, Math.sin(theta) * radiusAtY];
  });

/**
 * Applies the localized radial repulsion bubble + warm amber halo around the
 * cursor in 3D space.
 */
function applyCursorRepulsion(
  x: number,
  y: number,
  z: number,
  ctx: SignalSampleContext,
  radius: number,
  strengthXY: number,
  strengthZ: number,
  out: ParticleTarget3D
): number {
  if (ctx.pointerActive <= 0.004) {
    out.x = x;
    out.y = y;
    out.z = z;
    return 0;
  }

  const dx = x - ctx.pointerX;
  const dy = y - ctx.pointerY;
  const dist = Math.hypot(dx, dy);

  if (dist >= radius || dist < 0.0001) {
    out.x = x;
    out.y = y;
    out.z = z;
    return 0;
  }

  const norm = 1 - dist / radius;
  const falloff = norm * norm * (3 - 2 * norm) * ctx.pointerActive;
  const wake = 1 + ctx.pointerSpeed * 0.35;

  out.x = x + (dx / dist) * falloff * strengthXY * wake;
  out.y = y + (dy / dist) * falloff * strengthXY * wake;
  out.z = z - falloff * strengthZ * wake;
  return falloff;
}

/**
 * Signal 1 — STRUCTURE: 45x45 orderly undulating 3D wave mesh with crisp
 * horizontal rows and localized cursor repulsion bubble.
 */
export function computeStructureTarget(
  index: number,
  ctx: SignalSampleContext,
  out: ParticleTarget3D
): void {
  const row = Math.floor(index / GRID_SIDE);
  const col = index % GRID_SIDE;
  const u = col / (GRID_SIDE - 1) - 0.5;
  const v = 0.5 - row / (GRID_SIDE - 1);

  const t = ctx.timeSeconds;
  const primaryWave = Math.sin(u * 5.4 - t * 0.88 + v * 1.6);
  const secondaryWave = Math.cos(u * 2.5 + v * 3.2 + t * 0.6);
  const wave = primaryWave * 0.68 + secondaryWave * 0.32;

  const cursorField = applyCursorRepulsion(
    u * 3.18,
    v * 3.18 + wave * 0.058,
    wave * 0.24,
    ctx,
    0.72,
    0.26,
    0.22,
    out
  );

  const crest = clamp((wave + 1) * 0.5, 0, 1);
  const radialDist = Math.hypot(u, v) * 1.414;
  const edgeFade = clamp(1 - Math.pow(radialDist, 2.5) * 0.3, 0.42, 1);

  out.intensity = clamp(crest * 0.9 + cursorField * 0.25, 0, 1);
  out.warmth = clamp((1 - crest) * 0.32 + cursorField * 0.85, 0, 1);
  out.alpha = clamp(
    (0.28 + crest * 0.62) * edgeFade + cursorField * 0.15,
    0.16,
    0.96
  );
  out.scale = 0.84 + crest * 0.3 + cursorField * 0.22;
}

/**
 * Signal 2 — RIPPLES: 27 radial rings x 75 spokes radiating from a dark core
 * with wavy concentric ripple bands, straight 3 o'clock reference ray, and
 * cursor repulsion bubble.
 */
export function computeRipplesTarget(
  index: number,
  ctx: SignalSampleContext,
  out: ParticleTarget3D
): void {
  const spoke = index % RIPPLE_SPOKES;
  const ring = Math.floor(index / RIPPLE_SPOKES);

  const rn = ring / (RIPPLE_RINGS - 1);
  const baseAngle = (spoke / RIPPLE_SPOKES) * Math.PI * 2;

  const t = ctx.timeSeconds;
  const radialWave = Math.sin(rn * 15.0 - t * 1.15);
  const radialLift = Math.cos(rn * 15.0 - t * 1.15);
  const azimuthalWave =
    Math.sin(rn * 10.5 - t * 0.9) * 0.092 * Math.sin(baseAngle * 0.5);

  const angle = baseAngle + azimuthalWave;
  const minRadius = 0.23;
  const maxRadius = 1.76;
  const radius = minRadius + rn * (maxRadius - minRadius) + radialWave * 0.042;

  const cursorField = applyCursorRepulsion(
    Math.cos(angle) * radius,
    Math.sin(angle) * radius,
    radialLift * 0.18 * (0.25 + rn * 0.75),
    ctx,
    0.72,
    0.26,
    0.22,
    out
  );

  const crest = clamp((radialWave + 1) * 0.5, 0, 1);
  const rayBoost = spoke === 0 ? 0.25 : 0;
  const outerFade = clamp(1 - Math.pow(rn, 2.6) * 0.44, 0.35, 1);

  out.intensity = clamp(crest * 0.85 + rayBoost + cursorField * 0.2, 0, 1);
  out.warmth = clamp((1 - rn) * 0.35 + cursorField * 0.85, 0, 1);
  out.alpha = clamp(
    (0.24 + crest * 0.62 + rayBoost * 0.35) * outerFade + cursorField * 0.14,
    0.14,
    0.96
  );
  out.scale = 0.8 + crest * 0.34 + rayBoost * 0.22 + cursorField * 0.2;
}

/**
 * Signal 3 — CONSTELLATION: 2,025-point 3D Fibonacci sphere rotating calmly in
 * space with crisp circular limb density, warm interior depth, and localized
 * cursor dent/repulsion on the sphere surface and edge.
 */
export function computeConstellationTarget(
  index: number,
  ctx: SignalSampleContext,
  out: ParticleTarget3D
): void {
  const [x0, y0, z0] = SPHERE_POINTS[index];
  const t = ctx.timeSeconds;

  const rotY = t * 0.15;
  const rotX = 0.2 + Math.sin(t * 0.1) * 0.06;

  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);

  const x1 = x0 * cosY - z0 * sinY;
  const z1 = x0 * sinY + z0 * cosY;
  const y2 = y0 * cosX - z1 * sinX;
  const z2 = y0 * sinX + z1 * cosX;

  const sphereRadius = 1.7;
  const cursorField = applyCursorRepulsion(
    x1 * sphereRadius,
    y2 * sphereRadius,
    z2 * sphereRadius,
    ctx,
    0.68,
    0.26,
    0.18,
    out
  );

  const depth = clamp((z2 + 1) * 0.5, 0, 1);
  const limb = clamp(Math.hypot(x1, y2), 0, 1);
  const isAnchorStar = index % 31 === 0 && z2 > 0.04;

  out.intensity = isAnchorStar ? 1 : clamp(depth * 0.68 + limb * 0.34, 0, 1);
  out.warmth = isAnchorStar
    ? 0.12
    : clamp((1 - limb) * 0.65 * (0.4 + depth * 0.6) + cursorField * 0.85, 0, 1);
  out.alpha = isAnchorStar
    ? 0.96
    : clamp(0.16 + depth * 0.54 + limb * 0.22 + cursorField * 0.18, 0.12, 0.95);
  out.scale = isAnchorStar ? 1.24 : 0.74 + depth * 0.36 + cursorField * 0.2;
}

export const SIGNAL_SPECS: Record<MeshSignalId, SignalSpec> = {
  structure: {
    baseRotX: -0.06,
    baseRotY: 0.03,
    parallaxX: 0.06,
    parallaxY: 0.05,
    compute: computeStructureTarget,
  },
  ripples: {
    baseRotX: -0.04,
    baseRotY: 0,
    parallaxX: 0.05,
    parallaxY: 0.05,
    compute: computeRipplesTarget,
  },
  constellation: {
    baseRotX: 0,
    baseRotY: 0,
    parallaxX: 0.04,
    parallaxY: 0.04,
    compute: computeConstellationTarget,
  },
};
