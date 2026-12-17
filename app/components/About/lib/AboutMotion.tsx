"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { buildSplitColorWave } from "@/app/lib/split-wave";

gsap.registerPlugin(ScrollTrigger, SplitText);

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
    let splits: SplitText[] = [];

    const teardownHeadline = () => {
      headlineCtx?.revert();
      headlineCtx = null;
      for (const s of splits) s.revert();
      splits = [];
    };

    const buildHeadlineReveal = () => {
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
      headlineCtx = gsap.context(() => {
        buildSplitColorWave({
          trigger: copyBlock,
          targets: wordEls,
          start: "top 95%",
          end: "bottom 20%",
          scrub: 0.14,
          stagger: 0.28,
          heatDuration: 0.42,
          settleDuration: 0.48,
          force3D: true,
        });
      }, copyBlock);
    };

    document.fonts.ready.then(buildHeadlineReveal);

    const ctx = gsap.context(() => {
      const stage = root.querySelector("[data-about-stage]");
      const media = root.querySelector("[data-about-media]");
      const since = root.querySelector("[data-about-since]");
      const contributions = root.querySelector("[data-about-contributions]");

      if (stage && media) {
        gsap.fromTo(
          media,
          { scale: 0.97, opacity: 0.35 },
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
        gsap.fromTo(
          since,
          { y: 12, opacity: 0.35 },
          {
            y: 0,
            opacity: 1,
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
        gsap.fromTo(
          contributions,
          { y: 16, opacity: 0.35 },
          {
            y: 0,
            opacity: 1,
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

    return () => {
      disposed = true;
      teardownHeadline();
      ctx.revert();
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
