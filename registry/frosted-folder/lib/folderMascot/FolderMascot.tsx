import React, { useEffect, useState } from "react";
import {
  Axolotl,
  DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  axolotlStyles,
  resolveMascotLifecycleState,
  type AxolotlBehavior,
} from "./Axolotl";

export type MascotRenderMode = "3d" | "vector" | "axolotl";

export interface MascotPlacement {
  width: number;
  height: number;
  right: number;
  bottom: number;
}

export interface FolderMascotProps {
  folderWidth: number;
  folderHeight: number;
  isOpen: boolean;
  mode?: MascotRenderMode;
  behavior: AxolotlBehavior;
  actionTick: number;
  animationEnabled?: boolean;
  reducedMotion?: boolean;
  isScreenFocused?: boolean;
  /** Inactivity timeout in milliseconds after which leaving the screen untouched treats the Axolotl screen as out of focus (default: 10000ms) */
  idleTimeoutMs?: number;
  enableCursorTracking?: boolean;
  cursorTrackingRadiusPx?: number;
  /** Responsive scale multiplier for tablet/laptop environments (default: 1) */
  mascotScale?: number;
  /** When true, omits internal right/bottom stage offsets because the parent swim layer is already positioned at the exact anchor (default: false) */
  disableStageOffset?: boolean;
  /** When true, locks reveal progress at 1 (revealYOffset = 0) so scrolling never resets or traps the mascot deep inside a folder */
  skipInitialReveal?: boolean;
}

/**
 * Computes the pixel placement of the 3D Axolotl mascot layer inside the folder stage:
 * - Shifted +20px rightward (+X direction: `right` moved from `- 8` to `- 28`)
 * - Shifted +12px upward (+Y direction: `bottom` moved from `+ 10` to `+ 22`)
 * while keeping the lower belly, stubby feet, and lower tail behind the frosted front panel.
 * - Supports `mascotScale` (`>= 1` on tablet and laptop viewports) so the mascot scales larger
 *   and fills the extended environment area while remaining anchored in the right pocket dip.
 */
export function computeMascotPlacement(
  folderWidth: number,
  folderHeight: number,
  mascotScale = 1
): MascotPlacement {
  const safeScale = Math.max(0.85, Math.min(1.45, mascotScale || 1));
  const baseWidth = Math.round(folderWidth * 0.72);
  const baseHeight = Math.round(folderHeight * 1.02);
  const baseRight = Math.round(folderWidth * 0.015) - 28;
  const baseBottom = Math.round(folderHeight * 0.23) + 22;

  if (Math.abs(safeScale - 1) < 1e-4) {
    return {
      width: baseWidth,
      height: baseHeight,
      right: baseRight,
      bottom: baseBottom,
    };
  }

  const scaledWidth = Math.round(baseWidth * safeScale);
  const scaledHeight = Math.round(baseHeight * safeScale);
  const extraWidth = scaledWidth - baseWidth;

  return {
    width: scaledWidth,
    height: scaledHeight,
    right: Math.round(baseRight - extraWidth * 0.35),
    bottom: Math.round(baseBottom - (scaledHeight - baseHeight) * 0.08),
  };
}

/**
 * Positions the uniform 3D Axolotl mascot (`Axolotl`) between the back and front folder panels:
 * - Screen-focus & 10-second idle lifecycle handling:
 *   - When `isScreenFocused` is false (or after 10s of user inactivity), destroys/unmounts `<Axolotl />`
 *     so zero WebGL/CPU/GPU resources are used when the screen is out of focus or idle.
 *   - When `isScreenFocused` becomes true, mounts `<Axolotl />` fresh so the axolotl
 *     reveals itself smoothly from -Y to Y between both folder panels.
 */
export const FolderMascot: React.FC<FolderMascotProps> = ({
  folderWidth,
  folderHeight,
  isOpen,
  behavior,
  actionTick,
  animationEnabled = true,
  reducedMotion = false,
  isScreenFocused = true,
  idleTimeoutMs = DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  enableCursorTracking = true,
  cursorTrackingRadiusPx = 220,
  mascotScale = 1,
  disableStageOffset = false,
  skipInitialReveal = false,
}) => {
  const placement = computeMascotPlacement(
    folderWidth,
    folderHeight,
    mascotScale
  );
  const [revealKey, setRevealKey] = useState<number>(1);

  useEffect(() => {
    if (isScreenFocused && !skipInitialReveal) {
      setRevealKey((prev) => prev + 1);
    }
  }, [isScreenFocused, skipInitialReveal]);

  const lifecycle = resolveMascotLifecycleState({
    isScreenFocused,
    animationEnabled: Boolean(animationEnabled),
    reducedMotion: Boolean(reducedMotion),
    revealElapsedSec: skipInitialReveal ? 10 : 0,
    idleTimeoutMs,
  });

  return (
    <div
      data-testid="folder-mascot-layer"
      data-mascot-mode="3d"
      data-mascot-scale={mascotScale.toFixed(2)}
      data-offset-right={placement.right}
      data-offset-bottom={placement.bottom}
      data-screen-focused={isScreenFocused ? "true" : "false"}
      data-idle-timeout-ms={idleTimeoutMs}
      data-lifecycle-state={
        lifecycle.shouldMountCanvas ? "mounted" : "destroyed"
      }
      style={{
        ...axolotlStyles.mascotSlotLayer,
        width: placement.width,
        height: placement.height,
        right: disableStageOffset ? 0 : placement.right,
        bottom: disableStageOffset ? 0 : placement.bottom,
      }}
    >
      {lifecycle.shouldMountCanvas ? (
        <Axolotl
          key={revealKey}
          width={placement.width}
          height={placement.height}
          isOpen={isOpen}
          behavior={behavior}
          actionTick={actionTick}
          animationEnabled={animationEnabled}
          reducedMotion={reducedMotion}
          isScreenFocused={isScreenFocused}
          idleTimeoutMs={idleTimeoutMs}
          enableCursorTracking={enableCursorTracking}
          cursorTrackingRadiusPx={cursorTrackingRadiusPx}
          skipInitialReveal={skipInitialReveal}
        />
      ) : null}
    </div>
  );
};

export { Axolotl, Axolotl as FolderMascot3D };
export default FolderMascot;
