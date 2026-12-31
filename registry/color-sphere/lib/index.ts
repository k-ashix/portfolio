export { ColorSphere, default } from "./ColorSphere";
export {
  ClosingAnimationController,
  easeInOutCubic,
} from "./animations/closingAnimation";
export { useClosingAnimation } from "./animations/useClosingAnimation";
export {
  findNormalForHexColor,
  getMutedFrostedColorStyle,
  hexToRgb,
  normalizeVec3,
  rgbToHex,
  rotationForInitialColor,
  sampleColorFromRotatedSurfacePoint,
  sampleSphereColor,
  sampleSphereColorRGB,
  updateRecentColors,
  worldPointToLocalNormal,
} from "./colorMapping/colorMath";
export { COLOR_POLES } from "./colorMapping/colorPoles";
export { RecentColorsBar } from "./components/RecentColorsBar";
export { SurfaceCalloutOverlay } from "./components/SurfaceCalloutOverlay";
export {
  DEFAULT_DRAG_SENSITIVITY,
  DEFAULT_IDLE_RESUME_DELAY_MS,
  DEFAULT_IDLE_SPEED_X,
  DEFAULT_IDLE_SPEED_Y,
  DEFAULT_INERTIA_DAMPING,
  SphereGestureController,
} from "./gestures/gestureController";
export {
  DEFAULT_COLOR_SPHERE_IDLE_TIMEOUT_MS,
  shouldAutoDismissColorSphereOnIdle,
  type ClosingAnimationConfig,
  type ClosingAnimationFrame,
  type ColorPole,
  type ColorSphereIdleTimeoutEvalInput,
  type ColorSphereProps,
  type EulerRotation,
  type GestureControllerConfig,
  type SelectedCalloutState,
  type Vec3,
} from "./types";
