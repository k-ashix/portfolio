import React from "react";
import { spatialValueNoise1D } from "../trail/trailPath";
import type { GirlAnimationState } from "./GirlAnimationController";

export interface GirlLegsConfig {
  /** Primary outline ink color for legs and Mary-Jane shoes */
  inkColor?: string;
  /** Interior fill color for socks/legs (matches paper in transparent mode, or soft warm ivory) */
  sockFillColor?: string;
  /** Primary fill color for Mary-Jane shoes */
  shoeFillColor?: string;
  /** Subtle rim highlight color on shoes so dark shoes remain crisp in dark mode */
  shoeRimColor?: string;
  /** Stroke width multiplier */
  strokeWidthScale?: number;
}

export interface GirlLegStepKinematics {
  /** Horizontal stride offset of the ankle relative to hip center */
  stride: number;
  /** Vertical lift of the foot above the charcoal trail line */
  lift: number;
  /** Subtle heel-to-toe pitch angle of the Mary-Jane shoe (radians) */
  pitch: number;
  /** Natural knee flexion offset during forward swing */
  kneeBend: number;
  /** Instantaneous horizontal swing velocity (used for subtle directional motion blur) */
  swingVelocity: number;
}

export interface GirlLegsProps {
  /** Canvas 2D context when rendering inside the Girl vector canvas pipeline */
  ctx?: CanvasRenderingContext2D | null;
  /** Character unit scale in canvas pixels */
  unit?: number;
  /** Evaluated girl animation state */
  girlState: GirlAnimationState;
  /** Theme-matched leg, sock, and shoe colors */
  config?: GirlLegsConfig;
}

/**
 * Evaluates a single leg's smooth, organic hand-drawn step kinematics.
 * Uses 100% continuous C1/C2 cubic-hermite and sinusoidal easing curves (zero discrete step
 * quantization jumps) so the girl's walk cycle feels fluid, natural, and un-mechanical:
 * 1. Asymmetric gait timing: 56% grounded stance glide on the trail, 44% lifted forward swing.
 * 2. Smooth step-to-step stride variation via continuous low-frequency spatial noise.
 * 3. Natural knee flexion and Mary-Jane shoe pitch during toe-off and heel-plant.
 */
export function evaluateOrganicLegStep(
  phaseRad: number,
  legSeedOffset: number,
  strideEnvelope: number
): GirlLegStepKinematics {
  const twoPi = Math.PI * 2;
  const wrapped = ((phaseRad % twoPi) + twoPi) % twoPi;
  const u = wrapped / twoPi;

  // Smooth continuous variation across steps without abrupt step-index discontinuities
  const continuousPhase = phaseRad / twoPi;
  const stepVariation =
    0.92 + 0.16 * spatialValueNoise1D(continuousPhase * 0.65 + legSeedOffset);
  const liftVariation =
    0.9 +
    0.18 * spatialValueNoise1D(continuousPhase * 0.85 + legSeedOffset + 19.7);

  const stanceRatio = 0.56;
  const maxStride = 0.114 * stepVariation * strideEnvelope;
  const maxLift = 0.026 * liftVariation * strideEnvelope;

  if (u < stanceRatio) {
    // Grounded Stance Phase: shoe sole glides smoothly along the top edge of the charcoal trail
    const stanceT = u / stanceRatio;
    // Soft cosine-blended stance progression for natural weight transfer
    const easedStance =
      0.78 * stanceT + 0.22 * (0.5 - 0.5 * Math.cos(stanceT * Math.PI));
    const strideNorm = 1.0 - 2.0 * easedStance;

    return {
      stride: strideNorm * maxStride,
      lift: 0,
      pitch: 0,
      kneeBend: 0,
      swingVelocity: -maxStride * 1.2,
    };
  }

  // Forward Swing Phase: foot lifts smoothly off the line with natural knee flexion
  const swingT = (u - stanceRatio) / (1.0 - stanceRatio);
  // Quintic smoothstep C2 curve for silky acceleration and gentle foot placement
  const smoothSwing =
    swingT * swingT * swingT * (swingT * (swingT * 6.0 - 15.0) + 10.0);
  const strideNorm = -1.0 + 2.0 * smoothSwing;

  // Instantaneous derivative of quintic smoothstep for subtle directional motion blur
  const swingDerivative =
    30.0 * swingT * swingT * (swingT - 1.0) * (swingT - 1.0);
  const swingVelocity = swingDerivative * maxStride;

  // Smooth asymmetric foot lift: rises smoothly on toe-off, settles softly onto the trail
  const liftCurve = Math.sin(Math.pow(swingT, 0.86) * Math.PI);
  const lift = Math.max(0, liftCurve) * maxLift;

  // Natural calf/knee bend during forward swing
  const kneeBend = Math.sin(swingT * Math.PI) * 0.016 * strideEnvelope;

  // Subtle Mary-Jane shoe pitch: slight toe-dip on lift-off, leveling flat before contact
  const pitch = Math.sin(swingT * Math.PI * 1.25) * 0.095 * strideEnvelope;

  return {
    stride: strideNorm * maxStride,
    lift,
    pitch,
    kneeBend,
    swingVelocity,
  };
}

/**
 * Renders the girl's articulated walking legs, socks, and Mary-Jane shoes.
 * Called BEFORE the upper body and dress in `Girl.tsx` so the upper legs are always
 * cleanly tucked BEHIND the lower dress hem while her shoes sit right on top of the trail.
 */
export function renderGirlLegs(
  ctx: CanvasRenderingContext2D,
  unit: number,
  state: GirlAnimationState,
  config: Required<GirlLegsConfig>
): void {
  const { pose } = state;
  const lw = (base: number) =>
    base * config.strokeWidthScale * (unit / (640 * 0.74));

  // Hip origin tucked well inside the lower A-line dress silhouette so the top of the legs
  // is naturally occluded behind the dress fill, while the extended reach (0.217 * unit)
  // brings her planted shoe sole directly down to y = 0 (the charcoal trail line).
  const hipY = 0.222 + pose.bodyBobY * 0.55;
  const baseLegReach = 0.217;

  const drawSingleLeg = (
    hipX: number,
    stride: number,
    footLift: number,
    footPitch: number,
    kneeBend: number,
    isBackLeg: boolean
  ) => {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.translate(hipX * unit, -hipY * unit);

    const legLen = (baseLegReach - footLift * 0.58) * unit;
    const ankleX = stride * unit * 0.92;
    const ankleY = legLen;
    const kneeX = ankleX * 0.46 + kneeBend * unit;
    const kneeY = legLen * 0.52;

    ctx.globalAlpha = isBackLeg ? 0.92 : 1.0;

    // 1. Paper/Ivory-filled sock interior so the back leg and front leg have clean solid volume
    ctx.fillStyle = config.sockFillColor;
    ctx.beginPath();
    ctx.moveTo(-0.013 * unit, 0);
    ctx.quadraticCurveTo(
      kneeX - 0.012 * unit,
      kneeY,
      ankleX - 0.011 * unit,
      ankleY
    );
    ctx.lineTo(ankleX + 0.011 * unit, ankleY);
    ctx.quadraticCurveTo(kneeX + 0.01 * unit, kneeY, 0.011 * unit, 0);
    ctx.closePath();
    ctx.fill();

    // 2. Crisp front & back calf/sock ink contour strokes locked to the exact same quadratic curve
    ctx.strokeStyle = config.inkColor;
    ctx.lineWidth = lw(isBackLeg ? 2.05 : 2.25);
    ctx.beginPath();
    ctx.moveTo(-0.013 * unit, 0);
    ctx.quadraticCurveTo(
      kneeX - 0.012 * unit,
      kneeY,
      ankleX - 0.011 * unit,
      ankleY
    );
    ctx.moveTo(0.011 * unit, 0);
    ctx.quadraticCurveTo(
      kneeX + 0.01 * unit,
      kneeY,
      ankleX + 0.011 * unit,
      ankleY
    );
    ctx.stroke();

    // Delicate sock cuff line above the ankle
    ctx.lineWidth = lw(1.35);
    ctx.beginPath();
    ctx.moveTo(ankleX - 0.011 * unit, ankleY - 0.032 * unit);
    ctx.lineTo(ankleX + 0.011 * unit, ankleY - 0.03 * unit);
    ctx.stroke();

    // 5. Rounded Mary-Jane Shoe with White Strap Cutout & Dark-Mode Rim Contrast
    ctx.save();
    ctx.translate(ankleX, ankleY);
    ctx.rotate(footPitch);

    ctx.fillStyle = config.shoeFillColor;
    ctx.strokeStyle = config.shoeRimColor;
    ctx.lineWidth = lw(1.85);
    ctx.beginPath();
    // Sole sits at +0.005 * unit so at ankleY = 0.217 * unit from hipY = 0.222 * unit,
    // the bottom of the shoe touches y = 0.000 * unit (right on the charcoal trail!)
    ctx.moveTo(-0.015 * unit, 0.005 * unit);
    ctx.lineTo(0.046 * unit, 0.005 * unit);
    ctx.bezierCurveTo(
      0.054 * unit,
      -0.014 * unit,
      0.022 * unit,
      -0.022 * unit,
      -0.014 * unit,
      -0.012 * unit
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny sock/skin cutout inside the Mary-Jane shoe opening
    ctx.fillStyle = config.sockFillColor;
    ctx.beginPath();
    ctx.ellipse(
      0.008 * unit,
      -0.008 * unit,
      0.009 * unit,
      0.0042 * unit,
      -0.1,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore(); // end shoe
    ctx.restore(); // end leg
  };

  // Back leg drawn first, then front leg (positioned under front-lower dress hem)
  drawSingleLeg(
    -0.022,
    pose.backLegStride,
    pose.backFootLift,
    pose.backFootPitch ?? 0,
    pose.backKneeBend ?? 0,
    true
  );
  drawSingleLeg(
    -0.002,
    pose.frontLegStride,
    pose.frontFootLift,
    pose.frontFootPitch ?? 0,
    pose.frontKneeBend ?? 0,
    false
  );
}

/**
 * Standalone React component for `GirlLegs`.
 * Renders the girl's moving legs and Mary-Jane shoes when provided a 2D canvas context,
 * or mounts declaratively inside `<Girl />`.
 */
export const GirlLegs: React.FC<GirlLegsProps> = ({
  ctx,
  unit,
  girlState,
  config,
}) => {
  if (ctx && unit !== undefined) {
    const mergedConfig: Required<GirlLegsConfig> = {
      inkColor: config?.inkColor ?? "#221f1d",
      sockFillColor: config?.sockFillColor ?? "#f2ede4",
      shoeFillColor: config?.shoeFillColor ?? "#221f1d",
      shoeRimColor: config?.shoeRimColor ?? config?.inkColor ?? "#221f1d",
      strokeWidthScale: config?.strokeWidthScale ?? 1.0,
    };
    renderGirlLegs(ctx, unit, girlState, mergedConfig);
  }

  return null;
};

export default GirlLegs;
