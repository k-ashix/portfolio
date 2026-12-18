"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { useLoader } from "@/app/components/PageLoader";
import { CALM_EASE } from "@/app/lib/motion";

interface HeroEntranceProps {
  children: ReactNode;
  className?: string;
}

export function HeroEntrance({ children, className }: HeroEntranceProps) {
  const { isRevealing } = useLoader();
  const reducedMotionPreference = useReducedMotion();
  const shouldReduceMotion = isRevealing && Boolean(reducedMotionPreference);
  const scopeRef = useRef<HTMLElement | null>(null);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || !isRevealing || hasPlayedRef.current) return;
    hasPlayedRef.current = true;

    if (shouldReduceMotion) return;

    const isPreview = document.documentElement.dataset.loader === "preview";
    let cancelled = false;

    void import("motion/react").then(({ animate }) => {
      if (cancelled || !scopeRef.current) return;
      if (isPreview) {
        const portrait = scope.querySelector<HTMLElement>("[data-hero-portrait]");
        if (portrait) {
          animate(portrait, { scale: [1.025, 1] }, { duration: 1.2, ease: CALM_EASE });
        }
      }
      const nameEl = scope.querySelector<HTMLElement>("[data-hero-name]");
      const controlsEl = scope.querySelector<HTMLElement>("[data-hero-controls]");
      if (nameEl) {
        animate(nameEl, { y: [6, 0] }, { duration: 0.95, delay: 0.08, ease: CALM_EASE });
      }
      if (controlsEl) {
        animate(controlsEl, { y: [6, 0] }, { duration: 0.85, delay: 0.2, ease: CALM_EASE });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isRevealing, shouldReduceMotion]);

  return (
    <section
      ref={scopeRef}
      aria-label="Introduction"
      className={className}
    >
      {children}
    </section>
  );
}
