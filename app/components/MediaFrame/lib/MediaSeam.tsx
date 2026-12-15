"use client";

import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import {
  DEFAULT_DECODE_CONCURRENCY,
  DEFAULT_LOOKAHEAD_COUNT,
  DEFAULT_MIN_VISIBLE_RATIO,
  DEFAULT_RADIUS,
  DEFAULT_TRIGGER_AT,
  FILM_BIAS_INITIAL_FILTER,
  FILM_BIAS_SETTLED_FILTER,
  SEAM_FADE_EASE,
  SEAM_OBSERVER_THRESHOLDS,
  SEAM_SETTLE_EASE,
  computeSeamTimings,
  createInitialMediaSeamState,
  formatCubicBezier,
  formatRevealRootMargin,
  isFrameInRevealZone,
  resolveSeamPalette,
  selectLookaheadIndices,
  transitionMediaSeam,
} from "./mediaSeam.engine";

// --- CONCURRENCY-THROTTLED OFF-SCREEN GPU DECODE QUEUE ---

interface DecodeTask {
  readonly url: string;
  readonly resolve: (ok: boolean) => void;
}

const decodedUrlCache = new Set<string>();
const inflightPrewarmMap = new Map<string, Promise<boolean>>();
const decodeQueue: DecodeTask[] = [];
let activeDecodes = 0;

function drainDecodeQueue(maxConcurrency: number = DEFAULT_DECODE_CONCURRENCY) {
  if (typeof window === "undefined") {
    return;
  }

  while (activeDecodes < maxConcurrency && decodeQueue.length > 0) {
    const task = decodeQueue.shift()!;
    activeDecodes += 1;

    const img = new window.Image();
    img.referrerPolicy = "no-referrer";
    img.decoding = "async";

    const finish = (ok: boolean) => {
      if (ok) {
        decodedUrlCache.add(task.url);
      }
      inflightPrewarmMap.delete(task.url);
      activeDecodes = Math.max(0, activeDecodes - 1);
      task.resolve(ok);
      drainDecodeQueue(maxConcurrency);
    };

    img.onload = () => {
      if (typeof img.decode === "function") {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(img.naturalWidth > 0));
      } else {
        finish(img.naturalWidth > 0);
      }
    };

    img.onerror = () => finish(false);
    img.src = task.url;
  }
}

function prewarmSingleImage(
  url: string,
  maxConcurrency: number = DEFAULT_DECODE_CONCURRENCY
): Promise<boolean> {
  if (decodedUrlCache.has(url)) {
    return Promise.resolve(true);
  }

  const existing = inflightPrewarmMap.get(url);
  if (existing) {
    return existing;
  }

  const promise = new Promise<boolean>((resolve) => {
    decodeQueue.push({ url, resolve });
    drainDecodeQueue(maxConcurrency);
  });

  inflightPrewarmMap.set(url, promise);
  return promise;
}

// --- DOM-ORDERED ROLLING LOOK-AHEAD REGISTRY ---

interface SeamRegistryEntry {
  readonly element: HTMLElement;
  readonly warm: () => void;
}

const mountedSeams = new Set<SeamRegistryEntry>();

function compareDomOrder(a: SeamRegistryEntry, b: SeamRegistryEntry): number {
  if (a.element === b.element) {
    return 0;
  }
  const relation = a.element.compareDocumentPosition(b.element);
  if (relation & Node.DOCUMENT_POSITION_FOLLOWING) {
    return -1;
  }
  if (relation & Node.DOCUMENT_POSITION_PRECEDING) {
    return 1;
  }
  return 0;
}

function scheduleLookaheadWarm(
  activeElement: HTMLElement,
  lookahead: number
): void {
  if (typeof window === "undefined" || lookahead <= 0) {
    return;
  }

  queueMicrotask(() => {
    const ordered = Array.from(mountedSeams).sort(compareDomOrder);
    const activeIndex = ordered.findIndex(
      (entry) => entry.element === activeElement
    );
    if (activeIndex === -1) {
      return;
    }

    const upcoming = selectLookaheadIndices(
      ordered.length,
      activeIndex,
      lookahead
    );
    for (const idx of upcoming) {
      ordered[idx]?.warm();
    }
  });
}

function findNearestScrollRoot(element: HTMLElement): HTMLElement | null {
  let parent = element.parentElement;
  while (
    parent &&
    parent !== document.documentElement &&
    parent !== document.body
  ) {
    const overflowY = window.getComputedStyle(parent).overflowY;
    if (
      overflowY === "auto" ||
      overflowY === "scroll" ||
      overflowY === "overlay"
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

// --- MEDIA SEAM COMPONENT ---

export interface MediaSeamProps {
  /** Media slot (`<Image>` from `next/image`). */
  readonly children: ReactNode;
  /** Image URL used by the `+2` rolling lookahead pre-warm. */
  readonly prewarmSrc?: string;
  /** Fill parent height (`h-full w-full`) for `next/image` `fill` layouts. */
  readonly fill?: boolean;
}

export function MediaSeam({
  children,
  prewarmSrc,
  fill = false,
}: MediaSeamProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const mediaSlotRef = useRef<HTMLDivElement | null>(null);

  const timings = useMemo(() => computeSeamTimings(), []);
  const palette = useMemo(() => resolveSeamPalette(), []);

  const [state, dispatch] = useReducer(
    transitionMediaSeam,
    { mediaReady: false, reducedMotion: false },
    createInitialMediaSeamState
  );

  // Register in DOM-ordered rolling +2 lookahead registry.
  useEffect(() => {
    const element = frameRef.current;
    if (!element) {
      return;
    }

    const entry: SeamRegistryEntry = {
      element,
      warm: () => {
        if (prewarmSrc) {
          void prewarmSingleImage(prewarmSrc);
        }
      },
    };
    mountedSeams.add(entry);

    return () => {
      mountedSeams.delete(entry);
    };
  }, [prewarmSrc]);

  // Decode nested <img> before the seam begins sweeping to avoid frame-1 hitches.
  useEffect(() => {
    const slot = mediaSlotRef.current;
    const nestedImg = slot?.querySelector("img");
    if (!nestedImg) {
      dispatch({ type: "MEDIA_READY" });
      return;
    }

    let cancelled = false;
    const decodeAndReady = () => {
      if (typeof nestedImg.decode === "function") {
        nestedImg
          .decode()
          .catch(() => {})
          .finally(() => {
            if (!cancelled) {
              dispatch({ type: "MEDIA_READY" });
            }
          });
      } else if (!cancelled) {
        dispatch({ type: "MEDIA_READY" });
      }
    };

    if (nestedImg.complete && nestedImg.naturalWidth > 0) {
      decodeAndReady();
      return () => {
        cancelled = true;
      };
    }

    const handleLoad = () => decodeAndReady();
    const handleError = () => {
      if (!cancelled) {
        dispatch({ type: "MEDIA_READY" });
      }
    };
    nestedImg.addEventListener("load", handleLoad, { once: true });
    nestedImg.addEventListener("error", handleError, { once: true });
    return () => {
      cancelled = true;
      nestedImg.removeEventListener("load", handleLoad);
      nestedImg.removeEventListener("error", handleError);
    };
  }, []);

  // Native IntersectionObserver synced to the focal band (supports window & CoverSheet scroller).
  useEffect(() => {
    const element = frameRef.current;
    if (!element || typeof window === "undefined") {
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      scheduleLookaheadWarm(element, DEFAULT_LOOKAHEAD_COUNT);
      dispatch({ type: "REDUCED_MOTION_ACTIVE" });
      dispatch({
        type: "VIEWPORT_ENTER",
        aboveFold: true,
        reducedMotion: true,
      });
      return;
    }

    const resolvedRoot = findNearestScrollRoot(element);
    const evaluateRect = (rect: DOMRectReadOnly) => {
      if (resolvedRoot) {
        const rootRect = resolvedRoot.getBoundingClientRect();
        return isFrameInRevealZone(
          {
            top: rect.top - rootRect.top,
            bottom: rect.bottom - rootRect.top,
            height: rect.height,
          },
          rootRect.height,
          {
            triggerAt: DEFAULT_TRIGGER_AT,
            minVisibleRatio: DEFAULT_MIN_VISIBLE_RATIO,
          }
        );
      }

      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight;
      return isFrameInRevealZone(rect, viewportHeight, {
        triggerAt: DEFAULT_TRIGGER_AT,
        minVisibleRatio: DEFAULT_MIN_VISIBLE_RATIO,
      });
    };

    const initialEval = evaluateRect(element.getBoundingClientRect());
    if (initialEval.shouldReveal) {
      scheduleLookaheadWarm(element, DEFAULT_LOOKAHEAD_COUNT);
      dispatch({
        type: "VIEWPORT_ENTER",
        aboveFold: initialEval.aboveFold,
        reducedMotion: false,
      });
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      scheduleLookaheadWarm(element, DEFAULT_LOOKAHEAD_COUNT);
      dispatch({
        type: "VIEWPORT_ENTER",
        aboveFold: false,
        reducedMotion: false,
      });
      return;
    }

    let lookaheadTriggered = false;
    const triggerLookaheadOnce = () => {
      if (lookaheadTriggered) {
        return;
      }
      lookaheadTriggered = true;
      scheduleLookaheadWarm(element, DEFAULT_LOOKAHEAD_COUNT);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.1) {
            triggerLookaheadOnce();
          }

          const evaluation = evaluateRect(entry.boundingClientRect);
          if (evaluation.shouldReveal) {
            triggerLookaheadOnce();
            observer.disconnect();
            dispatch({
              type: "VIEWPORT_ENTER",
              aboveFold: evaluation.aboveFold,
              reducedMotion: false,
            });
            return;
          }
        }
      },
      {
        root: resolvedRoot,
        rootMargin: formatRevealRootMargin(DEFAULT_TRIGGER_AT),
        threshold: SEAM_OBSERVER_THRESHOLDS as number[],
      }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Unmount the seam glow overlay once the sweep settles.
  useEffect(() => {
    if (state.phase !== "revealing") {
      return;
    }

    const settleMs = Math.ceil(timings.totalSettleDuration * 1000) + 60;
    const timerId = window.setTimeout(() => {
      dispatch({ type: "ANIMATION_COMPLETE" });
    }, settleMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [state.phase, timings.totalSettleDuration]);

  const isVeiled = state.phase === "veiled";
  const isRevealing = state.phase === "revealing";
  const isRevealed = state.phase === "revealed";

  const containerStyle: CSSProperties = {
    borderRadius: DEFAULT_RADIUS,
    contain: "layout paint style",
  };

  const fillSizeClass = fill ? "h-full w-full" : "w-full";
  const easeCss = useMemo(() => formatCubicBezier(SEAM_SETTLE_EASE), []);
  const biasTransitionCss = useMemo(
    () => `filter ${timings.biasDuration}s ${easeCss} ${timings.biasDelay}s`,
    [timings.biasDuration, timings.biasDelay, easeCss]
  );

  return (
    <div
      ref={frameRef}
      data-media-seam=""
      data-seam-phase={state.phase}
      style={containerStyle}
      className={`relative overflow-hidden bg-transparent ${fillSizeClass}`}
    >
      <motion.div
        initial={state.immediate ? false : { y: "100%" }}
        animate={{ y: isRevealing || isRevealed ? "0%" : "100%" }}
        transition={
          isRevealing
            ? { y: { duration: timings.clipDuration, ease: SEAM_SETTLE_EASE } }
            : { duration: 0 }
        }
        style={{ willChange: isRevealing ? "transform" : "auto" }}
        className={`relative ${fillSizeClass} overflow-hidden`}
      >
        <motion.div
          initial={state.immediate ? false : { y: "-100%" }}
          animate={{ y: isRevealing || isRevealed ? "0%" : "-100%" }}
          transition={
            isRevealing
              ? { y: { duration: timings.clipDuration, ease: SEAM_SETTLE_EASE } }
              : { duration: 0 }
          }
          style={{ willChange: isRevealing ? "transform" : "auto" }}
          className={`relative ${fillSizeClass}`}
        >
          <motion.div
            ref={mediaSlotRef}
            initial={
              state.immediate ? false : { scale: 1.06, y: "3%" }
            }
            animate={{
              scale: isVeiled ? 1.06 : 1,
              y: isVeiled ? "3%" : "0%",
            }}
            transition={
              isRevealing
                ? {
                    scale: {
                      duration: timings.pullDuration,
                      ease: SEAM_SETTLE_EASE,
                    },
                    y: {
                      duration: timings.pullDuration,
                      ease: SEAM_SETTLE_EASE,
                    },
                  }
                : { duration: 0 }
            }
            style={{
              transformOrigin: "50% 100%",
              willChange: isRevealing ? "transform" : "auto",
              filter: isRevealed
                ? "none"
                : isRevealing
                  ? FILM_BIAS_SETTLED_FILTER
                  : FILM_BIAS_INITIAL_FILTER,
              transition: isRevealing ? biasTransitionCss : "none",
            }}
            className={`relative ${fillSizeClass}`}
          >
            {children}
          </motion.div>
        </motion.div>
      </motion.div>

      {isRevealing ? (
        <motion.div
          aria-hidden="true"
          data-seam-edge="active"
          initial={{ y: "100%", opacity: 1 }}
          animate={{ y: "0%", opacity: 0 }}
          transition={{
            y: { duration: timings.clipDuration, ease: SEAM_SETTLE_EASE },
            opacity: {
              delay: timings.seamFadeDelay,
              duration: timings.seamFadeDuration,
              ease: SEAM_FADE_EASE,
            },
          }}
          style={{ willChange: "transform, opacity" }}
          className="pointer-events-none absolute inset-0 z-10"
        >
          <div
            style={{
              backgroundColor: palette.edgeColor,
              boxShadow: palette.glowShadow,
            }}
            className="absolute left-0 top-0 h-[2px] w-full"
          />
          <div
            style={{
              top: "1px",
              height: "clamp(40px, 7vw, 120px)",
              backgroundImage: palette.tailGradient,
            }}
            className="pointer-events-none absolute left-0 w-full"
          />
        </motion.div>
      ) : null}
    </div>
  );
}
