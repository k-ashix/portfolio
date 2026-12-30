"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import type gsap from "gsap";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";
import type { SplitText as SplitTextType } from "gsap/SplitText";
import type { SwitchViewMode } from "@/app/components/SwitchView";
import type { SplitColorWaveOptions } from "@/app/lib/split-wave";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";

interface LoadedGsapModules {
  gsapLib: typeof gsap;
  ScrollTrigger: typeof ScrollTriggerType;
  SplitText: typeof SplitTextType;
  buildSplitColorWave: (options: SplitColorWaveOptions) => gsap.core.Timeline;
}

interface EngineeringMotionProps {
  children: ReactNode;
  id?: string;
  ariaLabelledBy?: string;
  viewMode: SwitchViewMode;
  className?: string;
}

export function EngineeringMotion({
  children,
  id,
  ariaLabelledBy,
  viewMode,
  className,
}: EngineeringMotionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const modulesRef = useRef<LoadedGsapModules | null>(null);
  const prevViewModeRef = useRef<SwitchViewMode>(viewMode);

  // Re-binds both intro and project reveals whenever viewMode swaps between
  // SheetStack and EngineeringLayoutGrid, since introContent moves in/out of
  // SheetStack and remounts. Modules are cached after first load so toggles
  // run synchronously in 2D with zero async flash or first-item jitter.
  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;
    let revealContexts: gsap.Context[] = [];
    let splits: SplitTextType[] = [];
    let projectObserver: IntersectionObserver | null = null;
    const pendingTimers = new Set<number>();
    let refreshRafId: number | null = null;

    const yieldMacrotask = () =>
      new Promise<void>((resolve) => {
        const timerId = window.setTimeout(() => {
          pendingTimers.delete(timerId);
          resolve();
        }, 0);
        pendingTimers.add(timerId);
      });

    const teardownReveals = () => {
      projectObserver?.disconnect();
      projectObserver = null;
      if (refreshRafId !== null) {
        window.cancelAnimationFrame(refreshRafId);
        refreshRafId = null;
      }
      for (const timerId of pendingTimers) {
        window.clearTimeout(timerId);
      }
      pendingTimers.clear();
      for (const ctx of revealContexts) {
        ctx.revert();
      }
      revealContexts = [];
      for (const s of splits) s.revert();
      splits = [];
    };

    const mountReveals = (mods: LoadedGsapModules) => {
      if (disposed) return;
      const { gsapLib, ScrollTrigger, SplitText, buildSplitColorWave } = mods;

      teardownReveals();

      const isGrid = viewMode === "grid";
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

      // Refresh ScrollTrigger only when toggling between grid and sheet (never
      // synchronously during initial scroll-proximity mount, which jitters scrolling).
      const didToggleMode = prevViewModeRef.current !== viewMode;
      prevViewModeRef.current = viewMode;
      if (didToggleMode) {
        refreshRafId = window.requestAnimationFrame(() => {
          refreshRafId = null;
          if (!disposed) {
            ScrollTrigger.refresh();
          }
        });
      }

      if (copyBlock && introTargets.length > 0) {
        const introCtx = gsapLib.context(() => {
          const introTrigger =
            copyBlock.closest<HTMLElement>("[data-sheet-slot]") ?? copyBlock;
          buildSplitColorWave({
            trigger: introTrigger,
            targets: introTargets,
            start: "top 65%",
            end: "top 10%",
            scrub: true,
            stagger: 0.08,
            heatDuration: 0.28,
            settleDuration: 0.34,
            invalidateOnRefresh: true,
          });
        }, copyBlock);
        revealContexts.push(introCtx);
      }

      const projectCopies = Array.from(
        root.querySelectorAll<HTMLElement>("[data-engineering-project-copy]")
      );
      if (projectCopies.length === 0) return;

      const mountedProjects = new Set<HTMLElement>();
      const queue: HTMLElement[] = [];
      let draining = false;

      const bindProjectCopy = (projectCopy: HTMLElement) => {
        if (disposed || mountedProjects.has(projectCopy)) return;
        mountedProjects.add(projectCopy);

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

        if (targets.length === 0) return;

        const projectTrigger =
          projectCopy.closest<HTMLElement>("[data-sheet-slot]") ?? projectCopy;
        const projectCtx = gsapLib.context(() => {
          buildSplitColorWave({
            trigger: projectTrigger,
            targets,
            start: isGrid ? "top 82%" : "top 65%",
            end: isGrid ? "top 28%" : "top 10%",
            scrub: true,
            stagger: 0.08,
            heatDuration: 0.28,
            settleDuration: 0.34,
            invalidateOnRefresh: true,
          });
        }, projectCopy);
        revealContexts.push(projectCtx);
      };

      const drainQueue = async () => {
        if (draining) return;
        draining = true;
        while (queue.length > 0 && !disposed) {
          const next = queue.shift()!;
          bindProjectCopy(next);
          if (queue.length > 0 && !disposed) {
            await yieldMacrotask();
          }
        }
        draining = false;
      };

      if (typeof IntersectionObserver === "undefined") {
        queue.push(...projectCopies);
        void drainQueue();
        return;
      }

      projectObserver = new IntersectionObserver(
        (entries) => {
          let enqueued = false;
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const target = entry.target as HTMLElement;
            projectObserver?.unobserve(target);
            if (!mountedProjects.has(target)) {
              queue.push(target);
              enqueued = true;
            }
          }
          if (enqueued) {
            void drainQueue();
          }
        },
        { rootMargin: "350px 0px" }
      );

      for (const projectCopy of projectCopies) {
        projectObserver.observe(projectCopy);
      }
    };

    if (modulesRef.current) {
      mountReveals(modulesRef.current);
      return () => {
        disposed = true;
        teardownReveals();
      };
    }

    const cancelProximity = onElementProximityOrIntent(
      root,
      "200px 0px",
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
        await document.fonts.ready;
        if (disposed) return;

        const mods: LoadedGsapModules = {
          gsapLib,
          ScrollTrigger,
          SplitText,
          buildSplitColorWave,
        };
        modulesRef.current = mods;
        mountReveals(mods);
      },
      { mode: "proximity" }
    );

    return () => {
      disposed = true;
      cancelProximity();
      teardownReveals();
    };
  }, [viewMode]);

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
