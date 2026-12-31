import * as THREE from "three";
import { TrailPathSample } from "../trail/trailPath";

export type PencilColorPreset = "crimson";
export type PencilColorId = PencilColorPreset;

export const DEFAULT_PENCIL_COLOR_ID: PencilColorId = "crimson";

export const PENCIL_COLOR_HEX: Record<PencilColorPreset, string> = {
  crimson: "#c42318",
};

export interface PencilPathConfig {
  /** Base diagonal tilt angle in radians around Z axis (negative tilts barrel into the top-right corner) */
  baseTiltZ?: number;
  /** Slight forward pitch in radians around X axis */
  basePitchX?: number;
  /** Axial orientation around the pencil shaft in radians (static so front branding never rotates) */
  baseRollY?: number;
  /** Overall length of the huge pencil in world units so its top extends out of the frame */
  scale?: number;
  /** Radial thickness multiplier (~6-8px thinner than 1.58 while still feeling oversized) */
  radiusScale?: number;
  /** Tactile feedback amplitude (0.0 keeps the pencil 100% static without shake or vibration) */
  tactileAmplitude?: number;
}

export interface PencilPoseSample {
  tipPosition: THREE.Vector3;
  rotation: THREE.Euler;
  scale: number;
  radiusScale: number;
  contactPressure: number;
  tactileVibration: number;
}

export const DEFAULT_PENCIL_PATH_CONFIG: Required<PencilPathConfig> = {
  // Tilted ~1.7 degrees more upright on the top side (-0.33 rad) so the pencil
  // barrel holds the top-right edge corner of the screen properly
  baseTiltZ: -0.33,
  basePitchX: 0.05,
  // Fixed axial angle so the clean front facet with "ASHISH" branding faces the viewer statically
  baseRollY: 3.92,
  // Oversized length (5.4 world units in a 3.2u tall viewport) so only the partial
  // lower pencil (graphite tip, wood cone, and lower "ASHISH" barrel) is inside the frame
  scale: 5.4,
  // 6 to 8 px thinner than the previous 1.58 radiusScale while maintaining its exact position
  radiusScale: 1.38,
  // Policy: Pencil never rotates, shakes, wiggles, or vibrates during the loop
  tactileAmplitude: 0.0,
};

/**
 * Immutable static Euler orientation for the default pencil configuration.
 * Decouples static orientation from per-frame tip translation.
 */
export const STATIC_PENCIL_ROTATION = new THREE.Euler(
  DEFAULT_PENCIL_PATH_CONFIG.basePitchX,
  DEFAULT_PENCIL_PATH_CONFIG.baseRollY,
  DEFAULT_PENCIL_PATH_CONFIG.baseTiltZ,
  "ZXY"
);

/**
 * Computes the partial pencil's 3D pose anchored at the trail's active tip sample.
 * Decoupled design:
 * - Rotation and scale are 100% static (the pencil never rotates on its axis or vibrates).
 * - Only `tipPosition` translates in lockstep with the camera and active trail tip.
 */
export function evaluatePencilPoseAtSample(
  tipSample: TrailPathSample,
  _isMoving = true,
  _speedMultiplier = 1.0,
  config: PencilPathConfig = {}
): PencilPoseSample {
  const cfg = { ...DEFAULT_PENCIL_PATH_CONFIG, ...config };

  const isDefaultRotation =
    cfg.basePitchX === DEFAULT_PENCIL_PATH_CONFIG.basePitchX &&
    cfg.baseRollY === DEFAULT_PENCIL_PATH_CONFIG.baseRollY &&
    cfg.baseTiltZ === DEFAULT_PENCIL_PATH_CONFIG.baseTiltZ;

  const rotation = isDefaultRotation
    ? STATIC_PENCIL_ROTATION
    : new THREE.Euler(cfg.basePitchX, cfg.baseRollY, cfg.baseTiltZ, "ZXY");

  return {
    tipPosition: tipSample.position.clone(),
    rotation,
    scale: cfg.scale,
    radiusScale: cfg.radiusScale,
    contactPressure: tipSample.physics?.contactPressure ?? tipSample.pressure,
    tactileVibration: 0,
  };
}
