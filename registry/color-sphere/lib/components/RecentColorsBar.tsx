import React from "react";
import { getMutedFrostedColorStyle } from "../colorMapping/colorMath";

export interface RecentColorsBarProps {
  recentColors: string[];
  opacity?: number;
  onSelectRecentColor: (hex: string) => void;
}

/**
 * Dedicated Recent Colors component displaying up to 5 user-used hex colors
 * as clickable frosted glass bubbles below the sphere (no box-shadow, no border, no hex text).
 * Never auto-generates colors; only renders colors that have been used by the user.
 */
export const RecentColorsBar: React.FC<RecentColorsBarProps> = React.memo(
  ({ recentColors, opacity = 1, onSelectRecentColor }) => {
    return (
      <div
        data-testid="recent-colors-bar"
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          opacity,
          transition: "opacity 240ms cubic-bezier(0.4, 0, 0.2, 1)",
        }}
        className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-30 flex items-center justify-center gap-3.5 sm:gap-4 h-10 pointer-events-auto"
      >
        {recentColors.map((colorHex, idx) => {
          const bubbleStyle = getMutedFrostedColorStyle(colorHex);
          return (
            <button
              key={`${colorHex}-${idx}`}
              type="button"
              data-testid={`recent-color-bubble-${idx}`}
              data-hex={colorHex}
              aria-label={`Select recent color ${colorHex}`}
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectRecentColor(colorHex);
              }}
              style={{
                background: bubbleStyle.bubbleBackground,
                backdropFilter: "blur(18px) saturate(160%)",
                WebkitBackdropFilter: "blur(18px) saturate(160%)",
                boxShadow: "none",
                border: "none",
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border-0 outline-none shadow-none cursor-pointer transition-transform duration-200 hover:scale-110 active:scale-95"
            />
          );
        })}
      </div>
    );
  }
);

RecentColorsBar.displayName = "RecentColorsBar";
