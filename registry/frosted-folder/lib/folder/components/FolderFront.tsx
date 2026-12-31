import React from "react";
import { m } from "motion/react";
import { folderStyles, getFolderThemeTokens } from "../styles/Folder.styles";
import {
  computeFrontContourPath,
  computeFrontRimPath,
  type FolderFrontProps,
} from "../types/Folder.types";

const TINT_MOTION_TRANSITION = {
  duration: 0.28,
  ease: [0.4, 0, 0.2, 1] as [number, number, number, number],
};

/**
 * Universal Foreground Smaller Frosted-Glass Panel (`FolderFront`).
 * - Uses a pure un-filtered parent container so CSS `backdrop-filter: blur(26px)`
 *   genuinely blurs the 3D Axolotl's lower torso, legs, and tail behind the front panel.
 * - Remains a static folder contour (`0` morph progress) while using Framer Motion
 *   `layoutId`, `animate`, and `transition` props for smooth, synchronized tint interpolation.
 */
const FolderFrontComponent: React.FC<FolderFrontProps> = ({
  width,
  height,
  theme,
  tintColor,
  layoutScopeId = "folder",
}) => {
  const tokens = getFolderThemeTokens(theme, tintColor);
  // Keep the front panel contour and zipper static (no open/close morph animation)
  const contourPath = computeFrontContourPath(width, height, 0);
  const rimPath = computeFrontRimPath(width, height, 0);

  const iconX = width * 0.106;
  const iconTopY = height * 0.335;
  const pillW = width * 0.072;
  const pillH = height * 0.165;
  const pillRx = pillW / 2;
  const holeRadius = pillW * 0.305;
  const holeCy = iconTopY + pillH - pillRx;

  const toothW = pillW * 0.52;
  const toothH = height * 0.032;
  const toothRx = toothH * 0.34;
  const toothGapY = height * 0.036;
  const teethStartY = iconTopY + pillH + height * 0.018;

  return (
    <div
      data-testid="folder-front-panel"
      data-tint-color={tintColor || ""}
      style={{
        ...folderStyles.frontPanelLayer,
        width,
        height,
      }}
    >
      {/* Single Unified Clipped Frosted-Glass Surface (genuinely blurs the 3D Axolotl behind it) */}
      <m.div
        key={`${layoutScopeId}-front-glass-surface`}
        layoutId={`${layoutScopeId}-front-glass-tint`}
        aria-hidden="true"
        initial={false}
        animate={{
          background: tokens.frontGlassBackground,
        }}
        transition={TINT_MOTION_TRANSITION}
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          clipPath: `path('${contourPath}')`,
          WebkitClipPath: `path('${contourPath}')`,
          backdropFilter: "blur(26px) saturate(165%)",
          WebkitBackdropFilter: "blur(26px) saturate(165%)",
        }}
      />

      {/* Crisp Upper Specular Contour Rim & Left Vertical Fastener Icon */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: "relative",
          zIndex: 2,
          display: "block",
          width: "100%",
          height: "100%",
          overflow: "visible",
        }}
      >
        {/* Full Front Panel Perimeter Outline (clearly visible in Light & Dark modes) */}
        <m.path
          key={`${layoutScopeId}-front-outline`}
          d={contourPath}
          initial={false}
          animate={{ stroke: tokens.frontGlassStroke }}
          transition={TINT_MOTION_TRANSITION}
          strokeWidth={1.35}
          strokeLinejoin="round"
        />

        {/* Upper Curved Contour Inner Specular Glass Highlight (offset 1.2px inward) */}
        <m.path
          key={`${layoutScopeId}-front-rim`}
          d={rimPath}
          transform="translate(0, 1.2)"
          initial={false}
          animate={{ stroke: tokens.frontSpecularRim }}
          transition={TINT_MOTION_TRANSITION}
          strokeWidth={1.2}
          strokeLinecap="round"
        />

        {/* Reference Vertical Zipper / Fastener Icon on Left */}
        <g data-testid="folder-left-fastener-icon">
          {/* Upper Pill Pull-Tab */}
          <m.rect
            key={`${layoutScopeId}-zipper-pill`}
            x={iconX}
            y={iconTopY}
            width={pillW}
            height={pillH}
            rx={pillRx}
            initial={false}
            animate={{ fill: tokens.zipperIconColor }}
            transition={TINT_MOTION_TRANSITION}
          />
          {/* Inner Circular Cutout inside Pill */}
          <m.circle
            key={`${layoutScopeId}-zipper-hole`}
            cx={iconX + pillRx}
            cy={holeCy}
            r={holeRadius}
            initial={false}
            animate={{ fill: tokens.zipperCutoutColor }}
            transition={TINT_MOTION_TRANSITION}
          />

          {/* 4 Staggered Zipper Teeth (Right, Left, Right, Left) */}
          {[0, 1, 2, 3].map((idx) => {
            const isRightColumn = idx % 2 === 0;
            const toothX = isRightColumn ? iconX + pillW - toothW : iconX;
            const toothY = teethStartY + idx * toothGapY;
            return (
              <m.rect
                key={`${layoutScopeId}-zipper-tooth-${idx}`}
                x={toothX}
                y={toothY}
                width={toothW}
                height={toothH}
                rx={toothRx}
                initial={false}
                animate={{ fill: tokens.zipperIconColor }}
                transition={TINT_MOTION_TRANSITION}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
};

export const FolderFront = React.memo(FolderFrontComponent);
FolderFront.displayName = "FolderFront";

export default FolderFront;
