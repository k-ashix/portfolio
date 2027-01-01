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
import { usePathname } from "next/navigation";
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

const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
  "Spacebar",
]);

export function SmoothScroll({ children }: SmoothScrollProps) {
  const pathname = usePathname() ?? "/";
  const isAboutRoute = pathname === "/about";

  const lenisRef = useRef<Lenis | null>(null);
  const ensureInitRef = useRef<(() => Promise<Lenis | null>) | null>(null);
  const isStoppedRef = useRef(false);
  const preInitUnlockRef = useRef<(() => void) | null>(null);

  const clearPreInitLock = useCallback(() => {
    preInitUnlockRef.current?.();
    preInitUnlockRef.current = null;
  }, []);

  const attachPreInitLock = useCallback(() => {
    if (typeof window === "undefined" || preInitUnlockRef.current) return;

    const isInsideNestedScroll = (target: EventTarget | null) =>
      target instanceof Element &&
      Boolean(target.closest("[data-lenis-prevent]"));

    const blockScroll = (event: WheelEvent | TouchEvent) => {
      if (!isStoppedRef.current) return;
      if (isInsideNestedScroll(event.target)) return;
      if (event.cancelable) {
        event.preventDefault();
      }
    };

    const blockKeyScroll = (event: KeyboardEvent) => {
      if (!isStoppedRef.current || !SCROLL_KEYS.has(event.key)) return;
      if (isInsideNestedScroll(document.activeElement)) return;
      event.preventDefault();
    };

    window.addEventListener("wheel", blockScroll, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchmove", blockScroll, {
      passive: false,
      capture: true,
    });
    window.addEventListener("keydown", blockKeyScroll, { capture: true });

    preInitUnlockRef.current = () => {
      window.removeEventListener("wheel", blockScroll, { capture: true });
      window.removeEventListener("touchmove", blockScroll, { capture: true });
      window.removeEventListener("keydown", blockKeyScroll, { capture: true });
    };
  }, []);

  const programmaticTimerRef = useRef<number | null>(null);

  const setProgrammaticScroll = useCallback((durationMs: number) => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.programmaticScroll = "true";
    if (programmaticTimerRef.current !== null) {
      window.clearTimeout(programmaticTimerRef.current);
    }
    programmaticTimerRef.current = window.setTimeout(
      () => {
        delete document.documentElement.dataset.programmaticScroll;
        programmaticTimerRef.current = null;
      },
      Math.max(250, durationMs + 150)
    );
  }, []);

  useEffect(() => {
    return () => {
      clearPreInitLock();
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
      if (typeof document !== "undefined") {
        delete document.documentElement.dataset.programmaticScroll;
      }
    };
  }, [clearPreInitLock]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let disposed = false;
    let initPromise: Promise<Lenis | null> | null = null;
    let teardownLenis: (() => void) | null = null;
    let rafId: number | null = null;
    let settleTimerId: number | null = null;
    let lastNativeScrollAt = 0;

    const recordNativeScroll = () => {
      lastNativeScrollAt = performance.now();
    };

    window.addEventListener("scroll", recordNativeScroll, { passive: true });

    const waitForScrollSettle = (): Promise<void> =>
      new Promise((resolve) => {
        if (disposed || lastNativeScrollAt === 0) {
          resolve();
          return;
        }
        const check = () => {
          if (disposed) {
            resolve();
            return;
          }
          const elapsed = performance.now() - lastNativeScrollAt;
          if (elapsed >= 140) {
            resolve();
            return;
          }
          settleTimerId = window.setTimeout(check, 140 - elapsed);
        };
        check();
      });

    const stopTrackingNativeScroll = () => {
      window.removeEventListener("scroll", recordNativeScroll);
      if (settleTimerId !== null) {
        window.clearTimeout(settleTimerId);
        settleTimerId = null;
      }
    };

    const initLenis = (): Promise<Lenis | null> => {
      if (lenisRef.current) return Promise.resolve(lenisRef.current);
      if (initPromise) return initPromise;

      removeTriggers();

      if (isAboutRoute) {
        initPromise = import("lenis").then(async ({ default: LenisCtor }) => {
          await waitForScrollSettle();
          if (disposed) return null;
          stopTrackingNativeScroll();

          const lenis = new LenisCtor({
            autoRaf: true,
            duration: 0.85,
            easing: (t) => 1 - Math.pow(1 - t, 4),
            wheelMultiplier: 0.9,
            smoothWheel: true,
          });

          lenis.scrollTo(window.scrollY, { immediate: true, force: true });
          lenisRef.current = lenis;
          if (isStoppedRef.current) {
            lenis.stop();
          }
          clearPreInitLock();

          teardownLenis = () => {
            lenis.destroy();
            lenisRef.current = null;
          };

          return lenis;
        });

        return initPromise;
      }

      initPromise = Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]).then(
        async ([
          { default: LenisCtor },
          { default: gsap },
          { ScrollTrigger },
        ]) => {
          await waitForScrollSettle();
          if (disposed) return null;
          stopTrackingNativeScroll();

          gsap.registerPlugin(ScrollTrigger);
          ScrollTrigger.config({ ignoreMobileResize: true });

          const lenis = new LenisCtor({
            autoRaf: false,
            duration: 0.85,
            easing: (t) => 1 - Math.pow(1 - t, 4),
            wheelMultiplier: 0.9,
            smoothWheel: true,
          });

          const hash = window.location.hash;
          const hashTarget =
            hash && hash.length > 1 ? document.querySelector(hash) : null;
          if (hashTarget instanceof HTMLElement) {
            setProgrammaticScroll(400);
            lenis.scrollTo(hashTarget, { immediate: true, force: true });
          } else {
            lenis.scrollTo(window.scrollY, { immediate: true, force: true });
          }
          lenisRef.current = lenis;
          if (isStoppedRef.current) {
            lenis.stop();
          }
          clearPreInitLock();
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

    const onKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) {
        onIntent();
      }
    };

    window.addEventListener("wheel", onIntent, { once: true, passive: true });
    window.addEventListener("touchmove", onIntent, {
      once: true,
      passive: true,
    });
    window.addEventListener("scroll", onIntent, {
      once: true,
      passive: true,
    });
    window.addEventListener("keydown", onKeyDown, { passive: true });

    // Defer initial scrollY check to the next animation frame so mounting does
    // not force synchronous layout before first paint.
    rafId = window.requestAnimationFrame(() => {
      rafId = null;
      if (!disposed && window.scrollY > 0) {
        onIntent();
      }
    });

    function removeTriggers() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener("wheel", onIntent);
      window.removeEventListener("touchmove", onIntent);
      window.removeEventListener("scroll", onIntent);
      window.removeEventListener("keydown", onKeyDown);
    }

    ensureInitRef.current = initLenis;

    return () => {
      disposed = true;
      ensureInitRef.current = null;
      stopTrackingNativeScroll();
      removeTriggers();
      teardownLenis?.();
    };
  }, [isAboutRoute, clearPreInitLock, setProgrammaticScroll]);

  const stop = useCallback(() => {
    isStoppedRef.current = true;
    if (lenisRef.current) {
      lenisRef.current.stop();
    } else {
      attachPreInitLock();
    }
  }, [attachPreInitLock]);

  const start = useCallback(() => {
    isStoppedRef.current = false;
    clearPreInitLock();
    lenisRef.current?.start();
  }, [clearPreInitLock]);

  const scrollTo = useCallback<SmoothScrollController["scrollTo"]>(
    (target, options) => {
      const durationS = options?.immediate ? 0 : (options?.duration ?? 0.85);
      setProgrammaticScroll(durationS * 1000);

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
    [setProgrammaticScroll]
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
