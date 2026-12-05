"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

const OVERSCROLL_THRESHOLD_PX = 260;
const TOUCH_OVERSCROLL_THRESHOLD_PX = 120;
/**
 * Minimum quiet gap (ms) after hitting a scroll boundary before overscroll
 * accumulation arms. Continuous wheel/trackpad inertia events (< 140ms apart)
 * from the scroll that landed on the boundary are ignored so momentum never
 * triggers an accidental exit.
 */
const INERTIA_BREAK_MS = 140;
const IDLE_RESET_MS = 350;
const OPEN_GRACE_MS = 550;
const BOUNDARY_EPSILON_PX = 2;

export interface BoundaryOverscrollState {
  /** Normalized 0..1 progress for upward overscroll at the top boundary. */
  topProgress: number;
  /** Normalized 0..1 progress for downward overscroll at the bottom boundary. */
  bottomProgress: number;
}

export interface UseBoundaryOverscrollOptions {
  scrollRef: RefObject<HTMLElement | null>;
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
 */
export function useBoundaryOverscroll({
  scrollRef,
  isOpen,
  onTopThreshold,
  onBottomThreshold,
}: UseBoundaryOverscrollOptions): BoundaryOverscrollState {
  const [progress, setProgress] = useState<BoundaryOverscrollState>({
    topProgress: 0,
    bottomProgress: 0,
  });

  const topCallbackRef = useRef(onTopThreshold);
  const bottomCallbackRef = useRef(onBottomThreshold);
  useEffect(() => {
    topCallbackRef.current = onTopThreshold;
    bottomCallbackRef.current = onBottomThreshold;
  }, [onTopThreshold, onBottomThreshold]);

  useEffect(() => {
    if (!isOpen) return;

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
      setProgress({ topProgress: 0, bottomProgress: 0 });
    };

    const scheduleReset = () => {
      clearResetTimer();
      resetTimer = window.setTimeout(() => {
        topAccum = 0;
        bottomAccum = 0;
        setProgress({ topProgress: 0, bottomProgress: 0 });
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
        setProgress({ topProgress: nextTop, bottomProgress: 0 });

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
        setProgress({ topProgress: 0, bottomProgress: nextBottom });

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

    return () => {
      clearResetTimer();
      el.removeEventListener("scroll", handleScroll);
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isOpen, scrollRef]);

  return isOpen ? progress : { topProgress: 0, bottomProgress: 0 };
}
