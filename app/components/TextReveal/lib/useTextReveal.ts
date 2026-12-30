"use client";

import { useEffect, useRef } from "react";
import type gsap from "gsap";
import type { SplitText as SplitTextType } from "gsap/SplitText";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";
import {
  AUTO_CHAR_MAX_WORDS,
  AUTO_WORD_MAX_WORDS,
  DEFERRED_START,
  LETTER_START_SPAN,
  MAX_REVEAL_SECONDS,
  MAX_STAGGER_UNITS,
  RESIZE_DEBOUNCE_MS,
  REVEAL_END_RATIO,
  REVEAL_HEAT,
  REVEAL_SETTLE,
  REVEAL_START_RATIO,
  SCRUB_SMOOTHING,
} from "./constants";
import type { TextRevealSplitBy, TextRevealTrigger } from "./types";

/*
 * Everything behind the component lives here: choosing the split unit, waiting
 * for fonts, splitting, animating, re-splitting on width change, and teardown.
 * TextReveal.tsx only renders and forwards props.
 */

/** What the reveal actually animates after `auto` has been resolved. */
type SplitUnit = "chars" | "words" | "lines";

/** SplitText `type` per unit. Chars always need words for correct wrapping. */
const SPLIT_TYPE: Record<SplitUnit, string> = {
  chars: "chars,words",
  words: "words",
  lines: "lines",
};

/** Document-space scroll positions, in pixels, the reveal is spread across. */
interface ScrollRange {
  start: number;
  end: number;
}

/**
 * `auto` → the largest unit that still gives a worthwhile effect for the length.
 * Characters only for genuinely short copy, words for a paragraph or two, lines
 * once the text is long enough that individual units stop being visible at once.
 */
function resolveUnit(text: string, splitBy: TextRevealSplitBy): SplitUnit {
  if (splitBy !== "auto") return splitBy;

  const words = text.trim().split(/\s+/).length;
  if (words <= AUTO_CHAR_MAX_WORDS) return "chars";
  return words <= AUTO_WORD_MAX_WORDS ? "words" : "lines";
}

/**
 * One wave: every unit heats to the accent colour, then settles to ink. Both
 * tweens share `stagger`, so a unit settles exactly one heat stage after it
 * started heating — the reference's per-unit choreography as two tweens rather
 * than one timeline per unit.
 *
 * Units are addressed in DOM order, which is what makes a scrubbed run travel
 * top to bottom rather than lighting up scattered pieces of the block.
 */
type GsapApi = typeof gsap;

function buildTimeline(
  gsapLib: GsapApi,
  items: HTMLElement[],
  stagger: number
) {
  return gsapLib
    .timeline()
    .to(
      items,
      {
        "--r-h": "100%",
        scale: REVEAL_HEAT.scale,
        // Function-based: GSAP evaluates this once per unit.
        rotation: () =>
          gsapLib.utils.random(-REVEAL_HEAT.tilt, REVEAL_HEAT.tilt),
        duration: REVEAL_HEAT.duration,
        ease: REVEAL_HEAT.ease,
        stagger,
      },
      0
    )
    .to(
      items,
      {
        "--r-s": "100%",
        scale: 1,
        rotation: 0,
        duration: REVEAL_SETTLE.duration,
        ease: REVEAL_SETTLE.ease,
        stagger,
      },
      REVEAL_HEAT.duration
    );
}

/**
 * The same wave on a clock instead of on the scroll, for `trigger="on-mount"`.
 * `timeScale` keeps every duration and ease in proportion; only the wall-clock
 * playback rate changes.
 */
function buildClockTimeline(
  gsapLib: GsapApi,
  items: HTMLElement[],
  stagger: number
) {
  const timeline = buildTimeline(gsapLib, items, stagger);
  const total = timeline.duration();
  if (total > MAX_REVEAL_SECONDS)
    timeline.timeScale(total / MAX_REVEAL_SECONDS);
  return timeline;
}

export function useTextReveal({
  text,
  splitBy,
  trigger,
}: {
  text: string;
  splitBy: TextRevealSplitBy;
  trigger: TextRevealTrigger;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    // Whitespace-only copy has nothing to reveal, and reduced motion is
    // decoration only: in both cases the CSS already shows the settled ink
    // colour and we never split or animate anything.
    if (!root || !text.trim()) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let split: SplitTextType | null = null;
    let context: gsap.Context | null = null;
    let debounceId: number | undefined;
    let lastWidth = root.getBoundingClientRect().width;
    let disposed = false;

    /*
     * Measured once, on the first split, and reused by every later one. Progress
     * is what carries the "already revealed" state across a resize: the new
     * trigger reads it back from the scroll position, so a finished reveal stays
     * black instead of replaying, and no flag can get out of sync with the page.
     */
    let range: ScrollRange | null = null;

    /** Kill the animation and put the original text back before any rebuild. */
    const teardown = () => {
      context?.revert();
      context = null;
      split?.revert();
      split = null;
    };

    /**
     * Where the wave runs in document space: it starts as the block's top
     * reaches the entry line and finishes as its bottom reaches the exit line.
     * Both are viewport ratios, so a one-line statement and a 574-word passage
     * use the same framing: the front travels down the block while the block
     * itself is still on screen.
     *
     * Both ends are pure geometry — never the reader's scroll position. Clamping
     * `start` to `window.scrollY` (so a block already on screen "starts at frame
     * zero") looks harmless until the page loads scrolled: browsers restore the
     * last position, and every block below it then gets a start equal to where
     * the reader already is and an end only a pixel later. The whole reveal
     * collapses into one frame at the bottom of the page — text stays muted while
     * it crosses the screen and flips after it has left. Keeping the range
     * independent of scroll means progress is always a plain function of scroll
     * position, however the reader arrived.
     */
    const measureRange = (el: HTMLElement): ScrollRange => {
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const viewport = window.innerHeight;
      const start = Math.max(top - REVEAL_START_RATIO * viewport, 0);

      // A block near the end of the page can never reach the exit line, which
      // would leave it stalled half revealed. Clamping to the last scrollable
      // pixel lets the wave finish there instead of stopping short.
      const lastScroll = Math.max(
        0,
        document.documentElement.scrollHeight - viewport
      );
      const end = Math.min(
        Math.max(top + rect.height - REVEAL_END_RATIO * viewport, start + 1),
        Math.max(lastScroll, start + 1)
      );

      return { start, end };
    };

    let loadedModules: {
      gsapLib: GsapApi;
      ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
      SplitText: typeof SplitTextType;
    } | null = null;

    const loadGsapModules = async () => {
      if (loadedModules) return loadedModules;
      const [{ default: gsapLib }, { ScrollTrigger }, { SplitText }] =
        await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
          import("gsap/SplitText"),
        ]);
      gsapLib.registerPlugin(ScrollTrigger, SplitText);
      loadedModules = { gsapLib, ScrollTrigger, SplitText };
      return loadedModules;
    };

    const build = async () => {
      const [{ gsapLib, ScrollTrigger, SplitText }] = await Promise.all([
        loadGsapModules(),
        document.fonts.ready,
      ]);
      if (disposed) return;
      teardown();

      const unit = resolveUnit(text, splitBy);
      const unitClassKey = `${unit}Class`;
      split = new SplitText(root, {
        type: SPLIT_TYPE[unit],
        [unitClassKey]: "text-reveal-unit",
        aria: "none",
      });
      const items = split[unit] as HTMLElement[];
      if (!items.length) {
        teardown();
        return;
      }

      // Reference formula: unit `i` starts at `i / totalUnits * 85`. Spread over
      // all units, so the wave keeps the reference's proportions at any length —
      // capped so a handful of units still overlap instead of dripping one by
      // one (see MAX_STAGGER_UNITS).
      const stagger = Math.min(
        LETTER_START_SPAN / items.length,
        MAX_STAGGER_UNITS
      );

      context = gsapLib.context(() => {
        gsapLib.set(items, {
          "--r-h": "0%",
          "--r-s": "0%",
          scale: 1,
          rotation: 0,
          force3D: false,
        });

        if (trigger === "on-mount") {
          const timeline = buildClockTimeline(gsapLib, items, stagger);
          // "On mount" still means "as soon as it can be seen": mounted below
          // the fold, the reveal would otherwise play out to nobody. Frame zero
          // is already painted, so holding it until the block reaches the
          // viewport costs nothing and keeps the two in step.
          const defer = root.getBoundingClientRect().top >= window.innerHeight;
          if (!defer) return;

          timeline.pause();
          ScrollTrigger.create({
            trigger: root,
            start: DEFERRED_START,
            once: true,
            onEnter: () => timeline.play(),
          });
          return;
        }

        /*
         * In-view: one scrubbed timeline for the whole block. Its progress is the
         * scroll position, so the text reveals only as the reader scrolls it, in
         * DOM order (line after line), and scrolling back up runs the same wave
         * in reverse instead of leaving a finished block behind.
         */
        range ??= measureRange(root);
        ScrollTrigger.create({
          trigger: root,
          start: range.start,
          end: range.end,
          scrub: SCRUB_SMOOTHING,
          animation: buildTimeline(gsapLib, items, stagger),
        });
      }, root);

      lastWidth = root.getBoundingClientRect().width;
    };

    // Split only once the real faces are in place, otherwise the line breaks are
    // measured against the fallback font and stay wrong after the swap. Defer
    // below-fold in-view splits until scroll intent or proximity so initial
    // mobile load pays zero SplitText forced reflows.
    let cancelProximity: (() => void) | null = null;
    if (trigger === "on-mount") {
      void build();
    } else {
      cancelProximity = onElementProximityOrIntent(
        root,
        "120px 0px -8px 0px",
        () => {
          void build();
        },
        { mode: "proximity" }
      );
    }

    // Width changes invalidate the split (line breaks, char positions). Height
    // changes are ignored: they are produced by the split itself and by the
    // reveal, and reacting to them would loop.
    const observer = new ResizeObserver(([entry]) => {
      if (!loadedModules) return;
      if (Math.abs(entry.contentRect.width - lastWidth) < 1) return;

      lastWidth = entry.contentRect.width;
      window.clearTimeout(debounceId);
      debounceId = window.setTimeout(() => {
        void build();
      }, RESIZE_DEBOUNCE_MS);
    });
    observer.observe(root);

    return () => {
      disposed = true;
      cancelProximity?.();
      window.clearTimeout(debounceId);
      observer.disconnect();
      teardown();
    };
  }, [text, splitBy, trigger]);

  return rootRef;
}
