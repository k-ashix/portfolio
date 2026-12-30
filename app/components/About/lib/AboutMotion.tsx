"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import type gsap from "gsap";
import type { SplitText as SplitTextType } from "gsap/SplitText";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";

interface AboutMotionProps {
  children: ReactNode;
  id?: string;
  ariaLabelledBy?: string;
  className?: string;
}

export function AboutMotion({
  children,
  id,
  ariaLabelledBy,
  className,
}: AboutMotionProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;
    let headlineCtx: gsap.Context | null = null;
    let sectionCtx: gsap.Context | null = null;
    let splits: SplitTextType[] = [];

    const teardownHeadline = () => {
      headlineCtx?.revert();
      headlineCtx = null;
      for (const s of splits) s.revert();
      splits = [];
    };

    const cancelProximity = onElementProximityOrIntent(
      root,
      "350px 0px -8px 0px",
      async () => {
        const [
          { default: gsapLib },
          { ScrollTrigger },
          { SplitText },
          { buildSplitColorWave },
        ] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
          import("gsap/SplitText"),
          import("@/app/lib/split-wave"),
        ]);
        if (disposed) return;

        gsapLib.registerPlugin(ScrollTrigger, SplitText);

        sectionCtx = gsapLib.context(() => {
          const stage = root.querySelector("[data-about-stage]");
          const media = root.querySelector("[data-about-media]");
          const since = root.querySelector("[data-about-since]");
          const contributions = root.querySelector(
            "[data-about-contributions]"
          );

          if (stage && media) {
            gsapLib.fromTo(
              media,
              { scale: 0.97, opacity: 0.75 },
              {
                scale: 1,
                opacity: 1,
                ease: "none",
                force3D: true,
                scrollTrigger: {
                  trigger: stage,
                  start: "top 95%",
                  end: "top 45%",
                  scrub: 0.08,
                },
              }
            );
          }

          if (stage && since) {
            gsapLib.fromTo(
              since,
              { y: 12 },
              {
                y: 0,
                ease: "none",
                force3D: true,
                scrollTrigger: {
                  trigger: stage,
                  start: "top 85%",
                  end: "top 42%",
                  scrub: 0.08,
                },
              }
            );
          }

          if (contributions) {
            gsapLib.fromTo(
              contributions,
              { y: 16 },
              {
                y: 0,
                ease: "none",
                force3D: true,
                scrollTrigger: {
                  trigger: contributions,
                  start: "top 95%",
                  end: "top 62%",
                  scrub: 0.08,
                },
              }
            );
          }
        }, root);

        await document.fonts.ready;
        if (disposed) return;

        teardownHeadline();
        const copyBlock = root.querySelector<HTMLElement>("[data-about-copy]");
        const lines = Array.from(
          root.querySelectorAll<HTMLElement>("[data-about-headline-line]")
        );
        if (!copyBlock || !lines.length) return;

        const wordEls: HTMLElement[] = [];
        for (const line of lines) {
          const split = new SplitText(line, {
            type: "words",
            wordsClass: "reveal-color-unit",
            aria: "none",
          });
          splits.push(split);
          for (const word of split.words as HTMLElement[]) {
            wordEls.push(word);
          }
        }

        if (!wordEls.length) {
          teardownHeadline();
          return;
        }

        // Slow, cinematic sequential wave across Line 1 -> Line 2 -> Line 3.
        headlineCtx = gsapLib.context(() => {
          buildSplitColorWave({
            trigger: copyBlock,
            targets: wordEls,
            start: "top 95%",
            end: "bottom 20%",
            scrub: 0.14,
            stagger: 0.28,
            heatDuration: 0.42,
            settleDuration: 0.48,
          });
        }, copyBlock);
      },
      { mode: "proximity" }
    );

    return () => {
      disposed = true;
      cancelProximity();
      teardownHeadline();
      sectionCtx?.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={className}
    >
      {children}
    </section>
  );
}
