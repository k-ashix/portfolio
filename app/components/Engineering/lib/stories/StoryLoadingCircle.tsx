"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Tooltip } from "@/app/components/Tooltip";

const SPINNER_LABEL = "It was the same frustration at that point";

/**
 * Modern inline theme-aware spinner for Chapter 1 storytelling.
 *
 * Delegates desktop hover/focus, viewport edge-clamping, and touch
 * tap-to-toggle + outside-tap/Escape dismissal to `Tooltip`, while pausing
 * its Motion loop whenever scrolled out of view.
 */
export function StoryLoadingCircle() {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(triggerRef, { amount: 0 });
  const shouldAnimate = isInView && !prefersReducedMotion;

  return (
    <span className="ml-1 inline-flex align-[-0.24em]">
      <Tooltip label={SPINNER_LABEL} touchToggle>
        <button
          ref={triggerRef}
          type="button"
          aria-label={SPINNER_LABEL}
          className="story-fg inline-flex min-h-6 min-w-6 cursor-default items-center justify-center rounded-[4px] border-0 bg-transparent p-1 opacity-80 select-none focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)]"
        >
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="block h-[0.92em] w-[0.92em]"
            animate={shouldAnimate ? { rotate: 360 } : undefined}
            transition={
              shouldAnimate
                ? { repeat: Infinity, duration: 1.4, ease: "linear" }
                : undefined
            }
          >
            <circle
              cx="10"
              cy="10"
              r="7"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="2"
            />
            <motion.circle
              cx="10"
              cy="10"
              r="7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              initial={{ pathLength: 0.28 }}
              animate={
                shouldAnimate
                  ? { pathLength: [0.2, 0.72, 0.2] }
                  : { pathLength: 0.35 }
              }
              transition={
                shouldAnimate
                  ? { repeat: Infinity, duration: 1.4, ease: "easeInOut" }
                  : undefined
              }
            />
          </motion.svg>
        </button>
      </Tooltip>
    </span>
  );
}
