"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { useLoader } from "@/app/components/PageLoader";
import { useTheme } from "@/app/context";
import type { ThemeShade } from "@/app/context";

interface HeroPortraitProps {
  name: string;
}

const PORTRAIT_TRANSFORM_CLASSES =
  "block h-auto max-h-[74dvh] w-full translate-x-0 translate-y-21 scale-115 select-none object-contain object-bottom";

export function HeroPortrait({ name }: HeroPortraitProps) {
  const { theme } = useTheme();
  const { isRevealing } = useLoader();
  const [shouldPreloadInactive, setShouldPreloadInactive] = useState(false);

  const stackRef = useRef<HTMLDivElement | null>(null);
  const darkRef = useRef<HTMLDivElement | null>(null);
  const lightRef = useRef<HTMLDivElement | null>(null);

  const applySettledShade = useCallback((shade: ThemeShade) => {
    const darkEl = darkRef.current;
    const lightEl = lightRef.current;
    if (!darkEl || !lightEl) return;

    const isLight = shade === "light";
    darkEl.style.opacity = isLight ? "0" : "1";
    darkEl.style.visibility = isLight ? "hidden" : "visible";
    lightEl.style.opacity = isLight ? "1" : "0";
    lightEl.style.visibility = isLight ? "visible" : "hidden";
    lightEl.style.webkitMaskImage = "none";
    lightEl.style.maskImage = "none";
  }, []);

  // Apply the active Shade synchronously before paint so the View Transition
  // captures the settled portrait cleanly on load and on every Shade switch.
  useLayoutEffect(() => {
    if (stackRef.current) {
      stackRef.current.dataset.hydrated = "true";
    }
    applySettledShade(theme);
  }, [theme, applySettledShade]);

  // Defer background fetch/decode of the inactive Shade portrait until user
  // intent or an idle window after reveal so LCP runs uncontested.
  useEffect(() => {
    if (shouldPreloadInactive) return;
    let done = false;
    const warm = () => {
      if (done) return;
      done = true;
      cleanup();
      setShouldPreloadInactive(true);
    };
    const timerId = isRevealing ? window.setTimeout(warm, 4500) : null;
    const heroRoot = stackRef.current?.closest(".hero-root");
    heroRoot?.addEventListener("pointerenter", warm, {
      once: true,
      passive: true,
    });
    heroRoot?.addEventListener("focusin", warm, { once: true });
    const cleanup = () => {
      if (timerId !== null) window.clearTimeout(timerId);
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
