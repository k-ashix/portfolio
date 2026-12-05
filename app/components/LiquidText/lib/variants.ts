/**
 * Presets — the part you reach for every day.
 *
 * Three independent axes, the way a design system normally splits them:
 *
 *   variant  what the text *is*: display, headline, lead, body, caption.
 *            Carries the element, the reveal and the base type scale.
 *   size     one step up or down from that scale: sm, default, lg, xl.
 *   tone     which accent the text bleeds from: accent, violet, teal, neutral.
 *
 * They multiply instead of interfering: `variant="headline" size="xl"` is a
 * bigger headline, `tone="violet"` recolours any of them, and a preset never
 * touches the behaviour props (`engine`, `intensity`, `stagger`, `scrollRange`,
 * `tintSpan`). Those keep their own defaults whatever look you pick.
 *
 * Resolution order, strongest first:
 *   1. anything passed explicitly (`as`, `reveal`, `className`, `color`, …)
 *   2. the variant's own value
 *   3. the inferred default (`p`, and a reveal guessed from the text)
 *
 * The look is applied through component classes and `data-*` attributes rather
 * than inline styles, so a utility on the same element still wins and a theme
 * can retarget every preset from CSS. See `liquid-text.css`.
 *
 * Names are the ordinary typographic steps every design system already uses
 * (display > headline > lead > body > caption), so nothing here has to be
 * memorised: `variant="headline"` means what it says on any team.
 */

import type { LiquidReveal } from "../useLiquidText";

/* -------------------------------------------------------------------------- */
/* variant                                                                    */
/* -------------------------------------------------------------------------- */

/** The jobs this component is asked to do. */
export type LiquidVariant =
  "display" | "headline" | "lead" | "body" | "caption";

export interface LiquidVariantSpec {
  /** Element used when the caller does not pass `as`. */
  as: "h1" | "h2" | "p";
  /** Default reveal for this text shape. */
  reveal: LiquidReveal;
  /** Base type scale, multiplied by the `size` step. See `liquid-text.css`. */
  className: string;
}

/**
 * One table, read top to bottom as the type scale gets smaller. A variant only
 * ever answers three questions — which tag, which reveal, how big — so adding
 * one never means touching the engine.
 */
export const LIQUID_VARIANTS = {
  /** Hero line: biggest type, tight leading, animates as one unit. */
  display: { as: "h1", reveal: "line", className: "liquid-text--display" },
  /** Section heading: one step down, still one unit. */
  headline: { as: "h2", reveal: "line", className: "liquid-text--headline" },
  /** Intro paragraph: large enough that word-by-word reads as deliberate. */
  lead: { as: "p", reveal: "word", className: "liquid-text--lead" },
  /** Running copy: normal size, word by word. */
  body: { as: "p", reveal: "word", className: "liquid-text--body" },
  /** Eyebrow / label: mono, uppercase, tracked out, one unit. */
  caption: { as: "p", reveal: "line", className: "liquid-text--caption" },
} as const satisfies Record<LiquidVariant, LiquidVariantSpec>;

/**
 * Every variant name, in type-scale order, derived from the table so it cannot
 * drift. Handy for building a variant gallery or docs page from data.
 */
export const LIQUID_VARIANT_NAMES = Object.keys(
  LIQUID_VARIANTS
) as LiquidVariant[];

/* -------------------------------------------------------------------------- */
/* size and tone                                                              */
/* -------------------------------------------------------------------------- */

/**
 * A step on the active variant's scale, not a font size of its own: the four
 * standard steps (`sm` 0.75×, `default` 1×, `lg` 1.25×, `xl` 1.5×) multiply
 * whatever the variant ships. That keeps one scale per variant instead of one
 * per variant/size pair, and the blur ceiling follows the resulting font size
 * for free.
 */
export const LIQUID_SIZES = ["sm", "default", "lg", "xl"] as const;
export type LiquidSize = (typeof LIQUID_SIZES)[number];

/**
 * Which accent the text bleeds from. `accent` resolves through the site's
 * orange/red accent (`--color-loader-accent` / `#ff5400`), while `neutral`
 * mixes the accent into `currentColor` (blur only, no colour shift).
 */
export const LIQUID_TONES = ["accent", "neutral"] as const;
export type LiquidTone = (typeof LIQUID_TONES)[number];

/* -------------------------------------------------------------------------- */
/* lookup                                                                     */
/* -------------------------------------------------------------------------- */

/** Names already reported, so a typo warns once per page instead of per render. */
const warned = new Set<string>();

/**
 * Report an unknown name once, outside production and only in the browser.
 *
 * The props are typed, but names also arrive from JavaScript callers, CMS
 * fields and spread objects, where nothing checks them. Without this a typo
 * like `variant="hero"` silently degrades to a `p` with an inferred reveal —
 * which looks like the component ignoring the prop rather than like a mistake.
 *
 * Quiet in two places on purpose: production builds (the caller's console is
 * not ours to fill) and the server (the same warning would land twice, and the
 * browser is where anyone will read it).
 */
function warnUnknown(
  kind: "variant" | "size" | "tone",
  name: string,
  known: readonly string[],
  fallback: string
): void {
  if (typeof window === "undefined") return;
  if (process.env.NODE_ENV === "production") return;

  const key = `${kind}:${name}`;
  if (warned.has(key)) return;
  warned.add(key);

  console.warn(
    `[liquid-text] Unknown ${kind} "${name}". Known ${kind}s: ` +
      `${known.join(", ")}. ${fallback}`
  );
}

/**
 * Look up a variant, warning once per unknown name in development. This is the
 * only way into the table, so every caller gets the same guard.
 */
export function getVariant(name?: string): LiquidVariantSpec | undefined {
  if (!name) return undefined;
  if (Object.prototype.hasOwnProperty.call(LIQUID_VARIANTS, name)) {
    return LIQUID_VARIANTS[name as LiquidVariant];
  }
  warnUnknown(
    "variant",
    name,
    LIQUID_VARIANT_NAMES,
    "Falling back to the text-inferred default."
  );
  return undefined;
}

/** Same guard for `size`; unknown names fall back to `default`. */
export function getSize(name?: string): LiquidSize | undefined {
  if (!name) return undefined;
  if ((LIQUID_SIZES as readonly string[]).includes(name)) {
    return name as LiquidSize;
  }
  warnUnknown("size", name, LIQUID_SIZES, 'Falling back to "default".');
  return undefined;
}

/** Same guard for `tone`; unknown names fall back to `accent`. */
export function getTone(name?: string): LiquidTone | undefined {
  if (!name) return undefined;
  if ((LIQUID_TONES as readonly string[]).includes(name)) {
    return name as LiquidTone;
  }
  warnUnknown("tone", name, LIQUID_TONES, 'Falling back to "accent".');
  return undefined;
}

/* -------------------------------------------------------------------------- */
/* inference                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Up to this many words, text reads as one statement, so the fallback reveals
 * it as a whole. Past it, word by word. Ten is deliberately low: a heading
 * that long is already unusual, while a real sentence is usually longer.
 */
const LINE_MAX_WORDS = 10;

/**
 * The no-variant default. Authored line breaks always mean one unit — the
 * breaks *are* the design — and everything else is decided by length.
 */
export function inferReveal(text: string): LiquidReveal {
  if (String(text ?? "").includes("\n")) return "line";
  const words = String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return words <= LINE_MAX_WORDS ? "line" : "word";
}
