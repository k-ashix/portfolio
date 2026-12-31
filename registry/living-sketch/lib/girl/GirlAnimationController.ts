import * as THREE from "three";
import { TrailAnimationState } from "../trail/TrailAnimationController";
import {
  DEFAULT_GIRL_PATH_CONFIG,
  GirlPathConfig,
  evaluateGirlRoute,
} from "./girlPath";
import { GirlHairState, evaluateGirlHairPhysics } from "./GirlHair";
import { evaluateOrganicLegStep } from "./GirlLegs";

export interface GirlAnimationState {
  /** World position of the girl's feet on the graphite line */
  position: THREE.Vector3;
  /** Local slope angle of the trail beneath her feet (radians) */
  slopeAngle: number;
  /** Overall character scale */
  scale: number;
  /** Whether the girl is actively stepping forward */
  isWalking: boolean;
  /** Continuous walk cycle phase in radians (locked to distance walked) */
  walkPhase: number;
  /** Distance walked along the trail from her starting mark */
  distanceWalked: number;
  /** Distance from the girl to the active pencil tip */
  distanceToPencilTip: number;
  /** Synchronized secondary hair dynamics (ponytail sway, bounce, side-lock pendulum, and bang flutter) */
  hair?: GirlHairState;
  /** Articulated limb & reaction parameters for the editable vector character */
  pose: {
    bodyBobY: number;
    bodyLeanAngle: number;
    headTiltAngle: number;
    armSwingAngle: number;
    bowFlutterAngle: number;
    frontLegStride: number;
    frontFootLift: number;
    frontFootPitch?: number;
    frontKneeBend?: number;
    backLegStride: number;
    backFootLift: number;
    backFootPitch?: number;
    backKneeBend?: number;
    blinkAmount: number;
  };
}

export class GirlAnimationController {
  private config: Required<GirlPathConfig>;
  private prevGirlArcLength = -1;

  constructor(config: GirlPathConfig = {}) {
    this.config = { ...DEFAULT_GIRL_PATH_CONFIG, ...config };
  }

  public setConfig(config: GirlPathConfig): void {
    this.config = { ...this.config, ...config };
  }

  public getConfig(): Required<GirlPathConfig> {
    return this.config;
  }

  /**
   * Evaluates the girl's position, smooth hand-drawn walking cycle, and subtle curiosity reactions
   * synchronized with the unified trail and elapsed time.
   */
  public evaluate(
    trailState: TrailAnimationState,
    isPlaying: boolean,
    elapsedTime = 0
  ): GirlAnimationState {
    const path = {
      samples: trailState.revealedSamples,
      totalLength: trailState.totalLength,
      baseRevealRatio: 0.035,
      baseStrokeWidth: trailState.baseStrokeWidth,
      grainIntensity: trailState.grainIntensity,
    };

    const route = evaluateGirlRoute(
      path,
      trailState.activeArcLength,
      trailState.progress,
      this.config
    );

    const arcDelta =
      this.prevGirlArcLength >= 0
        ? Math.abs(route.girlArcLength - this.prevGirlArcLength)
        : 0;
    this.prevGirlArcLength = route.girlArcLength;

    const isWalking =
      (isPlaying &&
        trailState.progress > 0.002 &&
        trailState.progress < 0.998) ||
      arcDelta > 1e-4;

    // Lock stride phase smoothly to distance walked with a gentle low-frequency cadence wave
    const smoothCadenceMod = Math.sin(route.distanceWalked * 0.28 + 1.4) * 0.06;
    const walkPhase =
      route.distanceWalked * this.config.strideFrequency + smoothCadenceMod;
    const strideEnvelope = isWalking
      ? 1.0
      : Math.min(1.0, Math.sin(trailState.progress * Math.PI) * 2.2);

    const frontLeg = evaluateOrganicLegStep(walkPhase, 3.7, strideEnvelope);
    const backLeg = evaluateOrganicLegStep(
      walkPhase + Math.PI,
      41.2,
      strideEnvelope
    );

    // Smooth vertical bob driven by foot lift and step cadence (zero high-frequency shaking)
    const bodyBobY =
      Math.max(frontLeg.lift, backLeg.lift) * 0.28 +
      (0.5 - 0.5 * Math.cos(walkPhase * 2.0)) * 0.0035 * strideEnvelope;

    // Curious forward lean + gentle breathing/watching nod toward the pencil tip
    const breathWave = Math.sin(elapsedTime * 1.45);
    const bodyLeanAngle =
      0.055 + 0.011 * Math.sin(walkPhase - 0.25) * strideEnvelope;
    const headTiltAngle =
      0.24 + // Base downward gaze toward the line and pencil tip
      0.014 * Math.sin(walkPhase - 0.5) * strideEnvelope +
      0.008 * breathWave;

    // Subtle striped sleeve arm & red ribbon bow secondary motion
    const armSwingAngle =
      0.025 * Math.cos(walkPhase) * strideEnvelope + 0.008 * breathWave;
    const bowFlutterAngle =
      0.032 * Math.sin(walkPhase * 1.5 - 0.4) * strideEnvelope +
      0.014 * Math.cos(elapsedTime * 2.1);

    // Periodic natural blink every ~4.2 seconds
    const blinkCycle = (elapsedTime + 1.2) % 4.2;
    const blinkAmount =
      blinkCycle > 4.02
        ? Math.sin(((blinkCycle - 4.02) / 0.18) * Math.PI)
        : 0.0;

    // Evaluate secondary hair physics synchronized with her walk cycle and body bob
    const hair = evaluateGirlHairPhysics(
      walkPhase,
      route.distanceWalked,
      bodyBobY,
      isWalking,
      elapsedTime
    );

    return {
      position: route.trailSample.position.clone(),
      slopeAngle: route.slopeAngle,
      scale: this.config.scale,
      isWalking,
      walkPhase,
      distanceWalked: route.distanceWalked,
      distanceToPencilTip: route.distanceToPencilTip,
      hair,
      pose: {
        bodyBobY,
        bodyLeanAngle,
        headTiltAngle,
        armSwingAngle,
        bowFlutterAngle,
        frontLegStride: frontLeg.stride,
        frontFootLift: frontLeg.lift,
        frontFootPitch: frontLeg.pitch,
        frontKneeBend: frontLeg.kneeBend,
        backLegStride: backLeg.stride,
        backFootLift: backLeg.lift,
        backFootPitch: backLeg.pitch,
        backKneeBend: backLeg.kneeBend,
        blinkAmount,
      },
    };
  }
}
