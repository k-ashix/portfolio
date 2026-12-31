import React from "react";
import {
  useMotionBlur,
  computeMotionBlurState,
  MotionBlurDirection,
  UseMotionBlurOptions,
  ComputedMotionBlurState,
} from "./useMotionBlur";

export {
  useMotionBlur,
  computeMotionBlurState,
  type MotionBlurDirection,
  type UseMotionBlurOptions,
  type ComputedMotionBlurState,
};

export interface DirectionalMotionBlurProps extends UseMotionBlurOptions {
  /** Additional class names for the outer wrapper */
  className?: string;
  /** Optional data-testid for automated testing */
  testId?: string;
  children: React.ReactNode;
}

/**
 * Reusable GPU-composited directional vertical motion-blur wrapper powered by `useMotionBlur`.
 * - Handles both entry (`top-to-bottom`) and exit (`bottom-to-top`) directions for a jitter-free experience.
 * - Uses pure hardware-accelerated `translate3d` + `scale3d` + `opacity` from
 *   `origin-top-right` paired with a soft vertical directional motion-trail ghost layer.
 */
export const DirectionalMotionBlur: React.FC<DirectionalMotionBlurProps> = ({
  open,
  durationMs = 220,
  maxVerticalBlur = 2.6,
  travelDistancePx = 8,
  entryDirection = "top-to-bottom",
  exitDirection = "bottom-to-top",
  className = "",
  testId,
  children,
}) => {
  const { isMoving, containerStyle, trailStyle, motionAttrs } = useMotionBlur({
    open,
    durationMs,
    maxVerticalBlur,
    travelDistancePx,
    entryDirection,
    exitDirection,
  });

  return (
    <div
      data-testid={testId}
      {...motionAttrs}
      className={`origin-top-right shadow-none ${
        isMoving ? "will-change-[transform,opacity]" : ""
      } ${
        open
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0"
      } ${className}`}
      style={containerStyle}
    >
      {/* Subtle vertical directional motion-blur trail during top-to-bottom / bottom-to-top travel */}
      <div
        data-testid="directional-motion-trail"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-[20px] shadow-none transition-opacity ${
          isMoving ? "" : "hidden"
        }`}
        style={trailStyle}
      />
      {children}
    </div>
  );
};

export default DirectionalMotionBlur;
