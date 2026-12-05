"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const HEADLINE_ACCENT = "#FF5400";
const HEADLINE_ACCENT_MUTED = "rgba(255, 84, 0, 0.45)";

interface InkTarget {
  el: HTMLElement;
  ink: string;
}

function resolveThemeColor(el: HTMLElement, token: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  probe.style.display = "none";
  el.appendChild(probe);
  const resolved = window.getComputedStyle(probe).color.trim();
  probe.remove();
  return resolved;
}

function resolveTargetInk(
  el: HTMLElement,
  fgInk: string,
  mutedInk: string,
  accentInk: string
): string {
  const inkKey = el.closest<HTMLElement>("[data-headline-ink]")?.dataset
    .headlineInk;
  if (inkKey === "accent") return accentInk;
  if (inkKey === "muted") return mutedInk;
  return fgInk;
}

function buildWaveTimeline(
  triggerEl: HTMLElement,
  targets: InkTarget[],
  start: string,
  end: string
) {
  const els = targets.map((t) => t.el);
  const stagger = 0.08;
  const heatDuration = 0.28;
  const settleDuration = 0.34;

  gsap.set(els, { color: HEADLINE_ACCENT_MUTED });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: triggerEl,
      start,
      end,
      scrub: true,
      invalidateOnRefresh: true,
    },
  });

  targets.forEach((target, idx) => {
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

      const fgInk = resolveThemeColor(root, "--theme-fg");
      const mutedInk = resolveThemeColor(root, "--theme-muted");
      const accentInk = resolveThemeColor(root, "--color-loader-accent");

      const copyBlock = root.querySelector<HTMLElement>(
        "[data-engineering-copy]"
      );
      const lines = Array.from(
        root.querySelectorAll<HTMLElement>("[data-engineering-headline-line]")
      );

      const introTargets: InkTarget[] = [];
      if (copyBlock && lines.length > 0) {
        for (const line of lines) {
          const split = new SplitText(line, {
            type: "chars,words",
            tag: "span",
            charsClass: "engineering-headline-char",
          });
          splits.push(split);
          for (const ch of split.chars as HTMLElement[]) {
            introTargets.push({
              el: ch,
              ink: resolveTargetInk(ch, fgInk, mutedInk, accentInk),
            });
          }
        }
      }

      const projectGroups: { trigger: HTMLElement; targets: InkTarget[] }[] =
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
        const targets: InkTarget[] = [];
        for (const el of revealEls) {
          const mode = el.dataset.engineeringProjectReveal;
          if (mode === "chars") {
            const split = new SplitText(el, {
              type: "chars,words",
              tag: "span",
              charsClass: "engineering-headline-char",
            });
            splits.push(split);
            for (const ch of split.chars as HTMLElement[]) {
              targets.push({
                el: ch,
                ink: resolveTargetInk(ch, fgInk, mutedInk, accentInk),
              });
            }
          } else {
            const split = new SplitText(el, {
              type: "words",
              tag: "span",
            });
            splits.push(split);
            for (const word of split.words as HTMLElement[]) {
              targets.push({
                el: word,
                ink: resolveTargetInk(word, fgInk, mutedInk, accentInk),
              });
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

    const themeObserver = new MutationObserver(() => {
      if (!disposed) buildReveals();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      disposed = true;
      themeObserver.disconnect();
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
