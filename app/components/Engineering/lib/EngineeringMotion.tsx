"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { buildSplitColorWave } from "@/app/lib/split-wave";

gsap.registerPlugin(ScrollTrigger, SplitText);

function buildWaveTimeline(
  triggerEl: HTMLElement,
  targets: HTMLElement[],
  start: string,
  end: string
) {
  buildSplitColorWave({
    trigger: triggerEl,
    targets,
    start,
    end,
    scrub: true,
    stagger: 0.08,
    heatDuration: 0.28,
    settleDuration: 0.34,
    invalidateOnRefresh: true,
  });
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

    const teardownReveals = () => {
      headlineCtx?.revert();
      headlineCtx = null;
      for (const s of splits) s.revert();
      splits = [];
    };

    const buildReveals = () => {
      if (disposed) return;
      teardownReveals();

      const copyBlock = root.querySelector<HTMLElement>(
        "[data-engineering-copy]"
      );
      const lines = Array.from(
        root.querySelectorAll<HTMLElement>("[data-engineering-headline-line]")
      );

      const introTargets: HTMLElement[] = [];
      if (copyBlock && lines.length > 0) {
        for (const line of lines) {
          const split = new SplitText(line, {
            type: "chars,words",
            tag: "span",
            charsClass: "engineering-headline-char reveal-color-unit",
            aria: "none",
          });
          splits.push(split);
          for (const ch of split.chars as HTMLElement[]) {
            introTargets.push(ch);
          }
        }
      }

      const projectGroups: { trigger: HTMLElement; targets: HTMLElement[] }[] =
        [];
      const projectCopies = Array.from(
        root.querySelectorAll<HTMLElement>("[data-engineering-project-copy]")
      );
      for (const projectCopy of projectCopies) {
        const revealEls = Array.from(
          projectCopy.querySelectorAll<HTMLElement>(
            "[data-engineering-project-reveal]"
          )
        );
        const targets: HTMLElement[] = [];
        for (const el of revealEls) {
          const mode = el.dataset.engineeringProjectReveal;
          const ariaMode = el.tagName === "H3" ? "auto" : "none";
          if (mode === "chars") {
            const split = new SplitText(el, {
              type: "chars,words",
              tag: "span",
              charsClass: "engineering-headline-char reveal-color-unit",
              aria: ariaMode,
            });
            splits.push(split);
            for (const ch of split.chars as HTMLElement[]) {
              targets.push(ch);
            }
          } else {
            const split = new SplitText(el, {
              type: "words",
              tag: "span",
              wordsClass: "reveal-color-unit",
              aria: ariaMode,
            });
            splits.push(split);
            for (const word of split.words as HTMLElement[]) {
              targets.push(word);
            }
          }
        }
        if (targets.length > 0) {
          projectGroups.push({ trigger: projectCopy, targets });
        }
      }

      if (introTargets.length === 0 && projectGroups.length === 0) {
        teardownReveals();
        return;
      }

      headlineCtx = gsap.context(() => {
        if (copyBlock && introTargets.length > 0) {
          const introTrigger =
            copyBlock.closest<HTMLElement>("[data-sheet-slot]") ?? copyBlock;
          buildWaveTimeline(introTrigger, introTargets, "top 65%", "top 10%");
        }
        for (const group of projectGroups) {
          const projectTrigger =
            group.trigger.closest<HTMLElement>("[data-sheet-slot]") ??
            group.trigger;
          buildWaveTimeline(
            projectTrigger,
            group.targets,
            "top 65%",
            "top 10%"
          );
        }
      }, root);
    };

    document.fonts.ready.then(buildReveals);

    return () => {
      disposed = true;
      teardownReveals();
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
