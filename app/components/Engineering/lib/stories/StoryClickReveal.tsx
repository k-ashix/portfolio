"use client";

import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { useLiquidClickReveal } from "@/app/components/LiquidText";

export interface StoryClickRevealProps {
  children: ReactNode;
  className?: string;
}

/**
 * Keeps a featured editorial statement softly fused with `LiquidText`'s SVG
 * gooey filter until the reader clicks or activates it with Enter/Space.
 */
export function StoryClickReveal({
  children,
  className = "",
}: StoryClickRevealProps) {
  const [revealed, setRevealed] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isSharp = revealed || Boolean(prefersReducedMotion);

  useLiquidClickReveal(contentRef, isSharp);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={
        isSharp ? "Focused editorial quote" : "Focus and read editorial quote"
      }
      onClick={() => setRevealed(true)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setRevealed(true);
        }
      }}
      aria-pressed={isSharp}
      className={`block m-0 w-full touch-manipulation border-0 bg-transparent p-0 text-inherit transition-colors duration-200 ease-[var(--ease-calm)] motion-reduce:transition-none focus:outline-none focus:shadow-none focus-visible:bg-[var(--theme-surface)] focus-visible:outline-none focus-visible:shadow-none ${
        isSharp ? "cursor-default" : "cursor-pointer"
      } ${className}`.trim()}
    >
      <div ref={contentRef}>{children}</div>
    </div>
  );
}
