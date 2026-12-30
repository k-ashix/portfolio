"use client";

import { useEffect, useState } from "react";

const TAGLINES = [
  "Creating with code. Small details matter.",
  "Full stack Developer.",
  "Design Engineer.",
  "Open source contributor.",
] as const;

const HOLD_MS = 4000;

/**
 * Clock-driven rotating subtitle using CSS vertical slide + opacity fade.
 * Pauses on hover, focus, and hidden browser tabs; honors prefers-reduced-motion.
 */
export function ProfileTaglineRotator() {
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (paused || tabHidden) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setTick((current) => current + 1);
      }
    }, HOLD_MS);
    return () => window.clearInterval(timer);
  }, [paused, tabHidden]);

  const currentLine = TAGLINES[tick % TAGLINES.length];

  return (
    <div
      tabIndex={0}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative flex h-[2.7rem] items-center overflow-hidden outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] sm:block sm:h-[1.35rem]"
      aria-live="off"
    >
      <p
        key={tick}
        className={`about-meta m-0 text-[0.78rem] leading-[1.35rem] whitespace-normal sm:whitespace-nowrap ${
          tick > 0 ? "about-tagline-enter" : ""
        }`}
      >
        {currentLine}
      </p>
    </div>
  );
}
