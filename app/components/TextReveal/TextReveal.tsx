"use client";

import { useEffect, useRef } from "react";
import type { ElementType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import styles from "@app\components\TextReveal\TextReveal.module.css";

// --- PUBLIC TYPES ---

/** Intrinsic HTML elements supported by TextReveal. */
export type TextRevealElement = "h1" | "h2" | "p" | "span";

/**
 * Granularity of the reveal wave.
 * `auto` selects `chars`, `words`, or `lines` from word count to bound DOM node count.
 */
export type TextRevealSplitBy = "lines" | "words" | "auto";

/**
 * Playback driver for the reveal wave:
 * - `in-view`: bidirectionally scrubbed by scroll position through the viewport.
 * - `on-mount`: clock-driven one-shot reveal that starts once visible.
 */
export type TextRevealTrigger = "on-mount" | "in-view";

export interface TextRevealProps {
  /** Plain text copy to reveal. Rendered as a React text child (zero innerHTML). */
  text: string;
  /** Rendered semantic element. Default: `p`. */
  as?: TextRevealElement;
  /** Split granularity. Default: `auto`. */
  splitBy?: TextRevealSplitBy;
  /** Scroll-scrubbed (`in-view`, default) or clock-driven (`on-mount`). */
  trigger?: TextRevealTrigger;
  /** Optional class on the root element (e.g. to set `--text-reveal-*` tokens). */
  className?: string;
}

// --- PUBLIC TYPES (END) ---

// --- PRIVATE DEFAULTS & MOTION CONFIG ---

type SplitUnit = "chars" | "words" | "lines";

interface RevealColors {
  ink: string;
  accent: string;
  accentMuted: string;
  heatGlow: string;
}

interface ScrollRange {
  start: number;
  end: number;
}

const DEFAULTS = {
  as: "p",
  splitBy: "auto",
  trigger: "in-view",
} as const satisfies Required<
  Pick<TextRevealProps, "as" | "splitBy" | "trigger">
>;

/** Fallback palette matching TextReveal.module.css when CSS custom properties are unset. */
const FALLBACK_COLORS = {
  ink: "#000000",
  accent: "#FF5400",
  accentMuted: "rgba(255, 84, 0, 0.45)",
} as const;

/** `auto` uses chars up to 80 words (~450 nodes), words up to 300, then lines. */
const AUTO_CHAR_MAX_WORDS = 80;
const AUTO_WORD_MAX_WORDS = 300;

/**
 * Reference wave span: unit `i` starts at `(i / totalUnits) * 85` timeline units,
 * followed by a 7-unit heat + settle tail (~92 units total regardless of copy length).
 */
const LETTER_START_SPAN = 85;

/** Hard wall-clock cap (seconds) for `trigger="on-mount"` via proportional `timeScale`. */
const MAX_REVEAL_SECONDS = 4.2;

/** Width-change debounce (ms) to coalesce resize drags into a single re-split. */
const RESIZE_DEBOUNCE_MS = 150;

/** Stage 1 (heat): accent color, subtle scale, per-unit random tilt, and micro-glow. */
const REVEAL_HEAT = {
  duration: 3.5,
  ease: "sine.out",
  scale: 1.04,
  tilt: 1.5,
} as const;

/** Stage 2 (settle): return to resting ink, scale 1, zero tilt, zero shadow. */
const REVEAL_SETTLE = {
  duration: 3.5,
  ease: "sine.inOut",
} as const;

/**
 * Cap per-unit stagger to half a heat stage so short copy (e.g. 5 words) still overlaps
 * as a continuous wave instead of dripping one unit at a time.
 */
const MAX_STAGGER_UNITS = REVEAL_HEAT.duration / 2;

/** Viewport ratios framing the scrubbed wave from entry (bottom) to settled (40% down). */
const REVEAL_START_RATIO = 1;
const REVEAL_END_RATIO = 0.4;

/** Scrub smoothing (seconds): attached to scroll without rigid single-frame stepping. */
const SCRUB_SMOOTHING = 0.25;

/** ScrollTrigger start position for below-the-fold `on-mount` reveals. */
const DEFERRED_START = "top bottom";

/** Transparent shadow matching the 4-offset structure so GSAP interpolates cleanly both ways. */
const REST_SHADOW = "0px 0px 0px rgba(255, 84, 0, 0)";

/** SplitText `type` per unit; `chars` requires `words` so wrapping stays intact. */
const SPLIT_TYPE: Record<SplitUnit, string> = {
  chars: "chars,words",
  words: "words",
  lines: "lines",
};

let pluginsRegistered = false;

// --- PRIVATE DEFAULTS & MOTION CONFIG (END) ---

// --- PURE HELPERS ---

function ensureGsapPlugins(): void {
  if (pluginsRegistered) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  pluginsRegistered = true;
}

/** Resolve `auto` to the largest unit that keeps node count bounded while preserving the wave. */
function resolveUnit(text: string, splitBy: TextRevealSplitBy): SplitUnit {
  if (splitBy !== "auto") return splitBy;
  const wordCount = text.trim().split(/\s+/).length;
  if (wordCount <= AUTO_CHAR_MAX_WORDS) return "chars";
  return wordCount <= AUTO_WORD_MAX_WORDS ? "words" : "lines";
}

/** Build the 4-corner 0.3px micro-glow string from the active accent color. */
function buildHeatGlow(accent: string): string {
  return `0.3px 0.3px 0 ${accent}, -0.3px -0.3px 0 ${accent}, 0.3px -0.3px 0 ${accent}, -0.3px 0.3px 0 ${accent}`;
}

/**
 * Read active theme tokens once per build from computed CSS custom properties.
 * Keeps CSS as the single source of truth while giving GSAP resolved color strings.
 */
function readThemeColors(el: HTMLElement): RevealColors {
  const computed = window.getComputedStyle(el);
  const ink =
    computed.getPropertyValue("--text-reveal-ink").trim() ||
    FALLBACK_COLORS.ink;
  const accent =
    computed.getPropertyValue("--text-reveal-accent").trim() ||
    FALLBACK_COLORS.accent;
  const accentMuted =
    computed.getPropertyValue("--text-reveal-muted").trim() ||
    FALLBACK_COLORS.accentMuted;

  return {
    ink,
    accent,
    accentMuted,
    heatGlow: buildHeatGlow(accent),
  };
}

/**
 * Compute document-space scroll start/end pixels purely from geometry.
 * Recomputed on every resize and ScrollTrigger refresh so layout shifts above
 * this block or viewport height changes never leave stale scroll offsets.
 */
function measureScrollRange(el: HTMLElement): ScrollRange {
  const rect = el.getBoundingClientRect();
  const top = rect.top + window.scrollY;
  const viewport = window.innerHeight;
  const start = Math.max(top - REVEAL_START_RATIO * viewport, 0);

  // Clamp end to max scrollable pixel so blocks near page bottom can still finish revealing.
  const lastScroll = Math.max(
    0,
    document.documentElement.scrollHeight - viewport,
  );
  const end = Math.min(
    Math.max(top + rect.height - REVEAL_END_RATIO * viewport, start + 1),
    Math.max(lastScroll, start + 1),
  );

  return { start, end };
}

/** Build the two-stage heat → settle wave timeline across split units in DOM order. */
function buildWaveTimeline(
  items: HTMLElement[],
  stagger: number,
  colors: RevealColors,
) {
  return gsap
    .timeline()
    .to(
      items,
      {
        color: colors.accent,
        textShadow: colors.heatGlow,
        scale: REVEAL_HEAT.scale,
        rotation: () => gsap.utils.random(-REVEAL_HEAT.tilt, REVEAL_HEAT.tilt),
        duration: REVEAL_HEAT.duration,
        ease: REVEAL_HEAT.ease,
        stagger,
      },
      0,
    )
    .to(
      items,
      {
        color: colors.ink,
        textShadow: REST_SHADOW,
        scale: 1,
        rotation: 0,
        duration: REVEAL_SETTLE.duration,
        ease: REVEAL_SETTLE.ease,
        stagger,
      },
      REVEAL_HEAT.duration,
    );
}

/** Clock-driven wrapper for `on-mount`: scales total duration within MAX_REVEAL_SECONDS. */
function buildClockTimeline(
  items: HTMLElement[],
  stagger: number,
  colors: RevealColors,
  onComplete: () => void,
) {
  const timeline = buildWaveTimeline(items, stagger, colors);
  const total = timeline.duration();
  if (total > MAX_REVEAL_SECONDS) {
    timeline.timeScale(total / MAX_REVEAL_SECONDS);
  }
  timeline.eventCallback("onComplete", onComplete);
  return timeline;
}

// --- PURE HELPERS (END) ---

// --- REVEAL LIFECYCLE ENGINE ---

function useTextRevealEngine({
  text,
  splitBy,
  trigger,
}: Required<Pick<TextRevealProps, "text" | "splitBy" | "trigger">>) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window === "undefined") return;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Empty copy or reduced motion: skip splitting/animation; CSS handles settled state.
    if (!text.trim() || prefersReducedMotion) {
      root.dataset.textReveal = prefersReducedMotion ? "reduced" : "empty";
      return;
    }

    ensureGsapPlugins();

    let split: SplitText | null = null;
    let context: gsap.Context | null = null;
    let debounceId: number | undefined;
    let lastWidth = root.getBoundingClientRect().width;
    let fontsReady = false;
    let hasCompletedMountReveal = false;
    let disposed = false;

    /** Revert GSAP tweens/triggers first, then restore original DOM text nodes. */
    const teardown = () => {
      context?.revert();
      context = null;
      split?.revert();
      split = null;
    };

    const build = () => {
      if (disposed) return;
      teardown();

      const colors = readThemeColors(root);
      const unit = resolveUnit(text, splitBy);

      // `tag: 'span'` guarantees valid HTML inside <p>, <span>, <h1>, and <h2>.
      // `aria: 'auto'` preserves clean screen-reader text on the root element.
      split = new SplitText(root, {
        type: SPLIT_TYPE[unit],
        tag: "span",
        aria: "auto",
      });

      const items = split[unit] as HTMLElement[];
      if (!items.length) {
        teardown();
        return;
      }

      const stagger = Math.min(
        LETTER_START_SPAN / items.length,
        MAX_STAGGER_UNITS,
      );

      context = gsap.context(() => {
        if (trigger === "on-mount") {
          const rect = root.getBoundingClientRect();
          const alreadyPastViewport = rect.bottom < 0;

          // Never replay on width resize after completion or if already scrolled past.
          if (hasCompletedMountReveal || alreadyPastViewport) {
            hasCompletedMountReveal = true;
            gsap.set(items, {
              color: colors.ink,
              scale: 1,
              rotation: 0,
              textShadow: REST_SHADOW,
            });
            root.dataset.textReveal = "revealed";
            return;
          }

          gsap.set(items, {
            color: colors.accentMuted,
            scale: 1,
            rotation: 0,
            textShadow: REST_SHADOW,
          });

          const timeline = buildClockTimeline(items, stagger, colors, () => {
            hasCompletedMountReveal = true;
            root.dataset.textReveal = "revealed";
          });

          // Hold below-the-fold reveals at frame zero until they enter the viewport.
          if (rect.top >= window.innerHeight) {
            timeline.pause();
            root.dataset.textReveal = "deferred";
            ScrollTrigger.create({
              trigger: root,
              start: DEFERRED_START,
              once: true,
              onEnter: () => {
                root.dataset.textReveal = "playing";
                timeline.play();
              },
            });
          } else {
            root.dataset.textReveal = "playing";
          }
          return;
        }

        // In-view: frame zero painted, scrubbed bidirectionally with dynamic scroll geometry.
        gsap.set(items, {
          color: colors.accentMuted,
          scale: 1,
          rotation: 0,
          textShadow: REST_SHADOW,
        });

        ScrollTrigger.create({
          trigger: root,
          start: () => measureScrollRange(root).start,
          end: () => measureScrollRange(root).end,
          scrub: SCRUB_SMOOTHING,
          invalidateOnRefresh: true,
          animation: buildWaveTimeline(items, stagger, colors),
        });

        root.dataset.textReveal = "scrub";
      }, root);

      lastWidth = root.getBoundingClientRect().width;
    };

    // Wait for web fonts before the initial split so line breaks match final font metrics.
    const fontGate = document.fonts?.ready ?? Promise.resolve();
    fontGate
      .catch(() => undefined)
      .then(() => {
        if (disposed) return;
        fontsReady = true;
        build();
      });

    // Re-split only on horizontal width changes after fonts have settled.
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(([entry]) => {
        if (!entry || !fontsReady || disposed) return;
        if (Math.abs(entry.contentRect.width - lastWidth) < 1) return;

        lastWidth = entry.contentRect.width;
        window.clearTimeout(debounceId);
        debounceId = window.setTimeout(build, RESIZE_DEBOUNCE_MS);
      });
      observer.observe(root);
    }

    return () => {
      disposed = true;
      window.clearTimeout(debounceId);
      observer?.disconnect();
      teardown();
      delete root.dataset.textReveal;
    };
  }, [text, splitBy, trigger]);

  return rootRef;
}

// --- REVEAL LIFECYCLE ENGINE (END) ---

// --- COMPONENT ---

/**
 * TextReveal — self-contained, deep-module text reveal for Next.js App Router.
 *
 * ```tsx
 * <TextReveal as="h2" text={headline} splitBy="auto" trigger="in-view" />
 * ```
 *
 * - Strictly data-driven: holds no copy and fetches nothing.
 * - Inherits host app typography via `--text-reveal-font-family: inherit` (plug-and-play with `next/font`).
 * - Only animates color, transform, and text-shadow so layout never shifts during playback.
 */
export function TextReveal({
  text,
  as = DEFAULTS.as,
  splitBy = DEFAULTS.splitBy,
  trigger = DEFAULTS.trigger,
  className,
}: TextRevealProps) {
  const rootRef = useTextRevealEngine({ text, splitBy, trigger });
  const Tag = as as ElementType;

  return (
    <Tag
      ref={rootRef}
      // Changing `key` forces React to swap the host DOM node cleanly when `text` changes,
      // preventing React's reconciler from colliding with SplitText's mutated child spans
      // before useEffect cleanup reverts the previous split.
      key={text}
      className={className ? `${styles.root} ${className}` : styles.root}
    >
      {text}
    </Tag>
  );
}

// --- COMPONENT (END) ---
