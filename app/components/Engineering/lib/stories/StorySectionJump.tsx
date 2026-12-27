"use client";

import type { ReactNode } from "react";

export interface StorySectionJumpProps {
  /** Target `CoverSheetSection.id` matched via `[data-cover-section]`. */
  sectionId: string;
  children: ReactNode;
  className?: string;
}

/**
 * In-sheet jump link that scrolls the active `CoverSheet` to a target
 * `[data-cover-section]` element while honoring `prefers-reduced-motion`.
 */
export function StorySectionJump({
  sectionId,
  children,
  className = "",
}: StorySectionJumpProps) {
  const handleClick = () => {
    const target = document.querySelector<HTMLElement>(
      `[data-cover-section="${sectionId}"]`
    );
    if (!target) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`story-accent inline cursor-pointer appearance-none rounded-none border-0 bg-transparent p-0 font-medium underline decoration-[1px] underline-offset-4 transition-[opacity,background-color] duration-200 hover:opacity-75 focus:outline-none focus:shadow-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:outline-none focus-visible:shadow-none ${className}`.trim()}
      style={{
        fontFamily: "inherit",
        fontSize: "inherit",
        lineHeight: "inherit",
      }}
    >
      {children}
    </button>
  );
}
