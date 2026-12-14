"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePixelFill } from "./usePixelFill";
import "./PixelButton.css";

// --- PUBLIC TYPES ---

export interface PixelButtonProps {
  label: string;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  className?: string;
  ariaLabel?: string;
}

// --- PUBLIC TYPES (END) ---

/**
 * Keep 12x12 1:1 with `.pixel-btn-arrow-viewport` / `.pixel-btn-arrow-face`
 * in `PixelButton.css` and use round caps/joins + geometricPrecision so
 * diagonal arrow strokes stay crisp during GPU-composited hover slides.
 */
function ArrowGlyph() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M2 6h7.5" />
      <path d="m6.5 3 3 3-3 3" />
    </svg>
  );
}

function PixelButtonContent({ label }: { label: string }): ReactNode {
  return (
    <>
      <span className="pixel-btn-label-cell">
        <span className="pixel-btn-flip">
          <span className="pixel-btn-track">
            <span className="pixel-btn-face">{label}</span>
            <span className="pixel-btn-face" aria-hidden="true">
              {label}
            </span>
          </span>
        </span>
      </span>

      <span className="pixel-btn-divider" aria-hidden="true" />

      <span className="pixel-btn-arrow-cell" aria-hidden="true">
        <span className="pixel-btn-arrow-viewport">
          <span className="pixel-btn-arrow-track">
            <span className="pixel-btn-arrow-face">
              <ArrowGlyph />
            </span>
            <span className="pixel-btn-arrow-face">
              <ArrowGlyph />
            </span>
          </span>
        </span>
      </span>
    </>
  );
}

/**
 * Reusable Shade-aware CTA button featuring a 24x6 dithered pixel-mask
 * fill (`steps(19)`), vertical dual-text roll, dashed divider, and
 * sliding dual-arrow indicator.
 */
export function PixelButton({
  label,
  href,
  onClick,
  type = "button",
  className = "",
  ariaLabel,
}: PixelButtonProps) {
  const { setHostRef, bgRef } = usePixelFill();
  const classes = `pixel-fill-host pixel-btn ${className}`.trim();
  const bg = <span ref={bgRef} className="pixel-fill-bg" aria-hidden="true" />;

  if (href) {
    return (
      <Link
        ref={setHostRef}
        href={href}
        onClick={onClick}
        aria-label={ariaLabel ?? label}
        className={classes}
      >
        {bg}
        <PixelButtonContent label={label} />
      </Link>
    );
  }

  return (
    <button
      ref={setHostRef}
      type={type}
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      className={classes}
    >
      {bg}
      <PixelButtonContent label={label} />
    </button>
  );
}
