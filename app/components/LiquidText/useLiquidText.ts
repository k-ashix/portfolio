"use client";

/**
 * The engine. Owns nothing visual: it reads scroll position and writes
 * `filter`, `color` and — for very long cascades only — `will-change`.
 * Everything else, typography and layout included, stays with the caller's
 * own styles.
 *
 * Deep-module contract: one ref in, behaviour out. The component is a thin
 * shell over this, and so is any custom markup you want to bring.
 *
 * Work is split into `measure` (layout reads) and `paint` (style writes) so
 * the shared driver can batch every instance's reads ahead of every write.
 */

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

import {
  LIQUID,
  blockProgress,
  blurForProgress,
  blurToCssPx,
  cascadeProgress,
  cascadeSegments,
  colorAlpha,
  isCurrentColorAccent,
  liquidColor,
  maxBlurForFont,
  segmentProgress,
  shouldPaint,
  supportsRelativeColor,
  type LiquidRange,
} from "./lib/liquid-math";
import { registerLiquidTask, requestLiquidFlush } from "./lib/scroll-driver";
import {
  createLiquidDefs,
  supportsLiquidFilter,
  type LiquidFilter,
} from "./lib/svg-filter";

/**
 * How the text reveals.
 * - `line` — one unit: the whole line or block blurs and sharpens together.
 * - `word` — every word gets its own slice of the scroll window.
 */
export type LiquidReveal = "line" | "word";

/**
 * - `liquid` — gooey SVG filter: glyphs swell and fuse.
 * - `css`    — plain `filter: blur()`, cheaper, and what WebKit gets anyway.
 * - `auto`   — `liquid` wherever it is supported, `css` on WebKit.
 */
export type LiquidEngine = "auto" | "css" | "liquid";

export interface LiquidEngineOptions {
  reveal: LiquidReveal;
  engine: LiquidEngine;
  /** Multiplies the blur ceiling. 1 = reference feel. */
  intensity: number;
  /** Word reveal only: fraction of the scroll window each word occupies. */
  stagger: number;
  /**
   * Fraction of the blur range the accent survives before it dissolves.
   * Defaults to the reference 0.2; see `accentMix`.
   */
  tintSpan?: number;
  /** Scroll window as viewport fractions. Defaults per reveal. */
  scrollRange?: LiquidRange;
  /**
   * When true, progress advances monotonically and locks permanently sharp
   * once revealed (`progress >= 1`), preventing re-blur/re-dimming on scroll.
   */
  once?: boolean;
  /** Optional key (e.g. `text`) whose change resets a `once` reveal. */
  resetKey?: string;
}

interface Part {
  el: HTMLElement;
  max: number;
  at: number;
  win: number;
  /** Last blur painted, or -1 when nothing has been painted yet. */
  last: number;
  /** Last colour string painted, so saturated words are not rewritten. */
  color: string;
  /**
   * The alpha this instance is styled with (`text-white/30` -> 0.3), read once
   * per measurement. The tint keeps it, so a muted caption reveals faintly
   * instead of flashing opaque.
   */
  alpha: number;
  /**
   * False when the accent *is* the text colour, so there is nothing to mix and
   * the colour channel is skipped entirely rather than written every frame.
   */
  tint: boolean;
  svg: LiquidFilter | null;
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useLiquidText(
  rootRef: RefObject<HTMLElement | null>,
  options: LiquidEngineOptions
): void {
  const optionsRef = useRef(options);

  useIsomorphicLayoutEffect(() => {
    optionsRef.current = options;
    const root = rootRef.current;
    if (!root) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cleanup: (() => void) | undefined;

    const mount = () => {
      cleanup?.();
      cleanup = undefined;

      // Reduced motion: leave sharp text alone, with no filter work at all.
      if (motion.matches) return;

      const o = optionsRef.current;
      const range =
        o.scrollRange ??
        (o.reveal === "word" ? LIQUID.cascadeRange : LIQUID.blockRange);
      const em = o.reveal === "word" ? LIQUID.cascadeEm : LIQUID.headEm;

      const nodes =
        o.reveal === "word"
          ? Array.from(
              // Keep in sync with the `data-liquid-part` span in `LiquidText`.
              root.querySelectorAll<HTMLElement>("[data-liquid-part]")
            )
          : [root];

      if (nodes.length === 0) return;

      const gooey =
        o.engine === "liquid" ||
        (o.engine === "auto" && supportsLiquidFilter());

      /**
       * Layer-per-word only pays off on a long cascade. Measured both ways at
       * native CPU speed, 1440x900, DPR 2, three rounds each: a 200-word
       * cascade dropped 0/49/73 frames per 120 without the hint (p50 33.3 ms in
       * two of the three) and 0/1/2 with it (p50 16.7 ms every time); a 63-word
       * cascade went the other way, 24/26/25 dropped per 100 without against
       * 37/39/39 with; a block heading was a wash (10/13/8 against 12/2/13).
       * The crossover is around 170 simultaneously blurred words, so the hint
       * is gated on part count instead of applied to every word.
       */
      const promote = nodes.length >= LIQUID.promoteFrom;

      /** Filter definitions travel inside this instance, not in `<body>`. */
      const defs = gooey ? createLiquidDefs(root) : null;

      const parts: Part[] = nodes.map((el) => ({
        el,
        max: 0,
        at: 0,
        win: 1,
        last: -1,
        color: "",
        alpha: 1,
        tint: true,
        svg: null,
      }));

      /** Whether the alpha channel can be written; checked once, not per part. */
      const relative = supportsRelativeColor();

      if (parts.length > 1) {
        const segments = cascadeSegments(parts.length, o.stagger);
        parts.forEach((part, index) => {
          part.at = segments[index].at;
          part.win = segments[index].win;
        });
      }

      /**
       * `cold`  — plain text, no filters, no layers.
       * `awake` — inside reach, painted from progress.
       * `leaving` — left reach and owes one sharp frame, because a fling can
       *             strand a word mid-blur and a cold instance is not painted
       *             again.
       */
      let state: "cold" | "awake" | "leaving" = "cold";
      /** Permanently sharp once revealed when `options.once` is true. */
      let settled = false;
      /** Highest progress reached so far for monotonic `once` reveals. */
      let maxProgress = 0;
      /** Geometry or fonts changed; measurement must be redone. */
      let dirty = false;
      /** Cached by `measure`, consumed by `paint`. */
      let top = 0;
      let height = 0;
      let bottomBlend = 0;
      let scrollContainer: HTMLElement | null | undefined;

      const resolveScrollContainer = (): HTMLElement | null => {
        if (scrollContainer !== undefined) return scrollContainer;
        let cur: HTMLElement | null = root.parentElement;
        while (cur) {
          const ov = window.getComputedStyle(cur).overflowY;
          if (
            (ov === "auto" || ov === "scroll") &&
            cur.scrollHeight > cur.clientHeight + 2
          ) {
            scrollContainer = cur;
            return cur;
          }
          cur = cur.parentElement;
        }
        scrollContainer =
          (document.scrollingElement as HTMLElement | null) ?? null;
        return scrollContainer;
      };

      /**
       * First measurement of an instance: font size -> blur ceiling -> filter
       * region. Deferred until the text is near the viewport, so a paragraph
       * someone may never scroll to costs no filters and no writes.
       */
      const prepare = () => {
        for (const part of parts) {
          const computed = window.getComputedStyle(part.el);
          const size = Number.parseFloat(computed.fontSize) || 16;
          part.max = maxBlurForFont(size, em, o.intensity);
          // Read the accent the CSS actually resolved, so a `neutral` tone (or
          // any token pointing at `currentColor`) costs no colour writes at all.
          part.tint = !isCurrentColorAccent(
            computed.getPropertyValue("--liquid-from")
          );
          if (part.tint) {
            // The colour this instance is styled with, before the engine wrote
            // anything. Clearing the inline value first means a re-measure
            // reads the author's alpha rather than the mix it painted itself;
            // the paint in this same task puts it back.
            part.el.style.color = "";
            part.color = "";
            part.alpha = relative
              ? colorAlpha(window.getComputedStyle(part.el).color)
              : 1;
          }
          if (defs && !part.svg) part.svg = defs.create(part.el);
          part.svg?.setRegion(part.max);
          if (promote) part.el.style.willChange = "filter";
          // The ceiling may have moved; repaint from scratch to stay exact.
          part.last = -1;
        }
      };

      const paint = (part: Part, blur: number) => {
        if (!shouldPaint(blur, part.last, part.max)) return;
        part.last = blur;

        if (!part.tint) {
          // No accent to mix: drop any colour a previous tone left inline, once.
          if (part.color !== "") {
            part.color = "";
            part.el.style.color = "";
          }
        } else {
          // Colour follows its own curve and saturates at `tintSpan` of the blur
          // range (20% by default), so most words ask for the same string frame
          // after frame. Comparing first turns those into no writes at all.
          const color = liquidColor(blur, part.max, o.tintSpan, part.alpha);
          if (color !== part.color) {
            part.color = color;
            part.el.style.color = color;
          }
        }

        if (!part.svg) {
          const px = blur > 0 ? blurToCssPx(blur) : 0;
          part.el.style.filter = px > 0 ? `blur(${px.toFixed(2)}px)` : "";
          return;
        }

        if (blur === 0) part.svg.sharpen();
        else part.svg.setBlur(blur, part.max);
      };

      /** Paint a word from its own progress, skipping the curve at rest. */
      const paintAt = (part: Part, progress: number) => {
        if (progress <= 0) paint(part, part.max);
        else if (progress >= 1) paint(part, 0);
        else paint(part, blurForProgress(progress, part.max));
      };

      /**
       * Read phase. A 200-word paragraph below the fold used to hold 200
       * composited layers from mount, which slowed every other animation on
       * the page; here it is plain text until it is nearly on screen.
       */
      const measure = (viewport: number) => {
        if (settled) return;

        const rect = root.getBoundingClientRect();
        top = rect.top;
        height = rect.height;

        const scroller = resolveScrollContainer();
        let nextBottomBlend = 0;
        if (scroller && rect.top < viewport && rect.bottom > 0) {
          const maxScroll = Math.max(
            0,
            scroller.scrollHeight - scroller.clientHeight
          );
          const remaining = Math.max(0, maxScroll - scroller.scrollTop);
          if (remaining < 80) {
            nextBottomBlend = 1 - remaining / 80;
          }
        }
        bottomBlend = nextBottomBlend;

        const margin = viewport * LIQUID.reach;
        if (rect.bottom < -margin || rect.top > viewport + margin) {
          if (state === "awake") state = "leaving";
          return;
        }

        if (state !== "awake" || dirty) {
          state = "awake";
          dirty = false;
          prepare();
        }
      };

      /** Write phase. Pure style writes, no geometry reads. */
      const paintFrame = (viewport: number) => {
        if (settled || state === "cold") return;

        if (state === "leaving") {
          state = "cold";
          for (const part of parts) {
            paint(part, 0);
            if (promote) part.el.style.willChange = "";
          }
          // If scrolled past above the viewport under `once`, lock sharp so
          // scrolling back up never re-blurs already-passed copy.
          if (o.once && top < 0) {
            settled = true;
          }
          return;
        }

        if (o.reveal === "line") {
          let progress = Math.max(
            blockProgress(top, viewport, range),
            bottomBlend
          );
          if (o.once) {
            maxProgress = Math.max(maxProgress, progress);
            progress = maxProgress;
          }
          paintAt(parts[0], progress);
          if (o.once && progress >= 1) {
            settled = true;
            if (promote) parts[0].el.style.willChange = "";
          }
          return;
        }

        let progress = Math.max(
          cascadeProgress(top, height, viewport, range),
          bottomBlend
        );
        if (o.once) {
          maxProgress = Math.max(maxProgress, progress);
          progress = maxProgress;
        }
        // A cascade leaves most words parked at an endpoint on any frame;
        // the early exits above keep them off the curve entirely.
        for (const part of parts) {
          paintAt(part, segmentProgress(progress, part));
        }
        if (o.once && progress >= 1) {
          settled = true;
          if (promote) {
            for (const part of parts) part.el.style.willChange = "";
          }
        }
      };

      const task = {
        measure,
        paint: paintFrame,
        invalidate: () => {
          dirty = true;
        },
      };

      // First frame immediately, so the text is correct before any scroll.
      const viewport = window.innerHeight || 1;
      measure(viewport);
      paintFrame(viewport);

      const unregister = registerLiquidTask(root, task);

      let alive = true;
      const fonts = document.fonts;
      if (fonts?.ready) {
        void fonts.ready
          .then(() => {
            if (!alive) return;
            dirty = true;
            requestLiquidFlush();
          })
          .catch(() => undefined);
      }

      cleanup = () => {
        alive = false;
        unregister();
        defs?.destroy();
        for (const part of parts) {
          part.svg = null;
          part.el.style.filter = "";
          part.el.style.color = "";
          part.el.style.willChange = "";
        }
      };
    };

    mount();

    const onMotionChange = () => mount();
    motion.addEventListener("change", onMotionChange);

    return () => {
      motion.removeEventListener("change", onMotionChange);
      cleanup?.();
    };
  }, [
    rootRef,
    options.reveal,
    options.engine,
    options.intensity,
    options.stagger,
    options.tintSpan,
    options.scrollRange?.start,
    options.scrollRange?.end,
    options.once,
    options.resetKey,
  ]);
}
