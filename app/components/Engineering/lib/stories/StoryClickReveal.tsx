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
    <button
      type="button"
      onClick={() => setRevealed(true)}
      aria-pressed={isSharp}
      aria-label={isSharp ? undefined : "Click to reveal closing statement"}
      className={`block m-0 w-full border-0 bg-transparent p-0 text-inherit ${
        isSharp ? "cursor-default" : "cursor-pointer"
      } ${className}`.trim()}
    >
      <div ref={contentRef}>{children}</div>
    </button>
  );
}
