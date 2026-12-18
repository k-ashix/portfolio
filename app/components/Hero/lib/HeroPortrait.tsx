"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import type gsap from "gsap";
import { useReducedMotion } from "motion/react";
import { useLoader } from "@/app/components/PageLoader";
import { useTheme } from "@/app/context";
import type { ThemeShade } from "@/app/context";

interface HeroPortraitProps {
  name: string;
}

const PORTRAIT_TRANSFORM_CLASSES =
  "block h-auto max-h-[74dvh] w-full translate-x-0 translate-y-21 scale-115 select-none object-contain object-bottom";

const REVEAL_DURATION_S = 0.95;
const FEATHER_BAND_PCT = 22;
const REVEAL_START_PCT = -FEATHER_BAND_PCT;
const REVEAL_END_PCT = 100;
const REVEAL_SPAN = REVEAL_END_PCT - REVEAL_START_PCT;

function setExposureMask(el: HTMLElement, pct: number | null) {
  if (pct === null) {
    el.style.webkitMaskImage = "none";
    el.style.maskImage = "none";
    return;
  }
  const grad = `linear-gradient(to top, #000 0%, #000 ${pct}%, transparent ${pct + FEATHER_BAND_PCT}%)`;
  el.style.webkitMaskImage = grad;
  el.style.maskImage = grad;
}

export function HeroPortrait({ name }: HeroPortraitProps) {
  const { theme } = useTheme();
  const { isRevealing } = useLoader();
  const reducedMotion = Boolean(useReducedMotion());
  const [shouldPreloadInactive, setShouldPreloadInactive] = useState(false);

  const stackRef = useRef<HTMLDivElement | null>(null);
  const darkRef = useRef<HTMLDivElement | null>(null);
  const lightRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{ pct: number; darkOpacity: number }>({
    pct: REVEAL_START_PCT,
    darkOpacity: 1,
  });
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const prevThemeRef = useRef<ThemeShade | null>(null);

  const applySettledShade = useCallback((shade: ThemeShade) => {
    const darkEl = darkRef.current;
    const lightEl = lightRef.current;
    if (!darkEl || !lightEl) return;

    const isLight = shade === "light";
    stateRef.current.pct = isLight ? REVEAL_END_PCT : REVEAL_START_PCT;
    stateRef.current.darkOpacity = isLight ? 0 : 1;

    darkEl.style.opacity = isLight ? "0" : "1";
    darkEl.style.visibility = isLight ? "hidden" : "visible";
    setExposureMask(lightEl, isLight ? null : REVEAL_START_PCT);
    lightEl.style.opacity = isLight ? "1" : "0";
    lightEl.style.visibility = isLight ? "visible" : "hidden";
  }, []);

  // Settle initial Shade synchronously before paint (zero flash on load/reload)
  useLayoutEffect(() => {
    if (stackRef.current) {
      stackRef.current.dataset.hydrated = "true";
    }
    if (prevThemeRef.current === null) {
      prevThemeRef.current = theme;
      applySettledShade(theme);
    }
  }, [theme, applySettledShade]);

  // Defer background fetch/decode of the inactive Shade portrait until user
  // intent or an idle window after reveal so LCP runs uncontested.
  useEffect(() => {
    if (!isRevealing || shouldPreloadInactive) return;
    let done = false;
    const warm = () => {
      if (done) return;
      done = true;
      cleanup();
      setShouldPreloadInactive(true);
    };
    const timerId = window.setTimeout(warm, 4500);
    const heroRoot = stackRef.current?.closest(".hero-root");
    heroRoot?.addEventListener("pointerenter", warm, { once: true, passive: true });
    heroRoot?.addEventListener("focusin", warm, { once: true });
    const cleanup = () => {
      window.clearTimeout(timerId);
      heroRoot?.removeEventListener("pointerenter", warm);
      heroRoot?.removeEventListener("focusin", warm);
    };
    return cleanup;
  }, [isRevealing, shouldPreloadInactive]);

  useEffect(() => {
    if (!shouldPreloadInactive) return;
    const imgs = stackRef.current?.querySelectorAll<HTMLImageElement>("img");
    if (!imgs) return;

    const cleanups: Array<() => void> = [];
    imgs.forEach((img) => {
      const decodeWhenReady = () => {
        if (typeof img.decode === "function") {
          img.decode().catch(() => {});
        }
      };
      if (img.complete) {
        decodeWhenReady();
      } else {
        img.addEventListener("load", decodeWhenReady, { once: true });
        cleanups.push(() => img.removeEventListener("load", decodeWhenReady));
      }
    });

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [shouldPreloadInactive]);

  // Smooth, interruptible 60fps vertical exposure wash on Shade switch
  useEffect(() => {
    if (prevThemeRef.current === null || prevThemeRef.current === theme) return;
    prevThemeRef.current = theme;

    const darkEl = darkRef.current;
    const lightEl = lightRef.current;
    if (!darkEl || !lightEl) return;

    tweenRef.current?.kill();

    if (reducedMotion) {
      applySettledShade(theme);
      return;
    }

    const isLight = theme === "light";
    const targetPct = isLight ? REVEAL_END_PCT : REVEAL_START_PCT;
    const targetDarkOpacity = isLight ? 0 : 1;
    const remainingRatio = Math.abs(targetPct - stateRef.current.pct) / REVEAL_SPAN;
    const duration = Math.max(0.2, REVEAL_DURATION_S * remainingRatio);

    darkEl.style.visibility = "visible";
    lightEl.style.visibility = "visible";
    lightEl.style.opacity = "1";
    setExposureMask(lightEl, stateRef.current.pct);

    let cancelled = false;
    void import("gsap").then(({ default: gsapLib }) => {
      if (cancelled) return;
      tweenRef.current = gsapLib.to(stateRef.current, {
        pct: targetPct,
        darkOpacity: targetDarkOpacity,
        duration,
        ease: "power3.inOut",
        onUpdate: () => {
          darkEl.style.opacity = String(stateRef.current.darkOpacity);
          setExposureMask(lightEl, stateRef.current.pct);
        },
        onComplete: () => applySettledShade(theme),
      });
    });

    return () => {
      cancelled = true;
      tweenRef.current?.kill();
    };
  }, [theme, reducedMotion, applySettledShade]);

  const portraits: ReadonlyArray<{
    shade: ThemeShade;
    src: string;
    className: string;
    ref: typeof darkRef;
  }> = [
    {
      shade: "dark",
      src: "/ashix.dark.webp",
      className: "hero-portrait-dark col-start-1 row-start-1 w-full",
      ref: darkRef,
    },
    {
      shade: "light",
      src: "/ashix.light.webp",
      className:
        "hero-portrait-light pointer-events-none col-start-1 row-start-1 w-full",
      ref: lightRef,
    },
  ];

  return (
    <div
      ref={stackRef}
      className="hero-portrait-stack relative grid w-full select-none place-items-end"
    >
      {portraits.map(({ shade, src, className, ref }) => {
        const isActive = theme === shade;
        const shouldRenderImage = isActive || shouldPreloadInactive;
        return (
          <div
            key={shade}
            ref={ref}
            className={className}
            aria-hidden={!isActive}
          >
            {shouldRenderImage && (
              <Image
                src={src}
                alt={isActive ? name : ""}
                width={560}
                height={560}
                sizes="(min-width: 1024px) 568px, (min-width: 640px) 49vw, 328px"
                preload={isActive}
                loading="eager"
                fetchPriority={isActive ? "high" : "low"}
                decoding={isActive ? "sync" : "async"}
                draggable={false}
                className={PORTRAIT_TRANSFORM_CLASSES}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
