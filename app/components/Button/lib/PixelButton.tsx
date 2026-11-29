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

function ArrowGlyph() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.5 6H9.5M9.5 6L6.5 3M9.5 6L6.5 9"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="square"
      />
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
 * fill (`580ms steps(19)`), vertical dual-text roll, dashed divider, and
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
