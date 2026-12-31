import { EulerRotation, Vec3 } from "../types";
import { COLOR_POLES } from "./colorPoles";

export function normalizeVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) {
    return { x: 0, y: 0, z: 1 };
  }
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function dotVec3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function clamp01(val: number): number {
  return val < 0 ? 0 : val > 1 ? 1 : val;
}

/**
 * Converts RGB values in [0, 1] directly to a standard 6-digit hexadecimal string (#RRGGBB).
 * Preserves Material Fidelity without modifying brightness, opacity, or saturation.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const ri = Math.round(clamp01(r) * 255);
  const gi = Math.round(clamp01(g) * 255);
  const bi = Math.round(clamp01(b) * 255);
  const toHex = (n: number) => n.toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(ri)}${toHex(gi)}${toHex(bi)}`;
}

/**
 * Parses a standard #RRGGBB or #RGB hexadecimal string into normalized [r, g, b] in [0, 1].
 */
export function hexToRgb(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16) / 255;
    const g = parseInt(cleaned[1] + cleaned[1], 16) / 255;
    const b = parseInt(cleaned[2] + cleaned[2], 16) / 255;
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16) / 255;
    const g = parseInt(cleaned.slice(2, 4), 16) / 255;
    const b = parseInt(cleaned.slice(4, 6), 16) / 255;
    return [r, g, b];
  }
  return null;
}

/**
 * Evaluates the exact 3D spherical color gradient at a local unit surface normal.
 * Uses the exact same von Mises-Fisher spherical RBF formula as the GLSL fragment shader
 * for Visual Reference Matching and Material Fidelity across all 60 poles.
 */
export function sampleSphereColorRGB(
  localNormal: Vec3
): [number, number, number] {
  const n = normalizeVec3(localNormal);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let wSum = 0;

  for (let i = 0; i < COLOR_POLES.length; i++) {
    const pole = COLOR_POLES[i];
    const d =
      n.x * pole.direction.x + n.y * pole.direction.y + n.z * pole.direction.z;
    const w = pole.weight * Math.exp(pole.kappa * (d - 1.0));
    rSum += pole.rgb[0] * w;
    gSum += pole.rgb[1] * w;
    bSum += pole.rgb[2] * w;
    wSum += w;
  }

  if (wSum <= 1e-9) {
    return [1, 1, 1];
  }

  return [clamp01(rSum / wSum), clamp01(gSum / wSum), clamp01(bSum / wSum)];
}

/**
 * Returns the unmodified standard hexadecimal color (#RRGGBB) at a local 3D surface normal.
 */
export function sampleSphereColor(localNormal: Vec3): string {
  const [r, g, b] = sampleSphereColorRGB(localNormal);
  return rgbToHex(r, g, b);
}

/**
 * Transforms a world-space point on the sphere surface into the sphere's local space
 * by applying the inverse of the sphere's current Euler XYZ rotation (rotationX, rotationY).
 *
 * Forward Euler 'XYZ' matrix: M = Rx(rx) * Ry(ry) (with rz = 0).
 * Inverse: M^-1 = Ry(-ry) * Rx(-rx).
 */
export function worldPointToLocalNormal(
  worldPoint: Vec3,
  rotationX: number,
  rotationY: number
): Vec3 {
  const p = normalizeVec3(worldPoint);

  // 1. Apply Rx(-rotationX)
  const cosX = Math.cos(-rotationX);
  const sinX = Math.sin(-rotationX);
  const x1 = p.x;
  const y1 = p.y * cosX - p.z * sinX;
  const z1 = p.y * sinX + p.z * cosX;

  // 2. Apply Ry(-rotationY)
  const cosY = Math.cos(-rotationY);
  const sinY = Math.sin(-rotationY);
  const x2 = x1 * cosY + z1 * sinY;
  const y2 = y1;
  const z2 = -x1 * sinY + z1 * cosY;

  return normalizeVec3({ x: x2, y: y2, z: z2 });
}

/**
 * Determines the selected hex color from a world-space surface point on the visible sphere,
 * accounting for the sphere's current X and Y rotation.
 */
export function sampleColorFromRotatedSurfacePoint(
  worldPoint: Vec3,
  rotationX: number,
  rotationY: number
): string {
  const localNormal = worldPointToLocalNormal(worldPoint, rotationX, rotationY);
  return sampleSphereColor(localNormal);
}

interface CachedLatticeSample {
  normal: Vec3;
  r: number;
  g: number;
  b: number;
}

// Shared Resource Caching: pre-computed Fibonacci sphere lattice + pole directions for fast O(1)-amortized color lookup
let _cachedLatticeSamples: CachedLatticeSample[] | null = null;
const _normalLookupCache = new Map<string, Vec3>();

function getLatticeSamples(): CachedLatticeSample[] {
  if (_cachedLatticeSamples) {
    return _cachedLatticeSamples;
  }
  const numSamples = 768;
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  const samples: CachedLatticeSample[] = new Array(
    numSamples + COLOR_POLES.length
  );

  for (let i = 0; i < numSamples; i++) {
    const theta = (2 * Math.PI * i) / goldenRatio;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / numSamples);
    const normal: Vec3 = {
      x: Math.cos(theta) * Math.sin(phi),
      y: Math.sin(theta) * Math.sin(phi),
      z: Math.cos(phi),
    };
    const [r, g, b] = sampleSphereColorRGB(normal);
    samples[i] = { normal, r, g, b };
  }

  for (let j = 0; j < COLOR_POLES.length; j++) {
    const normal = COLOR_POLES[j].direction;
    const [r, g, b] = sampleSphereColorRGB(normal);
    samples[numSamples + j] = { normal, r, g, b };
  }

  _cachedLatticeSamples = samples;
  return samples;
}

/**
 * Finds the local 3D surface normal on the sphere whose color best matches a given hex color.
 * Uses Shared Resource Caching over a precomputed 768-point Fibonacci sphere lattice + 60 pole anchors.
 */
export function findNormalForHexColor(hexColor: string): Vec3 {
  const target = hexToRgb(hexColor);
  if (!target) {
    return { x: 0, y: 0, z: 1 };
  }

  const normalizedKey = rgbToHex(target[0], target[1], target[2]);
  const cached = _normalLookupCache.get(normalizedKey);
  if (cached) {
    return { x: cached.x, y: cached.y, z: cached.z };
  }

  const [tr, tg, tb] = target;
  const samples = getLatticeSamples();

  let bestNormal: Vec3 = { x: 0, y: 0, z: 1 };
  let minDistanceSq = Infinity;

  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    const distSq =
      (sample.r - tr) ** 2 + (sample.g - tg) ** 2 + (sample.b - tb) ** 2;
    if (distSq < minDistanceSq) {
      minDistanceSq = distSq;
      bestNormal = sample.normal;
    }
  }

  if (_normalLookupCache.size >= 256) {
    _normalLookupCache.clear();
  }
  _normalLookupCache.set(normalizedKey, bestNormal);

  return { x: bestNormal.x, y: bestNormal.y, z: bestNormal.z };
}

/**
 * Computes the Euler (X, Y) rotation that brings a given local surface normal
 * to face the viewer (+Z axis: (0, 0, 1)), or returns (0, 0) if no initialColor is given.
 */
export function rotationForInitialColor(initialColor?: string): EulerRotation {
  if (!initialColor) {
    return { x: 0, y: 0 };
  }
  const rgb = hexToRgb(initialColor);
  if (!rgb) {
    return { x: 0, y: 0 };
  }

  const n = findNormalForHexColor(initialColor);
  const ry = Math.atan2(-n.x, n.z);
  const zPrime = Math.hypot(n.x, n.z);
  const rx = Math.atan2(n.y, zPrime);

  return { x: rx, y: ry };
}

/**
 * Updates the lightweight recent colors array with a user-used hex code,
 * storing at most `maxCount` (default 5) normalized #RRGGBB hex codes.
 */
export function updateRecentColors(
  current: string[],
  selectedHex: string,
  maxCount: number = 5
): string[] {
  const rgb = hexToRgb(selectedHex);
  if (!rgb) {
    return current.slice(0, maxCount);
  }
  const normalized = rgbToHex(rgb[0], rgb[1], rgb[2]);
  const next = [
    normalized,
    ...current.filter((item) => item.toUpperCase() !== normalized),
  ];
  return next.slice(0, maxCount);
}

export interface MutedFrostedStyle {
  /** Muted RGB channels in [0, 255] */
  mutedRgb: [number, number, number];
  /** Relative perceptual luminance in [0, 1] */
  luminance: number;
  /** True when the shade is dark enough to require white text */
  isDarkShade: boolean;
  /** Contrasting text color: '#FFFFFF' for darker shades, '#111827' for brighter shades */
  textColor: "#FFFFFF" | "#111827";
  /** Apple-style frosted glass muted background for the callout pill */
  calloutBackground: string;
  /** Frosted glass background for the tapped surface indicator disc */
  tapAreaBackground: string;
  /** Frosted glass background for the Recent Colors bubble */
  bubbleBackground: string;
  /** Start and end RGBA stops for the frosted glass connection line */
  lineGradientStart: string;
  lineGradientEnd: string;
}

// Shared Resource Caching: memoized frosted glass style tokens keyed by normalized hex color
const _frostedStyleCache = new Map<string, MutedFrostedStyle>();

/**
 * Computes a muted-tone frosted glass palette and high-contrast text color (#FFFFFF vs #111827)
 * purely from the selected hex color's RGB channels (no dark/light theme dependency).
 */
export function getMutedFrostedColorStyle(hexColor: string): MutedFrostedStyle {
  const cacheKey = hexColor.trim().toUpperCase();
  const cached = _frostedStyleCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const rgb = hexToRgb(hexColor) ?? [0.6, 0.5, 0.9];
  const [r, g, b] = rgb;

  // Relative perceptual luminance (sRGB luma)
  const luminance = clamp01(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const isDarkShade = luminance < 0.58;
  const textColor: "#FFFFFF" | "#111827" = isDarkShade ? "#FFFFFF" : "#111827";

  // Desaturate toward neutral luminance to achieve a refined muted tone
  const neutralTarget = isDarkShade
    ? Math.max(0.22, luminance * 0.88)
    : Math.min(0.88, luminance * 1.02);

  const saturationRetention = 0.62;
  const mr = Math.round(
    clamp01(
      r * saturationRetention + neutralTarget * (1 - saturationRetention)
    ) * 255
  );
  const mg = Math.round(
    clamp01(
      g * saturationRetention + neutralTarget * (1 - saturationRetention)
    ) * 255
  );
  const mb = Math.round(
    clamp01(
      b * saturationRetention + neutralTarget * (1 - saturationRetention)
    ) * 255
  );

  // Frosted highlight tint blended into the top-left of glass surfaces
  const sheenR = Math.round(mr * 0.65 + 255 * 0.35);
  const sheenG = Math.round(mg * 0.65 + 255 * 0.35);
  const sheenB = Math.round(mb * 0.65 + 255 * 0.35);

  const deepR = Math.round(mr * 0.82);
  const deepG = Math.round(mg * 0.82);
  const deepB = Math.round(mb * 0.82);

  const calloutBackground = `linear-gradient(135deg, rgba(${sheenR}, ${sheenG}, ${sheenB}, 0.68) 0%, rgba(${mr}, ${mg}, ${mb}, 0.56) 100%)`;

  const tapAreaBackground = `radial-gradient(circle at 32% 30%, rgba(${sheenR}, ${sheenG}, ${sheenB}, 0.72) 0%, rgba(${mr}, ${mg}, ${mb}, 0.52) 62%, rgba(${deepR}, ${deepG}, ${deepB}, 0.42) 100%)`;

  const bubbleBackground = `radial-gradient(circle at 30% 28%, rgba(${sheenR}, ${sheenG}, ${sheenB}, 0.78) 0%, rgba(${mr}, ${mg}, ${mb}, 0.64) 56%, rgba(${deepR}, ${deepG}, ${deepB}, 0.76) 100%)`;

  const lineGradientStart = `rgba(${sheenR}, ${sheenG}, ${sheenB}, 0.68)`;
  const lineGradientEnd = `rgba(${mr}, ${mg}, ${mb}, 0.62)`;

  const style: MutedFrostedStyle = {
    mutedRgb: [mr, mg, mb],
    luminance,
    isDarkShade,
    textColor,
    calloutBackground,
    tapAreaBackground,
    bubbleBackground,
    lineGradientStart,
    lineGradientEnd,
  };

  if (_frostedStyleCache.size >= 256) {
    _frostedStyleCache.clear();
  }
  _frostedStyleCache.set(cacheKey, style);

  return style;
}
