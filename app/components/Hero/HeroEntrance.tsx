"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import gsap from "gsap";

interface HeroEntranceProps {
  children: ReactNode;
  className?: string;
}

export function HeroEntrance({ children, className }: HeroEntranceProps) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-portrait]", {
        y: 28,
        opacity: 0,
        duration: 0.85,
      })
        .from(
          "[data-hero-name]",
          {
            y: 18,
            opacity: 0,
            duration: 0.7,
          },
          "-=0.55",
        )
        .from(
          "[data-hero-controls]",
          {
            y: 14,
            opacity: 0,
            duration: 0.55,
          },
          "-=0.4",
        );
    }, root);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section ref={rootRef} className={className}>
      {children}
    </section>
  );
}
