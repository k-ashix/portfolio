import * as THREE from "three";
import {
  ComputedTrailPath,
  TrailPathSample,
  sampleTrailAtArcLength,
} from "../trail/trailPath";

export interface GirlPathConfig {
  /** Starting offset from the beginning of the trail (in world arc-length units) */
  startArcOffset?: number;
  /** Minimum following distance behind the active pencil tip so she stays in the left 70% zone */
  minFollowDistanceFromTip?: number;
  /** Maximum following distance behind the pencil tip so she stays inside the left 70% zone */
  maxFollowDistanceFromTip?: number;
  /** Stride cycle frequency in radians per world unit walked */
  strideFrequency?: number;
  /** Character height scale multiplier */
  scale?: number;
}

export interface GirlRouteSample {
  trailSample: TrailPathSample;
  girlArcLength: number;
  distanceWalked: number;
  distanceToPencilTip: number;
  slopeAngle: number;
}

export const DEFAULT_GIRL_PATH_CONFIG: Required<GirlPathConfig> = {
  startArcOffset: 0.35,
  // Constant follow distance behind the pencil tip so there is zero "sleepy steering"
  // or catch-up acceleration during the first 3 seconds of the animation
  minFollowDistanceFromTip: 0.58,
  maxFollowDistanceFromTip: 0.58,
  strideFrequency: 5.2,
  scale: 1.0,
};

/**
 * Evaluates the girl's synchronized position along the developing unified trail.
 * Keeps her positioned at a steady follow distance in the left 70% area of the viewport
 * behind the partial pencil from the very first frame.
 */
export function evaluateGirlRoute(
  path: ComputedTrailPath,
  activeTrailArcLength: number,
  progress: number,
  config: GirlPathConfig = {}
): GirlRouteSample {
  const cfg = { ...DEFAULT_GIRL_PATH_CONFIG, ...config };

  const clampedProgress = THREE.MathUtils.clamp(progress, 0, 1);
  const targetFollowGap = THREE.MathUtils.lerp(
    cfg.maxFollowDistanceFromTip,
    cfg.minFollowDistanceFromTip,
    clampedProgress
  );

  const desiredArc = Math.max(
    cfg.startArcOffset,
    activeTrailArcLength - targetFollowGap
  );

  const maxAllowedArc = Math.max(0.05, activeTrailArcLength - 0.38);
  const girlArcLength = THREE.MathUtils.clamp(
    desiredArc,
    Math.min(cfg.startArcOffset, maxAllowedArc),
    maxAllowedArc
  );

  const distanceWalked = Math.max(0, girlArcLength - cfg.startArcOffset);
  const distanceToPencilTip = Math.max(0, activeTrailArcLength - girlArcLength);
  const trailSample = sampleTrailAtArcLength(path, girlArcLength);
  const slopeAngle = Math.atan2(trailSample.tangent.y, trailSample.tangent.x);

  return {
    trailSample,
    girlArcLength,
    distanceWalked,
    distanceToPencilTip,
    slopeAngle,
  };
}
