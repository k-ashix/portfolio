/**
 * Pure motion math for `MediaSeam` scroll-linked unfold reveal.
 *
 * Values match the measured reference behavior: each image starts at
 * `scale(0.8) rotateX(40deg)` and reaches `scale(1) rotateX(0deg)` over
 * 420px of scroll once its layout top meets the visible scroll bottom.
 */

// --- CONSTANTS & TYPES ---

export const REVEAL_MOTION = {
  range: 420,
  fromScale: 0.8,
  toScale: 1,
  fromTiltDeg: 40,
  toTiltDeg: 0,
} as const;

export interface RevealPose {
  /** 0 = entering at the bottom of the visible scroll area, 1 = fully unfolded. */
  readonly progress: number;
  readonly scale: number;
  /** CSS `rotateX` angle in degrees. */
  readonly tilt: number;
}

// --- CONSTANTS & TYPES (END) ---

// --- UNFOLD MATH ---

export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/**
 * Computes the unfold pose from the frame's untransformed layout top relative
 * to the viewport and the bottom edge of the visible scroll area.
 */
export function getRevealPose(
  topInViewport: number,
  visibleBottom: number,
  range: number = REVEAL_MOTION.range
): RevealPose {
  const travel =
    Number.isFinite(range) && range > 0 ? range : REVEAL_MOTION.range;
  const progress = clampProgress((visibleBottom - topInViewport) / travel);

  return {
    progress,
    scale:
      REVEAL_MOTION.fromScale +
      (REVEAL_MOTION.toScale - REVEAL_MOTION.fromScale) * progress,
    tilt:
      REVEAL_MOTION.fromTiltDeg +
      (REVEAL_MOTION.toTiltDeg - REVEAL_MOTION.fromTiltDeg) * progress,
  };
}

/** Serializes a pose into the CSS transform applied to the media frame. */
export function getRevealTransform(pose: RevealPose): string {
  return `scale(${pose.scale.toFixed(4)}) rotateX(${pose.tilt.toFixed(3)}deg)`;
}

// --- UNFOLD MATH (END) ---
