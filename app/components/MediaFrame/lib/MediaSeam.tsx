"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import {
  getRevealPose,
  getRevealTransform,
  REVEAL_MOTION,
} from "./mediaSeam.engine";

// --- SHARED SCROLL COORDINATOR ---

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

interface SeamInstance {
  readonly host: HTMLElement;
  readonly frame: HTMLElement;
  readonly range: number;
  clips: HTMLElement[];
  lastTransform: string;
}

const activeInstances = new Set<SeamInstance>();
let reducedMotionQuery: MediaQueryList | null = null;
let listenersBound = false;
let resizeRaf = 0;

/** Finds ancestor elements that clip and scroll a media frame. */
function collectScrollClips(root: HTMLElement): HTMLElement[] {
  const clips: HTMLElement[] = [];
  let node = root.parentElement;

  while (node && node !== document.body && node !== document.documentElement) {
    const overflowY = window.getComputedStyle(node).overflowY;
    if (
      (overflowY === "auto" ||
        overflowY === "scroll" ||
        overflowY === "overlay") &&
      node.scrollHeight > node.clientHeight
    ) {
      clips.push(node);
    }
    node = node.parentElement;
  }

  return clips;
}

/**
 * Single two-phase pass across every mounted `MediaSeam`:
 *   1. Read all layout rects first (no interleaved writes / layout thrashing)
 *   2. Write GPU-promoted transforms together in the same frame as scroll
 */
function flushAll(): void {
  if (activeInstances.size === 0 || reducedMotionQuery?.matches) return;

  const viewportBottom = window.innerHeight;
  const clipBottomCache = new Map<HTMLElement, number>();
  const pendingWrites: Array<{ instance: SeamInstance; transform: string }> =
    [];

  // Phase 1: read all geometry.
  for (const instance of activeInstances) {
    let visibleBottom = viewportBottom;

    for (const clip of instance.clips) {
      if (!clip.isConnected) continue;
      let clipBottom = clipBottomCache.get(clip);
      if (clipBottom === undefined) {
        clipBottom = clip.getBoundingClientRect().bottom;
        clipBottomCache.set(clip, clipBottom);
      }
      visibleBottom = Math.min(visibleBottom, clipBottom);
    }

    const top =
      instance.host.getBoundingClientRect().top + instance.frame.offsetTop;
    const pose = getRevealPose(top, visibleBottom, instance.range);
    const nextTransform = `${getRevealTransform(pose)} translateZ(0)`;

    if (instance.lastTransform !== nextTransform) {
      pendingWrites.push({ instance, transform: nextTransform });
    }
  }

  // Phase 2: write all changed transforms.
  for (const write of pendingWrites) {
    write.instance.lastTransform = write.transform;
    write.instance.frame.style.transform = write.transform;
  }
}

function refreshAllClipsAndFlush(): void {
  resizeRaf = 0;
  for (const instance of activeInstances) {
    instance.clips = collectScrollClips(instance.host);
  }
  flushAll();
}

function handleResize(): void {
  if (resizeRaf) return;
  resizeRaf = window.requestAnimationFrame(refreshAllClipsAndFlush);
}

function handleReducedMotionChange(): void {
  const reduced = Boolean(reducedMotionQuery?.matches);

  for (const instance of activeInstances) {
    if (reduced) {
      instance.host.dataset.revealArmed = "false";
      instance.frame.style.transform = "";
      instance.frame.style.willChange = "auto";
      instance.lastTransform = "";
    } else {
      instance.host.dataset.revealArmed = "true";
      instance.frame.style.willChange = "transform";
    }
  }

  if (!reduced) {
    flushAll();
  }
}

function bindSharedListeners(): void {
  if (listenersBound) return;
  listenersBound = true;
  reducedMotionQuery = window.matchMedia(REDUCED_MOTION_QUERY);

  // Capture catches scroll events from both window and `.cover-sheet-scroll`.
  // Running `flushAll` directly avoids a 1-frame lag behind Lenis.
  window.addEventListener("scroll", flushAll, {
    capture: true,
    passive: true,
  });
  window.addEventListener("resize", handleResize);
  reducedMotionQuery.addEventListener("change", handleReducedMotionChange);
}

function unbindSharedListenersIfEmpty(): void {
  if (activeInstances.size > 0 || !listenersBound) return;
  listenersBound = false;

  if (resizeRaf) {
    window.cancelAnimationFrame(resizeRaf);
    resizeRaf = 0;
  }

  window.removeEventListener("scroll", flushAll, { capture: true });
  window.removeEventListener("resize", handleResize);
  reducedMotionQuery?.removeEventListener("change", handleReducedMotionChange);
  reducedMotionQuery = null;
}

// --- SHARED SCROLL COORDINATOR (END) ---

// --- MEDIA SEAM COMPONENT ---

export interface MediaSeamProps {
  /** Media slot (`<Image>` from `next/image`). */
  readonly children: ReactNode;
  /** Scroll distance, in pixels, over which the image unfolds. Defaults to `420`. */
  readonly range?: number;
  /** Fill parent height (`h-full w-full`) for `next/image` `fill` layouts. */
  readonly fill?: boolean;
}

/**
 * Scroll-linked unfold reveal: media starts scaled down and tilted back
 * (`scale(0.8) rotateX(40deg)`) and unfolds linearly to flat as its top edge
 * travels into view. Remains flat without JavaScript and under
 * `prefers-reduced-motion: reduce`.
 */
export function MediaSeam({
  children,
  range = REVEAL_MOTION.range,
  fill = false,
}: MediaSeamProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const host = hostRef.current;
    const frame = frameRef.current;
    if (!host || !frame) return;

    bindSharedListeners();

    const instance: SeamInstance = {
      host,
      frame,
      range,
      clips: collectScrollClips(host),
      lastTransform: "",
    };

    activeInstances.add(instance);

    if (reducedMotionQuery?.matches) {
      host.dataset.revealArmed = "false";
      frame.style.willChange = "auto";
    } else {
      host.dataset.revealArmed = "true";
      frame.style.willChange = "transform";
      flushAll();
    }

    // Recompute scroll clip heights once natural-aspect images finish decoding.
    const nestedImg = frame.querySelector("img");
    const onImgLoad = () => handleResize();
    if (nestedImg && !nestedImg.complete) {
      nestedImg.addEventListener("load", onImgLoad, { once: true });
    }

    return () => {
      if (nestedImg) {
        nestedImg.removeEventListener("load", onImgLoad);
      }
      activeInstances.delete(instance);
      delete host.dataset.revealArmed;
      frame.style.transform = "";
      frame.style.willChange = "auto";
      unbindSharedListenersIfEmpty();
    };
  }, [range]);

  const fillSizeClass = fill ? "h-full w-full" : "w-full";

  return (
    <div
      ref={hostRef}
      style={{ contain: "layout style" }}
      className={`relative ${fillSizeClass}`}
    >
      <div
        ref={frameRef}
        data-media-seam=""
        style={{
          transformOrigin: "50% 50%",
          backfaceVisibility: "hidden",
        }}
        className={`relative overflow-hidden bg-transparent ${fillSizeClass}`}
      >
        {children}
      </div>
    </div>
  );
}

// --- MEDIA SEAM COMPONENT (END) ---
