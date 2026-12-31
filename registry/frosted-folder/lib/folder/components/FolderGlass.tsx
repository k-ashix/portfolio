import React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m } from "motion/react";
import {
  FOLDER_FROSTED_BLUR_STYLE,
  folderStyles,
  getFolderThemeTokens,
} from "../styles/Folder.styles";
import type { FolderGlassProps } from "../types/Folder.types";

const TINT_MOTION_TRANSITION = {
  duration: 0.28,
  ease: [0.4, 0, 0.2, 1] as [number, number, number, number],
};

export interface FolderFrostedBackdropProps {
  /** Whether the full-screen frosted glass blur backdrop is visible */
  visible: boolean;
  /** Optional opacity multiplier (default: 1) */
  opacity?: number;
}

/**
 * Reusable Full-Screen Frosted-Glass Blur Backdrop (`FolderFrostedBackdrop`).
 * Reuses the exact frosted-glass blur properties from `FolderGlass` across 100% width and 100% height
 * with zero color tint (`background: 'transparent'`) to blur the background behind `ColorSphere`
 * with a smooth Framer Motion ease-in-out entrance and exit animation.
 */
export const FolderFrostedBackdrop: React.FC<FolderFrostedBackdropProps> = ({
  visible,
  opacity = 1,
}) => {
  // On-Demand Loading: avoid mounting idle portal nodes when not visible
  if (!visible) {
    return null;
  }

  const backdropNode = (
    <AnimatePresence>
      {visible && (
        <m.div
          key="color-sphere-frosted-backdrop"
          data-testid="color-sphere-frosted-backdrop"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
          style={{
            ...FOLDER_FROSTED_BLUR_STYLE,
            position: "fixed",
            inset: 0,
            width: "100%",
            height: "100%",
            zIndex: 45,
            background: "transparent",
            border: "none",
            pointerEvents: "none",
          }}
        />
      )}
    </AnimatePresence>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(backdropNode, document.body);
  }

  return backdropNode;
};
FolderFrostedBackdrop.displayName = "FolderFrostedBackdrop";

/**
 * Universal Frosted-Glass Back Larger Panel (`FolderGlass`).
 * - Always remains completely straight and stationary.
 * - Uses Framer Motion `layoutId`, `animate`, and `transition` props for smooth, synchronized
 *   tint and theme interpolation without CSS transition artifacts or layout jumps.
 */
const FolderGlassComponent: React.FC<FolderGlassProps> = ({
  width,
  height,
  theme,
  tintColor,
  layoutScopeId = "folder",
}) => {
  const tokens = getFolderThemeTokens(theme, tintColor);
  const borderRadius = Math.round(width * 0.135);

  return (
    <m.div
      key={`${layoutScopeId}-back-glass`}
      layoutId={`${layoutScopeId}-back-glass-tint`}
      data-testid="folder-glass-back"
      data-tint-color={tintColor || ""}
      initial={false}
      animate={{
        background: tokens.backGlassBackground,
      }}
      transition={TINT_MOTION_TRANSITION}
      style={{
        ...folderStyles.backGlassLayer,
        ...FOLDER_FROSTED_BLUR_STYLE,
        width,
        height,
        borderRadius,
      }}
    >
      {/* Unified SVG Glass Rim for the Back Panel (matches Front Panel stroke & inner highlight) */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
        }}
      >
        {/* Inner soft specular glass highlight */}
        <m.rect
          key={`${layoutScopeId}-back-specular-rim`}
          x={1.5}
          y={1.5}
          width={width - 3}
          height={height - 3}
          rx={Math.max(0, borderRadius - 1.5)}
          initial={false}
          animate={{ stroke: tokens.backSpecularRim }}
          transition={TINT_MOTION_TRANSITION}
          strokeWidth={1.2}
        />
        {/* Crisp outer glass contour matching the front panel */}
        <m.rect
          key={`${layoutScopeId}-back-outer-rim`}
          x={0.75}
          y={0.75}
          width={width - 1.5}
          height={height - 1.5}
          rx={Math.max(0, borderRadius - 0.75)}
          initial={false}
          animate={{ stroke: tokens.backGlassBorder }}
          transition={TINT_MOTION_TRANSITION}
          strokeWidth={1.5}
        />
      </svg>
    </m.div>
  );
};

export const FolderGlass = React.memo(FolderGlassComponent);
FolderGlass.displayName = "FolderGlass";

export default FolderGlass;
