export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface EulerRotation {
  x: number;
  y: number;
}

export interface ColorPole {
  /** Normalized 3D unit vector on the sphere surface */
  direction: Vec3;
  /** RGB values in [0, 1] range */
  rgb: [number, number, number];
  /** Spherical von Mises-Fisher concentration parameter (smoothness) */
  kappa: number;
  /** Optional weight multiplier */
  weight: number;
}

export interface SelectedCalloutState {
  hex: string;
  localNormal: Vec3;
  stageX: number;
  stageY: number;
  visible: boolean;
}

export const DEFAULT_COLOR_SPHERE_IDLE_TIMEOUT_MS = 10000;

export interface ColorSphereIdleTimeoutEvalInput {
  /** Whether the ColorSphere overlay is currently open/visible */
  visible: boolean;
  /** Whether the sphere is already in the middle of a closing or hold-before-close sequence */
  isClosingOrHolding: boolean;
  /** Milliseconds elapsed since the user last touched or interacted with the screen */
  idleElapsedMs: number;
  /** Idle timeout threshold in milliseconds (default: 10000ms / 10 seconds) */
  idleTimeoutMs?: number;
}

/**
 * Pure, deterministic resolver for whether an open ColorSphere has reached its
 * 10-second user inactivity timeout threshold and should smoothly dismiss itself
 * without modifying or tinting any folder automatically (behaving identically to an outside click).
 */
export function shouldAutoDismissColorSphereOnIdle(
  input: ColorSphereIdleTimeoutEvalInput
): boolean {
  if (!input.visible || input.isClosingOrHolding) {
    return false;
  }
  const thresholdMs =
    input.idleTimeoutMs ?? DEFAULT_COLOR_SPHERE_IDLE_TIMEOUT_MS;
  if (thresholdMs <= 0 || !Number.isFinite(input.idleElapsedMs)) {
    return false;
  }
  return input.idleElapsedMs >= thresholdMs;
}

export interface ColorSphereProps {
  /** Controls whether the color-selection sphere is active and visible */
  visible: boolean;
  /** Optional initial hex color (#RRGGBB); when provided, orients the sphere toward that color */
  initialColor?: string;
  /** Invoked immediately with a standard #RRGGBB hex string when a surface point is selected */
  onSelectColor: (hexColor: string) => void;
  /** Invoked when the picker finishes dismissing */
  onDismiss: () => void;
  /** Configurable delay in milliseconds between color selection and dismissal when autoDismissOnSelect is true (default: 0ms for instant smooth dismiss) */
  dismissDelayMs?: number;
  /** Whether selecting a color automatically dismisses the sphere (default: true) */
  autoDismissOnSelect?: boolean;
  /** Enables gentle idle auto-rotation that pauses during user interaction and resumes after inactivity (default: true) */
  enableIdleRotation?: boolean;
  /** Inactivity duration in milliseconds before idle auto-rotation smoothly resumes (default: 1200ms) */
  idleResumeDelayMs?: number;
  /** Inactivity timeout in milliseconds after which an untouched open ColorSphere smoothly closes itself without tinting any folder (default: 10000ms) */
  idleTimeoutMs?: number;
  /** Optional callback fired when a color is used/copied by the user */
  onCopyColor?: (hexColor: string) => void;
  /** Optional initial user-picked recent hex colors (up to 5); defaults to empty [] (never auto-generated) */
  initialRecentColors?: string[];
  /** Optional callback fired as closing opacity updates so external backdrops can fade in sync */
  onClosingOpacityChange?: (opacity: number, isClosing: boolean) => void;
  /** Optional callback fired immediately when closing starts so external backdrops can fade out in sync */
  onCloseStart?: () => void;
  /** When true, mounts inside its parent container (`absolute inset-0`) instead of a full-viewport overlay (`fixed inset-0`). */
  contained?: boolean;
  /** When false, hides the callout seam/hex pill and recent-color bubbles (default: true). */
  showOverlays?: boolean;
}

export interface ClosingAnimationFrame {
  /** Normalized progress in [0, 1] */
  progress: number;
  /** Sphere scale multiplier */
  scale: number;
  /** Sphere and backdrop opacity in [0, 1] */
  opacity: number;
  /** Subtle Y rotation glide during closing */
  extraRotationY: number;
  /** Phase of closing lifecycle */
  phase: "idle" | "holding" | "closing" | "completed";
}

export interface ClosingAnimationConfig {
  /** Delay before closing begins after color selection (ms) */
  holdDelayMs?: number;
  /** Duration of the smooth closing transition (ms) */
  durationMs?: number;
}

export interface GestureControllerConfig {
  /** Radians of rotation per CSS pixel dragged */
  dragSensitivity?: number;
  /** Maximum pointer travel in pixels still considered a tap (selection) rather than a drag (rotation) */
  tapDistanceThresholdPx?: number;
  /** Maximum pointer press duration in ms for a tap */
  tapDurationThresholdMs?: number;
  /** Exponential velocity decay rate after drag release */
  inertiaDamping?: number;
  /** Whether idle auto-rotation is enabled */
  enableIdleRotation?: boolean;
  /** Milliseconds of inactivity after interaction before idle auto-rotation resumes */
  idleResumeDelayMs?: number;
  /** Idle angular velocity (radians/sec) */
  idleSpeedX?: number;
  idleSpeedY?: number;
}
