"use client";

import { flushSync } from "react-dom";
import {
  HERO_PIXEL_COLS,
  HERO_PIXEL_MASK_RTL_URL,
  HERO_PIXEL_MASK_URL,
  HERO_PIXEL_ROWS,
  PIXEL_DURATION_MS,
  PIXEL_FRAME_COUNT,
  PIXEL_MAX_FRAME,
  isPixelMaskDecoded,
  pixelSCurveOffset,
  preloadPixelMask,
} from "@/app/lib/pixel-mask";

// --- PUBLIC TYPES ---

export type ThemeRevealMode = "circle" | "pixel";
export type ThemeRevealDirection = "ltr" | "rtl";

// --- PUBLIC TYPES (END) ---

export function preloadHeroPixelMask(
  direction?: ThemeRevealDirection
): Promise<void> {
  if (direction === "rtl") return preloadPixelMask(HERO_PIXEL_MASK_RTL_URL);
  if (direction === "ltr") return preloadPixelMask(HERO_PIXEL_MASK_URL);
  return Promise.all([
    preloadPixelMask(HERO_PIXEL_MASK_URL),
    preloadPixelMask(HERO_PIXEL_MASK_RTL_URL),
  ]).then(() => undefined);
}

const CIRCLE_DURATION_MS = 560;
const CIRCLE_EASING = "cubic-bezier(0.4, 0, 0.2, 1)";

interface ViewTransitionLike {
  finished: Promise<void>;
  ready: Promise<void>;
  skipTransition: () => void;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (
    update: () => void | Promise<void>
  ) => ViewTransitionLike;
};

// Incremented per switch so a stale transition never paints over a newer one.
let run = 0;
let activeTransition: ViewTransitionLike | null = null;
let activeAnimation: Animation | null = null;

function clearRevealState() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  delete root.dataset.themeSwitching;
  delete root.dataset.themeReveal;
  delete root.dataset.themeRevealDir;
  root.style.removeProperty("--theme-pixel-mask-size");
  root.style.removeProperty("--theme-pixel-mask-pos");
}

function computePixelMaskGeometry() {
  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const dpr = window.devicePixelRatio || 1;
  const unit = Math.max(vw / HERO_PIXEL_COLS, vh / HERO_PIXEL_ROWS);
  const snappedUnit = Math.ceil(unit * dpr) / dpr;
  const frameW = snappedUnit * HERO_PIXEL_COLS;
  const frameH = snappedUnit * HERO_PIXEL_ROWS;
  const offsetX = Math.round(((vw - frameW) / 2) * dpr) / dpr;
  const offsetY = Math.round(((vh - frameH) / 2) * dpr) / dpr;

  const positions = Array.from({ length: PIXEL_FRAME_COUNT }, (_, frame) => {
    const x = Math.round((offsetX - frame * frameW) * dpr) / dpr;
    return `${x}px ${offsetY}px`;
  });

  return {
    size: `${frameW * PIXEL_FRAME_COUNT}px ${frameH}px`,
    start: positions[0],
    end: positions[PIXEL_MAX_FRAME],
    positions,
  };
}

/**
 * Generates discrete frame keyframes whose timing follows a blended
 * inverse-sine S-curve so frames ease in gently, glide through the middle,
 * and settle calmly onto the solid final frame without scrolling sideways.
 */
function buildPixelKeyframes(positions: string[]): Keyframe[] {
  return positions.map((pos, index) => {
    const offset = pixelSCurveOffset(index / PIXEL_MAX_FRAME);

    return {
      offset,
      maskPosition: pos,
      webkitMaskPosition: pos,
      easing: index < PIXEL_MAX_FRAME ? "step-end" : "linear",
    };
  });
}

export function cancelActiveThemeReveal() {
  run += 1;
  if (activeAnimation) {
    activeAnimation.cancel();
    activeAnimation = null;
  }
  if (activeTransition) {
    activeTransition.skipTransition();
    activeTransition = null;
  }
  clearRevealState();
}

export function revealTheme(
  apply: () => void,
  origin: HTMLElement | null,
  mode: ThemeRevealMode = "circle",
  direction: ThemeRevealDirection = "ltr"
) {
  const doc = document as ViewTransitionDocument;
  const root = document.documentElement;
  if (
    !doc.startViewTransition ||
    !origin ||
    !origin.isConnected ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    cancelActiveThemeReveal();
    apply();
    return;
  }

  const id = ++run;
  if (activeAnimation) {
    activeAnimation.cancel();
    activeAnimation = null;
  }
  if (activeTransition) {
    activeTransition.skipTransition();
    activeTransition = null;
  }

  const startTransition = () => {
    if (id !== run) return;

    let circleFrom = "";
    let circleTo = "";
    let pixelGeom: ReturnType<typeof computePixelMaskGeometry> | null = null;

    if (mode === "pixel") {
      pixelGeom = computePixelMaskGeometry();
      root.dataset.themeReveal = "pixel";
      root.dataset.themeRevealDir = direction;
      root.style.setProperty("--theme-pixel-mask-size", pixelGeom.size);
      root.style.setProperty("--theme-pixel-mask-pos", pixelGeom.start);
    } else {
      delete root.dataset.themeReveal;
      delete root.dataset.themeRevealDir;
      root.style.removeProperty("--theme-pixel-mask-size");
      root.style.removeProperty("--theme-pixel-mask-pos");
      // Circle origin: centre of the clicked element.
      // Radius: far enough to reach the farthest viewport corner.
      const { left, top, width, height } = origin.getBoundingClientRect();
      const cx = left + width / 2;
      const cy = top + height / 2;
      const radius = Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy)
      );
      circleFrom = `circle(0px at ${cx}px ${cy}px)`;
      circleTo = `circle(${radius}px at ${cx}px ${cy}px)`;
    }

    root.dataset.themeSwitching = "true";

    let transition: ViewTransitionLike;
    try {
      transition = doc.startViewTransition(async () => {
        flushSync(() => {
          if (id === run) apply();
        });
        // Yield one microtask so MutationObservers (hover-field, MeshSimulation)
        // snap canvas/SVG colors before the new snapshot is captured.
        await Promise.resolve();
      });
    } catch {
      if (id === run) {
        clearRevealState();
      }
      apply();
      return;
    }

    activeTransition = transition;

    transition.ready
      .then(() => {
        if (id !== run) return;
        const anim = pixelGeom
          ? root.animate(buildPixelKeyframes(pixelGeom.positions), {
              duration: PIXEL_DURATION_MS,
              fill: "both",
              pseudoElement: "::view-transition-new(root)",
            })
          : root.animate(
              {
                clipPath: [circleFrom, circleTo],
              },
              {
                duration: CIRCLE_DURATION_MS,
                easing: CIRCLE_EASING,
                fill: "both",
                pseudoElement: "::view-transition-new(root)",
              }
            );

        activeAnimation = anim;

        if (pixelGeom) {
          const finalPos = pixelGeom.end;
          anim.finished
            .then(() => {
              // Pin the CSS fallback position to the solid final frame so
              // teardown can never flash back to frame 0 (empty).
              if (id === run) {
                root.style.setProperty("--theme-pixel-mask-pos", finalPos);
              }
            })
            .catch(() => {
              // Ignore AbortError when interrupted by a newer switch.
            });
        }
      })
      .catch(() => {
        // If the transition is skipped, the commit still applies the theme.
      });

    transition.finished
      .catch(() => {
        // Ignore AbortError caused by skipTransition() on rapid repeated clicks.
      })
      .finally(() => {
        if (id === run) {
          activeAnimation = null;
          activeTransition = null;
          clearRevealState();
        }
      });
  };

  const heroMaskUrl =
    direction === "rtl" ? HERO_PIXEL_MASK_RTL_URL : HERO_PIXEL_MASK_URL;
  if (mode === "pixel" && !isPixelMaskDecoded(heroMaskUrl)) {
    void preloadHeroPixelMask(direction).then(startTransition);
    return;
  }

  startTransition();
}
