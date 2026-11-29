/**
 * Everything the reveal is allowed to decide for itself: colours, the split
 * thresholds, the timing and the motion stages — all read off two26.studio's
 * `.section-about` block (its `initAboutPinned` timeline). No copy lives in this
 * folder; the component renders whatever string its parent passes in.
 */

/** Colours read off the reference block. */
export const TEXT_REVEAL_COLORS = {
  /** --brand-black. A unit's resting/settled colour. */
  ink: "#000000",
  /** --brand-primary. The peak colour a unit passes through. */
  accent: "#FF5400",
  /** 45% of --brand-primary: the "not yet read" colour every unit starts at. */
  accentMuted: "rgba(255, 84, 0, 0.45)",
} as const;

/**
 * `splitBy: "auto"` picks characters up to this many words.
 *
 * Why 80: the reference statement is 40 words / 157 characters and relies on
 * character-level colour, so the flagship case must stay on `chars`. Characters
 * cost ~2 nodes each once SplitText has wrapped words as well — 80 words lands
 * at roughly 450 nodes, which is still cheap. Past that the node count grows
 * linearly with every word, so the gain stops being worth it.
 */
export const AUTO_CHAR_MAX_WORDS = 80;

/**
 * `splitBy: "auto"` uses words up to this many words, then switches to lines.
 *
 * Why 300: one node per word, so a 300-word passage is ~300 nodes and still
 * fine; a 500-word passage would be ~500 nodes animating individually, and by
 * then the per-line reading rhythm is what the eye follows anyway. Lines keep a
 * 500+ word text at a few dozen nodes.
 */
export const AUTO_WORD_MAX_WORDS = 300;

/**
 * The reference's `letterAnimSpan`: unit `i` starts at `i / totalUnits * 85`
 * timeline units, so its wave travel is the same at any length — 85 units of
 * start offsets, then one 7-unit heat+settle stage hanging off the end (~92
 * units total, always).
 *
 * Keeping that formula instead of a fixed per-unit gap is what makes the reveal
 * look like the reference. A flat gap (say 0.08) against a 3.5-unit heat stage
 * squeezes every start into a fraction of one stage, so the whole block heats at
 * once: measured at the halfway point the reference has ~46% of its characters
 * black, a flat gap has 0%.
 */
export const LETTER_START_SPAN = 85;

/**
 * Hard cap on how long a clock-played reveal may take, in seconds. Only
 * `trigger="on-mount"` runs on a clock; in-view reveals are scrubbed, so their
 * length is however long the reader takes to scroll the block through.
 *
 * The reference's stages are 3.5 timeline units each, which is scrub-relative,
 * not seconds — the whole 92-unit timeline is spread over 1150–2200px of scroll.
 * Played on a clock, `LETTER_START_SPAN / units + 7` units would run for several
 * seconds, so the finished timeline is scaled proportionally (`timeScale`) to
 * land within this cap. Scaling keeps every proportion intact — only the
 * wall-clock rate changes — so a 5-word and a 500+ word text both complete in
 * about this long instead of scaling with length.
 *
 * Why 4.2: at 2.6 the 157-character statement played its heat+settle stage in
 * ~0.1s per character, which reads as a flicker rather than a reveal. 4.2 gives
 * the wave time to travel at a pace the eye can follow, and matches the several
 * seconds the reference asks for through its scroll distance.
 */
export const MAX_REVEAL_SECONDS = 4.2;

/**
 * Debounce for the width-change re-split.
 *
 * Re-splitting reverts and rebuilds the DOM, so reacting to every pixel of a
 * drag would thrash. 150ms is below the threshold where a stale line break is
 * visible, and long enough to collapse a resize drag into one rebuild.
 */
export const RESIZE_DEBOUNCE_MS = 150;

/*
 * Motion stages, taken verbatim from the reference's `initAboutPinned` timeline
 * (gsap 3.15 + ScrollTrigger + SplitText). Each unit heats up to the accent
 * colour, then settles back to ink at rest. Only colour, transform and
 * text-shadow are touched, so nothing reflows while it plays.
 *
 * `duration` is in timeline units, not seconds: the reference scrubs these
 * stages, and `MAX_REVEAL_SECONDS` above scales the whole timeline for playback.
 */

/**
 * Stage 1 — heat: accent colour, slight scale, a random tilt and a glow.
 *
 * The reference's 1.12 scale, ±4° tilt, 0.6px glow and `power1` eases are dialled
 * down here: at reading size they make the block pop and jitter instead of
 * gliding, which fights the calm, cinematic read this component is for. The
 * choreography (colour arc, per-unit offset, stage length) is unchanged.
 */
export const REVEAL_HEAT = {
  duration: 3.5,
  ease: "sine.out",
  scale: 1.04,
  /** Every unit tilts a random ±this many degrees. */
  tilt: 1.5,
} as const;

/** Stage 2 — settle to ink, scale 1, no tilt, no shadow. */
export const REVEAL_SETTLE = {
  duration: 3.5,
  ease: "sine.inOut",
} as const;

/**
 * Longest gap between two consecutive units starting their heat, in units.
 *
 * `LETTER_START_SPAN / units` is right when there are many units, but with only
 * a handful it spreads the starts over most of the timeline: five words at 85/5
 * = 17 units apart, against a 7-unit heat+settle stage, leaves each word heating
 * alone with a 10-unit dead gap — a slow drip, not a wave. Half a heat stage
 * keeps consecutive units sharing at least half their heat, so even five units
 * read as one continuous move. Long texts never reach the cap (157 characters
 * want 0.54), so their timing stays exactly the reference's.
 */
export const MAX_STAGGER_UNITS = REVEAL_HEAT.duration / 2;

/**
 * Where the scrubbed wave runs, as a share of the viewport height: it starts as
 * the text's top reaches the bottom edge, and its last unit finishes as the
 * text's bottom reaches 40% of the way down. Framing both ends as ratios is what
 * keeps the whole reveal on screen — from a single line to a 574-word passage —
 * instead of letting the front run past the fold before the reader sees it.
 *
 * Start: the bottom edge, not 90%/85% down. Starting above the entry point meant
 * the first ~300px of scrolling into a tall block produced no colour at all — the
 * reader scrolled and nothing answered, which reads as an autoplaying reveal that
 * happens to be late. From the bottom edge, the first line answers the moment the
 * block appears.
 *
 * End: the finish is deliberately not 10%. At 10% the last lines only settled as
 * they slid off the top edge, so a passage could be scrolled away before it had
 * finished inking (a tall block makes that worse: its bottom leaves long after its
 * top). At 40% the last line is still around the middle of the screen, read in
 * place, and the inked block simply scrolls away afterwards.
 */
export const REVEAL_START_RATIO = 1;
export const REVEAL_END_RATIO = 0.4;

/**
 * Scroll smoothing for the scrubbed reveal, in seconds.
 *
 * The reference scrubs its pinned section with 0.6–0.8, but it pins the section
 * while it plays, so the text cannot move away from the wave. Here the block
 * scrolls normally, and at 0.6 the wave visibly trailed the scroll: you flicked,
 * the text moved on, and the colour caught up after your hand stopped. 0.25 is
 * short enough that the reveal reads as attached to the wheel/touch movement
 * (a frame or two of easing, nothing more) and still softens a single hard jump.
 * 0 is rigid and can step the colour between frames; past ~0.35 the lag becomes
 * a delay the reader can feel as a separate animation.
 */
export const SCRUB_SMOOTHING: boolean | number = 0.08;

/**
 * Where a deferred `on-mount` reveal begins: frame zero is held until the block
 * reaches the bottom edge of the viewport, then it plays. Nothing is spent off
 * screen.
 */
export const DEFERRED_START = "top bottom";
