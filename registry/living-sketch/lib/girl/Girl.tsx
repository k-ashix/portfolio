import React, { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { GirlAnimationState } from "./GirlAnimationController";
import {
  GirlHair,
  evaluateGirlHairPhysics,
  renderGirlHairOutline,
} from "./GirlHair";
import { GirlLegs, renderGirlLegs } from "./GirlLegs";

/**
 * Soft, eye-friendly warm alabaster/ivory fill color used when the girl's
 * body fill is in static non-transparent mode across both Light and Dark themes.
 */
export const SOFT_STATIC_GIRL_FILL_COLOR = "#f2ede4";

export interface GirlArtworkConfig {
  inkColor?: string;
  accentRedColor?: string;
  blushColor?: string;
  dressFillColor?: string;
  shoeFillColor?: string;
  shoeRimColor?: string;
  strokeWidthScale?: number;
}

export interface GirlProps {
  parentGroup: THREE.Group | null;
  state: GirlAnimationState;
  camera?: THREE.Camera | null;
  artworkConfig?: GirlArtworkConfig;
}

export const DEFAULT_GIRL_ARTWORK_CONFIG: Required<GirlArtworkConfig> = {
  inkColor: "#221f1d",
  accentRedColor: "#c44230",
  blushColor: "rgba(241, 182, 180, 0.56)",
  dressFillColor: SOFT_STATIC_GIRL_FILL_COLOR,
  shoeFillColor: "#221f1d",
  shoeRimColor: "#221f1d",
  strokeWidthScale: 1.0,
};

/**
 * Renders the hand-drawn vector girl matching the reference illustration:
 * 1. Extracted `<GirlLegs />` rendered FIRST so the upper legs are always tucked BEHIND
 *    the lower A-line dress hem (zero layering overlap) and her Mary-Jane shoes sit right
 *    above the charcoal trail line.
 * 2. Refined A-line dress with hand-drawn lower-hem crimson trim stitch and subtle pleat folds.
 * 3. Cohesive interior fill (`dressFillColor`) across dress, sleeves, legs, hair, and head profile
 *    supporting both static soft warm white (`#f2ede4`) and paper-matched `Transparent` mode.
 */
export function renderGirlVectorArtwork(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: GirlAnimationState,
  config: Required<GirlArtworkConfig> = DEFAULT_GIRL_ARTWORK_CONFIG
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.save();

  // Coordinate space: (0, 0) is at bottom-center where her shoes rest directly on the charcoal line.
  const groundY = height * 0.92;
  const centerX = width * 0.46;
  const unit = height * 0.74;

  ctx.translate(centerX, groundY);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const lw = (base: number) => base * config.strokeWidthScale * (width / 512);
  const { pose } = state;

  // =========================================================================
  // 1. EXTRACTED GIRL LEGS (Rendered FIRST so legs sit BEHIND the dress body)
  // =========================================================================
  renderGirlLegs(ctx, unit, state, {
    inkColor: config.inkColor,
    sockFillColor: config.dressFillColor,
    shoeFillColor: config.shoeFillColor,
    shoeRimColor: config.shoeRimColor,
    strokeWidthScale: config.strokeWidthScale,
  });

  // Helper to draw a striped sleeve + petite hand with fine, delicate hand-drawn fingers
  const drawStripedArmAndHand = (
    pivotX: number,
    pivotY: number,
    baseAngle: number,
    scaleFactor: number,
    isBackArm: boolean
  ) => {
    ctx.save();
    ctx.translate(pivotX * unit, pivotY * unit);
    ctx.rotate(baseAngle);
    ctx.scale(scaleFactor, scaleFactor);

    // Fine, petite hand-drawn hand & slender fingers peeking out from the sleeve cuff
    ctx.fillStyle = config.dressFillColor;
    ctx.strokeStyle = config.inkColor;
    ctx.lineWidth = lw(isBackArm ? 1.35 : 1.5);

    ctx.beginPath();
    // Upper wrist exiting cuff
    ctx.moveTo(-0.094 * unit, 0.047 * unit);
    // Petite slender thumb tip
    ctx.bezierCurveTo(
      -0.109 * unit,
      0.046 * unit,
      -0.114 * unit,
      0.056 * unit,
      -0.105 * unit,
      0.061 * unit
    );
    // Fine index finger tip
    ctx.bezierCurveTo(
      -0.116 * unit,
      0.065 * unit,
      -0.115 * unit,
      0.075 * unit,
      -0.101 * unit,
      0.074 * unit
    );
    // Fine middle/ring finger curve returning cleanly into lower cuff
    ctx.bezierCurveTo(
      -0.106 * unit,
      0.081 * unit,
      -0.094 * unit,
      0.084 * unit,
      -0.076 * unit,
      0.075 * unit
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tapered rectangular sleeve
    ctx.fillStyle = config.dressFillColor;
    ctx.beginPath();
    ctx.moveTo(0.012 * unit, -0.022 * unit);
    ctx.lineTo(-0.098 * unit, 0.045 * unit);
    ctx.lineTo(-0.074 * unit, 0.078 * unit);
    ctx.lineTo(0.032 * unit, 0.012 * unit);
    ctx.closePath();
    ctx.fill();

    // 4 neat red-brown cross stripes inside the sleeve
    ctx.strokeStyle = config.accentRedColor;
    ctx.lineWidth = lw(isBackArm ? 1.65 : 1.85);
    for (let i = 1; i <= 4; i++) {
      const t = i / 5.1;
      const topX = THREE.MathUtils.lerp(0.012, -0.098, t) * unit;
      const topY = THREE.MathUtils.lerp(-0.022, 0.045, t) * unit;
      const botX = THREE.MathUtils.lerp(0.032, -0.074, t) * unit;
      const botY = THREE.MathUtils.lerp(0.012, 0.078, t) * unit;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.lineTo(botX, botY);
      ctx.stroke();
    }

    // Sleeve charcoal ink outline
    ctx.strokeStyle = config.inkColor;
    ctx.lineWidth = lw(isBackArm ? 1.95 : 2.15);
    ctx.beginPath();
    ctx.moveTo(0.012 * unit, -0.022 * unit);
    ctx.lineTo(-0.098 * unit, 0.045 * unit);
    ctx.lineTo(-0.074 * unit, 0.078 * unit);
    ctx.lineTo(0.028 * unit, 0.014 * unit);
    ctx.stroke();

    ctx.restore();
  };

  // =========================================================================
  // 2. UPPER BODY & REFINED A-LINE DRESS (Occludes upper legs cleanly behind hem)
  // =========================================================================
  ctx.save();
  ctx.translate(0, -pose.bodyBobY * 0.55 * unit);

  // 2A. Back (Far) Striped Arm & Fine Hand
  drawStripedArmAndHand(
    -0.114,
    -0.448,
    0.14 - pose.armSwingAngle * 0.45,
    0.93,
    true
  );

  // 2B. A-Line Dress / Smock with Refined Lower-Hem Hand-Drawn Detail
  ctx.fillStyle = config.dressFillColor;
  ctx.strokeStyle = config.inkColor;
  ctx.lineWidth = lw(2.35);

  ctx.beginPath();
  // Back of neck
  ctx.moveTo(-0.042 * unit, -0.515 * unit);
  // Gently flaring back dress line down to left hem corner
  ctx.quadraticCurveTo(
    -0.118 * unit,
    -0.405 * unit,
    -0.195 * unit,
    -0.295 * unit
  );
  // Sloping bottom hem down to front-right hem corner above the legs
  ctx.quadraticCurveTo(
    -0.085 * unit,
    -0.232 * unit,
    0.028 * unit,
    -0.196 * unit
  );
  // Nearly vertical front dress edge rising to the red collar
  ctx.quadraticCurveTo(0.04 * unit, -0.345 * unit, 0.052 * unit, -0.482 * unit);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle trailing hem flick at the back-left corner matching the hand-drawn reference
  ctx.beginPath();
  ctx.moveTo(-0.214 * unit, -0.312 * unit);
  ctx.quadraticCurveTo(
    -0.204 * unit,
    -0.302 * unit,
    -0.195 * unit,
    -0.295 * unit
  );
  ctx.stroke();

  // Refined Lower-Dress Design: Delicate crimson woven border line parallel to the lower skirt hem
  ctx.save();
  ctx.strokeStyle = config.accentRedColor;
  ctx.lineWidth = lw(1.45);
  ctx.beginPath();
  ctx.moveTo(-0.183 * unit, -0.31 * unit);
  ctx.quadraticCurveTo(
    -0.08 * unit,
    -0.248 * unit,
    0.026 * unit,
    -0.213 * unit
  );
  ctx.stroke();

  // Second ultra-fine parallel stitch accent & tiny scalloped corner motif on the lower-left dress side
  ctx.strokeStyle = config.inkColor;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = lw(1.1);
  ctx.beginPath();
  // Subtle lower-left skirt pleat fold line
  ctx.moveTo(-0.132 * unit, -0.268 * unit);
  ctx.quadraticCurveTo(
    -0.12 * unit,
    -0.295 * unit,
    -0.106 * unit,
    -0.322 * unit
  );
  // Subtle center-lower skirt flare crease
  ctx.moveTo(-0.056 * unit, -0.232 * unit);
  ctx.quadraticCurveTo(
    -0.05 * unit,
    -0.258 * unit,
    -0.044 * unit,
    -0.282 * unit
  );
  ctx.stroke();
  ctx.restore();

  // 2C. Front (Near) Striped Arm & Fine Second Hand
  drawStripedArmAndHand(
    -0.094,
    -0.412,
    -0.08 + pose.armSwingAngle * 0.55,
    1.0,
    false
  );

  // 2D. Red Two-Scallop Collar at Neckline
  ctx.fillStyle = config.accentRedColor;
  ctx.strokeStyle = config.inkColor;
  ctx.lineWidth = lw(1.95);

  ctx.beginPath();
  ctx.moveTo(-0.028 * unit, -0.52 * unit);
  ctx.quadraticCurveTo(
    -0.024 * unit,
    -0.472 * unit,
    0.008 * unit,
    -0.482 * unit
  );
  ctx.lineTo(0.018 * unit, -0.502 * unit);
  ctx.quadraticCurveTo(
    0.032 * unit,
    -0.456 * unit,
    0.058 * unit,
    -0.472 * unit
  );
  ctx.quadraticCurveTo(
    0.062 * unit,
    -0.496 * unit,
    0.044 * unit,
    -0.512 * unit
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // =========================================================================
  // 3. TILTED HEAD, FACE FILL, CHEEK PROFILE, BLUSH, EYE & <GirlHair />
  // =========================================================================
  ctx.save();
  ctx.translate(0.025 * unit, -0.515 * unit);
  ctx.rotate((pose.headTiltAngle - 0.24) * 0.65);

  // Bounded Head/Face Interior Fill (strictly within the crown, bangs, cheek, chin, and nape;
  // zero circular halo behind the head) so static soft-white mode fills her face cohesively
  ctx.fillStyle = config.dressFillColor;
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
  ctx.quadraticCurveTo(
    0.222 * unit,
    -0.155 * unit,
    0.212 * unit,
    -0.068 * unit
  );
  ctx.bezierCurveTo(
    0.216 * unit,
    0.022 * unit,
    0.135 * unit,
    0.062 * unit,
    0.052 * unit,
    0.024 * unit
  );
  ctx.quadraticCurveTo(0.018 * unit, 0.008 * unit, 0.002 * unit, 0.008 * unit);
  ctx.quadraticCurveTo(
    -0.018 * unit,
    -0.028 * unit,
    -0.024 * unit,
    -0.068 * unit
  );
  ctx.quadraticCurveTo(
    -0.052 * unit,
    -0.105 * unit,
    -0.058 * unit,
    -0.155 * unit
  );
  ctx.closePath();
  ctx.fill();

  // Soft pastel-pink watercolor blush on her rounded lower cheek
  ctx.save();
  ctx.fillStyle = config.blushColor;
  ctx.beginPath();
  ctx.ellipse(
    0.108 * unit,
    -0.018 * unit,
    0.036 * unit,
    0.033 * unit,
    0.1,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // A) Plump Lower Cheek, Chin & Neck Profile Curve
  ctx.strokeStyle = config.inkColor;
  ctx.lineWidth = lw(2.35);
  ctx.beginPath();
  ctx.moveTo(0.212 * unit, -0.068 * unit);
  ctx.bezierCurveTo(
    0.216 * unit,
    0.022 * unit,
    0.135 * unit,
    0.062 * unit,
    0.052 * unit,
    0.024 * unit
  );
  ctx.quadraticCurveTo(0.018 * unit, 0.008 * unit, 0.002 * unit, 0.008 * unit);
  ctx.quadraticCurveTo(
    -0.018 * unit,
    -0.028 * unit,
    -0.024 * unit,
    -0.068 * unit
  );
  ctx.stroke();

  // B) Expressive Solid Oval Eye
  ctx.save();
  ctx.translate(0.158 * unit, -0.038 * unit);
  ctx.rotate(0.32);
  if (pose.blinkAmount > 0.65) {
    ctx.strokeStyle = config.inkColor;
    ctx.lineWidth = lw(2.1);
    ctx.beginPath();
    ctx.moveTo(-0.012 * unit, 0);
    ctx.quadraticCurveTo(0, 0.005 * unit, 0.012 * unit, 0);
    ctx.stroke();
  } else {
    const eyeScaleY = Math.max(0.2, 1.0 - pose.blinkAmount);
    ctx.fillStyle = config.inkColor;
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      0.0095 * unit,
      0.0155 * unit * eyeScaleY,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();

  // C) Cute Layered Ponytail, Red Hair-Tie, Cheek Side-Lock, Red 'x' Clip & Feathered Bangs
  // rendered via the dedicated GirlHair module with smooth secondary motion
  const activeHairState =
    state.hair ??
    evaluateGirlHairPhysics(
      state.walkPhase,
      state.distanceWalked,
      pose.bodyBobY,
      state.isWalking
    );

  renderGirlHairOutline(ctx, unit, activeHairState, {
    inkColor: config.inkColor,
    accentRedColor: config.accentRedColor,
    paperFillColor: config.dressFillColor,
    strokeWidthScale: config.strokeWidthScale,
  });

  ctx.restore(); // end head
  ctx.restore(); // end upper body
  ctx.restore();
}

export const Girl: React.FC<GirlProps> = ({
  parentGroup,
  state,
  camera,
  artworkConfig,
}) => {
  const billboardGroupRef = useRef<THREE.Group | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureRef = useRef<THREE.CanvasTexture | null>(null);
  const planeMeshRef = useRef<THREE.Mesh | null>(null);
  const lastRenderedPoseKeyRef = useRef<string>("");

  const mergedConfig: Required<GirlArtworkConfig> = {
    ...DEFAULT_GIRL_ARTWORK_CONFIG,
    ...artworkConfig,
  };

  useEffect(() => {
    if (!parentGroup) return;

    const billboardGroup = new THREE.Group();
    billboardGroup.name = "GirlVectorCharacterGroup";
    parentGroup.add(billboardGroup);
    billboardGroupRef.current = billboardGroup;

    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 640;
    canvasRef.current = canvas;

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    textureRef.current = texture;

    // Sized so the girl sits at ~22-25% of viewport height in the left 70% area,
    // with groundOffsetFromCenter tuned (0.916 - 0.5) so her shoes sit snugly right
    // on top of the charcoal trail with virtually zero floating gap.
    const planeWidth = 0.82;
    const planeHeight = 1.02;
    const planeGeo = new THREE.PlaneGeometry(planeWidth, planeHeight);
    const groundOffsetFromCenter = planeHeight * (0.916 - 0.5);
    planeGeo.translate(0.018, groundOffsetFromCenter, 0);

    const planeMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });

    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    planeMesh.name = "GirlVectorBillboardPlane";
    planeMesh.renderOrder = 5;
    planeMesh.frustumCulled = false;
    billboardGroup.add(planeMesh);
    planeMeshRef.current = planeMesh;
    lastRenderedPoseKeyRef.current = "";

    return () => {
      parentGroup.remove(billboardGroup);
      planeGeo.dispose();
      planeMat.dispose();
      texture.dispose();
    };
  }, [parentGroup]);

  useLayoutEffect(() => {
    const group = billboardGroupRef.current;
    const canvas = canvasRef.current;
    const texture = textureRef.current;
    if (!group || !canvas || !texture) return;

    const p = state.pose;
    const h = state.hair;
    const poseKey = `${p.frontLegStride.toFixed(4)}|${p.frontFootLift.toFixed(4)}|${p.backLegStride.toFixed(4)}|${p.backFootLift.toFixed(4)}|${p.headTiltAngle.toFixed(4)}|${(h?.ponytailSwayAngle ?? 0).toFixed(4)}|${p.blinkAmount.toFixed(2)}|${mergedConfig.inkColor}|${mergedConfig.dressFillColor}|${mergedConfig.shoeFillColor}|${mergedConfig.shoeRimColor}`;

    if (poseKey !== lastRenderedPoseKeyRef.current) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        renderGirlVectorArtwork(
          ctx,
          canvas.width,
          canvas.height,
          state,
          mergedConfig
        );
        texture.needsUpdate = true;
        lastRenderedPoseKeyRef.current = poseKey;
      }
    }

    group.position.set(
      state.position.x,
      state.position.y,
      state.position.z + 0.012
    );
    group.scale.setScalar(state.scale);

    // Keep the girl upright facing the camera without tilting/steering sideways on slopes
    if (camera) {
      group.quaternion.copy(camera.quaternion);
    } else {
      group.rotation.set(0, 0, 0);
    }
  }, [state, camera, mergedConfig]);

  return (
    <>
      <GirlLegs
        girlState={state}
        config={{
          inkColor: mergedConfig.inkColor,
          sockFillColor: mergedConfig.dressFillColor,
          shoeFillColor: mergedConfig.shoeFillColor,
          shoeRimColor: mergedConfig.shoeRimColor,
          strokeWidthScale: mergedConfig.strokeWidthScale,
        }}
      />
      <GirlHair
        girlState={state}
        hairState={state.hair}
        config={{
          inkColor: mergedConfig.inkColor,
          accentRedColor: mergedConfig.accentRedColor,
          paperFillColor: mergedConfig.dressFillColor,
          strokeWidthScale: mergedConfig.strokeWidthScale,
        }}
      />
    </>
  );
};
