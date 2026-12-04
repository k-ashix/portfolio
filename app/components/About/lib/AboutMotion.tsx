"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const HEADLINE_ACCENT = "#FF5400";
const HEADLINE_ACCENT_MUTED = "rgba(255, 84, 0, 0.45)";

function resolveThemeColor(el: HTMLElement, token: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  probe.style.display = "none";
  el.appendChild(probe);
  const resolved = window.getComputedStyle(probe).color.trim();
  probe.remove();
  return resolved;
}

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

      const fgInk = resolveThemeColor(copyBlock, "--theme-fg");
      const mutedInk = resolveThemeColor(copyBlock, "--theme-muted");
      const accentInk = resolveThemeColor(copyBlock, "--color-loader-accent");

      const wordTargets: { el: HTMLElement; ink: string }[] = [];
      for (const line of lines) {
        const split = new SplitText(line, { type: "words" });
        splits.push(split);
        for (const word of split.words as HTMLElement[]) {
          const inkKey =
            word.closest<HTMLElement>("[data-headline-ink]")?.dataset
              .headlineInk;
          const ink =
            inkKey === "accent"
              ? accentInk
              : inkKey === "muted"
                ? mutedInk
                : fgInk;
          wordTargets.push({ el: word, ink });
        }
      }

      if (!wordTargets.length) {
        teardownHeadline();
        return;
      }

      const wordEls = wordTargets.map((w) => w.el);
      // Slow, cinematic sequential wave across Line 1 -> Line 2 -> Line 3.
      const stagger = 0.28;
      const heatDuration = 0.42;
      const settleDuration = 0.48;

      headlineCtx = gsap.context(() => {
        gsap.set(wordEls, {
          color: HEADLINE_ACCENT_MUTED,
          force3D: true,
          willChange: "color",
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: copyBlock,
            start: "top 95%",
            end: "bottom 20%",
            scrub: 0.14,
          },
        });

        wordTargets.forEach((target, idx) => {
          const startAt = idx * stagger;
          tl.to(
            target.el,
            {
              color: HEADLINE_ACCENT,
              duration: heatDuration,
              ease: "sine.out",
            },
            startAt
          ).to(
            target.el,
            {
              color: target.ink,
              duration: settleDuration,
              ease: "sine.inOut",
            },
            startAt + heatDuration
          );
        });
      }, copyBlock);
    };

    document.fonts.ready.then(buildHeadlineReveal);

    const themeObserver = new MutationObserver(() => {
      if (!disposed) buildHeadlineReveal();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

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
      themeObserver.disconnect();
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
