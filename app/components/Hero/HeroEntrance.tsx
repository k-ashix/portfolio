"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useLoader } from "@/app/components/PageLoader";
import { CALM_EASE } from "@/app/lib/motion";

// --- ANIMATION TARGET ATTRIBUTES ---
// HeroEntrance owns these selectors. Hero.tsx spreads the corresponding
// object onto the elements it wants animated. If either side drifts,
// TypeScript catches it at the spread site.

export const heroTargets = {
  portrait: { "data-hero-portrait": "" } as const,
  name: { "data-hero-name": "" } as const,
  controls: { "data-hero-controls": "" } as const,
};

// --- ANIMATION TARGET ATTRIBUTES (END) ---

interface HeroEntranceProps {
  children: ReactNode;
  className?: string;
}

export function HeroEntrance({ children, className }: HeroEntranceProps) {
  const { isRevealing } = useLoader();
  const reducedMotionPreference = useReducedMotion();
  const shouldReduceMotion = isRevealing && Boolean(reducedMotionPreference);
  const [scope, animate] = useAnimate<HTMLElement>();
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (!isRevealing || hasPlayedRef.current) return;
    hasPlayedRef.current = true;

    if (shouldReduceMotion) return;

    animate(
      "[data-hero-portrait]",
      { scale: [1.025, 1], opacity: [0.6, 1] },
      { duration: 1.45, ease: CALM_EASE },
    );
    animate(
      "[data-hero-name]",
      { y: [6, 0], opacity: [0, 1] },
      { duration: 1.1, delay: 0.18, ease: CALM_EASE },
    );
    animate(
      "[data-hero-controls]",
      { y: [6, 0], opacity: [0, 1] },
      { duration: 0.9, delay: 0.42, ease: CALM_EASE },
    );
  }, [animate, isRevealing, shouldReduceMotion]);

  return (
    <motion.section
      ref={scope}
      className={className}
      initial={{ clipPath: "inset(50% 0% 50% 0%)" }}
      animate={
        isRevealing
          ? { clipPath: "inset(0% 0% 0% 0%)" }
          : { clipPath: "inset(50% 0% 50% 0%)" }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0.3, ease: "easeOut" }
          : { duration: 1.35, ease: CALM_EASE }
      }
    >
      {children}
    </motion.section>
  );
}
