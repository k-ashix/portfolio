/**
 * Liquid text — pure math and tuning tokens.
 *
 * Every number and curve here is taken from the reference engine itself,
 * then tuned once, in public, for a
 * calmer reveal: the reference's own values are kept where they express the
 * idea (the alpha matrix, the asymmetric tint) and adjusted where they were
 * tuned for a single huge headline and read as "flashy" on real page copy.
 *
 *   progress 0 -> blur = max, fully accented
 *   progress 1 -> blur = 0,   currentColor, no filter at all
 *
 * Blur and colour move on *different* curves on purpose: the accent is
 * already fully saturated when the blur has only dropped by a fifth, then
 * keeps dissolving. That asymmetry is what reads as "the text is bleeding"
 * rather than "a fade".
 *
 * Blur is eased with an S-curve, not a plain power. A front-loaded curve
 * (`(1 - p) ^ 1.6`) does most of its work in the first third of the window and
 * then crawls, which is exactly what makes a scroll reveal feel like a snap
 * followed by nothing. Smoothstep starts gently, moves fastest in the middle
 * and settles gently, like a focus pull, so both ends of the range are calm.
 *
 * One unit of blur is one SVG `stdDeviation` pixel. The CSS-blur fallback
 * scales that unit down (`cssPxPerUnit`) because CSS `blur()` is not the
 * same measure as a standard deviation.
 *
 * This module is framework-free and side-effect-free, which is why it is
 * the one place the tests aim at.
 */

/** Scroll window, expressed as the element's edge position / viewport height. */
export interface LiquidRange {
  /** Progress 0 when the leading edge sits at `start * viewportHeight`. */
  start: number;
  /** Progress 1 when the trailing edge sits at `end * viewportHeight`. */
  end: number;
}

export const LIQUID = {
  /**
   * Hard ceiling on the blur unit. Kept below the reference's 40: past ~30 a
   * display glyph stops reading as a soft word and starts reading as a smear,
   * which is the difference between "out of focus" and "broken".
   */
  maxBlur: 32,
  /**
   * Floor, so tiny type still gets a usable amount of blur. Lower than the
   * reference's 2 because 2 stdDeviation on an 11px caption is already an
   * illegible blob rather than a soft edge.
   */
  minBlur: 1.2,
  /** Blur unit per px of font size, for a single block (h1/h2/word). */
  headEm: 0.16,
  /** Same, for a paragraph whose words cascade individually. */
  cascadeEm: 0.14,
  /**
   * How much of the accent is diluted at full blur: 0.35 means a word at the
   * far end of a cascade sits at 65% of its own opacity. Out-of-focus type
   * loses contrast before it loses shape, and that falloff is what gives the
   * reveal depth instead of a solid coloured band. Applies only where a
   * colour is written (a `neutral` tone stays flat on purpose).
   */
  dim: 0.5,
  /**
   * The fraction of the blur range the accent survives, i.e. the accent is at
   * full strength until the blur has fallen by this much and then dissolves
   * over the rest of the range. 0.45 releases the colour early and fades it
   * slowly, which reads as calm; the reference's 0.2 holds it almost to the
   * sharp end and then drops it, which reads as a flash.
   */
  tintSpan: 0.45,
  /** Bounds for a caller-supplied `tintSpan`: never all-blur, never forever. */
  tintSpanMin: 0.02,
  tintSpanMax: 1,
  /** Smallest change in blur units worth a DOM write. */
  step: 0.25,
  /**
   * Fraction of the scroll range each cascade word occupies. Higher means a
   * narrower moving front: fewer words are mid-transition on any one frame,
   * so the paragraph reads as a wave instead of a shimmer.
   */
  stagger: 0.3,
  /**
   * How far outside the viewport, as a viewport fraction, an instance is still
   * prepared and painted. Mirrors the driver's IntersectionObserver margin.
   */
  reach: 0.25,
  /**
   * Part count from which a cascade gets `will-change: filter` — i.e. a
   * composited layer per word. Below it the hint measured slower (extra
   * layers to manage), above it faster (fewer forced repaints). Crossover is
   * ~170 simultaneously blurred words; see README for the sweep.
   */
  promoteFrom: 160,
  /** Filter region padding, in multiples of the blur ceiling. */
  regionPad: 3,
  /** Blur unit -> CSS pixels, for the CSS-blur fallback only. */
  cssPxPerUnit: 0.3,
  /**
   * Default window for a block (heading, single word, single line). The
   * window ends higher up the viewport than the reference's 0.4 so a heading
   * is sharp while it is still being read, not when it has already left.
   */
  blockRange: { start: 0.9, end: 0.55 } as LiquidRange,
  /** Default window for a cascade paragraph. `end` is the *trailing* edge. */
  cascadeRange: { start: 0.9, end: 0.55 } as LiquidRange,
} as const;

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * Blur unit ceiling for a given font size, in px of font:
 * `max(1.2, min(32, em * fontSize))`.
 */
export function maxBlurForFont(
  fontSizePx: number,
  em: number,
  intensity = 1
): number {
  const raw = (Number.isFinite(fontSizePx) ? fontSizePx : 16) * em * intensity;
  return Math.max(LIQUID.minBlur, Math.min(LIQUID.maxBlur, raw));
}

/** Smoothstep: 0 at 0, 1 at 1, zero slope at both ends. */
function easeInOut(p: number): number {
  return p * p * (3 - 2 * p);
}

/**
 * Blur unit at a given scroll progress, where 1 means "sharp".
 *
 * `max * (1 - smoothstep(progress))`: the first and last parts of the window
 * barely move, and the middle carries the focus pull. Symmetric on purpose —
 * a scroll reveal is read at both ends.
 */
export function blurForProgress(progress: number, maxBlur: number): number {
  const p = clamp(progress, 0, 1);
  return maxBlur * (1 - easeInOut(p));
}

/**
 * How much of the accent has replaced `currentColor`, 0..1.
 *
 * `blur / (tintSpan * maxBlur)` — the accent is already at full strength when
 * the blur has only dropped by `tintSpan`, then keeps dissolving. `tintSpan`
 * defaults to 0.45; raise it to release the colour earlier (a longer, gentler
 * fade), lower it to hold the accent almost to the sharp end, and rely on
 * clamping so a stray value cannot disable the tint or stall it forever.
 */
export function accentMix(
  blur: number,
  maxBlur: number,
  tintSpan: number = LIQUID.tintSpan
): number {
  if (!(maxBlur > 0)) return 0;
  const span = clamp(tintSpan, LIQUID.tintSpanMin, LIQUID.tintSpanMax);
  return clamp(blur / (span * maxBlur), 0, 1);
}

/**
 * Alpha the text is drawn at for a given blur: the caller's own alpha, faded
 * towards `1 - dim` as the blur approaches its ceiling. A blurred word is a
 * depth cue, not a second block of body copy.
 */
export function accentAlpha(blur: number, maxBlur: number, base = 1): number {
  if (!(maxBlur > 0)) return base;
  const ratio = clamp(blur / maxBlur, 0, 1);
  return clamp(base * (1 - LIQUID.dim * ratio), 0, 1);
}

/**
 * The alpha of a computed CSS colour, 0..1.
 *
 * `getComputedStyle` returns one of `rgb(r, g, b)`, `rgba(r, g, b, a)` or a
 * modern space-separated form — `oklab(0.97 0 0 / 0.3)`, `color(srgb 1 1 1 /
 * 0.3)`, `rgb(255 255 255 / 30%)`. Anything unrecognised is treated as opaque,
 * which is the safe default: it only means the text keeps the alpha the author
 * gave it.
 */
export function colorAlpha(color: string): number {
  const value = String(color ?? "")
    .trim()
    .toLowerCase();
  if (!value) return 1;
  if (value === "transparent") return 0;

  // `fn( ... / 0.3 )` and `fn( ... / 30% )`
  const slash = /\/\s*(-?[\d.]+)(%?)\s*\)$/.exec(value);
  if (slash) {
    const amount = Number(slash[1]) / (slash[2] === "%" ? 100 : 1);
    return clamp(Number.isFinite(amount) ? amount : 1, 0, 1);
  }

  // Legacy `rgba(r, g, b, a)`
  const legacy = /^rgba?\(([^)]*)\)$/.exec(value);
  if (legacy) {
    const parts = legacy[1].split(/[,/]/).map((part) => part.trim());
    if (parts.length < 4) return 1;
    const amount = parts[3].endsWith("%")
      ? Number.parseFloat(parts[3]) / 100
      : Number.parseFloat(parts[3]);
    return clamp(Number.isFinite(amount) ? amount : 1, 0, 1);
  }

  return 1;
}

let relativeColorSupport: boolean | null = null;

/**
 * Whether this browser can express `rgb(from <color> r g b / a)`. Only the
 * alpha channel needs it; where it is missing the engine writes the plain
 * `color-mix()` and the text keeps whatever alpha the mix produces.
 */
export function supportsRelativeColor(): boolean {
  if (relativeColorSupport !== null) return relativeColorSupport;
  relativeColorSupport =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("color", "rgb(from red r g b / 0.5)");
  return relativeColorSupport;
}

/**
 * The exact `color` string the engine writes. One decimal on the mix,
 * `currentColor` as the other end so the resting state is whatever the caller
 * styled. Empty string means "leave it alone".
 *
 * `alpha` is the caller's own text alpha, read once per measurement, so a
 * `text-white/30` caption reveals as a faint accent instead of flashing
 * opaque. It is combined with the depth falloff in `accentAlpha`.
 *
 * `srgb` is not a default: it is what the reference mixes in, and matching it
 * is what makes the mid-transition colour land on the same pixel. See the
 * README's tinting section for when a perceptual space would suit better.
 */
export function liquidColor(
  blur: number,
  maxBlur: number,
  tintSpan: number = LIQUID.tintSpan,
  alpha = 1
): string {
  if (blur === 0) return "";
  const percent = accentMix(blur, maxBlur, tintSpan) * 100;
  const mix = `color-mix(in srgb, var(--liquid-from) ${percent.toFixed(1)}%, currentColor)`;

  const a = Number(accentAlpha(blur, maxBlur, alpha).toFixed(3));
  if (a >= 1) return mix;
  return `rgb(from ${mix} r g b / ${a})`;
}

/**
 * Whether an accent resolved to the text colour itself — the `neutral` tone, an
 * explicit `tone="currentColor"`, or a theme token that points at it.
 *
 * Mixing `currentColor` into `currentColor` cannot change a pixel, so an engine
 * that knows this can skip the colour channel entirely instead of writing a new
 * (identical) `color-mix()` string every frame.
 */
export function isCurrentColorAccent(accent: string): boolean {
  return accent.replace(/\s+/g, "").toLowerCase() === "currentcolor";
}

/** Blur unit -> CSS blur in pixels (fallback path only). */
export function blurToCssPx(blur: number): number {
  return blur * LIQUID.cssPxPerUnit;
}

/** Padding the blur needs so the filter region never clips it. */
export function regionPadFor(maxBlur: number): number {
  return maxBlur * LIQUID.regionPad;
}

/**
 * Whether a new blur value is worth repainting. Small scroll deltas are
 * dropped; the endpoints always paint so the text can lock onto "sharp".
 */
export function shouldPaint(
  next: number,
  previous: number,
  maxBlur: number
): boolean {
  if (next === previous) return false;
  if (next === 0 || next === maxBlur) return true;
  return !(previous >= 0 && Math.abs(next - previous) < LIQUID.step);
}

/** Progress for a block: leading edge travels from `start` to `end`. */
export function blockProgress(
  top: number,
  viewportHeight: number,
  range: LiquidRange = LIQUID.blockRange
): number {
  const startY = range.start * viewportHeight;
  const endY = range.end * viewportHeight;
  const span = Math.max(1, startY - endY);
  return clamp((startY - top) / span, 0, 1);
}

/**
 * Progress for a cascade paragraph. Unlike a block, the window is measured
 * against the element's *trailing* edge, so a tall paragraph keeps revealing
 * while it is still scrolling in instead of finishing at its first line.
 */
export function cascadeProgress(
  top: number,
  height: number,
  viewportHeight: number,
  range: LiquidRange = LIQUID.cascadeRange
): number {
  const startY = range.start * viewportHeight;
  const endY = range.end * viewportHeight - height;
  const span = Math.max(1, startY - endY);
  return clamp((startY - top) / span, 0, 1);
}

export interface Segment {
  /** Where this word's own window begins, in overall scroll progress. */
  at: number;
  /** Width of that window. */
  win: number;
}

/**
 * Stagger window per word. Words are laid out so the last one finishes
 * exactly when the paragraph does, and neighbouring windows overlap by
 * `1 - stagger`.
 */
export function cascadeSegments(
  count: number,
  stagger: number = LIQUID.stagger
): Segment[] {
  if (!(count > 1)) return [{ at: 0, win: 1 }];
  const win = clamp(stagger, 0.02, 1);
  const span = 1 - win;
  return Array.from({ length: count }, (_, index) => ({
    at: (index / (count - 1)) * span,
    win,
  }));
}

/** Per-word progress from the paragraph's overall progress. */
export function segmentProgress(progress: number, segment: Segment): number {
  return clamp((progress - segment.at) / segment.win, 0, 1);
}

/**
 * Blur ceiling the matrix curve was fitted against. Pinned rather than read
 * from `LIQUID.maxBlur`, so retuning the ceiling moves the blur everyone sees
 * without silently reshaping the alpha response underneath it.
 */
const REFERENCE_BLUR = 40;

/**
 * Alpha matrix for the gooey filter. The gain tightens as blur builds so
 * glyphs swell and then fuse into blobs instead of turning into grey mush.
 * Matches the reference `matrix(blur, max)` exactly, to three decimals, at any
 * element ceiling.
 */
export function liquidMatrixValues(blur: number, maxBlur: number): string {
  const max = maxBlur > 0 ? maxBlur : LIQUID.maxBlur;
  const b = clamp(blur, 0, max);
  const gain = 24 - 18 * Math.min(1, b / max);
  const scaled = b * (REFERENCE_BLUR / max);
  const ratio = Math.min(
    0.42,
    0.5 * Math.min(1, 0.19 + 5.3 / Math.max(scaled, 0.01))
  );
  const offset = 0.5 - gain * ratio;
  return [
    "1 0 0 0 0",
    "0 1 0 0 0",
    "0 0 1 0 0",
    `0 0 0 ${gain.toFixed(3)} ${offset.toFixed(3)}`,
  ].join(" ");
}
