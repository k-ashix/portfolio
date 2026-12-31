import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  IDLE_MICRO_TRIGGERS,
  PLAYFUL_BEHAVIORS,
  SWIM_REVEAL_DURATION_SEC,
  type AxolotlAnimationProps,
  type AxolotlBehavior,
  type EvaluatedIdlePose,
  type IdleMicroTriggerType,
  type MascotKinematics,
  type MascotLifecycleState,
  type SwimRevealPose,
} from "./Axolotl.types";

/**
 * Picks a random playful movement for the axolotl, ensuring it differs
 * from the previous movement for organic variety.
 */
export function pickRandomBehavior(
  previous?: AxolotlBehavior
): AxolotlBehavior {
  const candidates = PLAYFUL_BEHAVIORS.filter((b) => b !== previous);
  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index] || "jump";
}

/**
 * Picks the next idle micro-trigger (eye blink, double blink, whisker/gill movement,
 * head rotation, head shake, or tail/fin wag) for the lightweight timer-based idle system.
 */
export function pickNextIdleMicroTrigger(
  previous?: IdleMicroTriggerType,
  stepIndex: number = 0
): IdleMicroTriggerType {
  if (stepIndex % 2 === 0 && previous !== "blink") {
    return "blink";
  }
  const candidates = IDLE_MICRO_TRIGGERS.filter((t) => t !== previous);
  return candidates[stepIndex % candidates.length] || "whisker-flutter";
}

/**
 * Computes refined, smooth, cinematic kinematics for the axolotl.
 * Amplitudes are carefully balanced so movements feel natural, weightless, and lifelike
 * without aggressive or jarring oscillation.
 */
export function computeMascotKinematics(
  isOpen: boolean,
  behavior: AxolotlBehavior,
  reducedMotion: boolean = false
): MascotKinematics {
  if (reducedMotion) {
    return {
      translateY: isOpen ? -4 : 0,
      translateX: 0,
      rotateDeg: 0,
      headShakeDeg: 0,
      headNodDeg: 0,
      jumpLift: 0,
      scale: 1,
      armWaveDeg: 0,
      gillFlutterDeg: 0,
      tailWagDeg: 0,
      expression: "smile",
    };
  }

  const baseLift = isOpen ? -4 : 0;

  switch (behavior) {
    case "jump":
      return {
        translateY: baseLift - 3,
        translateX: 0,
        rotateDeg: -2.5,
        headShakeDeg: 6.5,
        headNodDeg: -5,
        jumpLift: 0.065,
        scale: 1.01,
        armWaveDeg: -16,
        gillFlutterDeg: 7.5,
        tailWagDeg: 11,
        expression: "happy",
      };
    case "shake":
      return {
        translateY: baseLift - 1,
        translateX: 0,
        rotateDeg: -3,
        headShakeDeg: 9.5,
        headNodDeg: 2.5,
        jumpLift: 0.025,
        scale: 1.005,
        armWaveDeg: -10,
        gillFlutterDeg: 6.5,
        tailWagDeg: 9.5,
        expression: "smile",
      };
    case "wave":
      return {
        translateY: baseLift - 2,
        translateX: 1,
        rotateDeg: -3,
        headShakeDeg: 7,
        headNodDeg: -3.5,
        jumpLift: 0.04,
        scale: 1.008,
        armWaveDeg: -22,
        gillFlutterDeg: 6.5,
        tailWagDeg: 9,
        expression: "happy",
      };
    case "tilt":
      return {
        translateY: baseLift - 1,
        translateX: -1,
        rotateDeg: 6.5,
        headShakeDeg: -7.5,
        headNodDeg: 3.5,
        jumpLift: 0.02,
        scale: 1.005,
        armWaveDeg: -9,
        gillFlutterDeg: 6,
        tailWagDeg: -8.5,
        expression: "surprised",
      };
    case "wiggle":
      return {
        translateY: baseLift - 2,
        translateX: 1.5,
        rotateDeg: -4,
        headShakeDeg: 8.5,
        headNodDeg: -3,
        jumpLift: 0.045,
        scale: 1.008,
        armWaveDeg: -14,
        gillFlutterDeg: 7.5,
        tailWagDeg: 12,
        expression: "happy",
      };
    case "nod":
      return {
        translateY: baseLift - 1,
        translateX: 0,
        rotateDeg: 2,
        headShakeDeg: 5.5,
        headNodDeg: 7.5,
        jumpLift: 0.03,
        scale: 1.005,
        armWaveDeg: -9,
        gillFlutterDeg: 5.5,
        tailWagDeg: 8,
        expression: "surprised",
      };
    case "flutter":
      return {
        translateY: baseLift - 2,
        translateX: 0,
        rotateDeg: -2.5,
        headShakeDeg: 7,
        headNodDeg: -3.5,
        jumpLift: 0.035,
        scale: 1.008,
        armWaveDeg: -12,
        gillFlutterDeg: 9.5,
        tailWagDeg: 10.5,
        expression: "happy",
      };
    case "idle":
    default:
      return {
        translateY: baseLift,
        translateX: 0,
        rotateDeg: 2.5,
        headShakeDeg: 5.5,
        headNodDeg: 3.0,
        jumpLift: 0.018,
        scale: 1,
        armWaveDeg: -7,
        gillFlutterDeg: 5.0,
        tailWagDeg: 7.5,
        expression: "smile",
      };
  }
}

/**
 * Computes the smooth, cinematic swim-up reveal trajectory from negative Y (-Y, deep between
 * the back and front folder panels) to Y (the axolotl's resting position).
 * Uses a C1/C2-smooth quintic ease-out curve with gentle aquatic gill sweep and tail propulsion.
 */
export function evaluateSwimRevealPose(
  revealElapsedSec: number,
  reducedMotion: boolean = false,
  durationSec: number = SWIM_REVEAL_DURATION_SEC
): SwimRevealPose {
  if (reducedMotion || durationSec <= 0) {
    return {
      revealProgress: 1,
      isRevealing: false,
      revealYOffset: 0,
      revealTranslateYPx: 0,
      revealScale: 1,
      revealOpacity: 1,
      revealHeadPitchRad: 0,
      revealGillSweepRad: 0,
      revealTailSwimRad: 0,
    };
  }

  const clampedElapsed = Math.max(0, revealElapsedSec);
  const rawT = Math.min(1, clampedElapsed / durationSec);
  const eased = 1 - Math.pow(1 - rawT, 4);
  const remaining = 1 - eased;

  const revealYOffset = remaining === 0 ? 0 : -1.48 * remaining;
  const revealTranslateYPx =
    remaining === 0 ? 0 : Math.round(68 * remaining * 100) / 100;
  const revealScale = 0.91 + 0.09 * eased;
  const revealOpacity = Math.min(1, rawT / 0.24);

  const swimEnvelope =
    remaining === 0 ? 0 : Math.sin(rawT * Math.PI) * remaining;
  const deg2rad = Math.PI / 180;
  const revealHeadPitchRad =
    swimEnvelope === 0 ? 0 : -8.5 * deg2rad * swimEnvelope;
  const revealGillSweepRad =
    swimEnvelope === 0 ? 0 : -10.0 * deg2rad * swimEnvelope;
  const revealTailSwimRad =
    swimEnvelope === 0
      ? 0
      : Math.sin(clampedElapsed * 9.5) * 12.0 * deg2rad * swimEnvelope;

  return {
    revealProgress: eased,
    isRevealing: rawT < 1,
    revealYOffset,
    revealTranslateYPx,
    revealScale,
    revealOpacity,
    revealHeadPitchRad,
    revealGillSweepRad,
    revealTailSwimRad,
  };
}

/**
 * Resolves the screen-focus lifecycle state of the 3D Axolotl mascot:
 * - When `isScreenFocused` is false (user switches tabs/windows, scrolls off-screen, or leaves the
 *   screen untouched for more than the 10-second `idleTimeoutMs`), the axolotl treats the screen
 *   as out of focus and destroys/unmounts itself (`shouldMountCanvas: false`, `lifecycleState: 'destroyed'`).
 * - When `isScreenFocused` becomes true again (e.g. user touches/interacts with the screen),
 *   the axolotl mounts and reveals itself from -Y to Y (`lifecycleState: 'revealing'` -> `'active'` or `'static'`).
 */
export function resolveMascotLifecycleState(params: {
  isScreenFocused: boolean;
  animationEnabled: boolean;
  reducedMotion: boolean;
  revealElapsedSec: number;
  isUserIdle?: boolean;
  idleElapsedMs?: number;
  idleTimeoutMs?: number;
}): {
  shouldMountCanvas: boolean;
  shouldAnimateLoop: boolean;
  lifecycleState: MascotLifecycleState;
} {
  const {
    isScreenFocused,
    animationEnabled,
    reducedMotion,
    revealElapsedSec,
    isUserIdle = false,
    idleElapsedMs,
    idleTimeoutMs = DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  } = params;

  const exceededIdle =
    Boolean(isUserIdle) ||
    (idleTimeoutMs > 0 &&
      typeof idleElapsedMs === "number" &&
      Number.isFinite(idleElapsedMs) &&
      idleElapsedMs >= idleTimeoutMs);

  if (!isScreenFocused || exceededIdle) {
    return {
      shouldMountCanvas: false,
      shouldAnimateLoop: false,
      lifecycleState: "destroyed",
    };
  }

  const effectiveStatic = Boolean(reducedMotion) || !animationEnabled;
  const isStillRevealing =
    !reducedMotion && revealElapsedSec < SWIM_REVEAL_DURATION_SEC;

  if (isStillRevealing) {
    return {
      shouldMountCanvas: true,
      shouldAnimateLoop: true,
      lifecycleState: "revealing",
    };
  }

  if (effectiveStatic) {
    return {
      shouldMountCanvas: true,
      shouldAnimateLoop: false,
      lifecycleState: "static",
    };
  }

  return {
    shouldMountCanvas: true,
    shouldAnimateLoop: true,
    lifecycleState: "active",
  };
}

/**
 * Pure, deterministic evaluator for the 3D Axolotl's smooth, cinematic idle pose at `elapsedSec`.
 * Uses C1-continuous Hann envelopes (`0.5 - 0.5 * Math.cos(...)`) and gentle underwater frequencies
 * so the mascot feels calm, organic, and polished rather than aggressive.
 */
export function evaluateAxolotlIdlePose(params: {
  elapsedSec: number;
  behaviorElapsedSec: number;
  microElapsedSec: number;
  behavior: AxolotlBehavior;
  microTrigger: IdleMicroTriggerType;
  isOpen: boolean;
  reducedMotion: boolean;
}): EvaluatedIdlePose {
  const {
    elapsedSec,
    behaviorElapsedSec,
    microElapsedSec,
    behavior,
    microTrigger,
    isOpen,
    reducedMotion,
  } = params;

  const deg2rad = Math.PI / 180;

  if (reducedMotion) {
    return {
      rootYOffset: isOpen ? 0.055 : 0,
      rootXOffset: 0,
      rootRollRad: 0,
      headYawRad: 0,
      headPitchRad: 0,
      headRollRad: 0,
      leftArmZRad: -20 * deg2rad,
      rightArmZRad: 20 * deg2rad,
      gillGroupZRad: 0,
      gillFrondWaveRads: [0, 0, 0],
      tailYawYRad: 0,
      tailRollZRad: 0,
      tailPitchXRad: 0,
      eyeScaleY: 1,
      eyeGazeXOffset: 0,
      showHappyEyes: false,
      showOpenMouth: false,
      mouthScaleY: 0.88,
    };
  }

  const k = computeMascotKinematics(isOpen, behavior, false);

  // 1. Calm, serene ambient underwater waves (low frequency, gentle amplitude)
  const breathWave = Math.sin(elapsedSec * 1.65);
  const curiousLookWave =
    Math.sin(elapsedSec * 0.72) * 0.68 + Math.sin(elapsedSec * 1.28) * 0.32;
  const headTiltWave =
    Math.cos(elapsedSec * 0.84) * 0.72 + Math.sin(elapsedSec * 1.42) * 0.28;
  const headNodWave = Math.sin(elapsedSec * 1.15);
  const tailSwimWave = Math.sin(elapsedSec * 1.85);
  const tailSecondaryWave = Math.cos(elapsedSec * 2.45);

  // 2. Smooth C1-continuous Hann envelope for interactive behavior gestures (1.8s single gesture)
  const gestureDuration = 1.8;
  const isInteractiveGesture =
    behavior !== "idle" && behaviorElapsedSec < gestureDuration;
  const cycleT = isInteractiveGesture
    ? Math.min(1, Math.max(0, behaviorElapsedSec / gestureDuration))
    : 0;
  const burstEnvelope = isInteractiveGesture
    ? 0.5 - 0.5 * Math.cos(cycleT * Math.PI * 2)
    : 0;
  const burstOsc = isInteractiveGesture
    ? Math.sin(cycleT * Math.PI * 2) * burstEnvelope
    : 0;
  const hopBounce = isInteractiveGesture
    ? Math.sin(cycleT * Math.PI) * burstEnvelope
    : 0;

  // 3. Timer-triggered subtle idle micro-behavior window (1.35s smooth Hann window)
  const microDuration = 1.35;
  const microT = Math.min(1, Math.max(0, microElapsedSec / microDuration));
  const microActive = microElapsedSec >= 0 && microElapsedSec < microDuration;
  const microEnvelope = microActive
    ? 0.5 - 0.5 * Math.cos(microT * Math.PI * 2)
    : 0;
  const microGentleWave = microActive
    ? Math.sin(microT * Math.PI * 2) * microEnvelope
    : 0;

  // Smooth eye blink calculation
  let blinkFactor = 0;
  if (microActive && microTrigger === "blink" && microElapsedSec < 0.36) {
    blinkFactor = Math.sin((microElapsedSec / 0.36) * Math.PI);
  } else if (
    microActive &&
    microTrigger === "double-blink" &&
    microElapsedSec < 0.68
  ) {
    blinkFactor = Math.pow(Math.sin((microElapsedSec / 0.68) * Math.PI * 2), 2);
  }
  const eyeScaleY = Math.max(0.08, 1 - blinkFactor * 0.92);

  // Delicate phase-staggered underwater gill frond sway + subtle whisker-flutter micro-ripple
  const whiskerRipple =
    microTrigger === "whisker-flutter" ? microGentleWave * 3.8 : 0;
  const frond0Wave =
    (Math.sin(elapsedSec * 2.15) * 3.6 +
      burstOsc * k.gillFlutterDeg * 0.45 +
      whiskerRipple) *
    deg2rad;
  const frond1Wave =
    (Math.sin(elapsedSec * 2.15 - 0.65) * 4.4 +
      burstOsc * k.gillFlutterDeg * 0.55 +
      whiskerRipple * 1.15) *
    deg2rad;
  const frond2Wave =
    (Math.sin(elapsedSec * 2.15 - 1.3) * 3.2 +
      burstOsc * k.gillFlutterDeg * 0.4 +
      whiskerRipple * 0.9) *
    deg2rad;

  // Calm, natural head gaze rotation (yaw), gentle head shake, soft tilt (roll), and nod (pitch)
  const microHeadYawDeg =
    microTrigger === "head-rotate"
      ? microGentleWave * 6.5
      : microTrigger === "head-shake"
        ? Math.sin(microT * Math.PI * 4) * microEnvelope * 5.8
        : 0;

  const headYawDeg =
    curiousLookWave * 4.2 + k.headShakeDeg * burstOsc * 0.75 + microHeadYawDeg;

  const headRollDeg =
    headTiltWave * 2.6 -
    k.rotateDeg * burstEnvelope * 0.65 +
    (microTrigger === "head-rotate" ? 3.2 * microEnvelope : 0);

  const headPitchDeg =
    headNodWave * 2.0 +
    k.headNodDeg * Math.sin(cycleT * Math.PI * 2) * burstEnvelope * 0.65;

  // Smooth aquatic fin & tail undulation
  const tailMicroWave = microTrigger === "tail-wag" ? microGentleWave * 7.5 : 0;
  const tailYawDeg =
    tailSwimWave * 6.2 + k.tailWagDeg * burstOsc * 0.65 + tailMicroWave;
  const tailRollDeg =
    tailSecondaryWave * 4.0 +
    k.tailWagDeg * burstOsc * 0.45 +
    tailMicroWave * 0.6;
  const tailPitchDeg =
    Math.sin(elapsedSec * 1.65) * 2.4 * (1 + 0.25 * burstEnvelope);

  // Stubby arms gentle breathing balance & polite wave
  const rightArmDeg =
    20 -
    (Math.sin(elapsedSec * 1.65 + 0.4) * 3.5 -
      k.armWaveDeg * burstEnvelope * 0.55);
  const leftArmDeg =
    -20 + (Math.cos(elapsedSec * 1.65) * 3.5 + hopBounce * 8.0);

  // Root body serene breathing float & subtle hop
  const rootYOffset =
    (isOpen ? 0.055 : 0) + breathWave * 0.018 + k.jumpLift * hopBounce * 0.6;
  const rootXOffset =
    Math.sin(elapsedSec * 0.85) * 0.014 + k.translateX * 0.008 * burstEnvelope;
  const rootRollRad =
    (Math.sin(elapsedSec * 0.85) * 1.1 + burstOsc * 1.4) * deg2rad;

  // Facial expressions only during peak interactive gestures
  const showHappyEyes =
    isInteractiveGesture &&
    k.expression === "happy" &&
    burstEnvelope > 0.78 &&
    cycleT > 0.28 &&
    cycleT < 0.72;
  const showOpenMouth =
    isInteractiveGesture &&
    (k.expression === "happy" || k.expression === "surprised") &&
    burstEnvelope > 0.75 &&
    cycleT > 0.26 &&
    cycleT < 0.74;
  const mouthScaleY = 0.88 * (0.94 + 0.1 * Math.sin(elapsedSec * 4.5));

  return {
    rootYOffset,
    rootXOffset,
    rootRollRad,
    headYawRad: headYawDeg * deg2rad,
    headPitchRad: headPitchDeg * deg2rad,
    headRollRad: headRollDeg * deg2rad,
    leftArmZRad: leftArmDeg * deg2rad,
    rightArmZRad: rightArmDeg * deg2rad,
    gillGroupZRad:
      (breathWave * 1.4 + burstEnvelope * k.gillFlutterDeg * 0.22) * deg2rad,
    gillFrondWaveRads: [frond0Wave, frond1Wave, frond2Wave],
    tailYawYRad: tailYawDeg * deg2rad,
    tailRollZRad: tailRollDeg * deg2rad,
    tailPitchXRad: tailPitchDeg * deg2rad,
    eyeScaleY,
    eyeGazeXOffset: Math.sin(headYawDeg * deg2rad) * 0.02,
    showHappyEyes,
    showOpenMouth,
    mouthScaleY,
  };
}

/**
 * Generates a high-resolution, soft airbrushed radial cheek blush CanvasTexture.
 */
export function createCheekBlushTexture(maxAnisotropy: number): THREE.Texture {
  if (typeof document === "undefined") {
    const fallbackTex = new THREE.DataTexture(
      new Uint8Array([255, 132, 150, 173]),
      1,
      1
    );
    fallbackTex.colorSpace = THREE.SRGBColorSpace;
    fallbackTex.anisotropy = maxAnisotropy;
    fallbackTex.needsUpdate = true;
    return fallbackTex;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 118);
    grad.addColorStop(0, "rgba(255, 132, 150, 0.68)");
    grad.addColorStop(0.48, "rgba(255, 158, 172, 0.30)");
    grad.addColorStop(1, "rgba(255, 233, 237, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * High-definition velvety pastel-pink plush ShaderMaterial with studio rim definition,
 * subtle chin/neck sculptural contour, and Interleaved Gradient Noise (IGN) anti-banding dither.
 */
export function createPlushBodyMaterial(
  isHead: boolean = false
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uHighlight: { value: new THREE.Color("#FFF8F9") },
      uBase: { value: new THREE.Color("#FFE9ED") },
      uMid: { value: new THREE.Color("#F9D3DD") },
      uShadow: { value: new THREE.Color("#EEB6C5") },
      uLightDir: { value: new THREE.Vector3(-0.18, 0.58, 0.79).normalize() },
      uIsHead: { value: isHead ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vLocalPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vLocalPos = position;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uHighlight;
      uniform vec3 uBase;
      uniform vec3 uMid;
      uniform vec3 uShadow;
      uniform vec3 uLightDir;
      uniform float uIsHead;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vLocalPos;

      float ignDither(vec2 uv) {
        return fract(52.9829189 * fract(dot(uv, vec2(0.06711056, 0.00583715)))) - 0.5;
      }

      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPosition);
        float ndotl = dot(n, uLightDir) * 0.5 + 0.5;
        float fresnel = clamp(dot(n, v), 0.0, 1.0);
        float rimSheen = pow(1.0 - fresnel, 2.4) * 0.14;
        float verticalLift = clamp((vLocalPos.y + 0.65) * 0.68, 0.0, 1.0);

        float neckContour = uIsHead > 0.5
          ? smoothstep(-0.76, -0.32, vLocalPos.y)
          : (1.0 - smoothstep(0.88, 1.16, vLocalPos.y) * 0.18);

        float blend = clamp(
          (ndotl * 0.68 + fresnel * 0.22 + verticalLift * 0.10) * (0.86 + 0.14 * neckContour) + rimSheen,
          0.0,
          1.0
        );

        vec3 col = mix(uShadow, uMid, smoothstep(0.0, 0.36, blend));
        col = mix(col, uBase, smoothstep(0.30, 0.74, blend));
        col = mix(col, uHighlight, smoothstep(0.70, 1.0, blend));

        col += ignDither(gl_FragCoord.xy) / 255.0;

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
    toneMapped: false,
  });
}

/**
 * Crisp pastel coral-pink plush ShaderMaterial for the 6 teardrop gill fronds and fin-tail
 * with subtle 3D specular bulb highlights and anti-banding dither.
 */
export function createPlushGillMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uInner: { value: new THREE.Color("#FFC6D0") },
      uBase: { value: new THREE.Color("#FFA4B3") },
      uTip: { value: new THREE.Color("#F28899") },
      uLightDir: { value: new THREE.Vector3(-0.18, 0.58, 0.8).normalize() },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec2 vUv;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uInner;
      uniform vec3 uBase;
      uniform vec3 uTip;
      uniform vec3 uLightDir;
      varying vec3 vNormal;
      varying vec2 vUv;

      float ignDither(vec2 uv) {
        return fract(52.9829189 * fract(dot(uv, vec2(0.06711056, 0.00583715)))) - 0.5;
      }

      void main() {
        vec3 n = normalize(vNormal);
        float ndotl = dot(n, uLightDir) * 0.5 + 0.5;
        float spec = pow(max(dot(n, uLightDir), 0.0), 6.0) * 0.08;
        vec3 grad = mix(uInner, uBase, smoothstep(0.0, 0.50, vUv.y));
        grad = mix(grad, uTip, smoothstep(0.50, 1.0, vUv.y));
        vec3 col = mix(grad * 0.93, grad * 1.05, ndotl) + vec3(spec);
        col += ignDither(gl_FragCoord.xy) / 255.0;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
    toneMapped: false,
  });
}

/**
 * Detects software WebGL (SwiftShader, llvmpipe, softpipe, Basic Render)
 * so frame pacing adapts automatically while preserving crisp visual quality.
 */
export function detectSoftwareGl(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const probeCanvas = document.createElement("canvas");
    const gl =
      probeCanvas.getContext("webgl2") ||
      probeCanvas.getContext("webgl") ||
      probeCanvas.getContext("experimental-webgl");
    if (!gl) return true;
    const glCtx = gl as WebGLRenderingContext;
    const ext = glCtx.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : glCtx.RENDERER;
    const rendererStr = String(glCtx.getParameter(param) || "");
    glCtx.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Microsoft Basic/i.test(
      rendererStr
    );
  } catch {
    return true;
  }
}

/**
 * Creates a smooth 3D teardrop/club gill frond geometry matching the reference.
 */
export function createTeardropGillGeometry(): THREE.BufferGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 20;
  const length = 0.68;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * length;
    const baseProfile = Math.sin(t * Math.PI);
    const clubBias = 0.68 + 0.52 * Math.pow(t, 0.65);
    const radius =
      i === 0 || i === steps ? 0.0 : 0.145 * baseProfile * clubBias;
    points.push(new THREE.Vector2(radius, y));
  }
  const geo = new THREE.LatheGeometry(points, 32);
  geo.scale(1.0, 1.0, 0.6);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates the reference-matched 3D Axolotl Tadpole/Leaf Fin-Tail geometry.
 */
export function createAxolotlFinTailGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.3, -0.1),
    new THREE.Vector3(0.52, 0.34, -0.07),
    new THREE.Vector3(0.84, 0.45, -0.04),
    new THREE.Vector3(1.08, 0.62, -0.02),
  ]);

  const tubularSegments = 28;
  const radialSegments = 20;
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const worldForward = new THREE.Vector3(0, 0, 1);
  const finUp = new THREE.Vector3();
  const finDepth = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const pt = curve.getPointAt(t);

    const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const rootSupport = (1 - t) * 0.14;
    const radiusY = i === tubularSegments ? 0.0 : 0.24 * envelope + rootSupport;
    const radiusZ =
      i === tubularSegments ? 0.0 : 0.105 * envelope + rootSupport * 0.6;

    const tangent = frames.tangents[i];
    finUp.crossVectors(worldForward, tangent).normalize();
    finDepth.crossVectors(tangent, finUp).normalize();

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const vx =
        pt.x + finUp.x * (cosT * radiusY) + finDepth.x * (sinT * radiusZ);
      const vy =
        pt.y + finUp.y * (cosT * radiusY) + finDepth.y * (sinT * radiusZ);
      const vz =
        pt.z + finUp.z * (cosT * radiusY) + finDepth.z * (sinT * radiusZ);

      positions.push(vx, vy, vz);
      uvs.push(v, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export interface SharedAxolotlGeometries {
  torsoGeo: THREE.LatheGeometry;
  legGeo: THREE.CapsuleGeometry;
  armGeo: THREE.CapsuleGeometry;
  tailGeo: THREE.BufferGeometry;
  headGeo: THREE.SphereGeometry;
  gillGeo: THREE.BufferGeometry;
  eyeGeo: THREE.SphereGeometry;
  primaryCatchGeo: THREE.SphereGeometry;
  secondaryCatchGeo: THREE.SphereGeometry;
  happyArcGeo: THREE.TubeGeometry;
  smileGeo: THREE.TubeGeometry;
  smileCapGeo: THREE.SphereGeometry;
  openMouthGeo: THREE.CircleGeometry;
  blushGeo: THREE.CircleGeometry;
}

export interface SharedAxolotlMaterials {
  blushTexture: THREE.Texture;
  torsoBodyMaterial: THREE.ShaderMaterial;
  headBodyMaterial: THREE.ShaderMaterial;
  gillMaterial: THREE.ShaderMaterial;
  eyeMaterial: THREE.MeshBasicMaterial;
  highlightMaterial: THREE.MeshBasicMaterial;
  mouthMaterial: THREE.MeshBasicMaterial;
  happyMouthFillMaterial: THREE.MeshBasicMaterial;
  blushMaterial: THREE.MeshBasicMaterial;
}

let _sharedAxolotlGeometries: SharedAxolotlGeometries | null = null;
let _sharedAxolotlMaterials: SharedAxolotlMaterials | null = null;

/**
 * Shared Resource Caching: constructs all 14 immutable BufferGeometry assets for the 3D Axolotl once
 * at module scope and reuses them across mounts and viewport resizes with zero redundant geometry generation.
 */
export function getSharedAxolotlGeometries(): SharedAxolotlGeometries {
  if (_sharedAxolotlGeometries) {
    return _sharedAxolotlGeometries;
  }

  const lathePoints = [
    new THREE.Vector2(0.0, -0.22),
    new THREE.Vector2(0.38, -0.18),
    new THREE.Vector2(0.55, 0.14),
    new THREE.Vector2(0.56, 0.68),
    new THREE.Vector2(0.45, 1.12),
    new THREE.Vector2(0.0, 1.18),
  ];
  const torsoGeo = new THREE.LatheGeometry(lathePoints, 40);
  torsoGeo.computeVertexNormals();

  const legGeo = new THREE.CapsuleGeometry(0.175, 0.2, 16, 24);

  const armGeo = new THREE.CapsuleGeometry(0.145, 0.36, 16, 24);
  armGeo.translate(0, -0.18, 0);

  const tailGeo = createAxolotlFinTailGeometry();

  const headGeo = new THREE.SphereGeometry(0.77, 48, 36);
  headGeo.scale(1.26, 0.98, 1.02);
  headGeo.computeVertexNormals();

  const gillGeo = createTeardropGillGeometry();

  const eyeGeo = new THREE.SphereGeometry(0.09, 28, 28);
  eyeGeo.scale(0.95, 1.06, 0.76);

  const primaryCatchGeo = new THREE.SphereGeometry(0.032, 16, 16);
  const secondaryCatchGeo = new THREE.SphereGeometry(0.016, 14, 14);

  const happyArcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, -0.025, 0.05),
    new THREE.Vector3(0.0, 0.042, 0.065),
    new THREE.Vector3(0.075, -0.025, 0.05),
  ]);
  const happyArcGeo = new THREE.TubeGeometry(
    happyArcCurve,
    22,
    0.023,
    12,
    false
  );

  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.13, -0.115, 0.778),
    new THREE.Vector3(-0.065, -0.15, 0.789),
    new THREE.Vector3(0.0, -0.162, 0.793),
    new THREE.Vector3(0.065, -0.15, 0.789),
    new THREE.Vector3(0.13, -0.115, 0.778),
  ]);
  const smileGeo = new THREE.TubeGeometry(smileCurve, 28, 0.023, 14, false);
  const smileCapGeo = new THREE.SphereGeometry(0.023, 14, 14);

  const openMouthGeo = new THREE.CircleGeometry(0.072, 24);
  openMouthGeo.scale(1.15, 0.88, 1);

  const blushGeo = new THREE.CircleGeometry(0.21, 28);

  _sharedAxolotlGeometries = {
    torsoGeo,
    legGeo,
    armGeo,
    tailGeo,
    headGeo,
    gillGeo,
    eyeGeo,
    primaryCatchGeo,
    secondaryCatchGeo,
    happyArcGeo,
    smileGeo,
    smileCapGeo,
    openMouthGeo,
    blushGeo,
  };
  return _sharedAxolotlGeometries;
}

/**
 * Shared Resource Caching: constructs all 8 immutable Three.js materials and the 256x256 cheek blush
 * CanvasTexture once at module scope so shader programs and textures are never duplicated.
 */
export function getSharedAxolotlMaterials(
  maxAnisotropy: number
): SharedAxolotlMaterials {
  if (_sharedAxolotlMaterials) {
    if (_sharedAxolotlMaterials.blushTexture.anisotropy !== maxAnisotropy) {
      _sharedAxolotlMaterials.blushTexture.anisotropy = maxAnisotropy;
    }
    return _sharedAxolotlMaterials;
  }

  const blushTexture = createCheekBlushTexture(maxAnisotropy);
  const torsoBodyMaterial = createPlushBodyMaterial(false);
  const headBodyMaterial = createPlushBodyMaterial(true);
  const gillMaterial = createPlushGillMaterial();

  const eyeMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#171213"),
    toneMapped: false,
  });

  const highlightMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#FFFFFF"),
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
  });

  const mouthMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#22181A"),
    toneMapped: false,
  });

  const happyMouthFillMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#E86F82"),
    toneMapped: false,
  });

  const blushMaterial = new THREE.MeshBasicMaterial({
    map: blushTexture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
  });

  _sharedAxolotlMaterials = {
    blushTexture,
    torsoBodyMaterial,
    headBodyMaterial,
    gillMaterial,
    eyeMaterial,
    highlightMaterial,
    mouthMaterial,
    happyMouthFillMaterial,
    blushMaterial,
  };
  return _sharedAxolotlMaterials;
}

/**
 * Lightweight, declarative timer-based idle micro-behavior scheduler component (`AxolotlAnimation`).
 * Uses Imperative Frame Updates (`microTriggerRef` and `microStartMsRef`) so idle micro-triggers
 * (eye blinks, whisker/gill ripples, head gaze rotations, and tail wags) advance without triggering
 * React component re-renders on every interval tick.
 */
export const AxolotlAnimation: React.FC<AxolotlAnimationProps> = ({
  animationEnabled = true,
  reducedMotion = false,
  intervalMs = 3200,
  children,
}) => {
  const [activeMicroTrigger] = useState<IdleMicroTriggerType>("blink");
  const microTriggerRef = useRef<IdleMicroTriggerType>("blink");
  const microStartMsRef = useRef<number>(
    typeof performance !== "undefined" ? performance.now() : 0
  );
  const microStepRef = useRef<number>(0);

  useEffect(() => {
    const effectiveReduced = Boolean(reducedMotion) || !animationEnabled;
    if (effectiveReduced) return;

    const triggerNextMicroBehavior = () => {
      microStepRef.current += 1;
      const nextTrigger = pickNextIdleMicroTrigger(
        microTriggerRef.current,
        microStepRef.current
      );
      microTriggerRef.current = nextTrigger;
      microStartMsRef.current = performance.now();
    };

    const intervalId = window.setInterval(triggerNextMicroBehavior, intervalMs);
    return () => window.clearInterval(intervalId);
  }, [animationEnabled, reducedMotion, intervalMs]);

  return (
    <>
      {children({
        activeMicroTrigger,
        microTriggerRef,
        microStartMsRef,
      })}
    </>
  );
};

export default AxolotlAnimation;
