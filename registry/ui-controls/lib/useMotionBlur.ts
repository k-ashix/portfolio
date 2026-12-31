import React, { useEffect, useMemo, useRef, useState } from "react";

export type MotionBlurDirection = "top-to-bottom" | "bottom-to-top";

export interface UseMotionBlurOptions {
  /** Whether the target UI element (e.g. dropdown menu) is open/visible */
  open: boolean;
  /** Transition duration in milliseconds (default: 220ms) */
  durationMs?: number;
  /** Peak vertical motion blur intensity factor during transition (default: 2.6) */
  maxVerticalBlur?: number;
  /** Vertical travel distance in pixels (default: 8px) */
  travelDistancePx?: number;
  /** Direction when entering/opening (default: 'top-to-bottom') */
  entryDirection?: MotionBlurDirection;
  /** Direction when exiting/closing (default: 'bottom-to-top') */
  exitDirection?: MotionBlurDirection;
}

export interface ComputedMotionBlurState {
  /** Current transition direction ('top-to-bottom' on entry, 'bottom-to-top' on exit) */
  direction: MotionBlurDirection;
  /** Whether the element is currently in motion between states */
  isMoving: boolean;
  /** Computed vertical blur radius in pixels for the directional ghost trail */
  blurPx: number;
  /** Hardware-accelerated container style (never mutates backdrop-filter root with SVG filters) */
  containerStyle: React.CSSProperties;
  /** Directional vertical ghost trail style active only during motion */
  trailStyle: React.CSSProperties;
  /** Semantic data and ARIA attributes for the animated container */
  motionAttrs: {
    "data-motion-direction": MotionBlurDirection;
    "data-motion-active": "true" | "false";
    "aria-hidden": boolean;
  };
}

/**
 * Pure deterministic calculation of directional motion-blur styles and attributes
 * for both entry ('top-to-bottom') and exit ('bottom-to-top') transitions.
 */
export function computeMotionBlurState(
  open: boolean,
  isMoving: boolean,
  options: Omit<UseMotionBlurOptions, "open"> = {}
): ComputedMotionBlurState {
  const {
    durationMs = 220,
    maxVerticalBlur = 2.6,
    travelDistancePx = 8,
    entryDirection = "top-to-bottom",
    exitDirection = "bottom-to-top",
  } = options;

  const direction: MotionBlurDirection = open ? entryDirection : exitDirection;
  const blurPx = Number(
    Math.max(1.5, Math.min(6, maxVerticalBlur * 1.35)).toFixed(1)
  );

  const closedOffsetY =
    exitDirection === "bottom-to-top" ? -travelDistancePx : travelDistancePx;
  const trailOffsetY = direction === "top-to-bottom" ? -4 : 4;
  const trailScaleY = direction === "top-to-bottom" ? 1.04 : 0.96;

  const containerStyle: React.CSSProperties = {
    transitionProperty: "transform, opacity",
    transitionDuration: `${durationMs}ms`,
    transitionTimingFunction: open
      ? "cubic-bezier(0.22, 1, 0.36, 1)"
      : "cubic-bezier(0.32, 0, 0.2, 1)",
    transform: open
      ? "translate3d(0, 0px, 0) scale3d(1, 1, 1)"
      : `translate3d(0, ${closedOffsetY}px, 0) scale3d(0.96, 0.92, 1)`,
    boxShadow: "none",
    filter: "none",
    backdropFilter: "none",
  };

  const trailStyle: React.CSSProperties = {
    transitionDuration: `${Math.round(durationMs * 0.65)}ms`,
    opacity: isMoving ? 0.28 : 0,
    transform: isMoving
      ? `translate3d(0, ${trailOffsetY}px, 0) scaleY(${trailScaleY})`
      : "none",
    filter: "none",
    boxShadow: "none",
    backdropFilter: "none",
  };

  return {
    direction,
    isMoving,
    blurPx,
    containerStyle,
    trailStyle,
    motionAttrs: {
      "data-motion-direction": direction,
      "data-motion-active": isMoving ? "true" : "false",
      "aria-hidden": !open,
    },
  };
}

/**
 * Reusable React hook that provides smooth, cinematic directional motion-blur
 * transitions for UI elements like dropdown menus, handling both entry
 * ('top-to-bottom') and exit ('bottom-to-top') directions without backdrop-filter jitter.
 */
export function useMotionBlur(
  options: UseMotionBlurOptions
): ComputedMotionBlurState {
  const {
    open,
    durationMs = 220,
    maxVerticalBlur = 2.6,
    travelDistancePx = 8,
    entryDirection = "top-to-bottom",
    exitDirection = "bottom-to-top",
  } = options;

  const prevOpenRef = useRef<boolean>(open);
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    if (prevOpenRef.current === open) {
      return;
    }
    prevOpenRef.current = open;
    setIsMoving(true);

    const timer = window.setTimeout(() => {
      setIsMoving(false);
    }, durationMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [open, durationMs]);

  return useMemo(
    () =>
      computeMotionBlurState(open, isMoving, {
        durationMs,
        maxVerticalBlur,
        travelDistancePx,
        entryDirection,
        exitDirection,
      }),
    [
      open,
      isMoving,
      durationMs,
      maxVerticalBlur,
      travelDistancePx,
      entryDirection,
      exitDirection,
    ]
  );
}

export default useMotionBlur;
