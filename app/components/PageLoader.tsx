"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import { LazyMotion, m, type FeatureBundle } from "motion/react";

// --- PUBLIC TYPES ---

export type LoaderPhase = "loading" | "ready" | "splitting" | "done";

export interface LoaderContextValue {
  phase: LoaderPhase;
  isContentReady: boolean;
  isRevealing: boolean;
}

export interface PageLoaderProps {
  children: ReactNode;
}

// --- PUBLIC TYPES (END) ---

const LoaderContext = createContext<LoaderContextValue>({
  phase: "done",
  isContentReady: true,
  isRevealing: true,
});

export function useLoader(): LoaderContextValue {
  return useContext(LoaderContext);
}

const CONTENT_PREP_THRESHOLD = 82;
const SAFETY_TIMEOUT_MS = 4500;
const DEV_PREVIEW_DURATION_MS = 2200;
const IGNITION_HOLD_MS = 150;
const CURTAIN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const CURTAIN_DURATION_S = 1.35;

const HAIRLINE_MASK =
  "linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)";

const HORIZONTAL_MASK_STYLE: CSSProperties = {
  maskImage: HAIRLINE_MASK,
  WebkitMaskImage: HAIRLINE_MASK,
};

const HAIRLINE_BASE_STYLE: CSSProperties = {
  height: "2px",
  backgroundColor: "var(--color-loader-accent)",
  boxShadow:
    "0 0 8px color-mix(in srgb, var(--color-loader-accent) 35%, transparent)",
  ...HORIZONTAL_MASK_STYLE,
};

const CURTAIN_PANEL_STYLE: CSSProperties = {
  backgroundColor: "var(--theme-bg)",
};

const SEAM_BORDER_TONE = "light-dark(#b3b3af, rgba(246, 245, 240, 0.28))";

/**
 * Crisp 1px split seam attached to the inner lip of each curtain half.
 * Transitions from the accent loading tone (#fa3600) into the structural
 * border tone as the two shutter halves separate.
 */
function ApertureSeam({ lip }: { lip: "top" | "bottom" }) {
  const isBottomLip = lip === "bottom";

  return (
    <m.div
      data-loader-hairline
      className={`pointer-events-none absolute inset-x-0 z-20 h-[1px] ${
        isBottomLip ? "bottom-0" : "top-0"
      }`}
      initial={{ backgroundColor: "var(--color-loader-accent)" }}
      animate={{ backgroundColor: SEAM_BORDER_TONE }}
      transition={{ duration: 0.8, ease: CURTAIN_EASE }}
      aria-hidden="true"
    />
  );
}

function waitForWindowLoad(signal: AbortSignal): Promise<void> {
  if (document.readyState === "complete" || signal.aborted) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const done = () => resolve();
    window.addEventListener("load", done, { once: true, signal });
    signal.addEventListener("abort", done, { once: true });
  });
}

function waitForHeroPortrait(signal: AbortSignal): Promise<void> {
  const highPriority = Array.from(document.images).filter(
    (img) => img.getAttribute("fetchpriority") === "high"
  );
  const targets =
    highPriority.length > 0
      ? highPriority
      : Array.from(document.images).filter((img) => img.loading !== "lazy");

  if (targets.length === 0 || signal.aborted) return Promise.resolve();

  return Promise.all(
    targets.map((img) => {
      if (img.complete) {
        return typeof img.decode === "function"
          ? img.decode().catch(() => {})
          : Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        const done = () => {
          if (typeof img.decode === "function") {
            img
              .decode()
              .catch(() => {})
              .finally(resolve);
          } else {
            resolve();
          }
        };
        img.addEventListener("load", done, { once: true, signal });
        img.addEventListener("error", () => resolve(), { once: true, signal });
        signal.addEventListener("abort", () => resolve(), { once: true });
      });
    })
  ).then(() => {});
}

function shouldPaceForPreview(): boolean {
  if (process.env.NODE_ENV === "development") return true;
  try {
    return new URLSearchParams(window.location.search).has("loader");
  } catch {
    return false;
  }
}

let cachedDomAnimation: Promise<FeatureBundle> | null = null;

function loadDomAnimation(): Promise<FeatureBundle> {
  if (cachedDomAnimation) return cachedDomAnimation;
  cachedDomAnimation = import("motion/react").then((mod) => mod.domAnimation);
  return cachedDomAnimation;
}

export function PageLoader({ children }: PageLoaderProps) {
  const [phase, setPhase] = useState<LoaderPhase>("loading");
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const hairlineRef = useRef<HTMLDivElement | null>(null);
  const percentTextRef = useRef<HTMLSpanElement | null>(null);
  const assetsLoadedRef = useRef(false);
  const completedHalvesRef = useRef(0);

  const shouldReduceMotion = phase === "splitting" && prefersReducedMotion;

  useEffect(() => {
    if (phase !== "done") {
      document.documentElement.dataset.loaderMounted = "true";
    }
  }, [phase]);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    completedHalvesRef.current = 0;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    motionQuery.addEventListener("change", onMotionChange);
    const previewMode = shouldPaceForPreview();
    const startTime = performance.now();
    // Preview mode (`dev` or `?loader`) uses a paced duration; production shows
    // the curtain only while real resources (load, fonts, hero portrait) load.
    const minDurationMs = previewMode ? DEV_PREVIEW_DURATION_MS : 0;
    const holdDurationMs = previewMode ? IGNITION_HOLD_MS : 0;

    const controller = new AbortController();

    const readinessPromise = Promise.all([
      waitForWindowLoad(controller.signal),
      document.fonts?.ready ?? Promise.resolve(),
      waitForHeroPortrait(controller.signal),
    ]);

    const safetyTimer = window.setTimeout(() => {
      assetsLoadedRef.current = true;
    }, SAFETY_TIMEOUT_MS);

    let current = 0;
    let lastProgress = -1;
    let hasMarkedReady = false;
    let hasTriggeredSplit = false;
    let fullReachedAt: number | null = null;

    readinessPromise.then(() => {
      if (!cancelled) {
        assetsLoadedRef.current = true;
        window.clearTimeout(safetyTimer);
      }
    });

    const tick = (now: number) => {
      if (cancelled) return;

      const elapsed = now - startTime;
      const canFinish = assetsLoadedRef.current && elapsed >= minDurationMs;

      if (!canFinish) {
        const paceDenominator = (minDurationMs || 600) * 0.72;
        const target = Math.min(
          85,
          (1 - Math.exp(-elapsed / paceDenominator)) * 88
        );
        current += (target - current) * 0.12;
      } else {
        const step = Math.max(previewMode ? 2.5 : 8, (100 - current) * 0.35);
        current = Math.min(100, current + step);
      }

      const rounded = Math.min(100, Math.round(current));
      if (rounded !== lastProgress) {
        lastProgress = rounded;
        if (progressBarRef.current) {
          progressBarRef.current.setAttribute("aria-valuenow", String(rounded));
        }
        if (hairlineRef.current) {
          hairlineRef.current.style.transform = `translateY(-50%) scaleX(${rounded / 100})`;
        }
        if (percentTextRef.current) {
          percentTextRef.current.textContent = `${rounded}%`;
        }
      }

      if (!hasMarkedReady && current >= CONTENT_PREP_THRESHOLD) {
        hasMarkedReady = true;
        setPhase((prev) => (prev === "loading" ? "ready" : prev));
      }

      if (!hasTriggeredSplit && canFinish && current >= 100) {
        if (fullReachedAt === null) {
          fullReachedAt = now;
        }
        if (now - fullReachedAt >= holdDurationMs) {
          hasTriggeredSplit = true;
          setPrefersReducedMotion(motionQuery.matches);
          setPhase("splitting");
        }
      }

      if (!hasTriggeredSplit) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      motionQuery.removeEventListener("change", onMotionChange);
      controller.abort();
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
    };
  }, []);

  const handleCurtainComplete = () => {
    if (phase !== "splitting") return;
    completedHalvesRef.current += 1;
    if (completedHalvesRef.current >= 2) {
      setPhase("done");
    }
  };

  const isContentReady = phase !== "loading";
  const isRevealing = phase === "splitting" || phase === "done";
  const isSplitting = phase === "splitting";

  const contextValue = useMemo<LoaderContextValue>(
    () => ({ phase, isContentReady, isRevealing }),
    [phase, isContentReady, isRevealing]
  );

  return (
    <LazyMotion features={loadDomAnimation} strict>
      <LoaderContext.Provider value={contextValue}>
        <div data-loader-content className="flex min-h-full flex-1 flex-col">
          {children}
        </div>

        {phase !== "done" && (
          <div
            ref={progressBarRef}
            className={`page-loader-curtain fixed inset-0 z-[2147483647] overflow-hidden select-none ${
              isSplitting
                ? "pointer-events-none"
                : "touch-none overscroll-contain"
            }`}
            role="progressbar"
            aria-label="Loading page"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
          >
            <style>{`
              @media (forced-colors: active) {
                [data-loader-hairline] {
                  forced-color-adjust: none;
                  background: Highlight !important;
                }
              }
            `}</style>

            {/* Top 50% curtain half */}
            <m.div
              className="absolute inset-x-0 top-0 z-10 h-[50dvh] will-change-transform"
              style={CURTAIN_PANEL_STYLE}
              initial={{ y: "0%", opacity: 1 }}
              animate={
                shouldReduceMotion
                  ? { opacity: isSplitting ? 0 : 1 }
                  : { y: isSplitting ? "-100%" : "0%" }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0.35, ease: "easeOut" }
                  : { duration: CURTAIN_DURATION_S, ease: CURTAIN_EASE }
              }
              onAnimationComplete={handleCurtainComplete}
            >
              <div
                className="paper-texture pointer-events-none absolute inset-0 z-0"
                aria-hidden="true"
              />
              {isSplitting && !shouldReduceMotion && (
                <ApertureSeam lip="bottom" />
              )}
            </m.div>

            {/* Bottom 50% curtain half */}
            <m.div
              className="absolute inset-x-0 bottom-0 z-10 h-[50dvh] will-change-transform"
              style={CURTAIN_PANEL_STYLE}
              initial={{ y: "0%", opacity: 1 }}
              animate={
                shouldReduceMotion
                  ? { opacity: isSplitting ? 0 : 1 }
                  : { y: isSplitting ? "100%" : "0%" }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0.35, ease: "easeOut" }
                  : { duration: CURTAIN_DURATION_S, ease: CURTAIN_EASE }
              }
              onAnimationComplete={handleCurtainComplete}
            >
              <div
                className="paper-texture pointer-events-none absolute inset-0 z-0"
                aria-hidden="true"
              />
              {isSplitting && !shouldReduceMotion && <ApertureSeam lip="top" />}
            </m.div>

            {/* Left-to-right progress hairline (pre-split) & centered percentage */}
            {!isSplitting && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <div
                  ref={hairlineRef}
                  data-loader-hairline
                  className="absolute inset-x-0 top-1/2 origin-left will-change-transform"
                  style={{
                    ...HAIRLINE_BASE_STYLE,
                    transform: "translateY(-50%) scaleX(0)",
                  }}
                  aria-hidden="true"
                />
                <span
                  ref={percentTextRef}
                  className="relative z-10 -translate-y-5 font-[family-name:var(--font-jost)] text-xs font-medium tracking-[0.18em] text-[var(--theme-fg)] tabular-nums sm:text-sm"
                >
                  0%
                </span>
              </div>
            )}
          </div>
        )}
      </LoaderContext.Provider>
    </LazyMotion>
  );
}
