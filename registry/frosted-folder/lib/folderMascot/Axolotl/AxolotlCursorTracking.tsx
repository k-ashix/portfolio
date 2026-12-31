import React, { useEffect } from "react";
import * as THREE from "three";

export interface CursorTrackingDeviceEnv {
  userAgent?: string;
  maxTouchPoints?: number;
  hasCoarsePointer?: boolean;
  hasNoHover?: boolean;
}

export interface CursorTrackingConfig {
  /** Maximum tracking radius in CSS pixels from the mascot's 3D projected head center (default: 220) */
  maxTrackingRadiusPx: number;
  /** Maximum subtle horizontal head yaw rotation in radians (default: ~13 deg) */
  maxHeadYawRad: number;
  /** Maximum subtle vertical head pitch rotation in radians (default: ~8.5 deg) */
  maxHeadPitchRad: number;
  /** Maximum subtle head roll tilt in radians (default: ~3.5 deg) */
  maxHeadRollRad: number;
  /** Maximum horizontal eye gaze shift in 3D head-local units (default: 0.032) */
  maxEyeGazeX: number;
  /** Maximum vertical eye gaze shift in 3D head-local units (default: 0.022) */
  maxEyeGazeY: number;
  /** Maximum Three.js camera horizontal interaction parallax offset (default: 0.085) */
  maxCameraOffsetX: number;
  /** Maximum Three.js camera vertical interaction parallax offset (default: 0.055) */
  maxCameraOffsetY: number;
  /** Exponential damping factor for smooth cursor tracking interpolation (default: 10.5) */
  dampingLambda: number;
}

export const DEFAULT_CURSOR_TRACKING_CONFIG: CursorTrackingConfig =
  Object.freeze({
    maxTrackingRadiusPx: 220,
    maxHeadYawRad: 13 * (Math.PI / 180),
    maxHeadPitchRad: 8.5 * (Math.PI / 180),
    maxHeadRollRad: 3.5 * (Math.PI / 180),
    maxEyeGazeX: 0.032,
    maxEyeGazeY: 0.022,
    maxCameraOffsetX: 0.085,
    maxCameraOffsetY: 0.055,
    dampingLambda: 10.5,
  });

export interface CursorTrackingPose {
  headYawRad: number;
  headPitchRad: number;
  headRollRad: number;
  eyeGazeXOffset: number;
  eyeGazeYOffset: number;
  cameraOffsetX: number;
  cameraOffsetY: number;
}

export interface CursorTrackingTarget extends CursorTrackingPose {
  /** Whether cursor tracking is currently active (folder is open, non-touch device, animations enabled) */
  isTrackingActive: boolean;
  /** Whether the cursor is currently inside `maxTrackingRadiusPx` of the mascot head center */
  isWithinRadius: boolean;
  /** Raw Euclidean distance in CSS pixels from the projected 3D head center */
  distancePx: number;
  /** Radius-clamped normalized horizontal cursor coordinate in [-1, 1] (+X is right) */
  normalizedX: number;
  /** Radius-clamped normalized vertical cursor coordinate in [-1, 1] (+Y is up) */
  normalizedY: number;
}

export interface CursorTrackingState {
  enabled: boolean;
  isTouch: boolean;
  target: CursorTrackingTarget;
  smoothed: CursorTrackingPose;
}

export interface CursorTrackingInput {
  cursorClientX: number;
  cursorClientY: number;
  rect: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  isOpen: boolean;
  animationEnabled?: boolean;
  reducedMotion?: boolean;
  isTouch?: boolean;
  pointerType?: string;
  trackingRadiusPx?: number;
  camera?: THREE.PerspectiveCamera | null;
  config?: Partial<CursorTrackingConfig>;
}

// Pre-allocated module-scope Three.js vectors to guarantee zero heap allocations in pointer/frame loops
const _headWorldAnchor = new THREE.Vector3(0, 1.62, 0.06);
const _projectedHeadNDC = new THREE.Vector3();
const _unprojectedCursorWorld = new THREE.Vector3();
const _cameraToCursorRay = new THREE.Vector3();

const NEUTRAL_POSE: CursorTrackingPose = Object.freeze({
  headYawRad: 0,
  headPitchRad: 0,
  headRollRad: 0,
  eyeGazeXOffset: 0,
  eyeGazeYOffset: 0,
  cameraOffsetX: 0,
  cameraOffsetY: 0,
});

const NEUTRAL_TARGET: CursorTrackingTarget = Object.freeze({
  ...NEUTRAL_POSE,
  isTrackingActive: false,
  isWithinRadius: false,
  distancePx: 0,
  normalizedX: 0,
  normalizedY: 0,
});

/**
 * Creates a fresh mutable `CursorTrackingState` container for `useRef` inside `<Axolotl />`.
 * If `<AxolotlCursorTracking />` is not mounted or is removed, this state remains at neutral `0`s.
 */
export function createInitialCursorTrackingState(): CursorTrackingState {
  return {
    enabled: false,
    isTouch: false,
    target: { ...NEUTRAL_TARGET },
    smoothed: { ...NEUTRAL_POSE },
  };
}

/**
 * Pure, deterministic detector for touch/coarse-pointer devices.
 * Cursor tracking is strictly disabled on touch devices so mobile/tablet performance and UX remain clean.
 */
export function isTouchDevice(env?: CursorTrackingDeviceEnv): boolean {
  if (env) {
    const ua = env.userAgent ?? "";
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile|Touch/i.test(ua);
    const isCoarse = Boolean(env.hasCoarsePointer);
    const isNoHover = Boolean(env.hasNoHover);
    const hasTouchPoints =
      (env.maxTouchPoints ?? 0) > 0 && env.hasCoarsePointer !== false;
    return isMobileUA || isCoarse || isNoHover || hasTouchPoints;
  }

  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  const ua = navigator.userAgent || "";
  if (/Android|iPhone|iPad|iPod|Mobile|Touch/i.test(ua)) {
    return true;
  }

  if (typeof window.matchMedia === "function") {
    if (window.matchMedia("(pointer: coarse)").matches) {
      return true;
    }
    if (
      window.matchMedia("(hover: none)").matches &&
      (navigator.maxTouchPoints ?? 0) > 0
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Computes the subtle 3D head-tracking and camera-interaction target using Three.js camera projection
 * and unprojection while strictly limiting the tracking radius (`maxTrackingRadiusPx`).
 * - Returns neutral zero offsets when the folder is closed (`isOpen === false`), on touch devices,
 *   or when animations/reducedMotion disable motion.
 */
export function computeCursorTrackingTarget(
  input: CursorTrackingInput
): CursorTrackingTarget {
  const {
    cursorClientX,
    cursorClientY,
    rect,
    isOpen,
    animationEnabled = true,
    reducedMotion = false,
    isTouch = false,
    pointerType,
    trackingRadiusPx,
    camera,
    config,
  } = input;

  if (
    !isOpen ||
    !animationEnabled ||
    reducedMotion ||
    isTouch ||
    pointerType === "touch" ||
    rect.width <= 0 ||
    rect.height <= 0 ||
    !Number.isFinite(cursorClientX) ||
    !Number.isFinite(cursorClientY)
  ) {
    return { ...NEUTRAL_TARGET };
  }

  const cfg: CursorTrackingConfig = {
    ...DEFAULT_CURSOR_TRACKING_CONFIG,
    ...config,
    maxTrackingRadiusPx:
      trackingRadiusPx ??
      config?.maxTrackingRadiusPx ??
      DEFAULT_CURSOR_TRACKING_CONFIG.maxTrackingRadiusPx,
  };

  const radiusLimit = Math.max(24, cfg.maxTrackingRadiusPx);

  // 1. Project the 3D Axolotl head anchor through the Three.js PerspectiveCamera into screen space
  let headScreenX = rect.left + rect.width * 0.5;
  let headScreenY = rect.top + rect.height * 0.42;

  if (camera) {
    camera.updateMatrixWorld();
    _projectedHeadNDC.copy(_headWorldAnchor).project(camera);
    if (
      Number.isFinite(_projectedHeadNDC.x) &&
      Number.isFinite(_projectedHeadNDC.y)
    ) {
      headScreenX = rect.left + (_projectedHeadNDC.x + 1) * 0.5 * rect.width;
      headScreenY = rect.top + (1 - _projectedHeadNDC.y) * 0.5 * rect.height;
    }
  }

  const dx = cursorClientX - headScreenX;
  const dy = cursorClientY - headScreenY;
  const distancePx = Math.hypot(dx, dy);
  const isWithinRadius = distancePx <= radiusLimit;

  // 2. Limit the tracking radius: clamp displacement vector to `radiusLimit`
  //    so cursor movements outside the tracking radius never over-rotate the head or waste work.
  const clampedDistance = Math.min(distancePx, radiusLimit);
  const scale = distancePx > 1e-5 ? clampedDistance / distancePx : 0;
  const clampedDx = dx * scale;
  const clampedDy = dy * scale;

  // Smooth cubic-hermite radial response curve within [-1, 1]
  const rawNx = Math.max(-1, Math.min(1, clampedDx / radiusLimit));
  const rawNy = Math.max(-1, Math.min(1, -clampedDy / radiusLimit));

  // 3. Three.js Camera Unprojection interaction: unproject the radius-limited NDC point
  //    into 3D world space to derive camera-relative directional gaze
  let cameraInfluenceX = rawNx;
  let cameraInfluenceY = rawNy;

  if (camera) {
    _unprojectedCursorWorld.set(rawNx, rawNy, 0.5).unproject(camera);
    _cameraToCursorRay
      .copy(_unprojectedCursorWorld)
      .sub(camera.position)
      .normalize();

    const rayHoriz = Math.atan2(_cameraToCursorRay.x, -_cameraToCursorRay.z);
    const rayVert = Math.atan2(_cameraToCursorRay.y, -_cameraToCursorRay.z);
    const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
    const maxHorizAngle = Math.max(0.05, halfFovRad * (camera.aspect || 1));
    const maxVertAngle = Math.max(0.05, halfFovRad);

    const unprojectedNx = THREE.MathUtils.clamp(
      rayHoriz / maxHorizAngle,
      -1,
      1
    );
    const unprojectedNy = THREE.MathUtils.clamp(rayVert / maxVertAngle, -1, 1);

    cameraInfluenceX = rawNx * 0.5 + unprojectedNx * 0.5;
    cameraInfluenceY = rawNy * 0.5 + unprojectedNy * 0.5;
  }

  // Right-handed Three.js coordinate mapping:
  // +nx (cursor right) -> +headYawRad (turns nose right toward +X)
  // +ny (cursor up)    -> -headPitchRad (tilts nose up toward +Y)
  const headYawRad = cameraInfluenceX * cfg.maxHeadYawRad;
  const headPitchRad = -cameraInfluenceY * cfg.maxHeadPitchRad;
  const headRollRad = -cameraInfluenceX * cfg.maxHeadRollRad;
  const eyeGazeXOffset = cameraInfluenceX * cfg.maxEyeGazeX;
  const eyeGazeYOffset = cameraInfluenceY * cfg.maxEyeGazeY;
  const cameraOffsetX = cameraInfluenceX * cfg.maxCameraOffsetX;
  const cameraOffsetY = cameraInfluenceY * cfg.maxCameraOffsetY;

  return {
    isTrackingActive: true,
    isWithinRadius,
    distancePx,
    normalizedX: Number(rawNx.toFixed(4)),
    normalizedY: Number(rawNy.toFixed(4)),
    headYawRad,
    headPitchRad,
    headRollRad,
    eyeGazeXOffset,
    eyeGazeYOffset,
    cameraOffsetX,
    cameraOffsetY,
  };
}

/**
 * Frame-rate-independent exponential damping step for the cursor-tracking pose.
 * Mutates `current` in place to avoid allocations inside the Three.js `requestAnimationFrame` loop.
 */
export function stepCursorTrackingPose(
  current: CursorTrackingPose,
  target: CursorTrackingPose,
  dtSec: number,
  dampingLambda: number = DEFAULT_CURSOR_TRACKING_CONFIG.dampingLambda
): CursorTrackingPose {
  const safeDt = Math.min(0.1, Math.max(0.001, dtSec));
  current.headYawRad = THREE.MathUtils.damp(
    current.headYawRad,
    target.headYawRad,
    dampingLambda,
    safeDt
  );
  current.headPitchRad = THREE.MathUtils.damp(
    current.headPitchRad,
    target.headPitchRad,
    dampingLambda,
    safeDt
  );
  current.headRollRad = THREE.MathUtils.damp(
    current.headRollRad,
    target.headRollRad,
    dampingLambda,
    safeDt
  );
  current.eyeGazeXOffset = THREE.MathUtils.damp(
    current.eyeGazeXOffset,
    target.eyeGazeXOffset,
    dampingLambda,
    safeDt
  );
  current.eyeGazeYOffset = THREE.MathUtils.damp(
    current.eyeGazeYOffset,
    target.eyeGazeYOffset,
    dampingLambda,
    safeDt
  );
  current.cameraOffsetX = THREE.MathUtils.damp(
    current.cameraOffsetX,
    target.cameraOffsetX,
    dampingLambda,
    safeDt
  );
  current.cameraOffsetY = THREE.MathUtils.damp(
    current.cameraOffsetY,
    target.cameraOffsetY,
    dampingLambda,
    safeDt
  );
  return current;
}

export interface AxolotlCursorTrackingProps {
  /** Reference to the Axolotl canvas container element */
  containerRef: React.RefObject<HTMLElement | null>;
  /** Mutable state ref read by the Three.js render loop */
  trackingRef: React.MutableRefObject<CursorTrackingState>;
  /** Reference to the Three.js PerspectiveCamera for 3D projection/unprojection */
  cameraRef?: React.RefObject<THREE.PerspectiveCamera | null>;
  /** Cursor tracking only activates while the folder is open (`true`) */
  isOpen?: boolean;
  /** Master animation toggle (default: `true`) */
  animationEnabled?: boolean;
  /** Accessibility reduced-motion flag (default: `false`) */
  reducedMotion?: boolean;
  /** Whether cursor tracking is enabled (default: `true`) */
  enabled?: boolean;
  /** Maximum tracking radius in CSS pixels from the mascot's head center (default: `220`) */
  trackingRadiusPx?: number;
}

/**
 * Standalone, plug-and-play Cursor-Tracking Component for the 3D Axolotl (`AxolotlCursorTracking`).
 * - Lives inside `src/folderMascot/Axolotl/` as an independent module that can be imported when needed
 *   or removed cleanly without affecting `<Axolotl />`.
 * - Automatically disables itself on touch devices (`isTouchDevice() === true`).
 * - Tracks mouse movement only while the folder is open (`isOpen === true`), using Three.js camera
 *   projection/unprojection and limiting the tracking radius for optimal performance.
 */
export const AxolotlCursorTracking: React.FC<AxolotlCursorTrackingProps> = ({
  containerRef,
  trackingRef,
  cameraRef,
  isOpen = false,
  animationEnabled = true,
  reducedMotion = false,
  enabled = true,
  trackingRadiusPx = DEFAULT_CURSOR_TRACKING_CONFIG.maxTrackingRadiusPx,
}) => {
  useEffect(() => {
    const touchDetected = isTouchDevice();
    const state = trackingRef.current;
    state.isTouch = touchDetected;

    const canTrack =
      Boolean(enabled) &&
      Boolean(isOpen) &&
      Boolean(animationEnabled) &&
      !reducedMotion &&
      !touchDetected;

    state.enabled = canTrack;

    if (containerRef.current) {
      containerRef.current.setAttribute(
        "data-cursor-tracking-enabled",
        canTrack ? "true" : "false"
      );
      containerRef.current.setAttribute(
        "data-cursor-tracking-touch",
        touchDetected ? "true" : "false"
      );
    }

    if (!canTrack || typeof window === "undefined") {
      state.target = { ...NEUTRAL_TARGET };
      if (containerRef.current) {
        containerRef.current.setAttribute(
          "data-cursor-tracking-active",
          "false"
        );
      }
      return;
    }

    const updateFromCursor = (
      clientX: number,
      clientY: number,
      pointerType?: string
    ) => {
      if (pointerType === "touch") {
        state.isTouch = true;
        state.enabled = false;
        state.target = { ...NEUTRAL_TARGET };
        return;
      }

      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const nextTarget = computeCursorTrackingTarget({
        cursorClientX: clientX,
        cursorClientY: clientY,
        rect,
        isOpen: true,
        animationEnabled,
        reducedMotion,
        isTouch: false,
        pointerType,
        trackingRadiusPx,
        camera: cameraRef?.current ?? null,
      });

      state.target = nextTarget;
    };

    const handlePointerMove = (e: PointerEvent) => {
      updateFromCursor(e.clientX, e.clientY, e.pointerType);
    };

    const handleMouseMove = (e: MouseEvent) => {
      updateFromCursor(e.clientX, e.clientY, "mouse");
    };

    const handleMouseLeaveWindow = () => {
      state.target = { ...NEUTRAL_TARGET };
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("mousemove", handleMouseMove, {
      passive: true,
    });
    window.addEventListener("blur", handleMouseLeaveWindow);
    document.addEventListener("mouseleave", handleMouseLeaveWindow);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("blur", handleMouseLeaveWindow);
      document.removeEventListener("mouseleave", handleMouseLeaveWindow);
      state.enabled = false;
      state.target = { ...NEUTRAL_TARGET };
    };
  }, [
    containerRef,
    trackingRef,
    cameraRef,
    isOpen,
    animationEnabled,
    reducedMotion,
    enabled,
    trackingRadiusPx,
  ]);

  return null;
};

export default AxolotlCursorTracking;
