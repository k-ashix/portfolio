"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

const OVERSCROLL_THRESHOLD_PX = 300;
const TOUCH_OVERSCROLL_THRESHOLD_PX = 140;
/**
 * Minimum quiet gap (ms) after hitting a scroll boundary before overscroll
 * accumulation arms. Continuous wheel/trackpad inertia events (< 165ms apart)
 * from the scroll that landed on the boundary are ignored so momentum never
 * triggers an accidental exit.
 */
const INERTIA_BREAK_MS = 165;
const IDLE_RESET_MS = 420;
const OPEN_GRACE_MS = 550;
const BOUNDARY_EPSILON_PX = 2;

export interface UseBoundaryOverscrollOptions {
  scrollRef: RefObject<HTMLElement | null>;
  topEdgeRef: RefObject<HTMLElement | null>;
  bottomEdgeRef: RefObject<HTMLElement | null>;
  isOpen: boolean;
  onTopThreshold: () => void;
  onBottomThreshold?: () => void;
}

/**
 * Tracks deliberate overscroll at the top (`scrollTop <= 0`) and bottom
 * (`scrollTop + clientHeight >= scrollHeight`) boundaries of a CoverSheet.
 *
 * Uses an inertia-break gate (`INERTIA_BREAK_MS`) so residual trackpad/wheel
 * momentum hitting a boundary never triggers an accidental exit, while a
 * deliberate pull after pausing accumulates cleanly.
 *
 * Edge cue bars are updated directly via refs so overscroll accumulation
 * never triggers React re-renders of the CoverSheet content tree.
 */
export function useBoundaryOverscroll({
  scrollRef,
  topEdgeRef,
  bottomEdgeRef,
  isOpen,
  onTopThreshold,
  onBottomThreshold,
}: UseBoundaryOverscrollOptions): void {
  const topCallbackRef = useRef(onTopThreshold);
  const bottomCallbackRef = useRef(onBottomThreshold);
  useEffect(() => {
    topCallbackRef.current = onTopThreshold;
    bottomCallbackRef.current = onBottomThreshold;
  }, [onTopThreshold, onBottomThreshold]);

  useEffect(() => {
    const paintEdges = (topProgress: number, bottomProgress: number) => {
      const topEl = topEdgeRef.current;
      if (topEl) {
        topEl.style.transform = `scaleX(${topProgress})`;
        topEl.style.opacity = topProgress > 0 ? "0.35" : "0";
      }
      const bottomEl = bottomEdgeRef.current;
      if (bottomEl) {
        bottomEl.style.transform = `scaleX(${bottomProgress})`;
        bottomEl.style.opacity = bottomProgress > 0 ? "0.35" : "0";
      }
    };

    if (!isOpen) {
      paintEdges(0, 0);
      return;
    }

    const el = scrollRef.current;
    if (!el) return;

    let topAccum = 0;
    let bottomAccum = 0;
    let topArmed = false;
    let bottomArmed = false;
    let lastTopBoundaryEventAt: number | null = null;
    let lastBottomBoundaryEventAt: number | null = null;
    let triggered = false;
    let resetTimer: number | null = null;
    let touchStartY: number | null = null;
    const openedAt = performance.now();

    const clearResetTimer = () => {
      if (resetTimer !== null) {
        window.clearTimeout(resetTimer);
        resetTimer = null;
      }
    };

    const resetProgress = () => {
      topAccum = 0;
      bottomAccum = 0;
      clearResetTimer();
      paintEdges(0, 0);
    };

    const scheduleReset = () => {
      clearResetTimer();
      resetTimer = window.setTimeout(() => {
        topAccum = 0;
        bottomAccum = 0;
        paintEdges(0, 0);
      }, IDLE_RESET_MS);
    };

    const readBoundaries = () => {
      const atTop = el.scrollTop <= BOUNDARY_EPSILON_PX;
      const atBottom =
        el.scrollTop + el.clientHeight >= el.scrollHeight - BOUNDARY_EPSILON_PX;

      if (!atTop) {
        topArmed = false;
        lastTopBoundaryEventAt = null;
      }
      if (!atBottom) {
        bottomArmed = false;
        lastBottomBoundaryEventAt = null;
      }

      return { atTop, atBottom };
    };

    const applyDelta = (
      deltaY: number,
      thresholdPx: number,
      isTouch: boolean
    ) => {
      if (triggered) return;
      const now = performance.now();
      const { atTop, atBottom } = readBoundaries();
      if (now - openedAt < OPEN_GRACE_MS) return;

      if (deltaY < 0 && atTop) {
        if (!topArmed) {
          const quietGap =
            lastTopBoundaryEventAt !== null &&
            now - lastTopBoundaryEventAt >= INERTIA_BREAK_MS;

          // Touch starts a fresh finger gesture on touchstart; wheel/trackpad
          // must see a quiet gap >= INERTIA_BREAK_MS to prove inertia ended.
          if (isTouch || quietGap) {
            topArmed = true;
          } else {
            lastTopBoundaryEventAt = now;
            return;
          }
        }

        lastTopBoundaryEventAt = now;
        bottomAccum = 0;
        topAccum = Math.min(thresholdPx, topAccum + Math.abs(deltaY));
        const nextTop = topAccum / thresholdPx;
        paintEdges(nextTop, 0);

        if (topAccum >= thresholdPx) {
          triggered = true;
          clearResetTimer();
          topCallbackRef.current();
          return;
        }
        scheduleReset();
        return;
      }

      if (deltaY > 0 && atBottom && bottomCallbackRef.current) {
        if (!bottomArmed) {
          const quietGap =
            lastBottomBoundaryEventAt !== null &&
            now - lastBottomBoundaryEventAt >= INERTIA_BREAK_MS;

          if (isTouch || quietGap) {
            bottomArmed = true;
          } else {
            lastBottomBoundaryEventAt = now;
            return;
          }
        }

        lastBottomBoundaryEventAt = now;
        topAccum = 0;
        bottomAccum = Math.min(thresholdPx, bottomAccum + deltaY);
        const nextBottom = bottomAccum / thresholdPx;
        paintEdges(0, nextBottom);

        if (bottomAccum >= thresholdPx) {
          triggered = true;
          clearResetTimer();
          bottomCallbackRef.current();
          return;
        }
        scheduleReset();
        return;
      }

      if (topAccum > 0 || bottomAccum > 0) {
        resetProgress();
      }
    };

    const handleScroll = () => {
      const now = performance.now();
      const { atTop, atBottom } = readBoundaries();
      if (atTop && lastTopBoundaryEventAt === null) {
        lastTopBoundaryEventAt = now;
      }
      if (atBottom && lastBottomBoundaryEventAt === null) {
        lastBottomBoundaryEventAt = now;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 0.5) return;
      applyDelta(e.deltaY, OVERSCROLL_THRESHOLD_PX, false);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
        const { atTop, atBottom } = readBoundaries();
        if (atTop) topArmed = true;
        if (atBottom) bottomArmed = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartY === null || e.touches.length !== 1) return;
      const currentY = e.touches[0].clientY;
      const deltaY = touchStartY - currentY;
      touchStartY = currentY;
      applyDelta(deltaY, TOUCH_OVERSCROLL_THRESHOLD_PX, true);
    };

    const handleTouchEnd = () => {
      touchStartY = null;
      if (!triggered && (topAccum > 0 || bottomAccum > 0)) {
        scheduleReset();
      }
    };

    // If the sheet opens already at top (and doesn't overflow, at bottom too),
    // seed the boundary timestamps so a user resting at top/bottom can pull
    // immediately after OPEN_GRACE_MS without needing an extra dead event.
    const initialNow = performance.now();
    const initial = readBoundaries();
    if (initial.atTop) lastTopBoundaryEventAt = initialNow;
    if (initial.atBottom) lastBottomBoundaryEventAt = initialNow;

    el.addEventListener("scroll", handleScroll, { passive: true });
    el.addEventListener("wheel", handleWheel, { passive: true });
    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchmove", handleTouchMove, { passive: true });
    el.addEventListener("touchend", handleTouchEnd, { passive: true });
    el.addEventListener("touchcancel", handleTouchEnd, { passive: true });

    return () => {
      clearResetTimer();
      paintEdges(0, 0);
      el.removeEventListener("scroll", handleScroll);
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
      el.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [isOpen, scrollRef, topEdgeRef, bottomEdgeRef]);
}
