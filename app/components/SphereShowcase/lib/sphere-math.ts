import type { CSSProperties } from "react";
import type {
  SphereFonts,
  SphereShowcaseConfig,
  SphereShowcaseProps,
  SphereSlideItem,
} from "./types";
import { RGB_SHIFT_SPHERE_AMOUNT, SPHERE_DEFAULT_CONFIG } from "./constants";

// --- PURE MATH & MERGE HELPERS ---
export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/**
 * Remaps normalized section scroll [0..1] to the 3D engine timeline [0..1]:
 * - [0.00..0.39] ("Innovations." -> "Thinking." -> "Creations." hold -> depth recede):
 *   seamless power curve (t^4.2) starts lifting the peeking headset crown immediately
 *   on scroll while keeping it low until all three words finish revealing, then sweeps
 *   up to cover [0..0.16] before the autoplay visor dive.
 * - [0.39..1.00]: visor dive -> 3D sphere -> statement reveal [0.16..1.00].
 */
export const INTRO_BLUR_START = 0.065;
export const INTRO_HEADSET_START = 0;
// Tune together with CUTSCENE_FORWARD_TRIGGER in SphereShowcase.tsx to adjust when the visor dive begins
export const INTRO_SCROLL_END = 0.39;
export const ENGINE_INTRO_END = 0.16;
const INTRO_HEADSET_POWER = 4.2;

export function mapScrollToEngineProgress(scrollProgress: number): number {
  const p = clamp01(scrollProgress);
  if (p <= INTRO_HEADSET_START) {
    return 0;
  }
  if (p <= INTRO_SCROLL_END) {
    const t =
      (p - INTRO_HEADSET_START) / (INTRO_SCROLL_END - INTRO_HEADSET_START);
    return Math.pow(t, INTRO_HEADSET_POWER) * ENGINE_INTRO_END;
  }
  return (
    ENGINE_INTRO_END +
    ((p - INTRO_SCROLL_END) / (1 - INTRO_SCROLL_END)) * (1 - ENGINE_INTRO_END)
  );
}

// Forward cutscene landing & active sphere panel click window (scroll [0.58..0.67])
export const CUTSCENE_FORWARD_TARGET = 0.58;
export const SPHERE_CLICK_SCROLL_START = CUTSCENE_FORWARD_TARGET;
export const SPHERE_CLICK_SCROLL_END = 0.67;
export const SPHERE_CLICK_ENGINE_START = mapScrollToEngineProgress(
  SPHERE_CLICK_SCROLL_START
);
export const SPHERE_CLICK_ENGINE_END = mapScrollToEngineProgress(
  SPHERE_CLICK_SCROLL_END
);

export function rangeProgress(
  progress: number,
  start: number,
  end: number
): number {
  if (end <= start) return progress >= end ? 1 : 0;
  return clamp01((progress - start) / (end - start));
}

export function lerpTuple3(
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

export function easeOutQuad(t: number): number {
  const inv = 1 - clamp01(t);
  return 1 - inv * inv;
}

export function easeInQuad(t: number): number {
  const c = clamp01(t);
  return c * c;
}

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function quadBezierTuple3(
  p0: readonly [number, number, number],
  p1: readonly [number, number, number],
  p2: readonly [number, number, number],
  t: number
): [number, number, number] {
  const u = clamp01(t);
  const inv = 1 - u;
  const a = inv * inv;
  const b = 2 * inv * u;
  const c = u * u;
  return [
    a * p0[0] + b * p1[0] + c * p2[0],
    a * p0[1] + b * p1[1] + c * p2[1],
    a * p0[2] + b * p1[2] + c * p2[2],
  ];
}

export function computeMouseParallaxAngle(normalizedCoord: number): number {
  const e = clamp01(normalizedCoord);
  const signed = e < 0.5 ? (e * 2) ** 2 - 1 : 1 - (1 - (e - 0.5) * 2) ** 2;
  return signed * 0.001;
}

export function computeRgbShiftAmount(
  progress: number,
  sphereAmount: number = RGB_SHIFT_SPHERE_AMOUNT
): number {
  if (progress < 0.24 || progress >= 0.78) return 0;
  const fadeIn = rangeProgress(progress, 0.24, 0.34);
  const fadeOut = 1 - rangeProgress(progress, 0.56, 0.78);
  return sphereAmount * Math.min(fadeIn, fadeOut);
}

export function computeFibonacciLattice(
  count: number,
  radius: number
): Float32Array {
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

export function computePanelVertexZ(
  x: number,
  y: number,
  curvatureFactor: number = 0.1
): number {
  return Math.sqrt(x * x + y * y) * curvatureFactor;
}

export function resolveSlideTextures(
  slides: SphereSlideItem[],
  slotCount: number
): SphereSlideItem[] {
  const source = slides.length > 0 ? slides : SPHERE_DEFAULT_CONFIG.slides;
  const result: SphereSlideItem[] = [];
  for (let i = 0; i < slotCount; i++) {
    result.push(source[i % source.length]);
  }
  return result;
}

export function mergeSphereConfig(
  props: Pick<
    SphereShowcaseProps,
    "config" | "slides" | "headsetModelUrl" | "hdrUrl"
  >
): SphereShowcaseConfig {
  const base = SPHERE_DEFAULT_CONFIG;
  const cfg = props.config;
  return {
    ...base,
    ...cfg,
    slides: props.slides ?? cfg?.slides ?? base.slides,
    headsetModelUrl:
      props.headsetModelUrl ?? cfg?.headsetModelUrl ?? base.headsetModelUrl,
    hdrUrl: props.hdrUrl ?? cfg?.hdrUrl ?? base.hdrUrl,
    copy: {
      ...base.copy,
      ...cfg?.copy,
    },
    palette: {
      ...base.palette,
      ...cfg?.palette,
    },
  };
}

export function buildSphereTrackClasses(
  fonts?: SphereFonts,
  className?: string
): string {
  return ["ss-immersion-track", fonts?.className ?? "", className ?? ""]
    .filter(Boolean)
    .join(" ");
}

export function buildSphereTrackStyle(
  config: SphereShowcaseConfig,
  fonts?: SphereFonts
): CSSProperties {
  return {
    height: config.trackHeight,
    "--ss-ink-dark": config.palette.inkDark,
    "--ss-accent-violet": config.palette.accentViolet,
    "--ss-muted-ink": config.palette.mutedInk,
    "--ss-dark-bg": config.palette.darkTop,
    "--ss-light-top": config.palette.lightTop,
    "--ss-light-bottom": config.palette.lightBottom,
    ...(fonts?.display ? { "--ss-font-display": fonts.display } : {}),
    ...(fonts?.editorial ? { "--ss-font-editorial": fonts.editorial } : {}),
    ...(fonts?.body ? { "--ss-font-body": fonts.body } : {}),
  } as CSSProperties;
}
// --- PURE MATH & MERGE HELPERS (END) ---
