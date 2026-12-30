"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";
import {
  DEFAULT_DECODE_CONCURRENCY,
  DEFAULT_LOOKAHEAD_COUNT,
  DEFAULT_RADIUS,
  selectLookaheadIndices,
} from "./mediaSeam.engine";

// --- SCROLL-SCRUBBED UPWARD REVEAL CONSTANTS ---

const REVEAL_START = "top 96%";
const REVEAL_END = "top 46%";
const REVEAL_FROM_CLIP = "inset(24% 0% 0% 0%)";
const REVEAL_TO_CLIP = "inset(0% 0% 0% 0%)";
const REVEAL_FROM_OPACITY = 0.48;
const REVEAL_FROM_SCALE = 1.045;
const REVEAL_FROM_Y = 18;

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

/**
 * Scroll-scrubbed upward (`clipPath` bottom -> top) media reveal powered by
 * `GSAP ScrollTrigger` synced directly to `Lenis` (`scrub: true`, no double
 * smoothing, GPU `force3D`). Starts partially visible (`opacity: 0.48`) to
 * avoid blank flashes during fast scroll, and settles immediately under
 * `prefers-reduced-motion: reduce`.
 */
export function MediaSeam({
  children,
  prewarmSrc,
  fill = false,
}: MediaSeamProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const mediaSlotRef = useRef<HTMLDivElement | null>(null);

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

  // Bind scroll-scrubbed upward reveal via GSAP ScrollTrigger.
  useEffect(() => {
    const frame = frameRef.current;
    const slot = mediaSlotRef.current;
    if (!frame || !slot || typeof window === "undefined") {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      scheduleLookaheadWarm(frame, DEFAULT_LOOKAHEAD_COUNT);
      return;
    }

    let disposed = false;
    let ctx: gsap.Context | null = null;
    let refreshHandler: (() => void) | null = null;
    let rafId: number | null = null;
    let portalObserver: IntersectionObserver | null = null;
    const nestedImg = slot.querySelector("img");

    const attachSeam = (knownScroller?: HTMLElement | null) => {
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
        ([gsapModule, scrollTriggerModule]) => {
          if (disposed) {
            return;
          }

          const gsapLib = gsapModule.default;
          const { ScrollTrigger } = scrollTriggerModule;
          gsapLib.registerPlugin(ScrollTrigger);

          const scroller =
            knownScroller !== undefined
              ? knownScroller
              : findNearestScrollRoot(frame);

          ctx = gsapLib.context(() => {
            gsapLib.fromTo(
              slot,
              {
                clipPath: REVEAL_FROM_CLIP,
                opacity: REVEAL_FROM_OPACITY,
                scale: REVEAL_FROM_SCALE,
                y: REVEAL_FROM_Y,
                force3D: true,
              },
              {
                clipPath: REVEAL_TO_CLIP,
                opacity: 1,
                scale: 1,
                y: 0,
                ease: "none",
                force3D: true,
                scrollTrigger: {
                  trigger: frame,
                  scroller: scroller ?? undefined,
                  start: REVEAL_START,
                  end: REVEAL_END,
                  scrub: true,
                  invalidateOnRefresh: true,
                  onEnter: () => {
                    scheduleLookaheadWarm(frame, DEFAULT_LOOKAHEAD_COUNT);
                  },
                },
              }
            );
          }, frame);

          // Natural-aspect images change height once loaded; refresh trigger geometry.
          if (nestedImg && !nestedImg.complete) {
            refreshHandler = () => {
              if (!disposed) {
                ScrollTrigger.refresh();
              }
            };
            nestedImg.addEventListener("load", refreshHandler, { once: true });
          }
        }
      );
    };

    const isInsideCoverSheet = Boolean(
      frame.closest("[data-cover-sheet-portal]")
    );
    let cancelProximity: (() => void) | null = null;
    if (isInsideCoverSheet) {
      // Yield past CoverSheet's opening paint and only bind ScrollTrigger for
      // story media visible/near `.cover-sheet-scroll`'s viewport.
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (disposed) return;

        const portalScroller =
          frame.closest<HTMLElement>(".cover-sheet-scroll") ??
          findNearestScrollRoot(frame);

        if (typeof IntersectionObserver === "undefined") {
          attachSeam(portalScroller);
          return;
        }

        portalObserver = new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              portalObserver?.disconnect();
              portalObserver = null;
              attachSeam(portalScroller);
            }
          },
          { root: portalScroller, rootMargin: "350px 0px" }
        );
        portalObserver.observe(frame);
      });
    } else {
      cancelProximity = onElementProximityOrIntent(
        frame,
        "200px 0px",
        () => attachSeam(),
        { mode: "proximity" }
      );
    }

    return () => {
      disposed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      portalObserver?.disconnect();
      cancelProximity?.();
      if (nestedImg && refreshHandler) {
        nestedImg.removeEventListener("load", refreshHandler);
      }
      ctx?.revert();
    };
  }, []);

  const containerStyle: CSSProperties = {
    borderRadius: DEFAULT_RADIUS,
    contain: "layout paint style",
  };

  const fillSizeClass = fill ? "h-full w-full" : "w-full";

  return (
    <div
      ref={frameRef}
      data-media-seam=""
      style={containerStyle}
      className={`relative overflow-hidden bg-transparent ${fillSizeClass}`}
    >
      <div
        ref={mediaSlotRef}
        style={{
          transformOrigin: "50% 100%",
          willChange: "transform, opacity, clip-path",
        }}
        className={`relative ${fillSizeClass}`}
      >
        {children}
      </div>
    </div>
  );
}
