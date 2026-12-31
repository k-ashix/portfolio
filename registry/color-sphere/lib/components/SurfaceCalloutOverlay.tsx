import React from "react";
import { getMutedFrostedColorStyle } from "../colorMapping/colorMath";
import { SelectedCalloutState } from "../types";

export interface SurfaceCalloutOverlayProps {
  callout: SelectedCalloutState | null;
  stageElement: HTMLDivElement | null;
  isHolding: boolean;
  copiedHex: string | null;
  onUseColor: (hex: string) => void;
}

/**
 * Dedicated 4-Quadrant Apple-Style Frosted Glass Surface Callout Overlay.
 * - Renders the frosted glass tap indicator disc at `(stageX, stageY)` without border or box-shadow.
 * - Renders the borderless frosted glass connection line from the tap disc perimeter to the callout pill.
 * - Renders the Apple-style frosted glass hex callout pill (no dot, no border, no box-shadow) with
 *   muted-tone fill, backdrop blur, and automatic white/black high-contrast text.
 */
export const SurfaceCalloutOverlay: React.FC<SurfaceCalloutOverlayProps> =
  React.memo(({ callout, stageElement, isHolding, copiedHex, onUseColor }) => {
    if (!callout || !callout.visible) return null;

    const stageRect = stageElement?.getBoundingClientRect();
    const stageWidth = stageRect?.width || 360;
    const stageHeight = stageRect?.height || 360;
    const viewportWidth =
      typeof window !== "undefined" ? window.innerWidth : stageWidth;
    const viewportHeight =
      typeof window !== "undefined" ? window.innerHeight : stageHeight;

    const stageLeft = stageRect
      ? stageRect.left
      : (viewportWidth - stageWidth) / 2;
    const stageTop = stageRect
      ? stageRect.top
      : (viewportHeight - stageHeight) / 2;

    const { stageX, stageY, hex } = callout;
    const isCopied = copiedHex === hex;
    const isCompactViewport = viewportWidth < 480;

    const frostedStyle = getMutedFrostedColorStyle(hex);

    // Divide the sphere into 4 quadrants around the sphere center (cx, cy)
    const cx = stageWidth * 0.5;
    const cy = stageHeight * 0.5;
    const sphereRadius = Math.min(stageWidth, stageHeight) * 0.5;

    const quadX = stageX < cx ? -1 : 1; // -1: Left half, +1: Right half
    const quadY = stageY < cy ? -1 : 1; // -1: Top half, +1: Bottom half

    const horizLen = isCompactViewport
      ? 14
      : Math.round(Math.min(28, Math.max(18, stageWidth * 0.065)));
    const estimatedBadgeWidth = isCopied
      ? isCompactViewport
        ? 118
        : 134
      : isCompactViewport
        ? 74
        : 86;

    // Safe viewport bounds expressed in stage-local coordinates
    const safeMinX = -stageLeft + 10;
    const safeMaxX = viewportWidth - stageLeft - 10;
    const safeMinY = -stageTop + 18;
    const safeMaxY = viewportHeight - stageTop - 18;

    // Allowed elbowX range when extending outward in quadX so the horizontal segment + badge stay 100% on-screen
    const minOutwardElbowX = safeMinX + horizLen + estimatedBadgeWidth;
    const maxOutwardElbowX = safeMaxX - horizLen - estimatedBadgeWidth;

    const minOutwardStepX = isCompactViewport ? 12 : 16;
    const canExtendOutward =
      quadX < 0
        ? stageX - minOutwardStepX >= minOutwardElbowX
        : stageX + minOutwardStepX <= maxOutwardElbowX;

    const horizDir = canExtendOutward ? quadX : -quadX;
    const desiredStepX = Math.max(
      isCompactViewport ? 22 : 36,
      stageWidth * 0.12
    );

    const elbowX = canExtendOutward
      ? quadX < 0
        ? Math.max(minOutwardElbowX, stageX - desiredStepX)
        : Math.min(maxOutwardElbowX, stageX + desiredStepX)
      : stageX + horizDir * Math.min(20, stageWidth * 0.07);

    // Compute the sphere's vertical boundary at `elbowX` so the elbow & badge sit cleanly OUTSIDE the sphere arc
    const dxFromCenter = elbowX - cx;
    const clearanceRadius = sphereRadius + (isCompactViewport ? 12 : 15);
    const minVerticalOffsetFromCenter =
      Math.abs(dxFromCenter) < clearanceRadius
        ? Math.sqrt(
            clearanceRadius * clearanceRadius - dxFromCenter * dxFromCenter
          )
        : 0;

    const desiredStepY = Math.max(
      isCompactViewport ? 28 : 38,
      stageHeight * 0.13
    );
    const rawElbowY =
      quadY < 0
        ? Math.min(stageY - desiredStepY, cy - minVerticalOffsetFromCenter)
        : Math.max(stageY + desiredStepY, cy + minVerticalOffsetFromCenter);

    const elbowY = Math.max(safeMinY, Math.min(safeMaxY, rawElbowY));
    const lineEndX = elbowX + horizDir * horizLen;
    const lineEndY = elbowY;

    // Start the frosted connection line cleanly at the outer perimeter of the frosted tap disc
    const tapRadius = isHolding ? 13 : 11;
    const segDx = elbowX - stageX;
    const segDy = elbowY - stageY;
    const segLen = Math.hypot(segDx, segDy) || 1;
    const lineStartX = stageX + (segDx / segLen) * tapRadius;
    const lineStartY = stageY + (segDy / segLen) * tapRadius;

    return (
      <div
        data-testid="sphere-hex-callout"
        className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible"
      >
        {/* Frosted glass tapped area indicator disc (blurs the sphere behind it, no border, no box-shadow) */}
        <div
          data-testid="sphere-tap-indicator"
          style={{
            left: `${stageX.toFixed(1)}px`,
            top: `${stageY.toFixed(1)}px`,
            width: `${tapRadius * 2}px`,
            height: `${tapRadius * 2}px`,
            transform: "translate(-50%, -50%)",
            background: frostedStyle.tapAreaBackground,
            backdropFilter: "blur(12px) saturate(150%)",
            WebkitBackdropFilter: "blur(12px) saturate(150%)",
            boxShadow: "none",
            border: "none",
          }}
          className="absolute rounded-full pointer-events-none"
        />

        {/* Borderless frosted glass connection line from tapped disc edge -> elbow -> callout pill */}
        <svg
          className="block overflow-visible w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="callout-frosted-line-gradient"
              gradientUnits="userSpaceOnUse"
              x1={lineStartX}
              y1={lineStartY}
              x2={lineEndX}
              y2={lineEndY}
            >
              <stop offset="0%" stopColor={frostedStyle.lineGradientStart} />
              <stop offset="100%" stopColor={frostedStyle.lineGradientEnd} />
            </linearGradient>
          </defs>
          <polyline
            data-testid="sphere-callout-line"
            points={`${lineStartX.toFixed(1)},${lineStartY.toFixed(1)} ${elbowX.toFixed(1)},${elbowY.toFixed(1)} ${lineEndX.toFixed(1)},${lineEndY.toFixed(1)}`}
            fill="none"
            stroke="url(#callout-frosted-line-gradient)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Apple-style Frosted Glass Callout Pill (no dot, no border, no box-shadow, muted tone fill, adaptive white/black text) */}
        <button
          type="button"
          data-testid="sphere-hex-badge"
          data-text-color={frostedStyle.textColor}
          aria-label={`Selected color ${hex}. Click or hold to use and copy hex code`}
          onPointerDown={(e) => {
            e.stopPropagation();
            onUseColor(hex);
          }}
          style={{
            left: `${lineEndX.toFixed(1)}px`,
            top: `${lineEndY.toFixed(1)}px`,
            transform: `translate(${horizDir < 0 ? "-100%" : "0%"}, -50%)`,
            background: frostedStyle.calloutBackground,
            color: frostedStyle.textColor,
            backdropFilter: "blur(22px) saturate(175%)",
            WebkitBackdropFilter: "blur(22px) saturate(175%)",
            boxShadow: "none",
            border: "none",
          }}
          className="pointer-events-auto absolute inline-flex items-center justify-center w-auto px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full border-0 outline-none shadow-none font-mono text-[11px] sm:text-xs font-semibold tracking-wider tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span data-testid="callout-hex-text" className="whitespace-nowrap">
            {isCopied ? `COPIED ${hex}` : hex}
          </span>
        </button>
      </div>
    );
  });

SurfaceCalloutOverlay.displayName = "SurfaceCalloutOverlay";
