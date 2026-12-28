"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { CALM_EASE } from "@/app/lib/motion";

const TAGLINES = [
  "Creating with code. Small details matter.",
  "Full stack Developer.",
  "Design Engineer.",
  "Open source contributor.",
] as const;

const HOLD_MS = 4000;
const TRANSITION_SECONDS = 0.35;

/**
 * Clock-driven rotating subtitle using GPU-only vertical slide + opacity fade.
 * Pauses on hover, focus, and hidden browser tabs; honors prefers-reduced-motion.
 */
export function ProfileTaglineRotator() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (paused || tabHidden) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % TAGLINES.length);
    }, HOLD_MS);
    return () => window.clearInterval(timer);
  }, [paused, tabHidden]);

  const currentLine = TAGLINES[index];
  const shiftY = isMobile ? 3 : 6;

  return (
    <div
      tabIndex={0}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative flex min-h-[2.7rem] items-center overflow-hidden outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] sm:block sm:h-[1.35rem] sm:min-h-0"
      aria-live="off"
    >
      <AnimatePresence mode="wait" initial={false}>
        <m.p
          key={currentLine}
          initial={
            prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: shiftY }
          }
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={
            prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -shiftY }
          }
          transition={{
            duration: prefersReducedMotion ? 0 : TRANSITION_SECONDS,
            ease: CALM_EASE,
          }}
          className="about-meta m-0 text-[0.78rem] leading-[1.35rem] whitespace-normal sm:whitespace-nowrap"
        >
          {currentLine}
        </m.p>
      </AnimatePresence>
    </div>
  );
}
