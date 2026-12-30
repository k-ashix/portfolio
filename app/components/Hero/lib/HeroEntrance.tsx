"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useLoader } from "@/app/components/PageLoader";
import { S_CURVE_EASE } from "@/app/lib/motion";

interface HeroEntranceProps {
  children: ReactNode;
  className?: string;
}

const S_CURVE_CSS = `cubic-bezier(${S_CURVE_EASE.join(", ")})`;

export function HeroEntrance({ children, className }: HeroEntranceProps) {
  const { isRevealing } = useLoader();
  const scopeRef = useRef<HTMLElement | null>(null);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || !isRevealing || hasPlayedRef.current) return;
    hasPlayedRef.current = true;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const isPreview = document.documentElement.dataset.loader === "preview";
    const animations: Animation[] = [];

    const runWaapi = (
      el: HTMLElement | null,
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions
    ) => {
      if (!el || typeof el.animate !== "function") return;
      animations.push(el.animate(keyframes, options));
    };

    if (isPreview) {
      runWaapi(
        scope.querySelector<HTMLElement>("[data-hero-portrait]"),
        [{ transform: "scale(1.022)" }, { transform: "scale(1)" }],
        { duration: 1150, easing: S_CURVE_CSS, fill: "backwards" }
      );
    }

    // Move both the solid (z-10) and stroke (z-30) display layers in unison
    // so the foreground text outline never shears away from its solid fill.
    const nameLayers = scope.querySelectorAll<HTMLElement>("[data-hero-name]");
    nameLayers.forEach((layer) => {
      runWaapi(
        layer,
        [
          { transform: "translate3d(0, 6px, 0)" },
          { transform: "translate3d(0, 0, 0)" },
        ],
        { duration: 900, delay: 60, easing: S_CURVE_CSS, fill: "backwards" }
      );
    });

    runWaapi(
      scope.querySelector<HTMLElement>("[data-hero-controls]"),
      [
        { transform: "translate3d(0, 5px, 0)" },
        { transform: "translate3d(0, 0, 0)" },
      ],
      { duration: 800, delay: 160, easing: S_CURVE_CSS, fill: "backwards" }
    );

    return () => {
      for (const anim of animations) {
        anim.cancel();
      }
    };
  }, [isRevealing]);

  return (
    <section ref={scopeRef} aria-label="Introduction" className={className}>
      {children}
    </section>
  );
}
