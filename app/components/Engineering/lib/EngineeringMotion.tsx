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

interface EngineeringMotionProps {
  children: ReactNode;
  id?: string;
  ariaLabelledBy?: string;
  className?: string;
}

export function EngineeringMotion({
  children,
  id,
  ariaLabelledBy,
  className,
}: EngineeringMotionProps) {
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

      const copyBlock = root.querySelector<HTMLElement>("[data-engineering-copy]");
      const lines = Array.from(
        root.querySelectorAll<HTMLElement>("[data-engineering-headline-line]")
      );
      if (!copyBlock || !lines.length) return;

      const fgInk = resolveThemeColor(copyBlock, "--theme-fg");
      const mutedInk = resolveThemeColor(copyBlock, "--theme-muted");
      const accentInk = resolveThemeColor(copyBlock, "--color-loader-accent");

      const charTargets: { el: HTMLElement; ink: string }[] = [];
      for (const line of lines) {
        const split = new SplitText(line, {
          type: "chars,words",
          tag: "span",
          charsClass: "engineering-headline-char",
        });
        splits.push(split);
        for (const ch of split.chars as HTMLElement[]) {
          const inkKey =
            ch.closest<HTMLElement>("[data-headline-ink]")?.dataset.headlineInk;
          const ink =
            inkKey === "accent"
              ? accentInk
              : inkKey === "muted"
                ? mutedInk
                : fgInk;
          charTargets.push({ el: ch, ink });
        }
      }

      if (!charTargets.length) {
        teardownHeadline();
        return;
      }

      const charEls = charTargets.map((c) => c.el);
      // Sequential character wave across Line 1 ("Ideas are a start.") -> Line 2 ("This is the work.").
      const stagger = 0.08;
      const heatDuration = 0.28;
      const settleDuration = 0.34;

      headlineCtx = gsap.context(() => {
        gsap.set(charEls, {
          color: HEADLINE_ACCENT_MUTED,
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: copyBlock,
            start: "top 95%",
            end: "bottom 28%",
            scrub: 0.14,
          },
        });

        charTargets.forEach((target, idx) => {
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

    return () => {
      disposed = true;
      themeObserver.disconnect();
      teardownHeadline();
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
