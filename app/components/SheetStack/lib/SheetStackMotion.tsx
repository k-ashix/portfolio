"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const NAVBAR_SUPPRESS_ATTR = "data-navbar-suppress";

export interface SheetStackMotionProps {
  children: ReactNode;
  /** Upward GPU drift in px applied to covered sheet content (`16`). */
  driftPx: number;
  /** Content opacity applied to a covered sheet (`0.25`). */
  dimOpacity: number;
  /** GSAP ScrollTrigger scrub setting (`true` for direct Lenis-synced scrub). */
  scrub: boolean | number;
  /** Hide Navbar while the viewport is inside this SheetStack. */
  suppressNavbar: boolean;
  style?: CSSProperties;
  className?: string;
}

export function SheetStackMotion({
  children,
  driftPx,
  dimOpacity,
  scrub,
  suppressNavbar,
  style,
  className,
}: SheetStackMotionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const setNavbarSuppressed = (active: boolean) => {
      const rootEl = document.documentElement;
      const current = new Set(
        (rootEl.getAttribute(NAVBAR_SUPPRESS_ATTR) ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s && s !== "true")
      );
      if (active) {
        current.add("stack");
      } else {
        current.delete("stack");
      }
      if (current.size > 0) {
        rootEl.setAttribute(NAVBAR_SUPPRESS_ATTR, Array.from(current).join(","));
      } else {
        rootEl.removeAttribute(NAVBAR_SUPPRESS_ATTR);
      }
    };

    const mm = gsap.matchMedia();

    if (suppressNavbar) {
      // Suppresses Navbar for the full vertical span of this SheetStack
      // (from when Sheet 0 hits the viewport top until the last sheet exits
      // into whatever section follows — e.g. Footer or a future section).
      // To adjust when Navbar returns (e.g. earlier before Footer), tweak
      // `start`/`end` below or set `suppressNavbar={false}` on <SheetStack>.
      const navTrigger = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom 20%",
        onEnter: () => setNavbarSuppressed(true),
        onLeave: () => setNavbarSuppressed(false),
        onEnterBack: () => setNavbarSuppressed(true),
        onLeaveBack: () => setNavbarSuppressed(false),
      });

      mm.add("all", () => {
        return () => {
          navTrigger.kill();
          setNavbarSuppressed(false);
        };
      });
    }

    mm.add(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
      () => {
        const slots = Array.from(
          root.querySelectorAll<HTMLElement>("[data-sheet-slot]")
        );
        if (slots.length < 2) return;

        const ctx = gsap.context(() => {
          for (let i = 0; i < slots.length - 1; i++) {
            const currentContent = slots[i].querySelector<HTMLElement>(
              "[data-sheet-content]"
            );
            const currentScrim = slots[i].querySelector<HTMLElement>(
              "[data-sheet-scrim]"
            );
            const nextSlot = slots[i + 1];
            if (!currentContent || !nextSlot) continue;

            gsap.fromTo(
              currentContent,
              {
                y: 0,
                opacity: 1,
              },
              {
                y: -driftPx,
                opacity: dimOpacity,
                ease: "none",
                force3D: true,
                scrollTrigger: {
                  trigger: nextSlot,
                  start: "top bottom",
                  end: "top top",
                  scrub,
                  invalidateOnRefresh: true,
                },
              }
            );

            if (currentScrim) {
              gsap.fromTo(
                currentScrim,
                { opacity: 0 },
                {
                  opacity: 1,
                  ease: "none",
                  scrollTrigger: {
                    trigger: nextSlot,
                    start: "top bottom",
                    end: "top top",
                    scrub,
                    invalidateOnRefresh: true,
                  },
                }
              );
            }
          }
        }, root);

        return () => {
          ctx.revert();
        };
      }
    );

    return () => {
      mm.revert();
      setNavbarSuppressed(false);
    };
  }, [driftPx, dimOpacity, scrub, suppressNavbar]);

  return (
    <div ref={containerRef} style={style} className={className}>
      {children}
    </div>
  );
}
