export const PIXEL_MASK_URL = "/pixel-mask.svg";
export const PIXEL_COLS = 24;
export const PIXEL_ROWS = 6;

// Doubled-density fine square grid (48x24) reserved for the Hero background reveal.
export const HERO_PIXEL_MASK_URL = "/pixel-mask-hero.svg";
export const HERO_PIXEL_MASK_RTL_URL = "/pixel-mask-hero-rtl.svg";
export const HERO_PIXEL_COLS = 48;
export const HERO_PIXEL_ROWS = 24;

// 20 discrete frames in both pixel-mask SVG sprites.
export const PIXEL_FRAME_COUNT = 20;
export const PIXEL_MAX_FRAME = PIXEL_FRAME_COUNT - 1;

export const PIXEL_DURATION_MS = 920;
export const PIXEL_DURATION_S = PIXEL_DURATION_MS / 1000;

// Weight between linear progress (instant response) and sine S-curve (calm settle).
const PIXEL_S_CURVE_WEIGHT = 0.68;

/**
 * Forward blended sine S-curve: t in [0, 1] -> progress in [0, 1].
 * Matches `pixelSCurveOffset` used for discrete WAAPI keyframes.
 */
export function pixelSCurve(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const sine = 0.5 - 0.5 * Math.cos(Math.PI * clamped);
  return (1 - PIXEL_S_CURVE_WEIGHT) * clamped + PIXEL_S_CURVE_WEIGHT * sine;
}

/**
 * Inverse-sine blended S-curve offset for discrete WAAPI `step-end` keyframes:
 * frame fraction u in [0, 1] -> keyframe offset in [0, 1].
 */
export function pixelSCurveOffset(u: number): number {
  const clamped = Math.max(0, Math.min(1, u));
  const invSine = Math.acos(1 - 2 * clamped) / Math.PI;
  return (1 - PIXEL_S_CURVE_WEIGHT) * clamped + PIXEL_S_CURVE_WEIGHT * invSine;
}

const maskPromises = new Map<string, Promise<void>>();
const decodedMasks = new Set<string>();

export function isPixelMaskDecoded(url: string = PIXEL_MASK_URL): boolean {
  return decodedMasks.has(url);
}

export function preloadPixelMask(url: string = PIXEL_MASK_URL): Promise<void> {
  if (decodedMasks.has(url) || typeof window === "undefined") {
    return Promise.resolve();
  }
  const existing = maskPromises.get(url);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (typeof img.decode === "function") {
        img
          .decode()
          .catch(() => {
            // Ignore decode rejections; onload already confirmed cache readiness.
          })
          .finally(() => {
            decodedMasks.add(url);
            resolve();
          });
      } else {
        decodedMasks.add(url);
        resolve();
      }
    };
    img.onerror = () => {
      maskPromises.delete(url);
      resolve();
    };
    img.src = url;
  });

  maskPromises.set(url, promise);
  return promise;
}
