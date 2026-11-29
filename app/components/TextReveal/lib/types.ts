/** Element the component renders. Kept to the four the brief allows. */
export type TextRevealElement = "h1" | "h2" | "p" | "span";

/**
 * What the reveal animates. `auto` picks one of them from the text length —
 * see `resolveUnit` in useTextReveal.ts and the thresholds in constants.ts.
 */
export type TextRevealSplitBy = "lines" | "words" | "auto";

/**
 * How the reveal is played.
 * - `in-view`: scrubbed by the page scroll, in both directions.
 * - `on-mount`: a clock playback that starts when the text is first visible.
 */
export type TextRevealTrigger = "on-mount" | "in-view";

export interface TextRevealProps {
  /** The copy to reveal. The component splits it; callers never pre-split. */
  text: string;
  /** Rendered element. Default `p` — the element the reference uses. */
  as?: TextRevealElement;
  /** Unit selection. Default `auto`. */
  splitBy?: TextRevealSplitBy;
  /**
   * Play with the scroll (`in-view`, default) or on a clock once visible
   * (`on-mount`).
   */
  trigger?: TextRevealTrigger;
  /** Extra class on the rendered element, e.g. to set `--text-reveal-font-size`. */
  className?: string;
}

/**
 * Defaults come from the live site:
 * - `p`: the reference statement is a `<p class="about-para">`.
 * - `auto`: the reference splits the statement into characters, but that does
 *   not scale to long copy, so the unit is chosen from length by default.
 * - `in-view`: the reference reveal is scrubbed by the section's scroll travel,
 *   not played on a clock — so it runs both ways and never finishes off screen.
 *
 * Type only — importing this file pulls in no runtime.
 */
export const TEXT_REVEAL_DEFAULTS = {
  as: "p",
  splitBy: "auto",
  trigger: "in-view",
} as const;
