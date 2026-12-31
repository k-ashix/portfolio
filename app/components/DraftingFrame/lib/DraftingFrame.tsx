import type { ReactNode } from "react";
import { ShadeToggleButton } from "@/app/components/CoverSheet";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import "./DraftingFrame.css";

// --- PUBLIC TYPES ---

export interface DraftingFrameProps {
  children: ReactNode;
  ariaLabel?: string;
  className?: string;
}

export interface DraftingRailProps {
  children?: ReactNode;
  className?: string;
}

export interface DraftingBandProps {
  children: ReactNode;
  id?: string;
  ariaLabelledBy?: string;
  className?: string;
}

export interface DraftingHeadingBandProps {
  children: ReactNode;
  className?: string;
}

export interface DraftingHatchBandProps {
  className?: string;
}

// --- PUBLIC TYPES (END) ---

/**
 * Shared route-aligned Shade toggle matching the drafting-rail Navbar geometry.
 */
export function DraftingShadeToggle() {
  return (
    <div className="drafting-shade-toggle">
      <ShadeToggleButton className="drafting-shade-btn" />
    </div>
  );
}

/**
 * Shared editorial blueprint frame used across route sheets (`/about`, `/component`).
 * Renders the light-mode-only `PaperTexture` overlay behind `z-10` drafting bands.
 */
export function DraftingFrame({
  children,
  ariaLabel,
  className,
}: DraftingFrameProps) {
  return (
    <main
      aria-label={ariaLabel}
      className={`drafting-frame relative isolate flex flex-1 flex-col ${className ?? ""}`}
    >
      <PaperTexture />
      {children}
    </main>
  );
}

/**
 * Centered vertical rail aligned to `--drafting-rail-max` with left/right hairlines.
 */
export function DraftingRail({ children, className }: DraftingRailProps) {
  return <div className={`drafting-rail ${className ?? ""}`}>{children}</div>;
}

/**
 * Full-bleed horizontal-ruled section band layered above `PaperTexture`.
 */
export function DraftingBand({
  children,
  id,
  ariaLabelledBy,
  className,
}: DraftingBandProps) {
  return (
    <section
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={`drafting-band relative z-10 ${className ?? ""}`}
    >
      {children}
    </section>
  );
}

/**
 * Full-bleed heading divider band inside a `DraftingBand`.
 */
export function DraftingHeadingBand({
  children,
  className,
}: DraftingHeadingBandProps) {
  return (
    <div className={`drafting-heading-band w-full ${className ?? ""}`}>
      {children}
    </div>
  );
}

/**
 * Diagonal hatched separator band with a continuous inner vertical rail.
 */
export function DraftingHatchBand({ className }: DraftingHatchBandProps) {
  return (
    <div
      className={`drafting-hatch-band relative z-10 ${className ?? ""}`}
      aria-hidden="true"
    >
      <div className="drafting-rail h-full" />
    </div>
  );
}
