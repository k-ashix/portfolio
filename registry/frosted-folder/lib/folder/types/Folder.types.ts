import type React from "react";
import type { ThemeMode } from "@/registry/ui-controls";
import {
  AXOLOTL_PALETTE,
  AxolotlCursorTracking,
  DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  DEFAULT_CURSOR_TRACKING_CONFIG,
  IDLE_MICRO_TRIGGERS,
  PLAYFUL_BEHAVIORS,
  SWIM_REVEAL_DURATION_SEC,
  computeCursorTrackingTarget,
  computeMascotKinematics,
  computeMascotPlacement,
  createInitialCursorTrackingState,
  evaluateAxolotlIdlePose,
  evaluateSwimRevealPose,
  hasExceededIdleTimeout,
  isTouchDevice,
  pickNextIdleMicroTrigger,
  pickRandomBehavior,
  resolveMascotLifecycleState,
  resolveScreenFocusState,
  stepCursorTrackingPose,
  useScreenFocusLifecycle,
  type AxolotlBehavior,
  type AxolotlCursorTrackingProps,
  type AxolotlProps,
  type CursorTrackingConfig,
  type CursorTrackingDeviceEnv,
  type CursorTrackingInput,
  type CursorTrackingPose,
  type CursorTrackingState,
  type CursorTrackingTarget,
  type EvaluatedIdlePose,
  type FolderMascotProps,
  type IdleMicroTriggerType,
  type MascotKinematics,
  type MascotLifecycleState,
  type MascotPlacement,
  type MascotRenderMode,
  type ScreenFocusEnvInput,
  type SwimRevealPose,
} from "../../folderMascot";

export type { ThemeMode };

export {
  AXOLOTL_PALETTE,
  PLAYFUL_BEHAVIORS,
  IDLE_MICRO_TRIGGERS,
  SWIM_REVEAL_DURATION_SEC,
  DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  AxolotlCursorTracking,
  DEFAULT_CURSOR_TRACKING_CONFIG,
  createInitialCursorTrackingState,
  isTouchDevice,
  computeCursorTrackingTarget,
  stepCursorTrackingPose,
  pickRandomBehavior,
  pickNextIdleMicroTrigger,
  computeMascotPlacement,
  computeMascotKinematics,
  evaluateAxolotlIdlePose,
  evaluateSwimRevealPose,
  resolveMascotLifecycleState,
  hasExceededIdleTimeout,
  resolveScreenFocusState,
  useScreenFocusLifecycle,
  type MascotRenderMode,
  type AxolotlBehavior,
  type AxolotlProps,
  type AxolotlCursorTrackingProps,
  type CursorTrackingConfig,
  type CursorTrackingDeviceEnv,
  type CursorTrackingInput,
  type CursorTrackingPose,
  type CursorTrackingState,
  type CursorTrackingTarget,
  type IdleMicroTriggerType,
  type MascotPlacement,
  type MascotKinematics,
  type EvaluatedIdlePose,
  type MascotLifecycleState,
  type SwimRevealPose,
  type FolderMascotProps,
  type ScreenFocusEnvInput,
};

// Shared Resource Caching: module-scope caches for SVG contour/rim paths and interaction zone layouts
const _frontContourPathCache = new Map<string, string>();
const _frontRimPathCache = new Map<string, string>();
const _interactionZonesCache = new Map<string, FolderInteractionZonesLayout>();

/**
 * Generates the universal SVG path for the front smaller frosted-glass panel
 * with its higher left plateau, smooth central S-curve dip, and lower right contour
 * that partially conceals and blurs the axolotl's lower body.
 * Uses Shared Resource Caching to avoid redundant string allocations across grid folders.
 */
export function computeFrontContourPath(
  width: number,
  height: number,
  openProgress: number = 0
): string {
  const clamped = Math.max(0, Math.min(1, openProgress));
  const cacheKey = `${width}:${height}:${clamped}`;
  const cached = _frontContourPathCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const r = Math.round(width * 0.135);
  const leftTopY = height * (0.23 - clamped * 0.048);
  const rightTopY = height * (0.42 - clamped * 0.048);

  const curveStartX = width * 0.34;
  const curveMidX = width * 0.475;
  const curveEndX = width * 0.59;

  const path = [
    `M 0 ${leftTopY + r}`,
    `Q 0 ${leftTopY} ${r} ${leftTopY}`,
    `L ${curveStartX} ${leftTopY}`,
    `C ${curveMidX - width * 0.035} ${leftTopY}, ${curveMidX - width * 0.015} ${rightTopY}, ${curveEndX} ${rightTopY}`,
    `L ${width - r} ${rightTopY}`,
    `Q ${width} ${rightTopY} ${width} ${rightTopY + r}`,
    `L ${width} ${height - r}`,
    `Q ${width} ${height} ${width - r} ${height}`,
    `L ${r} ${height}`,
    `Q 0 ${height} 0 ${height - r}`,
    `Z`,
  ].join(" ");

  if (_frontContourPathCache.size > 64) {
    _frontContourPathCache.clear();
  }
  _frontContourPathCache.set(cacheKey, path);
  return path;
}

/**
 * Generates the universal SVG path for the top rim specular highlight of the front panel.
 * Uses Shared Resource Caching to avoid redundant string allocations across grid folders.
 */
export function computeFrontRimPath(
  width: number,
  height: number,
  openProgress: number = 0
): string {
  const clamped = Math.max(0, Math.min(1, openProgress));
  const cacheKey = `${width}:${height}:${clamped}`;
  const cached = _frontRimPathCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const r = Math.round(width * 0.135);
  const leftTopY = height * (0.23 - clamped * 0.048);
  const rightTopY = height * (0.42 - clamped * 0.048);
  const curveStartX = width * 0.34;
  const curveMidX = width * 0.475;
  const curveEndX = width * 0.59;

  const path = [
    `M 0.5 ${leftTopY + r * 0.85}`,
    `Q 0.5 ${leftTopY} ${r} ${leftTopY}`,
    `L ${curveStartX} ${leftTopY}`,
    `C ${curveMidX - width * 0.035} ${leftTopY}, ${curveMidX - width * 0.015} ${rightTopY}, ${curveEndX} ${rightTopY}`,
    `L ${width - r} ${rightTopY}`,
    `Q ${width - 0.5} ${rightTopY} ${width - 0.5} ${rightTopY + r * 0.85}`,
  ].join(" ");

  if (_frontRimPathCache.size > 64) {
    _frontRimPathCache.clear();
  }
  _frontRimPathCache.set(cacheKey, path);
  return path;
}

export type FolderInteractionZoneType = "open" | "zipper" | "naming";

export interface FolderZoneRect {
  /** Horizontal offset from left edge of folder stage in logical pixels */
  left: number;
  /** Vertical offset from top edge of folder stage in logical pixels */
  top: number;
  /** Offset from bottom edge of folder stage in logical pixels */
  bottom: number;
  /** Width in logical pixels */
  width: number;
  /** Height in logical pixels */
  height: number;
}

export interface FolderInteractionZonesLayout {
  folderWidth: number;
  folderHeight: number;
  stageHeight: number;
  /** Top edge of the actual folder body in stage coordinates (stageHeight - folderHeight) */
  folderTop: number;
  /** Corner border radius of the folder panels in logical pixels */
  borderRadius: number;
  /** Actual folder opening zone [0..folderWidth] x [folderTop..stageHeight - namingHeight] (never exceeds folderHeight) */
  openingZone: FolderZoneRect;
  /** Left 30% Zipper / ColorSphere click area (Purple region, guaranteed >= 36x36 logical px within folder bounds) */
  zipperZone: FolderZoneRect;
  /** Bottom 25% Naming / Rename click area (Gray region across full folder width) */
  namingZone: FolderZoneRect;
}

export const MIN_ZIPPER_TOUCH_TARGET_PX = 36;
export const ZIPPER_ZONE_WIDTH_RATIO = 0.3;
export const NAMING_ZONE_HEIGHT_RATIO = 0.25;

/**
 * Checks whether a point `(x, y)` inside `[0..width] x [0..height]` lies within
 * a rounded rectangle of corner radius `r`.
 */
export function isPointInsideRoundedRect(
  x: number,
  y: number,
  width: number,
  height: number,
  r: number
): boolean {
  if (x < 0 || x > width || y < 0 || y > height) {
    return false;
  }
  const radius = Math.max(0, Math.min(r, width / 2, height / 2));
  if (radius <= 0) return true;

  // Top-left corner
  if (x < radius && y < radius) {
    return Math.hypot(x - radius, y - radius) <= radius;
  }
  // Top-right corner
  if (x > width - radius && y < radius) {
    return Math.hypot(x - (width - radius), y - radius) <= radius;
  }
  // Bottom-left corner
  if (x < radius && y > height - radius) {
    return Math.hypot(x - radius, y - (height - radius)) <= radius;
  }
  // Bottom-right corner
  if (x > width - radius && y > height - radius) {
    return Math.hypot(x - (width - radius), y - (height - radius)) <= radius;
  }
  return true;
}

/**
 * Computes the exact non-overlapping bounding boxes for the 3 interaction zones
 * strictly within the folder component's actual body (`folderWidth` x `folderHeight`):
 * 1. `namingZone` (Gray region): Bottom 25% of `folderHeight` across 100% of `folderWidth`.
 * 2. `zipperZone` (Purple region): Left 30% of `folderWidth` over the front-panel zipper area
 *    (from the top of `namingZone` up to the front panel's left plateau), guaranteed at least
 *    36 x 36 logical pixels while clamped strictly inside `folderHeight`.
 * 3. `openingZone` (Green region): Strictly within the actual folder height (`folderTop` to top of
 *    `namingZone`, height = `folderHeight - namingHeight`), covering the right 70% of the folder
 *    plus the upper-left back-panel area above the front panel zipper plateau. Never extends above `folderHeight`.
 * Uses Shared Resource Caching so identical folder sizes share the pre-computed zone descriptors.
 */
export function computeFolderInteractionZones(
  folderWidth: number,
  folderHeight: number,
  stageHeight: number = Math.round(folderHeight * 1.38),
  openProgress: number = 0
): FolderInteractionZonesLayout {
  const safeWidth = Math.max(
    MIN_ZIPPER_TOUCH_TARGET_PX,
    Math.round(folderWidth)
  );
  const safeFolderHeight = Math.max(
    MIN_ZIPPER_TOUCH_TARGET_PX * 2,
    Math.round(folderHeight)
  );
  const safeStageHeight = Math.max(safeFolderHeight, Math.round(stageHeight));
  const clampedOpen = Math.max(0, Math.min(1, openProgress));

  const cacheKey = `${safeWidth}:${safeFolderHeight}:${safeStageHeight}:${clampedOpen}`;
  const cached = _interactionZonesCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const folderTop = safeStageHeight - safeFolderHeight;
  const borderRadius = Math.round(safeWidth * 0.135);

  // 1. Naming Zone: bottom 25% of folder height, 100% width
  const maxNamingHeight = Math.max(
    0,
    safeFolderHeight - MIN_ZIPPER_TOUCH_TARGET_PX
  );
  const namingHeight = Math.min(
    maxNamingHeight,
    Math.max(24, Math.round(safeFolderHeight * NAMING_ZONE_HEIGHT_RATIO))
  );
  const namingZone: FolderZoneRect = {
    left: 0,
    bottom: 0,
    width: safeWidth,
    height: namingHeight,
    top: safeStageHeight - namingHeight,
  };

  // 2. Zipper / ColorSphere Zone: left 30% width (min 36px), vertically from top of namingZone
  //    up to the front panel's left plateau top edge (min 36px), clamped strictly inside folderHeight.
  const zipperWidth = Math.min(
    safeWidth,
    Math.max(
      MIN_ZIPPER_TOUCH_TARGET_PX,
      Math.round(safeWidth * ZIPPER_ZONE_WIDTH_RATIO)
    )
  );

  const frontLeftTopYInFolder = safeFolderHeight * (0.23 - clampedOpen * 0.048);
  const frontLeftPlateauFromBottom = Math.round(
    safeFolderHeight - frontLeftTopYInFolder
  );
  const rawZipperHeight = Math.max(
    0,
    frontLeftPlateauFromBottom - namingHeight
  );
  const maxAvailableInFolderAboveNaming = Math.max(
    0,
    safeFolderHeight - namingHeight
  );
  const zipperHeight = Math.min(
    maxAvailableInFolderAboveNaming,
    Math.max(MIN_ZIPPER_TOUCH_TARGET_PX, rawZipperHeight)
  );
  const zipperBottom = namingHeight;
  const zipperTop = safeStageHeight - (zipperBottom + zipperHeight);

  const zipperZone: FolderZoneRect = {
    left: 0,
    bottom: zipperBottom,
    width: zipperWidth,
    height: zipperHeight,
    top: zipperTop,
  };

  // 3. Opening Zone: strictly within the actual folder height (from folderTop down to top of namingZone)
  const openingHeight = Math.max(0, safeFolderHeight - namingHeight);
  const openingZone: FolderZoneRect = {
    left: 0,
    top: folderTop,
    bottom: namingHeight,
    width: safeWidth,
    height: openingHeight,
  };

  const result: FolderInteractionZonesLayout = {
    folderWidth: safeWidth,
    folderHeight: safeFolderHeight,
    stageHeight: safeStageHeight,
    folderTop,
    borderRadius,
    openingZone,
    zipperZone,
    namingZone,
  };

  if (_interactionZonesCache.size > 64) {
    _interactionZonesCache.clear();
  }
  _interactionZonesCache.set(cacheKey, result);
  return result;
}

/**
 * Pure hit-testing resolver that determines which of the 3 folder interaction zones
 * owns a pointer/click coordinate `(localX, localY)` relative to the top-left of the folder stage.
 * - Strictly rejects any coordinate outside the actual folder height (`localY < folderTop`)
 *   or outside the folder's rounded corners (`borderRadius`).
 * - Enforces strict priority: `naming` & `zipper` take priority over `open` wherever hit areas overlap.
 */
export function resolveFolderInteractionZone(
  localX: number,
  localY: number,
  layout: FolderInteractionZonesLayout
): FolderInteractionZoneType | null {
  if (
    !Number.isFinite(localX) ||
    !Number.isFinite(localY) ||
    localX < 0 ||
    localX > layout.folderWidth ||
    localY < layout.folderTop ||
    localY > layout.stageHeight
  ) {
    return null;
  }

  // Verify the point is inside the actual folder's rounded rectangle
  const folderLocalY = localY - layout.folderTop;
  if (
    !isPointInsideRoundedRect(
      localX,
      folderLocalY,
      layout.folderWidth,
      layout.folderHeight,
      layout.borderRadius
    )
  ) {
    return null;
  }

  const { namingZone, zipperZone, borderRadius } = layout;

  // Priority 1: Naming zone (bottom 25% gray region)
  if (
    localX >= namingZone.left &&
    localX <= namingZone.left + namingZone.width &&
    localY >= namingZone.top &&
    localY <= namingZone.top + namingZone.height
  ) {
    return "naming";
  }

  // Priority 2: Zipper / ColorSphere zone (left 30% purple region over front panel, >= 36x36px)
  if (
    localX >= zipperZone.left &&
    localX <= zipperZone.left + zipperZone.width &&
    localY >= zipperZone.top &&
    localY <= zipperZone.top + zipperZone.height
  ) {
    // Respect the front panel's top-left rounded corner so the tiny corner sliver above the front curve belongs to the back panel ('open')
    const zipperLocalX = localX - zipperZone.left;
    const zipperLocalY = localY - zipperZone.top;
    const topCornerR = Math.min(
      borderRadius,
      zipperZone.width,
      zipperZone.height
    );
    if (
      zipperLocalX < topCornerR &&
      zipperLocalY < topCornerR &&
      Math.hypot(zipperLocalX - topCornerR, zipperLocalY - topCornerR) >
        topCornerR
    ) {
      return "open";
    }
    return "zipper";
  }

  // Priority 3: Opening zone (remaining green region strictly within folderHeight)
  return "open";
}

export interface FolderZoneInteractionEvent {
  zone: FolderInteractionZoneType;
  isOpen: boolean;
  folderName: string;
  tintColor?: string;
  colorSphereOpenCount: number;
  renameOpenCount: number;
}

export interface FolderProps {
  id?: string;
  label?: string;
  /** Controlled folder name for the lower 25% Naming zone (optional; defaults to empty/uncontrolled) */
  folderName?: string;
  /** Initial folder name when uncontrolled (default: '') */
  defaultFolderName?: string;
  /** Callback invoked when the user creates or updates the folder name via the Naming zone */
  onFolderNameChange?: (nextName: string) => void;
  /** Callback invoked when the user clicks the lower 25% Naming zone */
  onRenameClick?: (currentName: string) => void;
  /** Controlled hex tint color (#RRGGBB) applied to the folder panels from ColorSphere */
  tintColor?: string;
  /** Initial hex tint color (#RRGGBB) when uncontrolled */
  defaultTintColor?: string;
  /** Callback invoked when the user selects a color on the ColorSphere to tint the folder */
  onTintColorChange?: (hexColor: string) => void;
  /** Whether clicking the 30% Zipper zone opens the integrated 3D ColorSphere (default: true) */
  enableColorSphere?: boolean;
  /** When true, keeps the integrated ColorSphere inside the folder's container instead of portaling to document.body. */
  containedColorSphere?: boolean;
  /** Optional controlled open state for the ColorSphere overlay */
  isColorSphereOpen?: boolean;
  /** Callback invoked when ColorSphere opens or closes */
  onColorSphereOpenChange?: (isOpen: boolean) => void;
  /** Callback invoked when the user clicks the left 30% Zipper / ColorSphere zone */
  onZipperClick?: () => void;
  /** Alias callback for opening the ColorSphere popup when clicking the 30% Zipper zone */
  onColorSphereClick?: () => void;
  /** Callback invoked whenever any of the 3 interaction zones ('open' | 'zipper' | 'naming') is triggered */
  onZoneInteract?: (event: FolderZoneInteractionEvent) => void;
  /** Optional diagnostic overlay toggle to visualize the Green (Open), Purple (30% Zipper), and Gray (25% Naming) zones */
  showTouchZones?: boolean;
  noteCount?: number;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onToggle?: (isOpen: boolean) => void;
  onBehaviorTrigger?: (behavior: AxolotlBehavior) => void;
  size?: number;
  theme?: ThemeMode;
  mascotMode?: MascotRenderMode;
  behavior?: AxolotlBehavior;
  actionTick?: number;
  animationEnabled?: boolean;
  reducedMotion?: boolean;
  /** Optional explicit screen focus override; defaults to automatic window focus + page visibility + viewport intersection + 10s user inactivity timeout */
  isScreenFocused?: boolean;
  /** Inactivity timeout in milliseconds (default: 10000ms) after which leaving the screen untouched treats the Axolotl as out of focus and smoothly dismisses an open ColorSphere without tinting */
  idleTimeoutMs?: number;
  /** Enable subtle Three.js camera cursor tracking while folder is open on non-touch devices (default: true) */
  enableCursorTracking?: boolean;
  /** Maximum cursor tracking radius in CSS pixels from the mascot's head center (default: 220) */
  cursorTrackingRadiusPx?: number;
  /** Optional responsive scale multiplier for the 3D Axolotl mascot on larger tablet/laptop viewports (default: 1) */
  mascotScale?: number;
  /** Optional stage height multiplier relative to folderHeight (default: 1.38) */
  stageHeightMultiplier?: number;
  /** Whether to render the internal FolderMascot inside this folder (set to false when using a shared FolderGridSwimmingMascot across a grid; default: true) */
  showMascot?: boolean;
  accessibilityLabel?: string;
  className?: string;
}

export interface FolderGlassProps {
  width: number;
  height: number;
  isOpen: boolean;
  openProgress: number;
  theme: ThemeMode;
  tintColor?: string;
  layoutScopeId?: string;
}

export interface FolderFrontProps {
  width: number;
  height: number;
  isOpen: boolean;
  openProgress: number;
  theme: ThemeMode;
  tintColor?: string;
  layoutScopeId?: string;
}

export interface FolderAnimationProps {
  isOpen: boolean;
  behavior: AxolotlBehavior;
  reducedMotion?: boolean;
  children: (state: {
    openProgress: number;
    kinematics: MascotKinematics;
  }) => React.ReactNode;
}
