"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { useLoader } from "@/app/components/PageLoader";
import { S_CURVE_EASE } from "@/app/lib/motion";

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
    const animations: Array<{ cancel: () => void }> = [];

    void import("motion/react").then(({ animate }) => {
      if (cancelled || !scopeRef.current) return;

      if (isPreview) {
        const portrait = scope.querySelector<HTMLElement>(
          "[data-hero-portrait]"
        );
        if (portrait) {
          animations.push(
            animate(
              portrait,
              { transform: ["scale(1.022)", "scale(1)"] },
              { duration: 1.15, ease: S_CURVE_EASE }
            )
          );
        }
      }

      // Move both the solid (z-10) and stroke (z-30) display layers in unison
      // so the foreground text outline never shears away from its solid fill.
      const nameLayers =
        scope.querySelectorAll<HTMLElement>("[data-hero-name]");
      nameLayers.forEach((layer) => {
        animations.push(
          animate(
            layer,
            {
              transform: ["translate3d(0, 6px, 0)", "translate3d(0, 0, 0)"],
            },
            { duration: 0.9, delay: 0.06, ease: S_CURVE_EASE }
          )
        );
      });

      const controlsEl = scope.querySelector<HTMLElement>(
        "[data-hero-controls]"
      );
      if (controlsEl) {
        animations.push(
          animate(
            controlsEl,
            {
              transform: ["translate3d(0, 5px, 0)", "translate3d(0, 0, 0)"],
            },
            { duration: 0.8, delay: 0.16, ease: S_CURVE_EASE }
          )
        );
      }
    });

    return () => {
      cancelled = true;
      for (const anim of animations) {
        anim.cancel();
      }
    };
  }, [isRevealing, shouldReduceMotion]);

  return (
    <section ref={scopeRef} aria-label="Introduction" className={className}>
      {children}
    </section>
  );
}
