"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useTheme } from "@/app/context";
import "@/app/components/Hero/Hero.css";

// --- PUBLIC TYPES ---

export interface HeroProps {
  name?: string;
  subtitle?: string;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

export function Hero({
  name = "ASHISH KUMAR",
  subtitle = "Choose a Shade",
  className,
}: HeroProps) {
  const { theme, setTheme } = useTheme();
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

  const handleSelectShade = (shade: "dark" | "light") => {
    if (shade === theme) return;
    setTheme(shade);
  };

  return (
    <section
      ref={rootRef}
      aria-label="Hero"
      className={`hero-root relative isolate flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-5 py-10 sm:px-8 ${className ?? ""}`}
    >
      {/* Background-only texture layer */}
      <div
        className="hero-texture pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-[1120px] flex-col items-center gap-7 sm:gap-10">
        {/* 3-layer stack: solid text (z-10) -> primary portrait (z-20) -> stroke-only text (z-30) */}
        <div className="hero-stage relative isolate grid w-full place-items-end justify-items-center">
          <h1
            data-hero-name
            className="hero-name-solid col-start-1 row-start-1 z-10 m-0 select-none whitespace-nowrap text-center font-black uppercase leading-[0.78] tracking-[-0.03em]"
          >
            {name}
          </h1>

          <div
            data-hero-portrait
            className="hero-portrait-wrap hero-portrait-feather pointer-events-none relative col-start-1 row-start-1 z-20 flex aspect-[420/520] items-end justify-center"
          >
            <Image
              src="/ashix.png"
              alt={name}
              width={420}
              height={520}
              priority
              className="block h-auto max-h-[64dvh] w-full object-contain object-bottom"
            />
          </div>

          <span
            data-hero-name
            aria-hidden="true"
            className="hero-name-stroke pointer-events-none col-start-1 row-start-1 z-30 m-0 select-none whitespace-nowrap text-center font-black uppercase leading-[0.78] tracking-[-0.03em]"
          >
            {name}
          </span>
        </div>

        <div
          data-hero-controls
          className="relative z-20 flex flex-col items-center gap-3"
        >
          <p className="hero-prompt m-0 text-xs font-normal tracking-[0.04em] sm:text-sm">
            {subtitle}
          </p>

          <div
            className="flex flex-wrap items-center justify-center gap-4 sm:gap-6"
            role="group"
            aria-label="Choose a Shade"
          >
            <button
              type="button"
              onClick={() => handleSelectShade("dark")}
              aria-pressed={theme === "dark"}
              className={`hero-shade-btn min-h-[2.25rem] cursor-pointer rounded-full px-5 py-2 text-xs font-semibold tracking-[0.02em] sm:text-sm ${
                theme === "dark" ? "hero-shade-btn-active" : ""
              }`}
            >
              The Dark
            </button>

            <button
              type="button"
              onClick={() => handleSelectShade("light")}
              aria-pressed={theme === "light"}
              className={`hero-shade-btn min-h-[2.25rem] cursor-pointer rounded-full px-5 py-2 text-xs font-semibold tracking-[0.02em] sm:text-sm ${
                theme === "light" ? "hero-shade-btn-active" : ""
              }`}
            >
              The Light
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
