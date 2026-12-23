"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import type { ReactNode } from "react";
import type Lenis from "lenis";

export interface SmoothScrollController {
  /** Pause background Lenis smooth scrolling (e.g., while a full-screen CoverSheet is open). */
  stop: () => void;
  /** Resume background Lenis smooth scrolling. */
  start: () => void;
  /** Smoothly scroll the document to a target element or Y offset, falling back to native scroll under reduced motion. */
  scrollTo: (
    target: HTMLElement | number | string,
    options?: {
      offset?: number;
      duration?: number;
      immediate?: boolean;
      easing?: (t: number) => number;
    }
  ) => void;
}

const noop = () => {};

const SmoothScrollContext = createContext<SmoothScrollController>({
  stop: noop,
  start: noop,
  scrollTo: noop,
});

export function useSmoothScroll(): SmoothScrollController {
  return useContext(SmoothScrollContext);
}

interface SmoothScrollProps {
  children: ReactNode;
}

export function SmoothScroll({ children }: SmoothScrollProps) {
  const lenisRef = useRef<Lenis | null>(null);
  const ensureInitRef = useRef<(() => Promise<Lenis | null>) | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let disposed = false;
    let initPromise: Promise<Lenis | null> | null = null;
    let teardownLenis: (() => void) | null = null;

    const initLenis = (): Promise<Lenis | null> => {
      if (lenisRef.current) return Promise.resolve(lenisRef.current);
      if (initPromise) return initPromise;

      removeTriggers();
      initPromise = Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]).then(
        ([{ default: LenisCtor }, { default: gsap }, { ScrollTrigger }]) => {
          if (disposed) return null;

          gsap.registerPlugin(ScrollTrigger);
          ScrollTrigger.config({ ignoreMobileResize: true });

          const lenis = new LenisCtor({
            autoRaf: false,
            duration: 0.85,
            easing: (t) => 1 - Math.pow(1 - t, 4),
            wheelMultiplier: 0.9,
            smoothWheel: true,
          });

          lenisRef.current = lenis;
          lenis.on("scroll", ScrollTrigger.update);

          const tick = (time: number) => {
            lenis.raf(time * 1000);
          };

          // 2nd arg `once = false`, 3rd arg `prioritize = true` so Lenis updates before ScrollTrigger.
          gsap.ticker.add(tick, false, true);
          gsap.ticker.lagSmoothing(0);

          teardownLenis = () => {
            gsap.ticker.remove(tick);
            lenis.destroy();
            lenisRef.current = null;
          };

          return lenis;
        }
      );

      return initPromise;
    };

    const onIntent = () => {
      void initLenis();
    };

    const timerId = window.setTimeout(onIntent, 1800);
    window.addEventListener("wheel", onIntent, { once: true, passive: true });
    window.addEventListener("touchmove", onIntent, {
      once: true,
      passive: true,
    });
    window.addEventListener("scroll", onIntent, { once: true, passive: true });
    window.addEventListener("keydown", onIntent, { once: true, passive: true });

    function removeTriggers() {
      window.clearTimeout(timerId);
      window.removeEventListener("wheel", onIntent);
      window.removeEventListener("touchmove", onIntent);
      window.removeEventListener("scroll", onIntent);
      window.removeEventListener("keydown", onIntent);
    }

    ensureInitRef.current = initLenis;

    return () => {
      disposed = true;
      ensureInitRef.current = null;
      removeTriggers();
      teardownLenis?.();
    };
  }, []);

  const stop = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const scrollTo = useCallback<SmoothScrollController["scrollTo"]>(
    (target, options) => {
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, {
          offset: options?.offset ?? 0,
          duration: options?.duration,
          immediate: options?.immediate,
          easing: options?.easing,
        });
        return;
      }

      if (
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
        ensureInitRef.current
      ) {
        void ensureInitRef.current().then((readyLenis) => {
          if (readyLenis) {
            readyLenis.scrollTo(target, {
              offset: options?.offset ?? 0,
              duration: options?.duration,
              immediate: options?.immediate,
              easing: options?.easing,
            });
          }
        });
        return;
      }

      // Reduced-motion fallback when Lenis is not active.
      if (typeof target === "number") {
        window.scrollTo({ top: target, behavior: "auto" });
      } else if (typeof target === "string") {
        document.querySelector(target)?.scrollIntoView({ behavior: "auto" });
      } else {
        target.scrollIntoView({ behavior: "auto" });
      }
    },
    []
  );

  const controller = useMemo(
    () => ({ stop, start, scrollTo }),
    [stop, start, scrollTo]
  );

  return (
    <SmoothScrollContext.Provider value={controller}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
