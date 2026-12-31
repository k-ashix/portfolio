import React from "react";
import type { GirlAnimationState } from "./GirlAnimationController";

export interface GirlHairConfig {
  inkColor?: string;
  accentRedColor?: string;
  paperFillColor?: string;
  strokeWidthScale?: number;
}

export interface GirlHairState {
  /** Secondary follow-through sway angle of the high ponytail (radians) */
  ponytailSwayAngle: number;
  /** Instantaneous angular velocity of the ponytail for directional motion blur */
  ponytailAngularVelocity?: number;
  /** Vertical bounce offset of the ponytail mass driven by walking cadence */
  ponytailBounceY: number;
  /** Feathering spread of the lower ponytail tips during step landing */
  ponytailTipSpread: number;
  /** Pendulum sway angle of the face-framing cheek side-lock (radians) */
  sideLockSwayAngle: number;
  /** Subtle flutter angle of the layered forehead bangs (radians) */
  fringeFlutterAngle: number;
  /** Traveling wave phase along individual loose hair strands */
  strandWaveOffset: number;
}

export interface GirlHairProps {
  /** Canvas 2D context when rendering inside the Girl vector canvas pipeline */
  ctx?: CanvasRenderingContext2D | null;
  /** Character unit scale in canvas pixels */
  unit?: number;
  /** Evaluated girl animation state */
  girlState: GirlAnimationState;
  /** Optional pre-evaluated hair physics state */
  hairState?: GirlHairState;
  /** Theme-matched ink, red ribbon, and paper fill colors */
  config?: GirlHairConfig;
}

/**
 * Computes crafted, ultra-smooth real-world secondary hair dynamics synchronized with the
 * girl's walk cycle:
 * - Uses 100% continuous C2 sinusoidal follow-through curves (no high-frequency spatial noise
 *   or step quantization) so the hair sways organically without abnormal shaking or jitter.
 * - Follow-through lag (~0.68 rad phase delay behind step cadence) so the high ponytail and
 *   cheek side-lock glide softly after each step.
 */
export function evaluateGirlHairPhysics(
  walkPhase: number,
  distanceWalked: number,
  bodyBobY: number,
  isWalking: boolean,
  elapsedTime = 0
): GirlHairState {
  const walkEnvelope = isWalking ? 1.0 : 0.22;
  // Ultra-low-frequency smooth breathing envelope over long distance (zero frame-to-frame jitter)
  const gentleBreezeEnvelope =
    0.94 + 0.06 * Math.sin(distanceWalked * 0.25 + elapsedTime * 0.6);

  // Smooth step cadence (2 steps per 2pi walk cycle) with natural follow-through lag
  const stepCadencePhase = walkPhase * 2.0 - 0.68;
  const strideSwayPhase = walkPhase - 0.52;

  const ponytailSwayAngle =
    (Math.sin(stepCadencePhase) * 0.028 + Math.cos(strideSwayPhase) * 0.015) *
      walkEnvelope *
      gentleBreezeEnvelope +
    Math.sin(elapsedTime * 1.25) * 0.006;

  const ponytailAngularVelocity =
    (Math.cos(stepCadencePhase) * 0.056 - Math.sin(strideSwayPhase) * 0.015) *
    walkEnvelope;

  const ponytailBounceY =
    (Math.sin(stepCadencePhase - 0.35) * 0.0055 + bodyBobY * 0.32) *
    walkEnvelope *
    gentleBreezeEnvelope;

  const ponytailTipSpread =
    (0.5 + 0.5 * Math.sin(stepCadencePhase - 0.5)) *
    0.0065 *
    walkEnvelope *
    gentleBreezeEnvelope;

  // Face-framing side-lock swings gently like a soft silk pendulum
  const sideLockSwayAngle =
    (Math.sin(strideSwayPhase) * 0.022 + Math.sin(stepCadencePhase) * 0.009) *
      walkEnvelope *
      gentleBreezeEnvelope +
    Math.cos(elapsedTime * 1.15) * 0.004;

  // Forehead fringe flutters softly
  const fringeFlutterAngle =
    (Math.sin(stepCadencePhase + 0.25) * 0.013 +
      Math.cos(strideSwayPhase) * 0.008) *
      walkEnvelope *
      gentleBreezeEnvelope +
    Math.sin(elapsedTime * 1.35) * 0.003;

  const strandWaveOffset =
    Math.sin(walkPhase - elapsedTime * 1.1) * 0.0045 * walkEnvelope;

  return {
    ponytailSwayAngle,
    ponytailAngularVelocity,
    ponytailBounceY,
    ponytailTipSpread,
    sideLockSwayAngle,
    fringeFlutterAngle,
    strandWaveOffset,
  };
}

/**
 * Draws the girl's cute hand-drawn hairstyle outline matching the supplied reference hair design
 * and adapted to the minimalist ink-on-paper sketch theme:
 * 1. High arching back-left ponytail tied with a crimson-red hairband, cascading into
 *    feathered, pointed tips and a delicate outer wisp strand with subtle directional motion blur.
 * 2. Rounded layered crown with natural interior hair-flow contour lines (zero circular halos).
 * 3. Face-framing cheek side-lock tapering to a feathered point with a cute red 'x' hairpin accent.
 * 4. Layered, tapered forehead bangs sweeping over her brow and right temple.
 */
export function renderGirlHairOutline(
  ctx: CanvasRenderingContext2D,
  unit: number,
  hairState: GirlHairState,
  config: Required<GirlHairConfig>
): void {
  const lw = (base: number) =>
    base * config.strokeWidthScale * (unit / (640 * 0.74));

  const {
    ponytailSwayAngle,
    ponytailAngularVelocity = 0,
    ponytailBounceY,
    ponytailTipSpread,
    sideLockSwayAngle,
    fringeFlutterAngle,
    strandWaveOffset,
  } = hairState;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // =========================================================================
  // 1. HIGH ARCHING PONYTAIL (Behind Left Crown, Tied with Red Hairband)
  // =========================================================================
  ctx.save();
  // Pivot at the red hair-tie gather on the upper-left crown
  const tiePivotX = -0.068 * unit;
  const tiePivotY = (-0.188 + ponytailBounceY * 0.4) * unit;
  ctx.translate(tiePivotX, tiePivotY);
  ctx.rotate(ponytailSwayAngle);

  const tipSpread = ponytailTipSpread * unit;
  const wave = strandWaveOffset * unit;

  // Subtle Directional Motion Blur Ghost Pass trailing behind the swinging ponytail
  if (Math.abs(ponytailAngularVelocity) > 0.008) {
    ctx.save();
    ctx.rotate(-ponytailAngularVelocity * 0.38);
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = config.inkColor;
    ctx.lineWidth = lw(1.6);
    ctx.beginPath();
    ctx.moveTo(-0.048 * unit, -0.065 * unit);
    ctx.bezierCurveTo(
      -0.155 * unit,
      0.015 * unit,
      -0.148 * unit - tipSpread * 0.5,
      0.165 * unit,
      -0.105 * unit - tipSpread,
      0.225 * unit
    );
    ctx.stroke();
    ctx.restore();
  }

  // Paper/Ivory-matched interior fill inside the ponytail so background lines don't bleed through
  ctx.fillStyle = config.paperFillColor;
  ctx.strokeStyle = config.inkColor;
  ctx.lineWidth = lw(2.25);

  ctx.beginPath();
  // Upper-right base of ponytail emerging from the hair tie
  ctx.moveTo(0.008 * unit, -0.032 * unit);
  // High, perky ponytail arch rising above and behind the crown
  ctx.bezierCurveTo(
    -0.048 * unit,
    -0.095 * unit,
    -0.132 * unit,
    -0.068 * unit,
    -0.148 * unit,
    0.025 * unit
  );
  // Outer left curve of ponytail sweeping downward
  ctx.bezierCurveTo(
    -0.162 * unit,
    0.105 * unit,
    -0.142 * unit - tipSpread * 0.6,
    0.178 * unit,
    -0.108 * unit - tipSpread,
    0.228 * unit
  );
  // Feathered Tip 1 (Outer left pointed lock)
  ctx.quadraticCurveTo(
    -0.092 * unit - tipSpread * 0.5,
    0.195 * unit,
    -0.082 * unit - tipSpread * 0.3,
    0.175 * unit
  );
  // Feathered Tip 2 (Longest center-left pointed lock)
  ctx.quadraticCurveTo(
    -0.078 * unit - tipSpread * 0.2,
    0.215 * unit,
    -0.062 * unit,
    0.242 * unit
  );
  ctx.quadraticCurveTo(
    -0.048 * unit,
    0.202 * unit,
    -0.042 * unit,
    0.172 * unit
  );
  // Feathered Tip 3 (Inner right pointed lock)
  ctx.quadraticCurveTo(
    -0.035 * unit + tipSpread * 0.3,
    0.205 * unit,
    -0.018 * unit + tipSpread * 0.5,
    0.218 * unit
  );
  // Inner curve of ponytail sweeping back up to the lower hair-tie gather
  ctx.bezierCurveTo(
    -0.005 * unit + tipSpread * 0.2,
    0.155 * unit,
    -0.002 * unit,
    0.082 * unit,
    0.018 * unit,
    0.022 * unit
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Delicate loose outer wisp strand curving along the back of the ponytail (matching ref 1)
  ctx.lineWidth = lw(1.65);
  ctx.beginPath();
  ctx.moveTo(-0.142 * unit, 0.005 * unit);
  ctx.bezierCurveTo(
    -0.178 * unit - tipSpread * 0.5,
    0.085 * unit,
    -0.168 * unit - tipSpread * 0.8,
    0.175 * unit,
    -0.122 * unit - tipSpread * 0.4,
    0.212 * unit
  );
  ctx.stroke();

  // Interior hand-drawn hair strand flow lines inside the ponytail
  ctx.lineWidth = lw(1.45);
  ctx.beginPath();
  // Upper-left interior strand
  ctx.moveTo(-0.015 * unit, -0.022 * unit);
  ctx.bezierCurveTo(
    -0.072 * unit,
    -0.055 * unit,
    -0.118 * unit + wave,
    0.025 * unit,
    -0.095 * unit - tipSpread * 0.3,
    0.165 * unit
  );
  // Center interior strand
  ctx.moveTo(0.002 * unit, -0.005 * unit);
  ctx.bezierCurveTo(
    -0.055 * unit,
    0.015 * unit,
    -0.075 * unit - wave,
    0.105 * unit,
    -0.062 * unit,
    0.195 * unit
  );
  // Inner-right ponytail crease line
  ctx.moveTo(0.012 * unit, 0.012 * unit);
  ctx.quadraticCurveTo(
    -0.028 * unit,
    0.075 * unit,
    -0.026 * unit + tipSpread * 0.2,
    0.155 * unit
  );
  ctx.stroke();

  // Cute Crimson-Red Hair Tie / Ribbon Band at the base of the ponytail
  ctx.fillStyle = config.accentRedColor;
  ctx.strokeStyle = config.inkColor;
  ctx.lineWidth = lw(1.75);
  ctx.beginPath();
  ctx.moveTo(0.022 * unit, -0.042 * unit);
  ctx.quadraticCurveTo(
    -0.012 * unit,
    -0.012 * unit,
    -0.022 * unit,
    0.032 * unit
  );
  ctx.quadraticCurveTo(-0.002 * unit, 0.038 * unit, 0.008 * unit, 0.028 * unit);
  ctx.quadraticCurveTo(
    0.016 * unit,
    -0.008 * unit,
    0.036 * unit,
    -0.032 * unit
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // end Ponytail group

  // =========================================================================
  // 2. UPPER CROWN VOLUME & LAYERED HAIR PARTING
  // =========================================================================
  ctx.strokeStyle = config.inkColor;
  ctx.lineWidth = lw(2.35);

  // Main upper crown contour from ponytail tie over the top of the head to front bangs
  ctx.beginPath();
  ctx.moveTo(-0.052 * unit, -0.222 * unit);
  ctx.bezierCurveTo(
    0.005 * unit,
    -0.298 * unit,
    0.125 * unit,
    -0.302 * unit,
    0.198 * unit,
    -0.238 * unit
  );
  ctx.stroke();

  // Back-left lower crown curve tucking cleanly into the nape / ponytail base
  ctx.lineWidth = lw(2.05);
  ctx.beginPath();
  ctx.moveTo(-0.058 * unit, -0.155 * unit);
  ctx.quadraticCurveTo(
    -0.052 * unit,
    -0.105 * unit,
    -0.024 * unit,
    -0.068 * unit
  );
  ctx.stroke();

  // Delicate crown interior strand lines radiating from the crown whorl (like reference 1 & 2)
  ctx.lineWidth = lw(1.4);
  ctx.beginPath();
  // Crown whorl to back-left hair tie
  ctx.moveTo(0.088 * unit, -0.248 * unit);
  ctx.quadraticCurveTo(
    0.015 * unit,
    -0.242 * unit,
    -0.042 * unit,
    -0.195 * unit
  );
  // Crown whorl to mid-back head
  ctx.moveTo(0.078 * unit, -0.236 * unit);
  ctx.quadraticCurveTo(
    0.008 * unit,
    -0.205 * unit,
    -0.045 * unit,
    -0.162 * unit
  );
  ctx.stroke();

  // =========================================================================
  // 3. FACE-FRAMING CHEEK SIDE-LOCK (Left of Cheek/Eye with Feathered Tip & Red 'x' Clip)
  // =========================================================================
  ctx.save();
  const sidePivotX = 0.085 * unit;
  const sidePivotY = -0.242 * unit;
  ctx.translate(sidePivotX, sidePivotY);
  ctx.rotate(sideLockSwayAngle);

  ctx.fillStyle = config.paperFillColor;
  ctx.strokeStyle = config.inkColor;
  ctx.lineWidth = lw(2.1);

  ctx.beginPath();
  // Outer left edge of cheek side-lock sweeping down from crown parting
  ctx.moveTo(-0.015 * unit, 0.012 * unit);
  ctx.bezierCurveTo(
    -0.082 * unit,
    0.055 * unit,
    -0.112 * unit,
    0.145 * unit,
    -0.085 * unit,
    0.238 * unit
  );
  // Secondary feathered side-lock tip (outer notch)
  ctx.quadraticCurveTo(
    -0.068 * unit,
    0.212 * unit,
    -0.062 * unit,
    0.192 * unit
  );
  // Primary pointed cheek lock tip curving delicately toward the chin
  ctx.quadraticCurveTo(
    -0.055 * unit,
    0.232 * unit,
    -0.032 * unit,
    0.258 * unit
  );
  // Inner right edge of cheek side-lock rising back up toward the brow/parting
  ctx.bezierCurveTo(
    -0.048 * unit,
    0.195 * unit,
    -0.025 * unit,
    0.115 * unit,
    0.028 * unit,
    0.048 * unit
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Interior strand detail line inside the cheek side-lock
  ctx.lineWidth = lw(1.35);
  ctx.beginPath();
  ctx.moveTo(-0.008 * unit, 0.035 * unit);
  ctx.bezierCurveTo(
    -0.058 * unit,
    0.095 * unit,
    -0.068 * unit,
    0.165 * unit,
    -0.048 * unit,
    0.225 * unit
  );
  ctx.stroke();

  // Cute Red Cross ('x') Hairpin on the side-lock (matching Reference 2)
  ctx.strokeStyle = config.accentRedColor;
  ctx.lineWidth = lw(1.85);
  ctx.beginPath();
  ctx.moveTo(-0.068 * unit, 0.122 * unit);
  ctx.lineTo(-0.028 * unit, 0.146 * unit);
  ctx.moveTo(-0.032 * unit, 0.118 * unit);
  ctx.lineTo(-0.064 * unit, 0.15 * unit);
  ctx.stroke();

  ctx.restore(); // end Side-Lock group

  // =========================================================================
  // 4. LAYERED FEATHERED FOREHEAD BANGS & RIGHT TEMPLE LOCK
  // =========================================================================
  ctx.save();
  const bangPivotX = 0.135 * unit;
  const bangPivotY = -0.242 * unit;
  ctx.translate(bangPivotX, bangPivotY);
  ctx.rotate(fringeFlutterAngle);

  ctx.fillStyle = config.paperFillColor;
  ctx.strokeStyle = config.inkColor;
  ctx.lineWidth = lw(2.05);

  // Layered Bangs Silhouette (3 cute overlapping tapered locks across the forehead + right temple lock)
  ctx.beginPath();
  // Start at center-left parting
  ctx.moveTo(-0.022 * unit, 0.038 * unit);
  // Lock 1 (Inner brow lock tapering above the eye)
  ctx.quadraticCurveTo(0.015 * unit, 0.105 * unit, 0.048 * unit, 0.162 * unit);
  ctx.quadraticCurveTo(0.055 * unit, 0.122 * unit, 0.046 * unit, 0.088 * unit);
  // Lock 2 (Center forehead lock tapering to a cute point)
  ctx.quadraticCurveTo(0.078 * unit, 0.135 * unit, 0.088 * unit, 0.176 * unit);
  ctx.quadraticCurveTo(0.096 * unit, 0.132 * unit, 0.084 * unit, 0.092 * unit);
  // Lock 3 (Outer forehead lock)
  ctx.quadraticCurveTo(0.112 * unit, 0.138 * unit, 0.114 * unit, 0.178 * unit);
  // Rightmost temple lock sweeping down past the outer brow and curving slightly inward
  ctx.bezierCurveTo(
    0.128 * unit,
    0.192 * unit,
    0.126 * unit,
    0.218 * unit,
    0.106 * unit,
    0.232 * unit
  );
  // Outer right crown curve rising back to the top of the head
  ctx.bezierCurveTo(
    0.142 * unit,
    0.165 * unit,
    0.132 * unit,
    0.068 * unit,
    0.062 * unit,
    0.004 * unit
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Delicate interior bang strand lines
  ctx.lineWidth = lw(1.35);
  ctx.beginPath();
  ctx.moveTo(0.015 * unit, 0.025 * unit);
  ctx.quadraticCurveTo(0.058 * unit, 0.085 * unit, 0.078 * unit, 0.148 * unit);
  ctx.moveTo(0.045 * unit, 0.018 * unit);
  ctx.quadraticCurveTo(0.092 * unit, 0.078 * unit, 0.106 * unit, 0.155 * unit);
  ctx.stroke();

  ctx.restore(); // end Forehead Bangs group

  ctx.restore();
}

/**
 * Standalone React component for `GirlHair`.
 * When rendered with a 2D canvas context (`ctx` and `unit`), draws the synchronized hair
 * outline directly onto the character canvas; can also be mounted declaratively in JSX.
 */
export const GirlHair: React.FC<GirlHairProps> = ({
  ctx,
  unit,
  girlState,
  hairState,
  config,
}) => {
  const computedHairState =
    hairState ??
    evaluateGirlHairPhysics(
      girlState.walkPhase,
      girlState.distanceWalked,
      girlState.pose.bodyBobY,
      girlState.isWalking
    );

  if (ctx && unit !== undefined) {
    const mergedConfig: Required<GirlHairConfig> = {
      inkColor: config?.inkColor ?? "#221f1d",
      accentRedColor: config?.accentRedColor ?? "#c44230",
      paperFillColor: config?.paperFillColor ?? "#fbfbfa",
      strokeWidthScale: config?.strokeWidthScale ?? 1.0,
    };
    renderGirlHairOutline(ctx, unit, computedHairState, mergedConfig);
  }

  return null;
};

export default GirlHair;
