import React, { useEffect, useRef, useState } from "react";
import {
  FolderMascot,
  computeMascotPlacement,
  type MascotRenderMode,
} from "./FolderMascot";
import {
  DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  pickRandomBehavior,
  resolveMascotLifecycleState,
  type AxolotlBehavior,
} from "./Axolotl";

export { DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS };

export type ScrollDirection = "up" | "down" | "idle";
export type MascotSwimMode = "idle" | "zigzag" | "straight" | "stationary";
export type SwimAnimationRegime =
  | "idle"
  | "zigzag-down"
  | "zigzag-up"
  | "straight-down"
  | "straight-up"
  | "stationary";

export type ResponsiveGridDeviceTier = "mobile" | "tablet" | "desktop";

export const GRID_FOLDER_STAGE_HEIGHT_MULTIPLIER = 1.25;
export const MIN_AXOLOTL_SAFE_AREA_TOP_PX = 28;

/**
 * Computes the dedicated vertical safe-area height (in logical px) reserved above each
 * folder's top border inside the stage cell so the emerging 3D Axolotl head and gill fronds
 * have clean breathing room beneath the folder row above it.
 */
export function computeAxolotlSafeAreaTopPx(
  folderSize: number,
  stageHeightMultiplier = GRID_FOLDER_STAGE_HEIGHT_MULTIPLIER
): number {
  const folderHeight = Math.round(folderSize * 0.84);
  const stageHeight = Math.round(folderHeight * stageHeightMultiplier);
  return Math.max(MIN_AXOLOTL_SAFE_AREA_TOP_PX, stageHeight - folderHeight);
}

export interface ResponsiveFolderGridSpec {
  /** Device tier classification ('mobile' | 'tablet' | 'desktop') */
  deviceTier: ResponsiveGridDeviceTier;
  /** Number of folder columns in the grid (2 on mobile, 3-5 on tablet, 6-8 on desktop) */
  columns: number;
  /** Computed folder width in logical px so all columns + mascot gill tips fit cleanly */
  folderSize: number;
  /** Stage height multiplier for grid folders reserving the Axolotl top safe area without excessive dead space */
  stageHeightMultiplier: number;
  /** Dedicated vertical safe-area clearance (px) above each folder's top border for the Axolotl head & gills */
  axolotlSafeAreaTopPx: number;
  /** Maximum grid container width in logical px */
  maxContainerWidthPx: number;
  /** Horizontal gap between folder columns in px */
  gapXPx: number;
  /** Vertical gap between folder rows in px */
  gapYPx: number;
  /** Viewport width in px */
  viewportWidth: number;
  /** Viewport height in px */
  viewportHeight: number;
  /** Viewport aspect ratio (width / height) */
  aspectRatio: number;
}

export interface FolderCellLayoutBox {
  /** 0-based index in the grid (0 = Folder 1, 1 = Folder 2, etc.) */
  index: number;
  /** Offset left of the folder stage relative to the grid container (px) */
  left: number;
  /** Offset top of the folder stage relative to the grid container (px) */
  top: number;
  /** Folder width in logical px */
  folderWidth: number;
  /** Folder body height in logical px (Math.round(folderWidth * 0.84)) */
  folderHeight: number;
  /** Folder stage height in logical px (Math.round(folderHeight * 1.38)) */
  stageHeight: number;
}

export interface FolderMascotAnchorPoint {
  /** 0-based folder index */
  index: number;
  /** 1-based folder number (1..N) */
  folderNumber: number;
  /** Column index in the multi-column grid (0 .. columns - 1) */
  column: number;
  /** Row index in the multi-column grid (0, 1, 2, ...) */
  row: number;
  /** Exact mascot layer left offset in grid container coordinates (px) */
  x: number;
  /** Exact mascot layer top offset in grid container coordinates (px) */
  y: number;
  /** Mascot layer width (px) */
  width: number;
  /** Mascot layer height (px) */
  height: number;
  /** Folder width (px) */
  folderWidth: number;
  /** Folder height (px) */
  folderHeight: number;
}

export interface AdaptiveSwimConfig {
  /** Scroll speed (px/sec) below which fast-scroll straight mode exits back to zigzag (default: 420) */
  slowScrollThresholdPxPerSec: number;
  /** Scroll speed (px/sec) above which movement enters fast straight vertical arrow mode (default: 980) */
  fastScrollThresholdPxPerSec: number;
  /** Minimum hold duration (sec) once fast straight mode is entered so zigzag & straight never fight mid-gesture (default: 0.18) */
  fastModeHoldDurationSec: number;
  /** Scroll delta deadband (px) required to reverse direction between 'up' and 'down' (default: 2.0) */
  directionDeadbandPx: number;
  /** Position damping factor during slow zigzag swimming (default: 11.5) */
  zigzagPositionLambda: number;
  /** Position damping factor during fast straight scrolling (default: 19.5) */
  fastPositionLambda: number;
  /** Progress damping factor during slow zigzag swimming (default: 9.5) */
  zigzagProgressLambda: number;
  /** Progress damping factor during fast straight scrolling (default: 17.5) */
  fastProgressLambda: number;
}

export const DEFAULT_ADAPTIVE_SWIM_CONFIG: AdaptiveSwimConfig = {
  slowScrollThresholdPxPerSec: 420,
  fastScrollThresholdPxPerSec: 980,
  fastModeHoldDurationSec: 0.18,
  directionDeadbandPx: 2.0,
  zigzagPositionLambda: 22.0,
  fastPositionLambda: 26.0,
  zigzagProgressLambda: 10.5,
  fastProgressLambda: 18.0,
};

export interface GridSwimDynamicState {
  /** Continuous smoothed folder progress in [0, N - 1] */
  currentProgress: number;
  /** Target continuous folder progress in [0, N - 1] from current scroll position */
  targetProgress: number;
  /** Current mascot X coordinate in grid container space (px) */
  currentX: number;
  /** Current mascot Y coordinate in grid container space (px) */
  currentY: number;
  /** Instantaneous X velocity (px/sec) */
  velocityX: number;
  /** Instantaneous Y velocity (px/sec) */
  velocityY: number;
  /** Smoothed scroll speed in px/sec */
  smoothedScrollSpeedPxPerSec: number;
  /** Blend factor in [0, 1]: 0 = slow zigzag path, 1 = fast straight vertical path */
  fastScrollBlend: number;
  /** Whether hysteresis has locked the state into fast straight-arrow mode */
  isFastModeLocked: boolean;
  /** Remaining hold timer (sec) keeping fast straight mode stable against brief velocity dips */
  fastModeHoldRemainingSec: number;
  /** Locked horizontal lane X (nearest column anchor) used during fast straight scrolling */
  straightLaneX: number;
  /** Current scroll direction ('up' | 'down' | 'idle') */
  scrollDirection: ScrollDirection;
  /** Current high-level swimming mode ('idle' | 'zigzag' | 'straight' | 'stationary') */
  swimMode: MascotSwimMode;
  /** Separated directional/speed animation regime ('idle' | 'zigzag-down' | 'zigzag-up' | 'straight-down' | 'straight-up' | 'stationary') */
  swimRegime: SwimAnimationRegime;
  /** Subtle body tilt in degrees [-12..12] oriented along swimming velocity */
  swimTiltDeg: number;
  /** 0-based index of the folder currently occupied or targeted */
  activeFolderIndex: number;
  /** Whether the mascot is actively in motion between folders */
  isSwimming: boolean;
}

export interface ScreenFocusEnvInput {
  /** Whether the browser window currently has focus */
  hasWindowFocus?: boolean;
  /** Document visibility state ('visible' | 'hidden' | 'prerender') */
  visibilityState?: string;
  /** Whether the page has been hidden via pagehide */
  isPageHidden?: boolean;
  /** Whether the user has left the screen untouched for longer than the idle timeout (default: 10,000ms) */
  isUserIdle?: boolean;
  /** Milliseconds elapsed since the user last touched or interacted with the screen */
  idleElapsedMs?: number;
  /** Inactivity timeout threshold in milliseconds (default: 10000ms / 10 seconds) */
  idleTimeoutMs?: number;
  /** Optional controlled override */
  controlledScreenFocused?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function smoothstep01(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function damp(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  return target + (current - target) * Math.exp(-lambda * Math.max(0, dt));
}

/**
 * Pure helper that determines whether the user inactivity duration (`idleElapsedMs`)
 * has reached or exceeded the configured `idleTimeoutMs` threshold (default: 10,000ms).
 */
export function hasExceededIdleTimeout(
  idleElapsedMs: number,
  idleTimeoutMs: number = DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS
): boolean {
  if (idleTimeoutMs <= 0 || !Number.isFinite(idleElapsedMs)) {
    return false;
  }
  return idleElapsedMs >= idleTimeoutMs;
}

/**
 * Pure, deterministic resolver for whether the screen is actively focused.
 * When the window loses focus (`hasWindowFocus === false`), the tab is hidden
 * (`visibilityState === 'hidden'`), the page is hidden (`isPageHidden === true`),
 * or the user leaves the screen untouched for more than the 10-second idle timeout
 * (`isUserIdle === true` or `idleElapsedMs >= idleTimeoutMs`), returns `false`
 * so the 3D Axolotl mascot treats the screen as gone out of focus—immediately
 * destroying its WebGL canvas and stopping all rendering/animation loops.
 */
export function resolveScreenFocusState(input: ScreenFocusEnvInput): boolean {
  if (input.controlledScreenFocused !== undefined) {
    return Boolean(input.controlledScreenFocused);
  }
  if (input.isPageHidden) {
    return false;
  }
  if (input.visibilityState && input.visibilityState === "hidden") {
    return false;
  }
  if (input.hasWindowFocus === false) {
    return false;
  }
  if (input.isUserIdle === true) {
    return false;
  }
  const thresholdMs = input.idleTimeoutMs ?? DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS;
  if (
    typeof input.idleElapsedMs === "number" &&
    hasExceededIdleTimeout(input.idleElapsedMs, thresholdMs)
  ) {
    return false;
  }
  return true;
}

/**
 * React hook that tracks window `focus`, `blur`, `pagehide`, `pageshow`,
 * document `visibilitychange` events, AND a 10-second (`idleTimeoutMs = 10000`)
 * user inactivity timeout.
 * - If the user leaves the screen untouched for more than 10 seconds, `isUserIdle`
 *   becomes `true` and the screen is treated as gone out of focus (`false`),
 *   destroying/unmounting the 3D Axolotl WebGL canvas with zero CPU/GPU overhead.
 * - As soon as the user touches or interacts with the screen again, `isUserIdle`
 *   resets to `false` and the Axolotl cleanly re-initializes.
 */
export function useScreenFocusLifecycle(
  controlledScreenFocused?: boolean,
  idleTimeoutMs: number = DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS
): boolean {
  const [isWindowFocused, setIsWindowFocused] = useState<boolean>(() => {
    if (
      typeof document !== "undefined" &&
      document.visibilityState === "hidden"
    ) {
      return false;
    }
    return true;
  });
  const [visibilityState, setVisibilityState] = useState<string>(() =>
    typeof document !== "undefined" ? document.visibilityState : "visible"
  );
  const [isPageHidden, setIsPageHidden] = useState<boolean>(false);
  const [isUserIdle, setIsUserIdle] = useState<boolean>(false);
  const isUserIdleRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    let idleTimerId: ReturnType<typeof setTimeout> | null = null;
    let lastScheduleMs = 0;

    const clearIdleTimer = () => {
      if (idleTimerId !== null) {
        clearTimeout(idleTimerId);
        idleTimerId = null;
      }
    };

    const scheduleIdleTimer = (isContinuousMove: boolean) => {
      const now = performance.now();
      if (isUserIdleRef.current) {
        isUserIdleRef.current = false;
        setIsUserIdle(false);
      } else if (isContinuousMove && now - lastScheduleMs < 180) {
        return;
      }

      lastScheduleMs = now;
      clearIdleTimer();

      if (idleTimeoutMs > 0) {
        idleTimerId = setTimeout(() => {
          idleTimerId = null;
          isUserIdleRef.current = true;
          setIsUserIdle(true);
        }, idleTimeoutMs);
      }
    };

    const handleDiscreteActivity = () => {
      scheduleIdleTimer(false);
    };

    const handleContinuousActivity = () => {
      scheduleIdleTimer(true);
    };

    const handleFocus = () => {
      setIsPageHidden(false);
      setVisibilityState(document.visibilityState);
      setIsWindowFocused(document.visibilityState !== "hidden");
      scheduleIdleTimer(false);
    };

    const handleBlur = () => {
      clearIdleTimer();
      setIsWindowFocused(false);
    };

    const handleVisibilityChange = () => {
      const nextVis = document.visibilityState;
      setVisibilityState(nextVis);
      if (nextVis === "hidden") {
        clearIdleTimer();
        setIsWindowFocused(false);
      } else {
        setIsWindowFocused(true);
        scheduleIdleTimer(false);
      }
    };

    const handlePageHide = () => {
      clearIdleTimer();
      setIsPageHidden(true);
      setIsWindowFocused(false);
    };

    const handlePageShow = () => {
      setIsPageHidden(false);
      setVisibilityState(document.visibilityState);
      setIsWindowFocused(document.visibilityState !== "hidden");
      scheduleIdleTimer(false);
    };

    scheduleIdleTimer(false);

    window.addEventListener("focus", handleFocus);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    window.addEventListener("pointerdown", handleDiscreteActivity, {
      passive: true,
    });
    window.addEventListener("pointerup", handleDiscreteActivity, {
      passive: true,
    });
    window.addEventListener("touchstart", handleDiscreteActivity, {
      passive: true,
    });
    window.addEventListener("keydown", handleDiscreteActivity, {
      passive: true,
    });
    window.addEventListener("click", handleDiscreteActivity, {
      passive: true,
    });
    window.addEventListener("pointermove", handleContinuousActivity, {
      passive: true,
    });
    window.addEventListener("touchmove", handleContinuousActivity, {
      passive: true,
    });
    window.addEventListener("wheel", handleContinuousActivity, {
      passive: true,
    });
    window.addEventListener("scroll", handleContinuousActivity, {
      passive: true,
    });

    return () => {
      clearIdleTimer();
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pointerdown", handleDiscreteActivity);
      window.removeEventListener("pointerup", handleDiscreteActivity);
      window.removeEventListener("touchstart", handleDiscreteActivity);
      window.removeEventListener("keydown", handleDiscreteActivity);
      window.removeEventListener("click", handleDiscreteActivity);
      window.removeEventListener("pointermove", handleContinuousActivity);
      window.removeEventListener("touchmove", handleContinuousActivity);
      window.removeEventListener("wheel", handleContinuousActivity);
      window.removeEventListener("scroll", handleContinuousActivity);
    };
  }, [idleTimeoutMs]);

  return resolveScreenFocusState({
    hasWindowFocus: isWindowFocused,
    visibilityState,
    isPageHidden,
    isUserIdle,
    idleTimeoutMs,
    controlledScreenFocused,
  });
}

/**
 * Pure, deterministic calculator that maps viewport dimensions `(viewportWidth, viewportHeight)`
 * and screen aspect ratio (`viewportWidth / viewportHeight`) to responsive folder grid columns
 * and sizing tokens:
 * - **Mobile (`< 600px`)**: `2` columns (`deviceTier: 'mobile'`).
 * - **Tablets (`600px – 1179px`)**: `3`, `4`, or `5` columns (`deviceTier: 'tablet'`) depending on width and aspect ratio:
 *   - Compact / portrait tablet (`600..759px` or `< 880px` with portrait ratio `< 0.95`): `3` columns.
 *   - Standard tablet (`760..979px` or `< 1180px` with aspect ratio `< 1.25`): `4` columns.
 *   - Wide / landscape tablet (`980..1179px` with landscape aspect ratio `>= 1.25`): `5` columns.
 * - **Larger Devices / Desktops (`>= 1180px`)**: `6`, `7`, or `8` columns (`deviceTier: 'desktop'`) depending on width and aspect ratio:
 *   - Standard desktop (`1180..1519px` with aspect ratio `< 1.85`): `6` columns.
 *   - Wide desktop (`1520..1919px` or `>= 1360px` with wide aspect ratio `>= 1.85`): `7` columns.
 *   - Ultra-wide display (`>= 1920px` with aspect ratio `>= 1.7`): `8` columns.
 */
export function computeResponsiveFolderGridLayout(
  viewportWidth: number,
  viewportHeight = 844
): ResponsiveFolderGridSpec {
  const safeWidth = Math.max(320, Math.round(viewportWidth || 390));
  const safeHeight = Math.max(320, Math.round(viewportHeight || 844));
  const aspectRatio = Number((safeWidth / safeHeight).toFixed(3));
  const stageHeightMultiplier = GRID_FOLDER_STAGE_HEIGHT_MULTIPLIER;

  // 1. Mobile screens (< 600px): 2-column parallel folder grid with compact horizontal gap & dedicated Axolotl top safe area
  if (safeWidth < 600) {
    const mobileContainerWidth = Math.min(safeWidth, 430);
    const gapXPx = 10;
    const gapYPx = 6;
    const computedFolderSize = Math.floor(
      (mobileContainerWidth - 32 - gapXPx) / 2
    );
    const folderSize = clamp(computedFolderSize, 128, 162);
    const axolotlSafeAreaTopPx = computeAxolotlSafeAreaTopPx(
      folderSize,
      stageHeightMultiplier
    );
    const maxContainerWidthPx = folderSize * 2 + gapXPx;

    return {
      deviceTier: "mobile",
      columns: 2,
      folderSize,
      stageHeightMultiplier,
      axolotlSafeAreaTopPx,
      maxContainerWidthPx,
      gapXPx,
      gapYPx,
      viewportWidth: safeWidth,
      viewportHeight: safeHeight,
      aspectRatio,
    };
  }

  // 2. Tablets (600px – 1179px): 3, 4, or 5 columns based on width & aspect ratio
  if (safeWidth < 1180) {
    let columns = 3;
    if (safeWidth >= 980 && aspectRatio >= 1.25) {
      columns = 5;
    } else if (safeWidth >= 760 || (safeWidth >= 680 && aspectRatio >= 1.15)) {
      columns = 4;
    } else {
      columns = 3;
    }

    const gapXPx = columns >= 5 ? 10 : 12;
    const gapYPx = 8;
    const horizontalPadding = 44;
    const availableWidth = safeWidth - horizontalPadding;
    const rawFolderSize = Math.floor(
      (availableWidth - gapXPx * (columns - 1)) / columns
    );
    const folderSize = clamp(rawFolderSize, 134, 168);
    const axolotlSafeAreaTopPx = computeAxolotlSafeAreaTopPx(
      folderSize,
      stageHeightMultiplier
    );
    const maxContainerWidthPx = folderSize * columns + gapXPx * (columns - 1);

    return {
      deviceTier: "tablet",
      columns,
      folderSize,
      stageHeightMultiplier,
      axolotlSafeAreaTopPx,
      maxContainerWidthPx,
      gapXPx,
      gapYPx,
      viewportWidth: safeWidth,
      viewportHeight: safeHeight,
      aspectRatio,
    };
  }

  // 3. Larger Devices / Desktops (>= 1180px): 6, 7, or 8 columns based on width & aspect ratio
  let columns = 6;
  if (safeWidth >= 1920 && aspectRatio >= 1.7) {
    columns = 8;
  } else if (safeWidth >= 1520 || (safeWidth >= 1360 && aspectRatio >= 1.85)) {
    columns = 7;
  } else {
    columns = 6;
  }

  const gapXPx = 14;
  const gapYPx = 10;
  const horizontalPadding = 56;
  const availableWidth = Math.min(safeWidth - horizontalPadding, 1680);
  const rawFolderSize = Math.floor(
    (availableWidth - gapXPx * (columns - 1)) / columns
  );
  const folderSize = clamp(rawFolderSize, 138, 174);
  const axolotlSafeAreaTopPx = computeAxolotlSafeAreaTopPx(
    folderSize,
    stageHeightMultiplier
  );
  const maxContainerWidthPx = folderSize * columns + gapXPx * (columns - 1);

  return {
    deviceTier: "desktop",
    columns,
    folderSize,
    stageHeightMultiplier,
    axolotlSafeAreaTopPx,
    maxContainerWidthPx,
    gapXPx,
    gapYPx,
    viewportWidth: safeWidth,
    viewportHeight: safeHeight,
    aspectRatio,
  };
}

/**
 * React hook that tracks window resize events and returns the live `ResponsiveFolderGridSpec`.
 */
export function useResponsiveFolderGridLayout(): ResponsiveFolderGridSpec {
  const [spec, setSpec] = useState<ResponsiveFolderGridSpec>(() =>
    typeof window !== "undefined"
      ? computeResponsiveFolderGridLayout(window.innerWidth, window.innerHeight)
      : computeResponsiveFolderGridLayout(390, 844)
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const update = () => {
      setSpec(
        computeResponsiveFolderGridLayout(window.innerWidth, window.innerHeight)
      );
    };
    update();
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, []);

  return spec;
}

/**
 * Pure function that converts measured folder cell layout boxes into exact
 * mascot anchor coordinates `(x, y)` in grid space using `computeMascotPlacement`.
 * Supports any responsive column count (`2` on mobile, `3..5` on tablet, `6..8` on desktop).
 */
export function computeFolderAnchorPoints(
  cells: FolderCellLayoutBox[],
  mascotScale = 1,
  columns = 2
): FolderMascotAnchorPoint[] {
  const safeColumns = Math.max(1, Math.round(columns || 2));

  return cells.map((cell, idx) => {
    const placement = computeMascotPlacement(
      cell.folderWidth,
      cell.folderHeight,
      mascotScale
    );
    const localLeft = cell.folderWidth - placement.width - placement.right;
    const localTop = cell.stageHeight - placement.height - placement.bottom;

    return {
      index: idx,
      folderNumber: idx + 1,
      column: idx % safeColumns,
      row: Math.floor(idx / safeColumns),
      x: cell.left + localLeft,
      y: cell.top + localTop,
      width: placement.width,
      height: placement.height,
      folderWidth: cell.folderWidth,
      folderHeight: cell.folderHeight,
    };
  });
}

/**
 * Pure function that computes the serpentine / snake waypoint sequence (0-based folder indices)
 * across a responsive multi-column folder grid (`2` on mobile, `3..5` on tablet, `6..8` on desktop):
 * - On `1` or `2` columns (mobile): alternates through every folder in natural zigzag order `[0, 1, 2, ..., N - 1]`.
 * - On `3..8` columns (tablet & desktop): traverses full rows horizontally in a smooth S-curve
 *   (`Row 0` Left-to-Right across all columns, smooth U-turn on the right edge, alternating row
 *   directions down the grid so the path always starts at `Folder 1` and finishes perched on the
 *   final folder `Folder N`).
 */
export function computeSerpentineWaypointOrder(
  folderCount: number,
  columns: number
): number[] {
  const count = Math.max(0, Math.floor(folderCount));
  if (count === 0) return [];
  if (count === 1) return [0];

  const safeCols = Math.max(1, Math.round(columns || 2));
  if (safeCols <= 2) {
    return Array.from({ length: count }, (_, idx) => idx);
  }

  const totalRows = Math.ceil(count / safeCols);
  if (totalRows === 1) {
    return Array.from({ length: count }, (_, idx) => idx);
  }

  const rows: number[][] = [];
  for (let r = 0; r < totalRows; r++) {
    const start = r * safeCols;
    const end = Math.min(count, start + safeCols);
    const rowIndices: number[] = [];
    for (let i = start; i < end; i++) {
      rowIndices.push(i);
    }
    rows.push(rowIndices);
  }

  const waypoints: number[] = [];

  if (totalRows === 2) {
    // 2-row wide desktop grid (e.g. 8 columns x 15 folders):
    // Row 0 Left -> Right (Folder 1 .. Folder 8), right-edge U-turn down to Row 1 Right -> Left
    // (Folder 15 .. Folder 9), then final horizontal glide to settle on Folder N (Folder 15).
    waypoints.push(...rows[0]);
    const reversedBottom = [...rows[1]].reverse();
    waypoints.push(...reversedBottom);
    const lastFolderIdx = count - 1;
    if (
      reversedBottom.length > 1 &&
      waypoints[waypoints.length - 1] !== lastFolderIdx
    ) {
      waypoints.push(lastFolderIdx);
    }
    return waypoints;
  }

  // 3+ rows (e.g. 4-column tablet grid or 6-column desktop grid):
  // Row 0 always traverses Left -> Right starting from Folder 1.
  // Subsequent rows alternate direction so the bottom row always traverses Left -> Right
  // and finishes cleanly on the final folder (Folder N).
  waypoints.push(...rows[0]);
  for (let r = 1; r < totalRows; r++) {
    const distFromLast = totalRows - 1 - r;
    const goLeftToRight = distFromLast % 2 === 0;
    const orderedRow = goLeftToRight ? rows[r] : [...rows[r]].reverse();
    waypoints.push(...orderedRow);
  }

  return waypoints;
}

/**
 * Pure function that orders measured `FolderMascotAnchorPoint[]` along the responsive
 * serpentine trajectory (`computeSerpentineWaypointOrder`).
 */
export function buildSerpentineFolderPath(
  anchors: FolderMascotAnchorPoint[],
  columns: number
): FolderMascotAnchorPoint[] {
  if (anchors.length <= 1) return anchors;
  const order = computeSerpentineWaypointOrder(anchors.length, columns);
  return order.map((folderIdx) => anchors[folderIdx] || anchors[0]);
}

export interface GridScrollRunwaySpec {
  /** Total waypoints along the active serpentine path */
  waypointCount: number;
  /** Minimum vertical scroll runway in px on multi-column tablet layouts */
  minScrollRunwayPx: number;
  /** Minimum total stage height in px to guarantee `minScrollRunwayPx` of scroll travel (0 when no artificial runway is needed) */
  minStageHeightPx: number;
  /** Sticky top offset in px for `<main>` when `isStickyMultiColumn` is true */
  stickyTopPx: number;
  /** Whether `<main>` should stay sticky in the viewport while scrolling through the runway */
  isStickyMultiColumn: boolean;
}

/**
 * Computes a responsive scroll runway specification:
 * - On **Mobile (`columns <= 2`)**: natural vertical document flow (`isStickyMultiColumn: false`).
 * - On **Larger Screens / Desktop (`columns >= 6` or `deviceTier === 'desktop'`)**: where all folders
 *   fit within the viewport without needing to scroll, does NOT add artificial scroll runway
 *   (`isStickyMultiColumn: false`, `minScrollRunwayPx: 0`, `minStageHeightPx: 0`).
 * - On **Tablet (`3 <= columns <= 5`)**: provides smooth scroll runway so the serpentine path
 *   can be traversed comfortably on medium-sized screens.
 */
export function computeGridScrollRunway(params: {
  folderCount: number;
  columns: number;
  viewportHeight: number;
  folderSize?: number;
  gapYPx?: number;
  deviceTier?: ResponsiveGridDeviceTier;
}): GridScrollRunwaySpec {
  const folderCount = Math.max(0, Math.floor(params.folderCount));
  const columns = Math.max(1, Math.round(params.columns || 2));
  const viewportHeight = Math.max(
    320,
    Math.round(params.viewportHeight || 844)
  );
  const folderSize = params.folderSize ?? 160;
  const gapYPx = params.gapYPx ?? 18;
  const isDesktop = params.deviceTier === "desktop" || columns >= 6;

  const waypoints = computeSerpentineWaypointOrder(folderCount, columns);
  const waypointCount = waypoints.length;

  // Do not force artificial scroll runway on mobile (<= 2 cols) or larger desktop screens (>= 6 cols)
  if (columns <= 2 || isDesktop || waypointCount <= 1) {
    return {
      waypointCount,
      minScrollRunwayPx: 0,
      minStageHeightPx: 0,
      stickyTopPx: 0,
      isStickyMultiColumn: false,
    };
  }

  const totalRows = Math.max(1, Math.ceil(folderCount / columns));
  const stageCellHeight = Math.round(
    Math.round(folderSize * 0.84) * GRID_FOLDER_STAGE_HEIGHT_MULTIPLIER
  );
  const estimatedGridHeight =
    totalRows * stageCellHeight + Math.max(0, totalRows - 1) * gapYPx;

  // Give each serpentine segment ~48px of dedicated scroll runway on 3..5 column tablet layouts
  const minScrollRunwayPx = Math.max(320, (waypointCount - 1) * 48);
  const minStageHeightPx = Math.max(
    viewportHeight + minScrollRunwayPx,
    estimatedGridHeight + 220
  );
  const stickyTopPx = Math.max(
    68,
    Math.min(92, Math.round((viewportHeight - estimatedGridHeight) * 0.28))
  );

  return {
    waypointCount,
    minScrollRunwayPx,
    minStageHeightPx,
    stickyTopPx,
    isStickyMultiColumn: true,
  };
}

/**
 * Pure helper that snaps fractional scroll progress to the nearest integer folder perch
 * once scrolling is idle, preventing the mascot from ever remaining stranded mid-air
 * between rows or partially inside a folder pocket after the user stops scrolling.
 */
export function snapProgressToNearestPerchWhenIdle(
  rawProgress: number,
  isScrollIdle: boolean,
  maxIndex: number
): number {
  const safeMax = Math.max(0, Math.floor(maxIndex));
  const clamped = clamp(rawProgress, 0, safeMax);
  if (!isScrollIdle || safeMax <= 0) {
    return clamped;
  }
  return clamp(Math.round(clamped), 0, safeMax);
}

/**
 * Pure helper that resolves the mascot container's CSS `zIndex`:
 * - Strictly returns `2` under all conditions (perched, horizontal zigzag, serpentine row turns,
 *   and fast straight swimming) so the Axolotl is ALWAYS positioned strictly between every folder's
 *   back panel (`FolderGlass` `zIndex: 1`) and frosted front panel (`FolderFront` `zIndex: 3`),
 *   and never renders on top of `FolderFront`.
 */
export function resolveMascotSwimZIndex(
  _currentY?: number,
  _anchors?: FolderMascotAnchorPoint[]
): number {
  return 2;
}

/**
 * Pure function that maps the current scroll position (`scrollTop`, `maxScrollTop`)
 * to a continuous folder target progress `p` in `[0, folderCount - 1]`.
 * - At `scrollTop <= 0`, returns `0` (Folder 1).
 * - At `scrollTop >= maxScrollTop`, returns `folderCount - 1` (Folder N).
 * - Traverses every folder in sequence `0 -> 1 -> 2 -> ... -> N - 1` when scrolling down
 *   and `N - 1 -> ... -> 2 -> 1 -> 0` when scrolling up.
 */
export function computeScrollTargetProgress(
  scrollTop: number,
  maxScrollTop: number,
  folderCount: number
): number {
  if (folderCount <= 1) return 0;
  if (!Number.isFinite(scrollTop) || scrollTop <= 1) return 0;
  if (!Number.isFinite(maxScrollTop) || maxScrollTop <= 1) return 0;

  const normalizedScroll = clamp(scrollTop / maxScrollTop, 0, 1);
  return normalizedScroll * (folderCount - 1);
}

/**
 * Dedicated Slow Downward Zigzag Trajectory Evaluator (`'zigzag-down'`).
 * Moves forward `Waypoint k -> Waypoint k+1` along a smooth horizontal/serpentine S-curve
 * strictly within the folder panel bounds (`[minX, maxX]`) between the back and front panels.
 */
export function evaluateDownwardZigzagSegment(
  fromAnchor: FolderMascotAnchorPoint,
  toAnchor: FolderMascotAnchorPoint,
  u: number
): { x: number; y: number } {
  const sx = smoothstep01(u);
  const sy = smoothstep01(u);
  const dx = toAnchor.x - fromAnchor.x;
  const dy = toAnchor.y - fromAnchor.y;
  const isSameRow = Math.abs(dy) < 12;
  const arcBell = Math.sin(clamp(u, 0, 1) * Math.PI);

  // Subtle upward crest (-3px) across same-row folders so the mascot stays perched in the pocket slot
  const verticalArc = isSameRow ? -arcBell * 3.0 : 0;

  return {
    x: fromAnchor.x + dx * sx,
    y: fromAnchor.y + dy * sy + verticalArc,
  };
}

/**
 * Dedicated Slow Upward Zigzag Trajectory Evaluator (`'zigzag-up'`).
 * Separated from downward zigzag so upward scrolling (`Waypoint k+1 -> Waypoint k`)
 * uses a distinct upward buoyant lift curve (-7.5px crest) while staying strictly within
 * folder panel bounds (`[minX, maxX]`).
 */
export function evaluateUpwardZigzagSegment(
  fromAnchor: FolderMascotAnchorPoint,
  toAnchor: FolderMascotAnchorPoint,
  u: number
): { x: number; y: number } {
  const sx = smoothstep01(u);
  const sy = smoothstep01(u);
  const dx = toAnchor.x - fromAnchor.x;
  const dy = toAnchor.y - fromAnchor.y;
  const isSameRow = Math.abs(dy) < 12;
  const arcBell = Math.sin(clamp(u, 0, 1) * Math.PI);

  // Distinct upward buoyant arc (-7.5px crest) across same-row folders
  const verticalArc = isSameRow ? -arcBell * 7.5 : 0;

  return {
    x: fromAnchor.x + dx * sx,
    y: fromAnchor.y + dy * sy + verticalArc,
  };
}

/**
 * Dedicated Fast-Scroll Straight Vertical Arrow Evaluator (`'straight-down'` / `'straight-up'`).
 * Locks X strictly onto `straightLaneX` (nearest column lane) and advances Y directly
 * down or up the grid without horizontal column-to-column zigzag swings.
 */
export function evaluateStraightVerticalSegment(
  anchors: FolderMascotAnchorPoint[],
  clampedProgress: number,
  straightLaneX?: number
): { x: number; y: number } {
  const maxIndex = anchors.length - 1;
  const firstY = anchors[0].y;
  const lastY = anchors[maxIndex].y;
  const normalizedTotal = maxIndex > 0 ? clampedProgress / maxIndex : 0;
  const linearVerticalY = firstY + (lastY - firstY) * normalizedTotal;

  const resolvedStraightX =
    straightLaneX !== undefined && Number.isFinite(straightLaneX)
      ? straightLaneX
      : anchors[0].x;

  return {
    x: resolvedStraightX,
    y: linearVerticalY,
  };
}

/**
 * Pure function that evaluates the mascot's target `(x, y)` coordinate along the
 * folder grid for a continuous progress `progress` in `[0, anchors.length - 1]`.
 * Separates slow downward zigzag, slow upward zigzag, and fast straight vertical arrow
 * trajectories cleanly so they never fight each other.
 */
export function evaluateSwimTrajectoryPoint(
  anchors: FolderMascotAnchorPoint[],
  progress: number,
  fastScrollBlend: number,
  straightLaneX?: number,
  scrollDirection: ScrollDirection = "down"
): { x: number; y: number; activeFolderIndex: number } {
  if (anchors.length === 0) {
    return { x: 0, y: 0, activeFolderIndex: 0 };
  }
  if (anchors.length === 1) {
    return {
      x: anchors[0].x,
      y: anchors[0].y,
      activeFolderIndex: anchors[0].index ?? 0,
    };
  }

  const maxIndex = anchors.length - 1;
  const clampedProgress = clamp(progress, 0, maxIndex);
  const segIndex = Math.min(
    maxIndex - 1,
    Math.max(0, Math.floor(clampedProgress))
  );
  const u = clamp(clampedProgress - segIndex, 0, 1);

  const fromAnchor = anchors[segIndex];
  const toAnchor = anchors[segIndex + 1];

  // 1. Evaluate the direction-separated slow zigzag point ('up' vs 'down')
  const zigzagPoint =
    scrollDirection === "up"
      ? evaluateUpwardZigzagSegment(fromAnchor, toAnchor, u)
      : evaluateDownwardZigzagSegment(fromAnchor, toAnchor, u);

  // 2. Evaluate the fast straight vertical arrow point along the locked column lane
  const straightPoint = evaluateStraightVerticalSegment(
    anchors,
    clampedProgress,
    straightLaneX
  );

  const blend = clamp(fastScrollBlend, 0, 1);
  const x = zigzagPoint.x * (1 - blend) + straightPoint.x * blend;
  const y = zigzagPoint.y * (1 - blend) + straightPoint.y * blend;

  const nearestWaypointIndex = clamp(Math.round(clampedProgress), 0, maxIndex);
  const activeFolderIndex =
    anchors[nearestWaypointIndex]?.index ?? nearestWaypointIndex;

  return {
    x,
    y,
    activeFolderIndex,
  };
}

/**
 * Finds the X coordinate of the column lane in `anchors` nearest to `referenceX`.
 * Works across 2-column mobile grids, 3-5 column tablet grids, and 6-8 column desktop grids.
 */
export function resolveNearestColumnLaneX(
  anchors: FolderMascotAnchorPoint[],
  referenceX: number
): number {
  if (anchors.length === 0) return referenceX;
  let bestX = anchors[0].x;
  let bestDist = Math.abs(referenceX - bestX);

  for (let i = 1; i < anchors.length; i++) {
    const candidateX = anchors[i].x;
    const dist = Math.abs(referenceX - candidateX);
    if (dist < bestDist) {
      bestDist = dist;
      bestX = candidateX;
    }
  }
  return bestX;
}

/**
 * Creates the initial state for the single swimming axolotl mascot,
 * positioned at Folder 1 (index 0).
 */
export function createInitialGridSwimState(
  anchors: FolderMascotAnchorPoint[]
): GridSwimDynamicState {
  const first = anchors[0];
  const initialX = first ? first.x : 0;
  const initialY = first ? first.y : 0;

  return {
    currentProgress: 0,
    targetProgress: 0,
    currentX: initialX,
    currentY: initialY,
    velocityX: 0,
    velocityY: 0,
    smoothedScrollSpeedPxPerSec: 0,
    fastScrollBlend: 0,
    isFastModeLocked: false,
    fastModeHoldRemainingSec: 0,
    straightLaneX: initialX,
    scrollDirection: "idle",
    swimMode: "idle",
    swimRegime: "idle",
    swimTiltDeg: 0,
    activeFolderIndex: first ? first.index : 0,
    isSwimming: false,
  };
}

export interface StepGridSwimInput {
  state: GridSwimDynamicState;
  anchors: FolderMascotAnchorPoint[];
  /** Target continuous folder progress in [0, N - 1] */
  targetProgress: number;
  /** Instantaneous scroll delta in px since last step (+ = scrolling down, - = scrolling up) */
  scrollDeltaPx: number;
  /** Time step in seconds */
  dtSec: number;
  /** Whether animations are enabled via the ThreeDotMenu toggle */
  animationEnabled: boolean;
  /** Whether prefers-reduced-motion is active */
  reducedMotion?: boolean;
  /** Optional config overrides */
  config?: Partial<AdaptiveSwimConfig>;
}

/**
 * Pure, deterministic step function that advances the single swimming axolotl state
 * by `dtSec` seconds.
 * - Uses Schmitt-trigger velocity hysteresis (`fastScrollThresholdPxPerSec` to enter,
 *   `slowScrollThresholdPxPerSec` + `fastModeHoldDurationSec` to exit) and a directional
 *   deadband (`directionDeadbandPx`) so `'zigzag-down'`, `'zigzag-up'`, and `'straight-down'` /
 *   `'straight-up'` never fight or oscillate mid-scroll.
 * - When `animationEnabled` is false (or `reducedMotion` is true):
 *   Immediately stops all swimming motion and locks the mascot stationary at its current folder anchor.
 */
export function stepAdaptiveGridSwimState(
  input: StepGridSwimInput
): GridSwimDynamicState {
  const {
    state,
    anchors,
    targetProgress,
    scrollDeltaPx,
    dtSec,
    animationEnabled,
    reducedMotion = false,
    config: customConfig,
  } = input;

  if (anchors.length === 0) {
    return state;
  }

  const cfg: AdaptiveSwimConfig = {
    ...DEFAULT_ADAPTIVE_SWIM_CONFIG,
    ...customConfig,
  };

  const maxIndex = Math.max(0, anchors.length - 1);
  const safeDt = clamp(Number.isFinite(dtSec) ? dtSec : 0.016, 0.001, 0.1);

  // Rule: Animations OFF (or reduced motion) -> immediately stop swimming and stay stationary
  if (!animationEnabled || reducedMotion) {
    const lockedIdx = clamp(Math.round(state.currentProgress), 0, maxIndex);
    const lockedAnchor = anchors[lockedIdx] || anchors[0];
    state.currentProgress = lockedIdx;
    state.targetProgress = lockedIdx;
    state.currentX = lockedAnchor.x;
    state.currentY = lockedAnchor.y;
    state.velocityX = 0;
    state.velocityY = 0;
    state.smoothedScrollSpeedPxPerSec = 0;
    state.fastScrollBlend = 0;
    state.isFastModeLocked = false;
    state.fastModeHoldRemainingSec = 0;
    state.straightLaneX = lockedAnchor.x;
    state.scrollDirection = "idle";
    state.swimMode = "stationary";
    state.swimRegime = "stationary";
    state.swimTiltDeg = 0;
    state.activeFolderIndex = lockedAnchor.index ?? lockedIdx;
    state.isSwimming = false;
    return state;
  }

  const clampedTarget = clamp(targetProgress, 0, maxIndex);
  state.targetProgress = clampedTarget;

  // 1. Measure instantaneous scroll speed & apply asymmetric smoothing
  const instantSpeedPxPerSec = Math.abs(scrollDeltaPx) / safeDt;
  const speedLambda =
    instantSpeedPxPerSec > state.smoothedScrollSpeedPxPerSec ? 15.0 : 7.0;
  state.smoothedScrollSpeedPxPerSec = damp(
    state.smoothedScrollSpeedPxPerSec,
    instantSpeedPxPerSec,
    speedLambda,
    safeDt
  );

  // 2. Resolve scroll direction with deadband so 'zigzag-down' and 'zigzag-up' never fight on micro jitter
  const progressDiff = clampedTarget - state.currentProgress;
  if (Math.abs(scrollDeltaPx) >= cfg.directionDeadbandPx) {
    state.scrollDirection = scrollDeltaPx > 0 ? "down" : "up";
  } else if (Math.abs(progressDiff) > 0.025) {
    state.scrollDirection = progressDiff > 0 ? "down" : "up";
  } else if (
    state.scrollDirection === "idle" &&
    Math.abs(scrollDeltaPx) > 0.4
  ) {
    state.scrollDirection = scrollDeltaPx > 0 ? "down" : "up";
  } else if (
    state.smoothedScrollSpeedPxPerSec < 12 &&
    Math.abs(progressDiff) < 0.008
  ) {
    state.scrollDirection = "idle";
  }

  // 3. Schmitt-trigger hysteresis + hold timer for fast-scroll straight mode vs slow-scroll zigzag mode
  if (state.smoothedScrollSpeedPxPerSec >= cfg.fastScrollThresholdPxPerSec) {
    if (!state.isFastModeLocked) {
      // Lock onto nearest column lane at the exact moment fast scroll begins
      state.straightLaneX = resolveNearestColumnLaneX(anchors, state.currentX);
    }
    state.isFastModeLocked = true;
    state.fastModeHoldRemainingSec = cfg.fastModeHoldDurationSec;
  } else if (state.isFastModeLocked) {
    state.fastModeHoldRemainingSec = Math.max(
      0,
      state.fastModeHoldRemainingSec - safeDt
    );
    if (
      state.smoothedScrollSpeedPxPerSec <= cfg.slowScrollThresholdPxPerSec &&
      state.fastModeHoldRemainingSec <= 0
    ) {
      state.isFastModeLocked = false;
    }
  } else {
    // While in slow zigzag mode, keep straightLaneX updated to the nearest column anchor
    state.straightLaneX = resolveNearestColumnLaneX(anchors, state.currentX);
  }

  // Decisive blend transition toward 1.0 (when fast-locked) or 0.0 (when zigzag) so modes never fight
  const targetFastBlend = state.isFastModeLocked ? 1.0 : 0.0;
  const blendLambda = state.isFastModeLocked ? 18.0 : 12.0;
  state.fastScrollBlend = damp(
    state.fastScrollBlend,
    targetFastBlend,
    blendLambda,
    safeDt
  );
  if (state.fastScrollBlend < 0.005) state.fastScrollBlend = 0;
  if (state.fastScrollBlend > 0.995) state.fastScrollBlend = 1;

  // 4. Advance continuous progress smoothly toward targetProgress
  const progressLambda =
    cfg.zigzagProgressLambda +
    (cfg.fastProgressLambda - cfg.zigzagProgressLambda) * state.fastScrollBlend;
  const dampedProgress = damp(
    state.currentProgress,
    clampedTarget,
    progressLambda,
    safeDt
  );

  // In slow serpentine/zigzag mode, cap maximum waypoint jump per frame so multi-column
  // horizontal sweeps visibly traverse each folder instead of teleporting across rows
  if (!state.isFastModeLocked && state.fastScrollBlend < 0.25) {
    const maxWaypointStep = safeDt * 14.0;
    const rawStep = dampedProgress - state.currentProgress;
    state.currentProgress += clamp(rawStep, -maxWaypointStep, maxWaypointStep);
  } else {
    state.currentProgress = dampedProgress;
  }

  if (Math.abs(clampedTarget - state.currentProgress) < 0.002) {
    state.currentProgress = clampedTarget;
  }

  // 5. Evaluate target trajectory point
  const targetPoint = evaluateSwimTrajectoryPoint(
    anchors,
    state.currentProgress,
    state.fastScrollBlend,
    state.straightLaneX,
    state.scrollDirection
  );

  // 6. Damp actual mascot coordinates (currentX, currentY) toward targetPoint
  const posLambda =
    cfg.zigzagPositionLambda +
    (cfg.fastPositionLambda - cfg.zigzagPositionLambda) * state.fastScrollBlend;
  const prevX = state.currentX;
  const prevY = state.currentY;

  state.currentX = damp(state.currentX, targetPoint.x, posLambda, safeDt);
  state.currentY = damp(state.currentY, targetPoint.y, posLambda, safeDt);

  if (Math.abs(targetPoint.x - state.currentX) < 0.15) {
    state.currentX = targetPoint.x;
  }
  if (Math.abs(targetPoint.y - state.currentY) < 0.15) {
    state.currentY = targetPoint.y;
  }

  state.velocityX = (state.currentX - prevX) / safeDt;
  state.velocityY = (state.currentY - prevY) / safeDt;
  const speedMagnitude = Math.hypot(state.velocityX, state.velocityY);

  state.isSwimming =
    speedMagnitude > 8 ||
    Math.abs(clampedTarget - state.currentProgress) > 0.02;

  // Subtle banking tilt into horizontal turns while swimming; settles to 0deg in straight mode or at rest
  const horizontalTiltFactor = 1 - state.fastScrollBlend * 0.85;
  const targetTiltDeg = state.isSwimming
    ? clamp(state.velocityX * 0.022 * horizontalTiltFactor, -10, 10)
    : 0;
  state.swimTiltDeg = damp(state.swimTiltDeg, targetTiltDeg, 11, safeDt);
  if (Math.abs(state.swimTiltDeg) < 0.08) {
    state.swimTiltDeg = 0;
  }

  state.activeFolderIndex = targetPoint.activeFolderIndex;
  if (!state.isSwimming) {
    state.swimMode = "idle";
    state.swimRegime = "idle";
  } else if (state.isFastModeLocked || state.fastScrollBlend >= 0.5) {
    state.swimMode = "straight";
    state.swimRegime =
      state.scrollDirection === "up" ? "straight-up" : "straight-down";
  } else {
    state.swimMode = "zigzag";
    state.swimRegime =
      state.scrollDirection === "up" ? "zigzag-up" : "zigzag-down";
  }

  return state;
}

export interface FolderGridSwimmingMascotProps {
  /** Reference to the grid container `<main>` holding the folder cells */
  gridContainerRef: React.RefObject<HTMLElement | null>;
  /** Number of folders currently rendered in the grid */
  folderCount: number;
  /** Number of responsive columns in the grid (default: 2) */
  columns?: number;
  /** Current folder width in px */
  folderWidth: number;
  /** Whether the currently active folder is open */
  isOpen: boolean;
  /** Active playful behavior for the mascot */
  behavior: AxolotlBehavior;
  /** Action tick counter for triggering mascot behaviors */
  actionTick?: number;
  /** Global animation toggle from ThreeDotMenu */
  animationEnabled: boolean;
  /** Optional reduced motion override */
  reducedMotion?: boolean;
  /** Optional controlled screen focus state (when omitted, automatically tracks window focus/blur, document visibility, & 10s user inactivity timeout) */
  isScreenFocused?: boolean;
  /** Inactivity timeout in milliseconds after which leaving the screen untouched treats the Axolotl screen as out of focus (default: 10000ms) */
  idleTimeoutMs?: number;
  /** Optional mascot render mode (default: '3d') */
  mode?: MascotRenderMode;
  /** Optional callback fired when the mascot settles on or passes a folder (1-based folder number) */
  onActiveFolderChange?: (
    folderNumber: number,
    swimMode: MascotSwimMode,
    swimRegime?: SwimAnimationRegime
  ) => void;
}

/**
 * Measures the unscaled layout offset `(left, top)` of `targetEl` relative to `ancestorEl`
 * by walking `offsetParent`. Unlike `getBoundingClientRect()` (which can capture mid-transition
 * CSS widths/transforms), `offsetLeft`/`offsetTop` reflect the exact CSS Grid layout coordinates.
 */
function measureRelativeOffsetToGrid(
  targetEl: HTMLElement,
  gridEl: HTMLElement
): { left: number; top: number } {
  let left = 0;
  let top = 0;
  let current: HTMLElement | null = targetEl;

  while (current && current !== gridEl) {
    left += current.offsetLeft;
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }

  if (current === gridEl) {
    return { left, top };
  }

  // Fallback to bounding client rect delta if offsetParent chain bypassed gridEl
  const targetRect = targetEl.getBoundingClientRect();
  const gridRect = gridEl.getBoundingClientRect();
  return {
    left: targetRect.left - gridRect.left,
    top: targetRect.top - gridRect.top,
  };
}

/**
 * Single Swimming Axolotl Mascot (`FolderGridSwimmingMascot`) shared across the entire folder grid:
 * - Renders ONLY ONE `<FolderMascot />` (`<Axolotl />`) instance for the entire grid at `zIndex: 2`
 *   when perched on a folder (in front of every folder's back panel `zIndex: 1` and behind every
 *   folder's frosted front pocket `zIndex: 3`) and `zIndex: 5` while diving between rows.
 * - Screen-focus & 10-second idle lifecycle: Automatically destroys/unmounts the 3D WebGL mascot and stops
 *   its loop whenever the window/tab loses focus (`blur`, `visibilitychange`, `pagehide`) OR when the user
 *   leaves the screen untouched for more than 10 seconds (`idleTimeoutMs = 10000`), utilizing zero GPU/CPU
 *   resources while out of focus, and cleanly re-initializes at its exact perched height when focus/interaction returns.
 * - Adapts across 2-column mobile grids, 3–5 column tablet grids, and 6–8 column desktop grids
 *   using serpentine multi-column trajectories.
 */
const FolderGridSwimmingMascotComponent: React.FC<
  FolderGridSwimmingMascotProps
> = ({
  gridContainerRef,
  folderCount,
  columns = 2,
  folderWidth,
  isOpen,
  behavior: externalBehavior,
  actionTick = 1,
  animationEnabled,
  reducedMotion = false,
  isScreenFocused: controlledScreenFocused,
  idleTimeoutMs = DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  mode = "3d",
  onActiveFolderChange,
}) => {
  const swimLayerRef = useRef<HTMLDivElement | null>(null);
  const anchorsRef = useRef<FolderMascotAnchorPoint[]>([]);
  const swimStateRef = useRef<GridSwimDynamicState>(
    createInitialGridSwimState([])
  );
  const initializedRef = useRef<boolean>(false);

  const isScreenFocused = useScreenFocusLifecycle(
    controlledScreenFocused,
    idleTimeoutMs
  );
  const isScreenFocusedRef = useRef<boolean>(isScreenFocused);
  isScreenFocusedRef.current = isScreenFocused;

  const [swimBehavior, setSwimBehavior] =
    useState<AxolotlBehavior>(externalBehavior);
  const [swimTick, setSwimTick] = useState<number>(actionTick);
  const [hasEverScrolled, setHasEverScrolled] = useState<boolean>(false);
  const hasEverScrolledRef = useRef<boolean>(false);

  const folderHeight = Math.round(folderWidth * 0.84);
  const placement = computeMascotPlacement(folderWidth, folderHeight, 1);

  const lifecycle = resolveMascotLifecycleState({
    isScreenFocused,
    animationEnabled: Boolean(animationEnabled),
    reducedMotion: Boolean(reducedMotion),
    revealElapsedSec: hasEverScrolled ? 10 : 0,
  });

  const onActiveFolderChangeRef = useRef(onActiveFolderChange);
  onActiveFolderChangeRef.current = onActiveFolderChange;

  const animationEnabledRef = useRef(animationEnabled);
  animationEnabledRef.current = animationEnabled;

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  // Sync external behavior triggers (e.g. clicking a folder's 70% Open zone)
  useEffect(() => {
    setSwimBehavior(externalBehavior);
    setSwimTick((prev) => prev + 1);
  }, [externalBehavior, actionTick]);

  useEffect(() => {
    const gridEl = gridContainerRef.current;
    const swimEl = swimLayerRef.current;
    if (!gridEl || !swimEl) return;

    let rafId = 0;
    let isLoopActive = false;
    let lastFrameTimeMs = performance.now();
    let lastScrollEventTimeMs = 0;
    let lastScrollTop =
      typeof window !== "undefined"
        ? window.scrollY || document.documentElement.scrollTop || 0
        : 0;
    let pendingScrollDeltaPx = 0;
    let lastSettledFolderIdx = -1;

    const applyDomTransform = (st: GridSwimDynamicState) => {
      if (!swimEl) return;
      const x = Math.round(st.currentX * 100) / 100;
      const y = Math.round(st.currentY * 100) / 100;
      const tilt = Math.round(st.swimTiltDeg * 100) / 100;
      const zIdx = resolveMascotSwimZIndex(st.currentY, anchorsRef.current);

      swimEl.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
      swimEl.style.zIndex = String(zIdx);
      swimEl.setAttribute("data-swim-z-index", String(zIdx));
      swimEl.setAttribute(
        "data-current-folder-index",
        String(st.activeFolderIndex + 1)
      );
      swimEl.setAttribute(
        "data-waypoint-progress",
        st.currentProgress.toFixed(2)
      );
      swimEl.setAttribute("data-scroll-direction", st.scrollDirection);
      swimEl.setAttribute("data-swim-mode", st.swimMode);
      swimEl.setAttribute("data-swim-regime", st.swimRegime);
      swimEl.setAttribute(
        "data-fast-scroll-blend",
        st.fastScrollBlend.toFixed(2)
      );
      swimEl.setAttribute("data-swim-x", x.toFixed(1));
      swimEl.setAttribute("data-swim-y", y.toFixed(1));
      swimEl.setAttribute("data-is-swimming", st.isSwimming ? "true" : "false");
      swimEl.setAttribute(
        "data-animation-enabled",
        animationEnabledRef.current ? "true" : "false"
      );

      // Performance optimization for low-end devices:
      // Never trigger React state updates (`onActiveFolderChange` / `setSwimBehavior`) on every
      // intermediate animation frame while actively swimming. Only notify when the mascot settles
      // at rest on a new folder perch!
      if (!st.isSwimming && st.activeFolderIndex !== lastSettledFolderIdx) {
        const hadPriorPerch = lastSettledFolderIdx !== -1;
        lastSettledFolderIdx = st.activeFolderIndex;
        onActiveFolderChangeRef.current?.(
          st.activeFolderIndex + 1,
          st.swimMode,
          st.swimRegime
        );
        if (hadPriorPerch && animationEnabledRef.current) {
          setSwimBehavior((prev) => pickRandomBehavior(prev));
          setSwimTick((prev) => prev + 1);
        }
      }
    };

    const measureAnchorsFromDom = () => {
      const cellNodes = Array.from(
        gridEl.querySelectorAll<HTMLElement>(
          '[data-testid^="folder-grid-cell-"]'
        )
      );
      if (cellNodes.length === 0) {
        anchorsRef.current = [];
        return;
      }

      const expectedFolderHeight = Math.round(folderWidth * 0.84);
      const expectedStageHeight = Math.round(
        expectedFolderHeight * GRID_FOLDER_STAGE_HEIGHT_MULTIPLIER
      );

      const boxes: FolderCellLayoutBox[] = cellNodes.map((cellEl, idx) => {
        const stageEl =
          cellEl.querySelector<HTMLElement>(
            '[data-testid="folder-stage-box"]'
          ) || cellEl;
        const offset = measureRelativeOffsetToGrid(stageEl, gridEl);
        const fw = stageEl.offsetWidth || folderWidth;
        const fh = Math.round(fw * 0.84);
        const sh = stageEl.offsetHeight || expectedStageHeight;

        return {
          index: idx,
          left: offset.left,
          top: offset.top,
          folderWidth: fw,
          folderHeight: fh,
          stageHeight: sh,
        };
      });

      const baseAnchors = computeFolderAnchorPoints(boxes, 1, columns);
      const nextAnchors = buildSerpentineFolderPath(baseAnchors, columns);
      anchorsRef.current = nextAnchors;

      if (!initializedRef.current && nextAnchors.length > 0) {
        initializedRef.current = true;
        swimStateRef.current = createInitialGridSwimState(nextAnchors);
        applyDomTransform(swimStateRef.current);
      } else if (nextAnchors.length > 0) {
        const st = swimStateRef.current;
        const maxIdx = nextAnchors.length - 1;
        const docHeight = Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight
        );
        const maxScrollTop = docHeight - window.innerHeight;
        const currentScrollTop =
          window.scrollY || document.documentElement.scrollTop || 0;

        if (maxScrollTop <= 8 || currentScrollTop <= 1) {
          st.currentProgress = 0;
          st.targetProgress = 0;
        } else {
          st.currentProgress = clamp(st.currentProgress, 0, maxIdx);
          st.targetProgress = clamp(st.targetProgress, 0, maxIdx);
        }
        const activeWaypointIdx = clamp(
          Math.round(st.currentProgress),
          0,
          maxIdx
        );
        if (
          !st.isSwimming ||
          !animationEnabledRef.current ||
          reducedMotionRef.current ||
          maxScrollTop <= 8
        ) {
          st.currentX = nextAnchors[activeWaypointIdx].x;
          st.currentY = nextAnchors[activeWaypointIdx].y;
          st.straightLaneX = nextAnchors[activeWaypointIdx].x;
          st.activeFolderIndex =
            nextAnchors[activeWaypointIdx].index ?? activeWaypointIdx;
        }
        applyDomTransform(st);
      }
    };

    const getScrollMetrics = () => {
      const scrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      );
      const maxScrollTop = Math.max(1, docHeight - window.innerHeight);
      return { scrollTop, maxScrollTop };
    };

    const tickLoop = () => {
      // Stop loop immediately if screen went out of focus
      if (!isScreenFocusedRef.current) {
        isLoopActive = false;
        return;
      }

      // Only measure DOM if anchors have not been populated yet (ResizeObserver & resize handle layout changes)
      if (anchorsRef.current.length === 0) {
        measureAnchorsFromDom();
      }
      const anchors = anchorsRef.current;
      if (anchors.length === 0) {
        isLoopActive = false;
        return;
      }

      const now = performance.now();
      const dtSec = clamp((now - lastFrameTimeMs) / 1000, 0.004, 0.064);
      lastFrameTimeMs = now;

      const { scrollTop, maxScrollTop } = getScrollMetrics();
      const rawProgress = computeScrollTargetProgress(
        scrollTop,
        maxScrollTop,
        anchors.length
      );

      // Once user stops scrolling for >= 90ms (or reaches top/bottom bounds), snap targetProgress
      // to the nearest integer folder waypoint so the mascot always lands on a folder's exact pocket perch
      const isScrollIdle =
        now - lastScrollEventTimeMs >= 90 ||
        scrollTop <= 2 ||
        scrollTop >= maxScrollTop - 2;
      const targetProgress = snapProgressToNearestPerchWhenIdle(
        rawProgress,
        isScrollIdle,
        anchors.length - 1
      );

      const deltaPx = pendingScrollDeltaPx;
      pendingScrollDeltaPx = 0;

      const st = stepAdaptiveGridSwimState({
        state: swimStateRef.current,
        anchors,
        targetProgress,
        scrollDeltaPx: deltaPx,
        dtSec,
        animationEnabled: animationEnabledRef.current,
        reducedMotion: reducedMotionRef.current,
      });

      applyDomTransform(st);

      const waitingForIdleSnap =
        !isScrollIdle && Math.abs(rawProgress - Math.round(rawProgress)) > 0.01;

      if (
        isScreenFocusedRef.current &&
        animationEnabledRef.current &&
        !reducedMotionRef.current &&
        (st.isSwimming ||
          st.smoothedScrollSpeedPxPerSec > 5 ||
          waitingForIdleSnap)
      ) {
        rafId = window.requestAnimationFrame(tickLoop);
      } else {
        isLoopActive = false;
      }
    };

    const ensureLoopRunning = () => {
      if (!isScreenFocusedRef.current) {
        if (isLoopActive) {
          window.cancelAnimationFrame(rafId);
          isLoopActive = false;
        }
        return;
      }

      if (!animationEnabledRef.current || reducedMotionRef.current) {
        if (isLoopActive) {
          window.cancelAnimationFrame(rafId);
          isLoopActive = false;
        }
        stepAdaptiveGridSwimState({
          state: swimStateRef.current,
          anchors: anchorsRef.current,
          targetProgress: swimStateRef.current.currentProgress,
          scrollDeltaPx: 0,
          dtSec: 0.016,
          animationEnabled: false,
          reducedMotion: true,
        });
        applyDomTransform(swimStateRef.current);
        return;
      }

      if (!isLoopActive) {
        isLoopActive = true;
        lastFrameTimeMs = performance.now();
        rafId = window.requestAnimationFrame(tickLoop);
      }
    };

    const handleScroll = () => {
      const currentScrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      const delta = currentScrollTop - lastScrollTop;
      lastScrollTop = currentScrollTop;
      lastScrollEventTimeMs = performance.now();

      if (currentScrollTop > 1 && !hasEverScrolledRef.current) {
        hasEverScrolledRef.current = true;
        setHasEverScrolled(true);
      }

      if (
        !isScreenFocusedRef.current ||
        !animationEnabledRef.current ||
        reducedMotionRef.current
      ) {
        pendingScrollDeltaPx = 0;
        return;
      }

      pendingScrollDeltaPx += delta;
      ensureLoopRunning();
    };

    const handleResize = () => {
      measureAnchorsFromDom();
      ensureLoopRunning();
    };

    measureAnchorsFromDom();
    const initialMetrics = getScrollMetrics();
    if (initialMetrics.scrollTop > 1 && !hasEverScrolledRef.current) {
      hasEverScrolledRef.current = true;
      setHasEverScrolled(true);
    }
    if (
      initialMetrics.scrollTop > 2 &&
      isScreenFocusedRef.current &&
      animationEnabledRef.current &&
      !reducedMotionRef.current
    ) {
      ensureLoopRunning();
    }

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        measureAnchorsFromDom();
      });
      resizeObserver.observe(gridEl);
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      isLoopActive = false;
    };
  }, [gridContainerRef, folderCount, columns, folderWidth]);

  // Immediately stop or resume swimming when animationEnabled or isScreenFocused changes
  useEffect(() => {
    const anchors = anchorsRef.current;
    const swimEl = swimLayerRef.current;
    if (!swimEl) return;

    swimEl.setAttribute(
      "data-screen-focused",
      isScreenFocused ? "true" : "false"
    );
    swimEl.setAttribute(
      "data-lifecycle-state",
      lifecycle.shouldMountCanvas ? "mounted" : "destroyed"
    );

    if (anchors.length === 0) return;

    if (!isScreenFocused) {
      // Out of focus: stop swimming immediately while preserving folder position for when focus returns
      swimStateRef.current.isSwimming = false;
      swimStateRef.current.velocityX = 0;
      swimStateRef.current.velocityY = 0;
      swimStateRef.current.smoothedScrollSpeedPxPerSec = 0;
      swimEl.setAttribute("data-is-swimming", "false");
      return;
    }

    if (!animationEnabled || reducedMotion) {
      stepAdaptiveGridSwimState({
        state: swimStateRef.current,
        anchors,
        targetProgress: swimStateRef.current.currentProgress,
        scrollDeltaPx: 0,
        dtSec: 0.016,
        animationEnabled: false,
        reducedMotion: true,
      });
      const st = swimStateRef.current;
      const zIdx = resolveMascotSwimZIndex(st.currentY, anchors);
      swimEl.style.transform = `translate3d(${st.currentX.toFixed(1)}px, ${st.currentY.toFixed(1)}px, 0) rotate(0deg)`;
      swimEl.style.zIndex = String(zIdx);
      swimEl.setAttribute("data-swim-z-index", String(zIdx));
      swimEl.setAttribute("data-swim-mode", "stationary");
      swimEl.setAttribute("data-swim-regime", "stationary");
      swimEl.setAttribute("data-is-swimming", "false");
      swimEl.setAttribute("data-animation-enabled", "false");
    } else {
      const scrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      );
      const maxScrollTop = Math.max(1, docHeight - window.innerHeight);
      const rawProgress = computeScrollTargetProgress(
        scrollTop,
        maxScrollTop,
        anchors.length
      );
      const targetProgress = snapProgressToNearestPerchWhenIdle(
        rawProgress,
        true,
        anchors.length - 1
      );
      swimStateRef.current.targetProgress = targetProgress;
      swimEl.setAttribute("data-animation-enabled", "true");
      window.dispatchEvent(new Event("scroll"));
    }
  }, [
    animationEnabled,
    reducedMotion,
    isScreenFocused,
    lifecycle.shouldMountCanvas,
  ]);

  if (folderCount <= 0) {
    return null;
  }

  return React.createElement(
    "div",
    {
      ref: swimLayerRef,
      "data-testid": "grid-swimming-mascot",
      "data-current-folder-index": "1",
      "data-waypoint-progress": "0.00",
      "data-swim-z-index": "2",
      "data-scroll-direction": "idle",
      "data-swim-mode": animationEnabled ? "idle" : "stationary",
      "data-swim-regime": animationEnabled ? "idle" : "stationary",
      "data-fast-scroll-blend": "0.00",
      "data-is-swimming": "false",
      "data-animation-enabled": animationEnabled ? "true" : "false",
      "data-screen-focused": isScreenFocused ? "true" : "false",
      "data-idle-timeout-ms": String(idleTimeoutMs),
      "data-lifecycle-state": lifecycle.shouldMountCanvas
        ? "mounted"
        : "destroyed",
      style: {
        position: "absolute",
        top: 0,
        left: 0,
        width: placement.width,
        height: placement.height,
        zIndex: 2,
        pointerEvents: "none",
        willChange: "transform",
        transformOrigin: "50% 65%",
      },
    },
    React.createElement(FolderMascot, {
      folderWidth,
      folderHeight,
      isOpen,
      mode,
      behavior: swimBehavior,
      actionTick: swimTick,
      animationEnabled,
      reducedMotion,
      isScreenFocused,
      idleTimeoutMs,
      skipInitialReveal: hasEverScrolled,
      enableCursorTracking: true,
      disableStageOffset: true,
    })
  );
};

export const FolderGridSwimmingMascot = React.memo(
  FolderGridSwimmingMascotComponent
);
FolderGridSwimmingMascot.displayName = "FolderGridSwimmingMascot";

export default FolderGridSwimmingMascot;
