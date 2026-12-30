"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import type gsap from "gsap";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";
import { setNavbarSuppressToken } from "@/app/lib/navbar-suppress";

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
      setNavbarSuppressToken("stack", active);
    };

    let disposed = false;
    let mm: gsap.MatchMedia | null = null;

    const cancelProximity = onElementProximityOrIntent(
      root,
      "350px 0px",
      async () => {
        const [{ default: gsapLib }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (disposed) return;

        gsapLib.registerPlugin(ScrollTrigger);
        mm = gsapLib.matchMedia();

        if (suppressNavbar) {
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

            const ctx = gsapLib.context(() => {
              for (let i = 0; i < slots.length - 1; i++) {
                const currentContent = slots[i].querySelector<HTMLElement>(
                  "[data-sheet-content]"
                );
                const currentScrim =
                  slots[i].querySelector<HTMLElement>("[data-sheet-scrim]");
                const nextSlot = slots[i + 1];
                if (!currentContent || !nextSlot) continue;

                gsapLib.fromTo(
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
                  gsapLib.fromTo(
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
      },
      { mode: "proximity" }
    );

    return () => {
      disposed = true;
      cancelProximity();
      mm?.revert();
      setNavbarSuppressed(false);
    };
  }, [driftPx, dimOpacity, scrub, suppressNavbar]);

  return (
    <div ref={containerRef} style={style} className={className}>
      {children}
    </div>
  );
}
