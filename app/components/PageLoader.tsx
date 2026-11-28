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
import { motion, useReducedMotion } from "motion/react";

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

const CORE_FILAMENT_STYLE: CSSProperties = {
  height: "1px",
  backgroundColor: "var(--color-loader-accent)",
  boxShadow: [
    "0 0 8px color-mix(in srgb, var(--color-loader-accent) 65%, transparent)",
    "0 0 2px color-mix(in srgb, var(--color-loader-accent) 90%, transparent)",
  ].join(", "),
};

const CURTAIN_PANEL_STYLE: CSSProperties = {
  backgroundColor: "var(--theme-bg)",
};

const BLOOM_GRADIENT_BY_LIP = {
  bottom:
    "linear-gradient(to top, color-mix(in srgb, var(--color-loader-accent) 22%, transparent), transparent)",
  top: "linear-gradient(to bottom, color-mix(in srgb, var(--color-loader-accent) 22%, transparent), transparent)",
} as const;

const SHADOW_GRADIENT_BY_LIP = {
  bottom: "linear-gradient(to bottom, rgba(0, 0, 0, 0.85), transparent)",
  top: "linear-gradient(to top, rgba(0, 0, 0, 0.85), transparent)",
} as const;

/**
 * 3-layer optical aperture seam attached to the inner lip of a curtain half.
 * Layer 1 renders the glowing core filament inside a vertically padded mask
 * wrapper so the outset box-shadow is not clipped to 1px by mask-clip.
 */
function ApertureSeam({ lip }: { lip: "top" | "bottom" }) {
  const isBottomLip = lip === "bottom";

  return (
    <>
      <div
        className={`pointer-events-none absolute inset-x-0 z-20 py-3 ${isBottomLip ? "-bottom-3" : "-top-3"
          }`}
        style={HORIZONTAL_MASK_STYLE}
        aria-hidden="true"
      >
        <div
          data-loader-hairline
          className="w-full"
          style={CORE_FILAMENT_STYLE}
        />
      </div>

      <div
        className={`pointer-events-none absolute inset-x-0 z-10 ${isBottomLip ? "bottom-0" : "top-0"
          }`}
        style={{
          height: "24px",
          backgroundImage: BLOOM_GRADIENT_BY_LIP[lip],
          ...HORIZONTAL_MASK_STYLE,
        }}
        aria-hidden="true"
      />

      <motion.div
        className={`pointer-events-none absolute inset-x-0 z-10 ${isBottomLip ? "top-full" : "bottom-full"
          }`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.1, ease: "easeOut" }}
        style={{
          height: "48px",
          backgroundImage: SHADOW_GRADIENT_BY_LIP[lip],
        }}
        aria-hidden="true"
      />
    </>
  );
}

function waitForWindowLoad(): Promise<void> {
  if (document.readyState === "complete") {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    window.addEventListener("load", () => resolve(), { once: true });
  });
}

function waitForCriticalImages(): Promise<void> {
  const images = Array.from(document.images);
  if (images.length === 0) return Promise.resolve();

  return Promise.all(
    images.map((img) => {
      if (img.complete) {
        return img.decode().catch(() => { });
      }
      return new Promise<void>((resolve) => {
        const done = () => {
          img.decode().catch(() => { }).finally(resolve);
        };
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    }),
  ).then(() => { });
}

function shouldPaceForPreview(): boolean {
  if (process.env.NODE_ENV === "development") return true;
  try {
    return new URLSearchParams(window.location.search).has("loader");
  } catch {
    return false;
  }
}

export function PageLoader({ children }: PageLoaderProps) {
  const reducedMotionPreference = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<LoaderPhase>("loading");
  const assetsLoadedRef = useRef(false);
  const completedHalvesRef = useRef(0);

  const shouldReduceMotion =
    phase === "splitting" && Boolean(reducedMotionPreference);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    const startTime = performance.now();
    const minDurationMs = shouldPaceForPreview() ? DEV_PREVIEW_DURATION_MS : 0;

    const readinessPromise = Promise.all([
      waitForWindowLoad(),
      document.fonts?.ready ?? Promise.resolve(),
      waitForCriticalImages(),
    ]);

    const safetyTimer = window.setTimeout(() => {
      assetsLoadedRef.current = true;
    }, SAFETY_TIMEOUT_MS);

    readinessPromise.then(() => {
      if (!cancelled) {
        assetsLoadedRef.current = true;
        window.clearTimeout(safetyTimer);
      }
    });

    let current = 0;
    let lastProgress = -1;
    let hasMarkedReady = false;
    let hasTriggeredSplit = false;
    let fullReachedAt: number | null = null;

    const tick = (now: number) => {
      if (cancelled) return;

      const elapsed = now - startTime;
      const canFinish = assetsLoadedRef.current && elapsed >= minDurationMs;

      if (!canFinish) {
        const paceDenominator = minDurationMs > 0 ? minDurationMs * 0.72 : 650;
        const target = Math.min(
          80,
          (1 - Math.exp(-elapsed / paceDenominator)) * 82,
        );
        current += (target - current) * 0.1;
      } else {
        const step = Math.max(0.65, (100 - current) * 0.14);
        current = Math.min(100, current + step);
      }

      const rounded = Math.min(100, Math.round(current));
      if (rounded !== lastProgress) {
        lastProgress = rounded;
        setProgress(rounded);
      }

      if (!hasMarkedReady && current >= CONTENT_PREP_THRESHOLD) {
        hasMarkedReady = true;
        setPhase((prev) => (prev === "loading" ? "ready" : prev));
      }

      if (!hasTriggeredSplit && canFinish && current >= 100) {
        if (fullReachedAt === null) {
          fullReachedAt = now;
        }
        if (now - fullReachedAt >= IGNITION_HOLD_MS) {
          hasTriggeredSplit = true;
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
    [phase, isContentReady, isRevealing],
  );

  return (
    <LoaderContext.Provider value={contextValue}>
      <div
        data-loader-content
        aria-hidden={!isRevealing}
        inert={!isRevealing || undefined}
        className="flex min-h-full flex-1 flex-col"
        style={{
          visibility: isContentReady ? "visible" : "hidden",
          opacity: isContentReady ? 1 : 0,
        }}
      >
        {children}
      </div>

      {phase !== "done" && (
        <div
          className="fixed inset-0 z-[100] touch-none overflow-hidden overscroll-contain select-none"
          role="progressbar"
          aria-label="Loading page"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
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
          <motion.div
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
            {isSplitting && !shouldReduceMotion && <ApertureSeam lip="bottom" />}
          </motion.div>

          {/* Bottom 50% curtain half */}
          <motion.div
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
          </motion.div>

          {/* Left-to-right progress hairline (pre-split) & centered percentage */}
          {!isSplitting && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div
                data-loader-hairline
                className="absolute inset-x-0 top-1/2 origin-left will-change-transform"
                style={{
                  ...HAIRLINE_BASE_STYLE,
                  transform: `translateY(-50%) scaleX(${progress / 100})`,
                }}
                aria-hidden="true"
              />
              <span className="relative z-10 -translate-y-5 font-[family-name:var(--font-jost)] text-xs font-medium tracking-[0.18em] text-[var(--theme-fg)] tabular-nums sm:text-sm">
                {progress}%
              </span>
            </div>
          )}
        </div>
      )}
    </LoaderContext.Provider>
  );
}
