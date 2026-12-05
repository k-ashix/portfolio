"use client";

import { useEffect, type RefObject } from "react";
import { animate } from "motion/react";
import {
  LIQUID,
  blurForProgress,
  blurToCssPx,
  cascadeSegments,
  maxBlurForFont,
  segmentProgress,
} from "./lib/liquid-math";
import {
  createLiquidDefs,
  supportsLiquidFilter,
  type LiquidFilter,
} from "./lib/svg-filter";

interface ClickPart {
  el: HTMLElement;
  max: number;
  at: number;
  win: number;
  svg: LiquidFilter | null;
}

const CALM_WAVE_EASE: [number, number, number, number] = [0.37, 0, 0.63, 1];

/**
 * Applies `LiquidText`'s SVG gooey filter (or CSS blur fallback on WebKit)
 * while `revealed` is `false`, and cascades a calm, overlapping word-by-word
 * reveal (`0 -> 1`) automatically when `revealed` becomes `true`.
 */
export function useLiquidClickReveal(
  rootRef: RefObject<HTMLElement | null>,
  revealed: boolean
): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>("[data-liquid-part]")
    );
    const targets = nodes.length > 0 ? nodes : [root];

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) {
      for (const el of targets) {
        el.style.filter = "";
        el.style.opacity = "";
      }
      return;
    }

    const gooey = supportsLiquidFilter();
    const defs = gooey ? createLiquidDefs(root) : null;
    // Wide 0.52 overlap keeps consecutive words gliding as one calm wave.
    const segments = cascadeSegments(targets.length, 0.52);

    const parts: ClickPart[] = targets.map((el, index) => {
      const fontSize =
        Number.parseFloat(window.getComputedStyle(el).fontSize) || 24;
      const max = maxBlurForFont(fontSize, LIQUID.headEm * 0.85, 1);
      const svg = defs ? defs.create(el) : null;
      svg?.setRegion(max);
      return {
        el,
        max,
        at: segments[index].at,
        win: segments[index].win,
        svg,
      };
    });

    const paintPart = (part: ClickPart, progress: number) => {
      const blur =
        progress <= 0
          ? part.max
          : progress >= 1
            ? 0
            : blurForProgress(progress, part.max);

      if (part.svg) {
        if (blur <= 0.05) part.svg.sharpen();
        else part.svg.setBlur(blur, part.max);
      } else {
        const px = blur > 0.05 ? blurToCssPx(blur) : 0;
        part.el.style.filter = px > 0 ? `blur(${px.toFixed(2)}px)` : "";
      }

      const opacity = progress >= 1 ? 1 : 0.7 + 0.3 * progress;
      part.el.style.opacity = opacity >= 0.999 ? "" : opacity.toFixed(3);
    };

    if (!revealed) {
      for (const part of parts) {
        paintPart(part, 0);
      }
      return () => {
        defs?.destroy();
        for (const part of parts) {
          part.el.style.filter = "";
          part.el.style.opacity = "";
        }
      };
    }

    const controls = animate(0, 1, {
      duration: 1.65,
      ease: CALM_WAVE_EASE,
      onUpdate: (overall) => {
        for (const part of parts) {
          paintPart(part, segmentProgress(overall, part));
        }
      },
      onComplete: () => {
        for (const part of parts) paintPart(part, 1);
      },
    });

    return () => {
      controls.stop();
      defs?.destroy();
      for (const part of parts) {
        part.el.style.filter = "";
        part.el.style.opacity = "";
      }
    };
  }, [rootRef, revealed]);
}
