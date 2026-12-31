import type { CSSProperties } from "react";
import {
  resolveSafeDimension,
  type SafeAreaInsets,
} from "@/registry/ui-controls";
import type {
  BlurDirection,
  BlurPlacement,
  BlurSmoothingCurve,
  ProgressiveBlurLayerSpec,
  ProgressiveBlurStop,
} from "../types";

export const defaultBlurIntensity = 22;
export const defaultReferenceBlur = 14; // 12–16px reference baseline
export const minBlurIntensity = 10;
export const maxBlurIntensity = 48;

export const defaultBlurFeather = 28;
export const minBlurFeather = 0;
export const maxBlurFeather = 100;

export const defaultBlurLayers = 7;
export const minBlurLayers = 2;
export const maxBlurLayers = 12;

export const defaultBlurSmoothing: BlurSmoothingCurve = "smoothstep";
export const defaultBlurEasing = "cubic-bezier(0.22, 1, 0.36, 1)";
export const defaultBlurTransitionMs = 240;

export const defaultHeaderHeight = 64;
export const referenceHeaderHeight = 59; // 393 x 59 baseline
export const defaultHeaderBlurOffset = 4;
export const minBlurOffset = 0;
export const maxBlurOffset = 8;

export const defaultEdgeOffset = -12;
export const defaultEdgeBlurSize = 36;
export const minEdgeBlurSize = 24;
export const maxEdgeBlurSize = 48;

/**
 * Default gradient stops: 100% opacity at the edge, ~50% at the middle stop, 0% at the far end.
 */
export const defaultGradientStops: ProgressiveBlurStop[] = [
  { offset: "0%", opacity: 1 },
  { offset: "50%", opacity: 0.5 },
  { offset: "100%", opacity: 0 },
];

export const defaultDimensions: Record<
  BlurPlacement,
  Record<BlurDirection, number>
> = {
  header: {
    top: defaultHeaderHeight,
    bottom: defaultHeaderHeight,
    left: defaultEdgeBlurSize,
    right: defaultEdgeBlurSize,
  },
  bottom: {
    top: defaultHeaderHeight,
    bottom: defaultHeaderHeight,
    left: defaultEdgeBlurSize,
    right: defaultEdgeBlurSize,
  },
  edge: {
    top: defaultEdgeBlurSize,
    bottom: defaultEdgeBlurSize,
    left: defaultEdgeBlurSize,
    right: defaultEdgeBlurSize,
  },
};

// Backwards-compatible constant aliases
export const DEFAULT_BLUR_INTENSITY = defaultBlurIntensity;
export const MIN_BLUR_INTENSITY = minBlurIntensity;
export const MAX_BLUR_INTENSITY = maxBlurIntensity;
export const DEFAULT_BLUR_FEATHER = defaultBlurFeather;
export const DEFAULT_BLUR_LAYERS = defaultBlurLayers;
export const MIN_BLUR_LAYERS = minBlurLayers;
export const MAX_BLUR_LAYERS = maxBlurLayers;
export const DEFAULT_BLUR_SMOOTHING = defaultBlurSmoothing;
export const DEFAULT_BLUR_EASING = defaultBlurEasing;
export const DEFAULT_BLUR_TRANSITION_MS = defaultBlurTransitionMs;
export const DEFAULT_HEADER_HEIGHT = defaultHeaderHeight;
export const DEFAULT_HEADER_BLUR_OFFSET = defaultHeaderBlurOffset;
export const MIN_BLUR_OFFSET = minBlurOffset;
export const MAX_BLUR_OFFSET = maxBlurOffset;
export const DEFAULT_EDGE_OFFSET = defaultEdgeOffset;
export const DEFAULT_EDGE_BLUR_SIZE = defaultEdgeBlurSize;
export const MIN_EDGE_BLUR_SIZE = minEdgeBlurSize;
export const MAX_EDGE_BLUR_SIZE = maxEdgeBlurSize;
export const DEFAULT_DIMENSIONS = defaultDimensions;

const gradientDirectionMap: Record<BlurDirection, string> = {
  top: "to top",
  bottom: "to bottom",
  left: "to left",
  right: "to right",
};

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function roundToThree(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function clampLayerCount(layers: number = defaultBlurLayers): number {
  if (!Number.isFinite(layers)) {
    return defaultBlurLayers;
  }
  return Math.min(maxBlurLayers, Math.max(minBlurLayers, Math.round(layers)));
}

export function clampIntensity(
  intensity: number = defaultBlurIntensity
): number {
  if (!Number.isFinite(intensity) || intensity <= 0) {
    return 0;
  }
  return roundToTwo(Math.min(120, Math.max(0, intensity)));
}

export function clampBlurFeather(feather: number = defaultBlurFeather): number {
  if (!Number.isFinite(feather)) {
    return defaultBlurFeather;
  }
  return roundToTwo(
    Math.min(maxBlurFeather, Math.max(minBlurFeather, feather))
  );
}

export function clampBlurOffset(
  offset: number = defaultHeaderBlurOffset
): number {
  if (!Number.isFinite(offset)) {
    return defaultHeaderBlurOffset;
  }
  return roundToTwo(Math.min(maxBlurOffset, Math.max(minBlurOffset, offset)));
}

export function clampEdgeBlurSize(size: number = defaultEdgeBlurSize): number {
  if (!Number.isFinite(size)) {
    return defaultEdgeBlurSize;
  }
  return roundToTwo(Math.min(maxEdgeBlurSize, Math.max(minEdgeBlurSize, size)));
}

export function isVerticalDirection(direction: BlurDirection): boolean {
  return direction === "top" || direction === "bottom";
}

export function getCssGradientDirection(direction: BlurDirection): string {
  return gradientDirectionMap[direction];
}

/**
 * Quintic C2-continuous smoothstep (zero 1st and 2nd derivatives at 0 and 1).
 * Eliminates Mach-band creases where a blur mask starts or ends.
 */
export function evaluateQuinticSmoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * Evaluates a normalized progress value `t` in [0, 1] using the selected
 * progressive blur smoothing / easing curve (`linear` vs non-linear curves).
 * Default is `'smoothstep'` for the cleanest optical transition.
 */
export function evaluateSmoothingCurve(
  t: number,
  smoothing: BlurSmoothingCurve = defaultBlurSmoothing
): number {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));

  switch (smoothing) {
    case "linear":
      return roundToTwo(clamped);
    case "smoothstep":
      return roundToTwo(clamped * clamped * (3 - 2 * clamped));
    case "ease-in":
      return roundToTwo(clamped * clamped);
    case "ease-out":
      return roundToTwo(1 - Math.pow(1 - clamped, 2));
    case "ease-in-out":
      return roundToTwo(
        clamped < 0.5
          ? 2 * clamped * clamped
          : 1 - Math.pow(-2 * clamped + 2, 2) / 2
      );
    case "exponential":
    default:
      if (clamped <= 0) return 0;
      if (clamped >= 1) return 1;
      return roundToTwo((Math.pow(2, 4 * clamped) - 1) / 15);
  }
}

/**
 * Builds a C2-continuous overlapping slice mask gradient for layer `k` (1..count)
 * following the stepped overlapping backdrop-filter slice architecture:
 * - Starts at `rgba(0, 0, 0, 0) 0%` with zero 1st and 2nd derivative (`evaluateQuinticSmoothstep`).
 * - Provides a generous inner entry cushion (`entryCushion`) so the inner edge near content
 *   feathers out smoothly to 0% without extending strong blur across the full container span.
 * - Only the outermost layer (`k === count`, or top 2 slices when `count >= 5`) holds up to `100%`
 *   at the device edge, while inner slices smoothly cross-fade out (`1 -> 0`).
 */
export function buildCreaseFreeLayerMask(
  gradientDir: string,
  layerOneBasedIndex: number,
  totalLayers: number,
  feather: number = defaultBlurFeather,
  smoothing: BlurSmoothingCurve = defaultBlurSmoothing
): string {
  const clampedFeather = clampBlurFeather(feather);
  const count = Math.max(1, totalLayers);
  const k = Math.max(1, Math.min(count, layerOneBasedIndex));

  // Entry cushion from feather at the innermost content edge so blur tapers cleanly before the boundary
  const entryCushion = roundToTwo((clampedFeather / 100) * 18);
  const usableSpan = 100 - entryCushion;

  // Slice step width: divide usable span into (count + 1) overlapping intervals
  const slices = count + 1;
  const stepSize = usableSpan / slices;

  const fadeInStart =
    k === 1 ? entryCushion : roundToTwo(entryCushion + (k - 1) * stepSize);
  const plateauStart = roundToTwo(entryCushion + k * stepSize);
  const plateauEnd = roundToTwo(
    Math.min(100, entryCushion + (k + 1.35) * stepSize)
  );
  const fadeOutEnd = roundToTwo(
    Math.min(100, entryCushion + (k + 2.4) * stepSize)
  );

  // Only the outermost slice (or top 2 slices when count >= 5) holds to 100% so inner half stays soft
  const isTopmostSlices = count <= 4 ? k === count : k >= count - 1;
  const peakAlpha = k === count ? 1 : roundToThree(0.62 + 0.38 * (k / count));

  // Helper to sample C2 quintic transition between p0 and p1
  const sampleRamp = (
    p0: number,
    p1: number,
    alpha0: number,
    alpha1: number,
    frac: number
  ): string => {
    const pos = roundToTwo(p0 + (p1 - p0) * frac);
    const q = evaluateQuinticSmoothstep(frac);
    const curved =
      smoothing === "linear"
        ? q
        : roundToThree(
            q * 0.78 + evaluateSmoothingCurve(frac, smoothing) * 0.22
          );
    const a = roundToThree(alpha0 + (alpha1 - alpha0) * curved);
    return `rgba(0, 0, 0, ${Math.min(1, Math.max(0, a))}) ${pos}%`;
  };

  const stops: string[] = [
    `linear-gradient(${gradientDir}`,
    "rgba(0, 0, 0, 0) 0%",
  ];

  if (fadeInStart > 0) {
    stops.push(`rgba(0, 0, 0, 0) ${fadeInStart}%`);
  } else if (entryCushion > 0) {
    stops.push(`rgba(0, 0, 0, 0) ${entryCushion}%`);
  }

  const actualInStart = fadeInStart > 0 ? fadeInStart : entryCushion;

  // Smooth C2 quintic fade-in ramp (actualInStart -> plateauStart)
  stops.push(sampleRamp(actualInStart, plateauStart, 0, peakAlpha, 0.25));
  stops.push(sampleRamp(actualInStart, plateauStart, 0, peakAlpha, 0.5));
  stops.push(sampleRamp(actualInStart, plateauStart, 0, peakAlpha, 0.75));
  stops.push(`rgba(0, 0, 0, ${peakAlpha}) ${plateauStart}%`);

  if (isTopmostSlices || fadeOutEnd >= 99.9) {
    // Outer layers hold smoothly all the way to 100% edge
    if (plateauEnd < 100) {
      stops.push(`rgba(0, 0, 0, ${peakAlpha}) ${plateauEnd}%`);
    }
    stops.push(`rgba(0, 0, 0, ${peakAlpha}) 100%)`);
  } else {
    // Inner layers hold across [plateauStart, plateauEnd] then smoothly cross-fade out [plateauEnd, fadeOutEnd]
    stops.push(`rgba(0, 0, 0, ${peakAlpha}) ${plateauEnd}%`);
    stops.push(sampleRamp(plateauEnd, fadeOutEnd, peakAlpha, 0, 0.35));
    stops.push(sampleRamp(plateauEnd, fadeOutEnd, peakAlpha, 0, 0.7));
    stops.push(`rgba(0, 0, 0, 0) ${fadeOutEnd}%`);
    if (fadeOutEnd < 100) {
      stops.push("rgba(0, 0, 0, 0) 100%)");
    } else {
      stops[stops.length - 1] = "rgba(0, 0, 0, 0) 100%)";
    }
  }

  return stops.join(", ");
}

export interface BuildBlurLayersOptions {
  smoothing?: BlurSmoothingCurve;
  feather?: number;
  blurEasing?: string;
  blurTransitionDurationMs?: number;
  pointerEvents?: CSSProperties["pointerEvents"];
  /** Minimum opacity threshold below which a sub-pixel layer is culled on low-end devices (@default 0.08) */
  minOpacityThreshold?: number;
  /** Optional custom gradient stops (100% at the edge, ~50% at middle stop, 0% at far end) */
  stops?: Array<ProgressiveBlurStop | string>;
  /** Optional boost factor (>1) concentrating stronger blur in the starting/outer 50% of the region vs the inner 50% */
  outerHalfBlurBoost?: number;
}

export interface EdgeZoneBlurProfile {
  /** Total span in px (e.g. 100px for a safe-area header) */
  totalSpanPx: number;
  /** Starting/outer 50% span in px (e.g. top 50px of a 100px header) */
  outerHalfSpanPx: number;
  /** Inner 50% span in px (e.g. bottom 50px of a 100px header) */
  innerHalfSpanPx: number;
  /** True when anchored to a real device edge ('header' | 'bottom') vs an in-screen container ('edge') */
  isRealDeviceEdge: boolean;
  /** Concentrated blur intensity in px across the starting/outer 50% of the region */
  outerHalfBlurPx: number;
  /** Softer blur intensity in px across the inner 50% of the region toward content */
  innerHalfBlurPx: number;
}

/**
 * Computes the outer-50% vs inner-50% blur profile and real-device edge vs in-screen edge boost:
 * - For a ~100px safe-area header (or any edge span), the starting/outer 50% (0–50px from the edge)
 *   carries noticeably stronger blur (`outerHalfBlurPx`) than the inner 50% (`innerHalfBlurPx`, 50–100px).
 * - Real device starting edges (`placement === 'header' || placement === 'bottom'`) receive `deviceEdgeBlurBoost`
 *   so they have stronger blur than in-screen container edges (`placement === 'edge'`).
 */
export function resolveEdgeZoneBlurProfile(options: {
  placement?: BlurPlacement;
  baseBlurIntensity: number;
  totalSpanPx?: number;
  deviceEdgeBlurBoost?: number;
  outerHalfBlurBoost?: number;
}): EdgeZoneBlurProfile {
  const {
    placement = "edge",
    baseBlurIntensity,
    totalSpanPx = 100,
    deviceEdgeBlurBoost = 1.3,
    outerHalfBlurBoost = 1.35,
  } = options;

  const safeSpan = Math.max(
    0,
    Number.isFinite(totalSpanPx) ? totalSpanPx : 100
  );
  const halfSpan = roundToTwo(safeSpan * 0.5);
  const isRealDeviceEdge = placement === "header" || placement === "bottom";
  const safeBase = clampIntensity(baseBlurIntensity);

  const edgeMultiplier = isRealDeviceEdge
    ? Math.max(
        1,
        Number.isFinite(deviceEdgeBlurBoost) ? deviceEdgeBlurBoost : 1.3
      )
    : 1;
  const outerBoost = Math.max(
    1,
    Number.isFinite(outerHalfBlurBoost) ? outerHalfBlurBoost : 1.35
  );

  const outerHalfBlurPx = clampIntensity(
    safeBase * edgeMultiplier * outerBoost
  );
  const innerHalfBlurPx = clampIntensity(safeBase * edgeMultiplier * 0.55);

  return {
    totalSpanPx: safeSpan,
    outerHalfSpanPx: halfSpan,
    innerHalfSpanPx: roundToTwo(safeSpan - halfSpan),
    isRealDeviceEdge,
    outerHalfBlurPx,
    innerHalfBlurPx,
  };
}

/**
 * Builds an outer-50% weighted black linear-gradient mask so the starting 0%–50% of the region
 * (e.g. top 50px of a 100px safe-area header) maintains high blur density while the inner 50%–100%
 * tapers smoothly to 0%.
 */
export function buildOuterWeightedMaskGradient(
  direction: BlurDirection
): string {
  const outerWeightedStops: ProgressiveBlurStop[] = [
    { offset: "0%", opacity: 1 },
    { offset: "25%", opacity: 0.88 },
    { offset: "50%", opacity: 0.68 },
    { offset: "78%", opacity: 0.22 },
    { offset: "100%", opacity: 0 },
  ];
  return buildStopsMaskGradient(direction, outerWeightedStops);
}

/**
 * Formats an array of `ProgressiveBlurStop` or CSS stop strings into a valid black `linear-gradient(...)` mask.
 * When stops are specified with `1` at `0%` (edge) and `0` at `100%` (content), this maps the gradient axis
 * from the edge inward (`to bottom` for `top`, `to top` for `bottom`, `to right` for `left`, `to left` for `right`).
 */
export function buildStopsMaskGradient(
  direction: BlurDirection,
  stops: Array<ProgressiveBlurStop | string> = defaultGradientStops
): string {
  const safeStops = stops.length > 0 ? stops : defaultGradientStops;

  // Determine if stops start high at the edge (opacity[0] >= opacity[last]) or start at 0 from inner content
  const firstItem = safeStops[0];
  const lastItem = safeStops[safeStops.length - 1];
  const firstAlpha =
    typeof firstItem === "object" && firstItem !== null ? firstItem.opacity : 1;
  const lastAlpha =
    typeof lastItem === "object" && lastItem !== null ? lastItem.opacity : 0;

  const isEdgeToContent = firstAlpha >= lastAlpha;
  const edgeToContentDirMap: Record<BlurDirection, string> = {
    top: "to bottom",
    bottom: "to top",
    left: "to right",
    right: "to left",
  };
  const gradDir = isEdgeToContent
    ? edgeToContentDirMap[direction]
    : getCssGradientDirection(direction);

  const formattedStops = safeStops.map((stop) => {
    if (typeof stop === "string") {
      return stop.trim();
    }
    const alpha = roundToThree(
      Math.max(0, Math.min(1, Number.isFinite(stop.opacity) ? stop.opacity : 0))
    );
    const pos =
      typeof stop.offset === "number"
        ? `${roundToTwo(Math.max(0, Math.min(100, stop.offset)))}%`
        : stop.offset;
    return `rgba(0, 0, 0, ${alpha}) ${pos}`;
  });

  return `linear-gradient(${gradDir}, ${formattedStops.join(", ")})`;
}

/**
 * Computes the dynamic layer-specific opacity threshold for layer `k` (1..count)
 * based on normalized intensity, layer progression, and smoothing curve.
 * Helps low-end devices avoid overdraw on sub-pixel inner layers during scrolling.
 */
export function resolveLayerOpacityThreshold(
  layerOneBasedIndex: number,
  totalLayers: number,
  intensity: number = defaultBlurIntensity,
  smoothing: BlurSmoothingCurve = defaultBlurSmoothing
): number {
  const safeCount = Math.max(1, totalLayers);
  const k = Math.max(1, Math.min(safeCount, layerOneBasedIndex));
  const stepRatio = k / safeCount;
  const curved = evaluateSmoothingCurve(stepRatio, smoothing);
  const intensityScale = Math.min(
    1,
    Math.max(0.35, clampIntensity(intensity) / defaultBlurIntensity)
  );
  // Smoothly scales from ~0.42 on the innermost sub-pixel feather slice up to 1.0 on the outer slice
  return roundToThree(
    Math.min(1, Math.max(0.15, (0.38 + 0.62 * curved) * intensityScale))
  );
}

/**
 * Generates overlapping progressive blur layers (`inset: 0`) with configurable `smoothing` curve
 * ('smoothstep', 'exponential', 'linear', 'ease-in', 'ease-out', 'ease-in-out') or explicit `stops`.
 * - Every layer uses `inset: 0` (`top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%'`)
 *   with `backgroundColor: 'transparent'` (no fill, no tint, no saturate/brightness, no blend modes).
 * - When `outerHalfBlurBoost` (> 1) is supplied, layers in the starting/outer 50% zone (`'outer-50'`)
 *   carry boosted blur intensity and an outer-weighted mask so the starting 50% of a 100px header or edge
 *   has noticeably more blur than the inner 50%.
 */
export function buildProgressiveBlurLayers(
  direction: BlurDirection,
  intensity: number = defaultBlurIntensity,
  layers: number = defaultBlurLayers,
  options: BuildBlurLayersOptions = {}
): ProgressiveBlurLayerSpec[] {
  const safeIntensity = clampIntensity(intensity);
  if (safeIntensity <= 0) {
    return [];
  }

  const {
    smoothing = defaultBlurSmoothing,
    feather = defaultBlurFeather,
    blurEasing = defaultBlurEasing,
    blurTransitionDurationMs = defaultBlurTransitionMs,
    pointerEvents = "none",
    minOpacityThreshold = 0.08,
    stops,
    outerHalfBlurBoost,
  } = options;

  const count = Math.max(
    1,
    Math.min(
      maxBlurLayers,
      Math.round(Number.isFinite(layers) ? layers : defaultBlurLayers)
    )
  );
  const gradientDir = getCssGradientDirection(direction);
  const vertical = isVerticalDirection(direction);
  const specs: ProgressiveBlurLayerSpec[] = [];
  const innerLayerCutoff = Math.max(1, Math.floor(count / 2));
  const hasOuterBoost =
    outerHalfBlurBoost !== undefined &&
    Number.isFinite(outerHalfBlurBoost) &&
    outerHalfBlurBoost > 1;

  for (let i = 0; i < count; i += 1) {
    const k = i + 1;
    const normalizedStep = k / count;
    const zone: "inner-50" | "outer-50" =
      count > 1 && k <= innerLayerCutoff ? "inner-50" : "outer-50";

    const rawFactor =
      count === 1
        ? 1
        : smoothing === "exponential" ||
            (smoothing === "smoothstep" && count >= 6)
          ? Math.pow(2, k - count)
          : evaluateSmoothingCurve(normalizedStep, smoothing);

    const zoneMultiplier =
      hasOuterBoost && count > 1
        ? zone === "outer-50"
          ? outerHalfBlurBoost
          : 0.72
        : 1;

    const curveFactor = roundToTwo(rawFactor);
    const blurRadiusPx = roundToTwo(
      Math.max(0.5, safeIntensity * rawFactor * zoneMultiplier)
    );

    const opacityThreshold =
      count === 1
        ? 1
        : resolveLayerOpacityThreshold(k, count, safeIntensity, smoothing);

    if (opacityThreshold < minOpacityThreshold) {
      continue;
    }

    const maskGradient =
      stops && stops.length > 0 && (count === 1 || k === count)
        ? buildStopsMaskGradient(direction, stops)
        : hasOuterBoost && k === count
          ? buildOuterWeightedMaskGradient(direction)
          : buildCreaseFreeLayerMask(gradientDir, k, count, feather, smoothing);

    const blurFilter = `blur(${blurRadiusPx}px)`;

    const style: CSSProperties = {
      position: "absolute",
      inset: 0,
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      width: "100%",
      height: "100%",
      zIndex: k,
      opacity: opacityThreshold,
      pointerEvents,
      userSelect: "none",
      backdropFilter: blurFilter,
      WebkitBackdropFilter: blurFilter,
      maskImage: maskGradient,
      WebkitMaskImage: maskGradient,
      backgroundColor: "transparent",
      boxShadow: "none",
      filter: "none",
      backfaceVisibility: "hidden",
      WebkitBackfaceVisibility: "hidden",
      transitionProperty: vertical ? "opacity, height" : "opacity, width",
      transitionDuration: `${Math.max(0, blurTransitionDurationMs)}ms`,
      transitionTimingFunction: blurEasing,
    };

    specs.push({
      index: i,
      curveFactor,
      blurRadiusPx,
      zone,
      opacityThreshold,
      maskGradient,
      style,
    });
  }

  return specs;
}

/**
 * Generates an inline SVG data URI containing a high-frequency monochromatic `feTurbulence`
 * fractalNoise texture (`feColorMatrix type="saturate" values="0"`) for zero-tint dithering.
 * Breaks up 8-bit color/alpha quantization bands in backdrop-filter gradients across both
 * light and dark themes without adding any color cast.
 */
export function buildSubtleNoiseSvgDataUri(
  baseFrequency: number = 0.85,
  numOctaves: number = 3
): string {
  const safeFreq = Number.isFinite(baseFrequency)
    ? Math.max(0.2, Math.min(2.5, roundToTwo(baseFrequency)))
    : 0.85;
  const safeOctaves = Number.isFinite(numOctaves)
    ? Math.max(1, Math.min(5, Math.round(numOctaves)))
    : 3;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><filter id="pb-dither" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${safeFreq}" numOctaves="${safeOctaves}" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="128" height="128" filter="url(#pb-dither)"/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

/**
 * Builds the inline style for the tiny inline SVG monochromatic noise texture (opacity ~0.03–0.05)
 * to reduce color banding without tinting or shifting background colors.
 * - Uses `mixBlendMode: 'normal'` (no multiply, darken, or other blend modes).
 * - Relies on the single outer container's `will-change: transform` and `transform: translateZ(0)` promotion.
 */
export function buildDitherNoiseLayerStyle(options: {
  direction: BlurDirection;
  feather?: number;
  smoothing?: BlurSmoothingCurve;
  opacity?: number;
  baseFrequency?: number;
  numOctaves?: number;
  zIndex?: number;
  pointerEvents?: CSSProperties["pointerEvents"];
  filterId?: string;
  stops?: Array<ProgressiveBlurStop | string>;
}): CSSProperties {
  const {
    direction,
    feather = defaultBlurFeather,
    smoothing = defaultBlurSmoothing,
    opacity = 0.035,
    baseFrequency = 0.85,
    numOctaves = 3,
    zIndex = 20,
    pointerEvents = "none",
    filterId,
    stops,
  } = options;

  const safeOpacity = Number.isFinite(opacity)
    ? roundToThree(Math.max(0, Math.min(0.08, opacity)))
    : 0.035;
  const gradientDir = getCssGradientDirection(direction);
  const maskGradient =
    stops && stops.length > 0
      ? buildStopsMaskGradient(direction, stops)
      : buildCreaseFreeLayerMask(gradientDir, 1, 1, feather, smoothing);

  return {
    position: "absolute",
    inset: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
    zIndex,
    pointerEvents,
    userSelect: "none",
    backgroundColor: "transparent",
    backgroundImage: buildSubtleNoiseSvgDataUri(baseFrequency, numOctaves),
    backgroundRepeat: "repeat",
    backgroundSize: "128px 128px",
    filter: filterId ? `url(#${filterId})` : undefined,
    opacity: safeOpacity,
    mixBlendMode: "normal",
    maskImage: maskGradient,
    WebkitMaskImage: maskGradient,
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
  };
}

/**
 * Builds the dark-mode-only glass background stabilization layer style (`buildDarkGlassScrimLayerStyle`).
 * - Reuses the existing dark theme token (`var(--pb-glass-bg, #171615)`) and C2-continuous quintic mask.
 * - Eliminates dark-mode 8-bit color bleeding and banding where dark cards (`#22211f`) and subtle borders
 *   (`border-white/[0.07]`) blur into the `#171615` dark viewport, while leaving light mode 100% untouched.
 */
export function buildDarkGlassScrimLayerStyle(options: {
  direction: BlurDirection;
  feather?: number;
  smoothing?: BlurSmoothingCurve;
  glassScrimColor?: string;
  peakOpacity?: number;
  zIndex?: number;
  pointerEvents?: CSSProperties["pointerEvents"];
}): CSSProperties {
  const {
    direction,
    feather = defaultBlurFeather,
    smoothing = defaultBlurSmoothing,
    glassScrimColor = "var(--pb-glass-bg, #171615)",
    peakOpacity = 0.58,
    zIndex = 19,
    pointerEvents = "none",
  } = options;

  const safePeak = Number.isFinite(peakOpacity)
    ? roundToThree(Math.max(0, Math.min(0.92, peakOpacity)))
    : 0.58;
  const gradientDir = getCssGradientDirection(direction);
  const maskGradient = buildCreaseFreeLayerMask(
    gradientDir,
    1,
    1,
    feather,
    smoothing
  );

  return {
    position: "absolute",
    inset: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
    zIndex,
    pointerEvents,
    userSelect: "none",
    backgroundColor: glassScrimColor,
    opacity: safePeak,
    maskImage: maskGradient,
    WebkitMaskImage: maskGradient,
    boxShadow: "none",
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
  };
}

/**
 * Detects device hardware tier and adapts layer count on lower-end devices
 * when `adaptForLowEndDevices` is enabled.
 */
export function resolveAdaptiveLayerCount(
  requestedLayers: number = defaultBlurLayers,
  adaptForLowEndDevices: boolean = false,
  hardwareEnv?: { hardwareConcurrency?: number; deviceMemory?: number }
): number {
  const clamped = clampLayerCount(requestedLayers);
  if (!adaptForLowEndDevices) {
    return clamped;
  }

  const cores =
    hardwareEnv?.hardwareConcurrency ??
    (typeof navigator !== "undefined"
      ? navigator.hardwareConcurrency
      : undefined);
  const memory =
    hardwareEnv?.deviceMemory ??
    (typeof navigator !== "undefined"
      ? (navigator as unknown as { deviceMemory?: number }).deviceMemory
      : undefined);

  if (
    (cores !== undefined && cores <= 2) ||
    (memory !== undefined && memory <= 2)
  ) {
    return clampLayerCount(Math.min(clamped, 4));
  }
  if (
    (cores !== undefined && cores <= 4) ||
    (memory !== undefined && memory <= 4)
  ) {
    return clampLayerCount(Math.min(clamped, 5));
  }
  return clamped;
}

/**
 * Computes the adaptive progressive blur span (in pixels) from a dependent header or
 * toolbar container div's measured dimension (e.g. `96px`) plus `blurOffset`
 * (configurable `0` to `8` px, default `4px` -> `100px`) and optional safe-area inset.
 */
export function resolveHeaderAdaptiveBlurSize(
  measuredHeaderSize: number,
  blurOffset: number = defaultHeaderBlurOffset,
  safeInset: number = 0
): number {
  const safeBase = Math.max(
    0,
    Number.isFinite(measuredHeaderSize) ? measuredHeaderSize : 0
  );
  const safeExtra = clampBlurOffset(blurOffset);
  const safeArea = Math.max(0, Number.isFinite(safeInset) ? safeInset : 0);
  return Math.max(0, roundToTwo(safeBase + safeExtra + safeArea));
}

export interface ResolveContainerStyleOptions {
  direction: BlurDirection;
  placement: BlurPlacement;
  size?: number | string;
  transitionSize?: number | string;
  width?: number | string;
  height?: number | string;
  targetSize?: number;
  blurOffset?: number;
  edgeOffset?: number;
  pointerEvents?: CSSProperties["pointerEvents"];
  blurEasing?: string;
  blurTransitionDurationMs?: number;
  safeArea?: boolean;
  insets: SafeAreaInsets;
  position?: "absolute" | "fixed" | "sticky";
  zIndex?: number;
  isMounted?: boolean;
  style?: CSSProperties;
}

/**
 * Computes the positioning and sizing styles for the ProgressiveBlur root container.
 * Enforces `pointerEvents: 'none'`, `willChange: 'transform'`, and `backfaceVisibility: 'hidden'`
 * across all four directions (`top`, `bottom`, `left`, `right`) to optimize GPU layer promotion
 * and prevent flickering during scroll-triggered re-renders.
 */
export function resolveProgressiveBlurContainerStyle({
  direction,
  placement,
  size,
  transitionSize,
  width,
  height,
  targetSize,
  blurOffset,
  edgeOffset,
  pointerEvents = "none",
  blurEasing = defaultBlurEasing,
  blurTransitionDurationMs = defaultBlurTransitionMs,
  safeArea,
  insets,
  position = "absolute",
  zIndex = 20,
  isMounted = true,
  style,
}: ResolveContainerStyleOptions): CSSProperties {
  const shouldUseSafeArea =
    safeArea !== undefined
      ? safeArea
      : placement === "header" || placement === "bottom";

  const defaultSpan = defaultDimensions[placement][direction];
  const vertical = isVerticalDirection(direction);

  const explicitPrimary = vertical
    ? (height ?? transitionSize ?? size)
    : (width ?? transitionSize ?? size);

  const effectiveOffset =
    blurOffset !== undefined
      ? clampBlurOffset(blurOffset)
      : targetSize !== undefined && targetSize > 0
        ? defaultHeaderBlurOffset
        : placement === "header"
          ? defaultHeaderBlurOffset
          : 0;

  let rawPrimarySpan: number | string;
  if (explicitPrimary !== undefined) {
    rawPrimarySpan =
      typeof explicitPrimary === "number"
        ? Math.max(
            0,
            explicitPrimary + (blurOffset !== undefined ? effectiveOffset : 0)
          )
        : blurOffset !== undefined && effectiveOffset !== 0
          ? `calc(${explicitPrimary} + ${effectiveOffset}px)`
          : explicitPrimary;
  } else if (targetSize !== undefined && targetSize > 0) {
    rawPrimarySpan = resolveHeaderAdaptiveBlurSize(
      targetSize,
      effectiveOffset,
      0
    );
  } else {
    rawPrimarySpan = Math.max(0, defaultSpan + effectiveOffset);
  }

  const activeInset = shouldUseSafeArea ? (insets[direction] ?? 0) : 0;
  const resolvedPrimarySpan = shouldUseSafeArea
    ? resolveSafeDimension(
        rawPrimarySpan,
        activeInset,
        safeArea === true ? direction : undefined
      )
    : typeof rawPrimarySpan === "number"
      ? `${Math.max(0, rawPrimarySpan)}px`
      : rawPrimarySpan;

  const resolvedCrossSpan = vertical
    ? width !== undefined
      ? typeof width === "number"
        ? `${Math.max(0, width)}px`
        : width
      : "100%"
    : height !== undefined
      ? typeof height === "number"
        ? `${Math.max(0, height)}px`
        : height
      : "100%";

  const resolvedEdgeOffset =
    edgeOffset !== undefined && Number.isFinite(edgeOffset) ? edgeOffset : 0;

  const edgeAnchors: CSSProperties =
    direction === "top"
      ? { top: resolvedEdgeOffset, left: 0, right: 0 }
      : direction === "bottom"
        ? { bottom: resolvedEdgeOffset, left: 0, right: 0 }
        : direction === "left"
          ? { top: 0, bottom: 0, left: resolvedEdgeOffset }
          : { top: 0, bottom: 0, right: resolvedEdgeOffset };

  return {
    position,
    ...edgeAnchors,
    width: vertical ? resolvedCrossSpan : resolvedPrimarySpan,
    height: vertical ? resolvedPrimarySpan : resolvedCrossSpan,
    pointerEvents,
    userSelect: "none",
    backgroundColor: "transparent",
    boxShadow: "none",
    border: "none",
    outline: "none",
    opacity: isMounted ? 1 : 0,
    willChange: "transform",
    transform: "translateZ(0)",
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
    transitionProperty: "height, width, top, bottom, left, right",
    transitionDuration: `${Math.max(0, blurTransitionDurationMs)}ms`,
    transitionTimingFunction: blurEasing,
    zIndex,
    ...style,
  };
}
