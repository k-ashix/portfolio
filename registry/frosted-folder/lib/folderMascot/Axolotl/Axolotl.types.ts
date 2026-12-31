import type React from "react";

export type AxolotlBehavior =
  "idle" | "jump" | "shake" | "wave" | "tilt" | "wiggle" | "nod" | "flutter";

export type IdleMicroTriggerType =
  | "blink"
  | "double-blink"
  | "whisker-flutter"
  | "head-rotate"
  | "head-shake"
  | "tail-wag";

export const PLAYFUL_BEHAVIORS: AxolotlBehavior[] = [
  "jump",
  "shake",
  "wave",
  "tilt",
  "wiggle",
  "nod",
  "flutter",
];

export const IDLE_MICRO_TRIGGERS: IdleMicroTriggerType[] = [
  "blink",
  "whisker-flutter",
  "head-rotate",
  "double-blink",
  "head-shake",
  "tail-wag",
];

/**
 * Invariant pastel-pink color palette for the 3D Axolotl mascot.
 * Matches the primary reference image across both light and dark modes.
 */
export const AXOLOTL_PALETTE = Object.freeze({
  bodyBase: "#FFE6EA",
  bodyHighlight: "#FFF5F7",
  bodyShadow: "#F9C6D0",
  gillBase: "#FF9AA8",
  gillTip: "#FF7E91",
  gillInner: "#FFB5C0",
  cheekBlush: "#FF8FA0",
  eyeDark: "#1E191A",
  eyeHighlight: "#FFFFFF",
  mouthStroke: "#2B2223",
  tailBase: "#FF98A6",
});

export interface MascotKinematics {
  translateY: number;
  translateX: number;
  rotateDeg: number;
  headShakeDeg: number;
  headNodDeg: number;
  jumpLift: number;
  scale: number;
  armWaveDeg: number;
  gillFlutterDeg: number;
  tailWagDeg: number;
  expression: "smile" | "happy" | "surprised";
}

export type MascotLifecycleState =
  "destroyed" | "revealing" | "active" | "static";

export interface SwimRevealPose {
  revealProgress: number;
  isRevealing: boolean;
  /** Vertical offset in 3D space: starts at negative Y (-1.48) inside the pocket and eases to 0 (resting Y) */
  revealYOffset: number;
  /** Pixel offset equivalent from negative Y (down inside pocket) to 0 (resting Y) */
  revealTranslateYPx: number;
  revealScale: number;
  revealOpacity: number;
  revealHeadPitchRad: number;
  revealGillSweepRad: number;
  revealTailSwimRad: number;
}

export const SWIM_REVEAL_DURATION_SEC = 1.05;
export const DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS = 10000;

export interface EvaluatedIdlePose {
  rootYOffset: number;
  rootXOffset: number;
  rootRollRad: number;
  headYawRad: number;
  headPitchRad: number;
  headRollRad: number;
  leftArmZRad: number;
  rightArmZRad: number;
  gillGroupZRad: number;
  gillFrondWaveRads: [number, number, number];
  tailYawYRad: number;
  tailRollZRad: number;
  tailPitchXRad: number;
  eyeScaleY: number;
  eyeGazeXOffset: number;
  showHappyEyes: boolean;
  showOpenMouth: boolean;
  mouthScaleY: number;
}

export interface AxolotlProps {
  /** Canvas width in CSS pixels (default: 180) */
  width?: number;
  /** Canvas height in CSS pixels (default: 200) */
  height?: number;
  /** Whether the parent container/folder is in an open state */
  isOpen?: boolean;
  /** Current behavioral animation state (default: 'idle') */
  behavior?: AxolotlBehavior;
  /** Monotonic tick counter to re-trigger interactive gestures on click */
  actionTick?: number;
  /** Master toggle for behavioral & idle animations (default: true) */
  animationEnabled?: boolean;
  /** Accessibility reduced-motion override (default: false) */
  reducedMotion?: boolean;
  /** Optional explicit screen focus override (default: true when window is focused and user is not idle >10s) */
  isScreenFocused?: boolean;
  /** Inactivity timeout in milliseconds after which leaving the screen untouched treats the Axolotl screen as out of focus (default: 10000ms) */
  idleTimeoutMs?: number;
  /** Enable subtle Three.js camera cursor tracking while folder is open on non-touch devices (default: true) */
  enableCursorTracking?: boolean;
  /** Maximum cursor tracking radius in CSS pixels from the mascot's head center (default: 220) */
  cursorTrackingRadiusPx?: number;
  /** When true, locks reveal progress at 1 (revealYOffset = 0) so scrolling never catches or resets the mascot deep inside a folder pocket */
  skipInitialReveal?: boolean;
  /** Optional CSS class name for the outer container */
  className?: string;
}

export interface AxolotlAnimationRenderState {
  activeMicroTrigger: IdleMicroTriggerType;
  microTriggerRef: React.MutableRefObject<IdleMicroTriggerType>;
  microStartMsRef: React.MutableRefObject<number>;
}

export interface AxolotlAnimationProps {
  animationEnabled?: boolean;
  reducedMotion?: boolean;
  intervalMs?: number;
  children: (state: AxolotlAnimationRenderState) => React.ReactNode;
}
