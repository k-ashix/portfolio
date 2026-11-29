"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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

    return () => ctx.revert();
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
