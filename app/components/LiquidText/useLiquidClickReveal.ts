"use client";

import { useEffect, useRef, type RefObject } from "react";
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
const UNREVEALED_OPACITY = 0.45;
const CLICK_BLUR_MULTIPLIER = LIQUID.headEm * 1.45;

function paintPart(part: ClickPart, progress: number) {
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

  const opacity =
    progress >= 1
      ? 1
      : UNREVEALED_OPACITY + (1 - UNREVEALED_OPACITY) * progress;
  part.el.style.opacity = opacity >= 0.999 ? "" : opacity.toFixed(3);
}

/**
 * Applies `LiquidText`'s SVG gooey filter (or CSS blur fallback on WebKit)
 * while `revealed` is `false`, and cascades a calm, overlapping word-by-word
 * reveal (`0 -> 1`) when `revealed` becomes `true` without tearing down the
 * filter definitions mid-transition (preventing a 1-frame sharp flash).
 */
export function useLiquidClickReveal(
  rootRef: RefObject<HTMLElement | null>,
  revealed: boolean
): void {
  const controllerRef = useRef<{
    startReveal: () => void;
    reset: () => void;
    stopAnimation: () => void;
  } | null>(null);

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
      controllerRef.current = null;
      return;
    }

    const gooey = supportsLiquidFilter();
    const defs = gooey ? createLiquidDefs(root) : null;
    // Wide 0.52 overlap keeps consecutive words gliding as one calm wave.
    const segments = cascadeSegments(targets.length, 0.52);

    const parts: ClickPart[] = targets.map((el, index) => {
      const fontSize =
        Number.parseFloat(window.getComputedStyle(el).fontSize) || 24;
      const max = maxBlurForFont(fontSize, CLICK_BLUR_MULTIPLIER, 1);
      const svg = defs ? defs.create(el) : null;
      svg?.setRegion(max);
      const part: ClickPart = {
        el,
        max,
        at: segments[index].at,
        win: segments[index].win,
        svg,
      };
      paintPart(part, revealed ? 1 : 0);
      return part;
    });

    let activeControls: ReturnType<typeof animate> | null = null;

    const stopAnimation = () => {
      activeControls?.stop();
      activeControls = null;
      for (const part of parts) {
        part.el.style.willChange = "";
      }
    };

    controllerRef.current = {
      startReveal: () => {
        stopAnimation();
        for (const part of parts) {
          part.el.style.willChange = "filter, opacity";
        }
        activeControls = animate(0, 1, {
          duration: 1.65,
          ease: CALM_WAVE_EASE,
          onUpdate: (overall) => {
            for (const part of parts) {
              paintPart(part, segmentProgress(overall, part));
            }
          },
          onComplete: () => {
            for (const part of parts) {
              paintPart(part, 1);
              part.el.style.willChange = "";
            }
            activeControls = null;
          },
        });
      },
      reset: () => {
        stopAnimation();
        for (const part of parts) {
          paintPart(part, 0);
        }
      },
      stopAnimation,
    };

    return () => {
      stopAnimation();
      defs?.destroy();
      for (const part of parts) {
        part.el.style.filter = "";
        part.el.style.opacity = "";
        part.el.style.willChange = "";
      }
      controllerRef.current = null;
    };
    // Mount/unmount only; `revealed` transitions are driven below without
    // recreating SVG `<filter>` defs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootRef]);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;

    if (revealed) {
      controller.startReveal();
    } else {
      controller.reset();
    }

    return () => {
      controller.stopAnimation();
    };
  }, [revealed]);
}
