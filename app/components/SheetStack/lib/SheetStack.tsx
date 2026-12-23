import type { CSSProperties, ReactNode } from "react";
import { SheetStackMotion } from "./SheetStackMotion";
import "./SheetStack.css";

// --- PUBLIC TYPES ---

export interface SheetItem {
  /** Stable unique identifier used as React key. */
  id: string;
  /** Content rendered inside the full-viewport sheet surface. */
  content: ReactNode;
}

export interface SheetStackProps {
  /** Ordered list of sheets; each subsequent sheet stacks over the previous one. */
  sheets: readonly SheetItem[];
  /** Vertical peek offset in px per stacked layer on desktop. Defaults to `14`. */
  peekPx?: number;
  /** Maximum number of stepped top offsets before capping. Defaults to `5`. */
  maxPeekSteps?: number;
  /** Upward GPU drift in px applied to covered sheet content (`16`). Defaults to `16`. */
  driftPx?: number;
  /** Content opacity for covered sheets (`0.25`). Defaults to `0.25`. */
  dimOpacity?: number;
  /** ScrollTrigger scrub setting (`true` for direct Lenis-synced scrub). */
  scrub?: boolean | number;
  /** Hide the site Navbar while the viewport is inside this SheetStack. Defaults to `true`. */
  suppressNavbar?: boolean;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

/**
 * Reusable scroll-driven stacking container. Pins each `SheetItem` in normal
 * document flow on desktop (`>= 1024px`) so subsequent sheets stack over prior
 * ones with stepped top-edge peeks and scrubbed depth dimming, while falling
 * back to clean vertical flow on mobile and under `prefers-reduced-motion`.
 */
export function SheetStack({
  sheets,
  peekPx = 14,
  maxPeekSteps = 5,
  driftPx = 16,
  dimOpacity = 0.25,
  scrub = true,
  suppressNavbar = true,
  className,
}: SheetStackProps) {
  if (sheets.length === 0) return null;

  const stackStyle = {
    "--sheet-peek": `${peekPx}px`,
  } as CSSProperties;

  return (
    <SheetStackMotion
      driftPx={driftPx}
      dimOpacity={dimOpacity}
      scrub={scrub}
      suppressNavbar={suppressNavbar}
      style={stackStyle}
      className={`sheet-stack ${className ?? ""}`}
    >
      {sheets.map((sheet, index) => {
        const slotStyle = {
          "--sheet-index": index,
          "--sheet-capped-index": Math.min(index, maxPeekSteps),
        } as CSSProperties;

        return (
          <div
            key={sheet.id}
            id={sheet.id}
            data-sheet-slot=""
            data-sheet-index={index}
            className="sheet-stack-slot"
            style={slotStyle}
          >
            <div data-sheet-surface="" className="sheet-stack-surface">
              <div data-sheet-content="" className="sheet-stack-content">
                {sheet.content}
              </div>
              <div
                data-sheet-scrim=""
                aria-hidden="true"
                className="sheet-stack-scrim"
              />
            </div>
          </div>
        );
      })}
    </SheetStackMotion>
  );
}
