"use client";

import type { ComponentProps } from "react";
import { useCallback, useEffect, useRef } from "react";

// --- SIGNATURE STROKES ---

// Continuous cursive hairline ("Ashix"): tall leaning A flowing into connected s-h-i-x.
const BODY_HAIRLINE =
  "M 22 61 " +
  "C 31 40, 42 15, 53 9 " +
  "C 57 7, 60 11, 62 20 " +
  "C 66 34, 69 49, 73 56 " +
  "C 77 48, 86 38, 95 36 " +
  "C 101 35, 99 42, 92 46 " +
  "C 86 50, 88 57, 98 54 " +
  "C 109 51, 118 31, 123 18 " +
  "C 125 13, 122 18, 120 27 " +
  "C 116 40, 115 51, 119 52 " +
  "C 123 53, 129 39, 135 39 " +
  "C 139 39, 138 49, 142 50 " +
  "C 147 51, 152 39, 156 37 " +
  "C 158 44, 159 50, 163 49 " +
  "C 168 47, 174 37, 179 30 " +
  "C 180 39, 182 48, 185 49 " +
  "C 189 50, 194 38, 200 26";

// Subtle weighted downstroke pass layered beneath the hairline for dip-pen taper feel.
const BODY_WEIGHT =
  "M 56 10 C 61 20, 66 42, 72 55 " +
  "M 122 19 C 118 31, 115 44, 118 51 " +
  "M 179 31 C 180 39, 182 46, 185 48";

// Confident flatter left-to-right crossbar slicing across the entire signature.
const FLOURISH_STROKE =
  "M 8 39 C 56 34, 116 28, 172 24 C 186 23, 197 22, 208 22";

const BODY_DRAW_DURATION_MS = 800;
const FLOURISH_DELAY_MS = 60;
const FLOURISH_DRAW_DURATION_MS = 240;
const INK_FADE_DURATION_MS = 220;
const CALM_EASE_CSS = "cubic-bezier(0.22, 1, 0.36, 1)";
const IN_VIEW_MARGIN = "0px 0px -64px 0px";

// --- SIGNATURE STROKES (END) ---

/**
 * Static, non-interactive "Ashix" signature SVG for use inside links (such as
 * the compact /about Navbar mark) without button nesting or draw-in delay.
 */
export function AshixSignatureMark({ className = "" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={`block h-auto w-full ${className}`.trim()}
      fill="none"
      viewBox="0 0 216 68"
      overflow="visible"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={BODY_WEIGHT} strokeWidth="2.9" />
      <path d={BODY_HAIRLINE} strokeWidth="1.55" />
      <path d={FLOURISH_STROKE} strokeWidth="1.45" />
    </svg>
  );
}

/**
 * Hand-drawn cursive "Ashix" signature with layered dip-pen stroke weight
 * and a tight 1.1s two-beat ink reveal (letterform body, then crossbar flourish).
 * Click to replay. Under reduced motion it settles immediately with a fade.
 */
export function AshixSignature({
  className = "",
  ...props
}: Omit<ComponentProps<"button">, "children">) {
  const ref = useRef<HTMLButtonElement>(null);
  const bodyWeightRef = useRef<SVGPathElement>(null);
  const bodyHairlineRef = useRef<SVGPathElement>(null);
  const flourishRef = useRef<SVGPathElement>(null);
  const animationsRef = useRef<Animation[]>([]);
  const hasSignedRef = useRef(false);

  const cancelAnimations = useCallback(() => {
    for (const anim of animationsRef.current) {
      anim.cancel();
    }
    animationsRef.current = [];
  }, []);

  const sign = useCallback(() => {
    const bodyWeight = bodyWeightRef.current;
    const bodyHairline = bodyHairlineRef.current;
    const flourish = flourishRef.current;
    if (!bodyWeight || !bodyHairline || !flourish) return;

    hasSignedRef.current = true;
    cancelAnimations();

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const paths = [bodyWeight, bodyHairline, flourish];

    if (reducedMotion) {
      for (const path of paths) {
        path.style.strokeDashoffset = "0";
        path.style.opacity = "1";
        animationsRef.current.push(
          path.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: INK_FADE_DURATION_MS,
            easing: "ease-out",
            fill: "backwards",
          })
        );
      }
      return;
    }

    for (const path of paths) {
      path.style.strokeDashoffset = "0";
      path.style.opacity = "1";
    }

    animationsRef.current.push(
      bodyWeight.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: BODY_DRAW_DURATION_MS,
        easing: CALM_EASE_CSS,
        fill: "backwards",
      }),
      bodyHairline.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: BODY_DRAW_DURATION_MS,
        easing: CALM_EASE_CSS,
        fill: "backwards",
      }),
      flourish.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: FLOURISH_DRAW_DURATION_MS,
        delay: BODY_DRAW_DURATION_MS + FLOURISH_DELAY_MS,
        easing: CALM_EASE_CSS,
        fill: "backwards",
      })
    );
  }, [cancelAnimations]);

  useEffect(() => {
    const el = ref.current;
    if (!el || hasSignedRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          if (!hasSignedRef.current) {
            sign();
          }
        }
      },
      { threshold: 0.4, rootMargin: IN_VIEW_MARGIN }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimations();
    };
  }, [sign, cancelAnimations]);

  return (
    <button
      type="button"
      className={`cursor-pointer touch-manipulation select-none border-0 bg-transparent p-0 [-webkit-touch-callout:none] outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] ${className}`.trim()}
      style={{ color: "var(--theme-fg)" }}
      {...props}
      ref={ref}
      onClick={sign}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="block h-auto w-full"
        fill="none"
        viewBox="0 0 216 68"
        overflow="visible"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          ref={bodyWeightRef}
          d={BODY_WEIGHT}
          strokeWidth="2.9"
          pathLength={1}
          strokeDasharray="1"
          style={{ strokeDashoffset: 1, opacity: 0 }}
        />
        <path
          ref={bodyHairlineRef}
          d={BODY_HAIRLINE}
          strokeWidth="1.55"
          pathLength={1}
          strokeDasharray="1"
          style={{ strokeDashoffset: 1, opacity: 0 }}
        />
        <path
          ref={flourishRef}
          d={FLOURISH_STROKE}
          strokeWidth="1.45"
          pathLength={1}
          strokeDasharray="1"
          style={{ strokeDashoffset: 1, opacity: 0 }}
        />
      </svg>

      <span className="sr-only">Replay Ashix signature</span>
    </button>
  );
}
