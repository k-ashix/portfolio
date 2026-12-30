/**
 * One rAF loop, one passive scroll listener, one IntersectionObserver for
 * every LiquidText instance on the page.
 *
 * Why a driver instead of a listener per component: a page can hold a dozen
 * of these, and a listener + rAF per instance multiplies work.
 *
 * Why two phases: every visible task reads its geometry first, then every
 * task writes styles. One `update()` per instance alternates read, write,
 * read, write — and each write invalidates the geometry the next instance is
 * about to read, so the browser lays out once per instance per frame. Batched,
 * it lays out once per frame no matter how many instances are on screen.
 */

import { LIQUID } from "./liquid-math";

/** The observer margin and the engine's own reach must be the same number. */
const REACH_MARGIN = `${LIQUID.reach * 100}% 0px ${LIQUID.reach * 100}% 0px`;

export interface LiquidTask {
  /** Geometry and layout reads only. Must not write styles. */
  measure(viewport: number): void;
  /** Style writes only. */
  paint(viewport: number): void;
  /** Called on resize: re-measure whatever was cached. */
  invalidate?(): void;
}

interface Entry {
  task: LiquidTask;
  visible: boolean;
}

const registry = new Map<Element, Entry>();

let observer: IntersectionObserver | null = null;
let frame = 0;
let bound = false;

function flush() {
  frame = 0;
  if (registry.size === 0) return;
  const viewport = window.innerHeight || 1;
  for (const entry of registry.values()) {
    if (entry.visible) entry.task.measure(viewport);
  }
  for (const entry of registry.values()) {
    if (entry.visible) entry.task.paint(viewport);
  }
}

function requestFlush() {
  if (typeof window === "undefined" || frame !== 0) return;
  frame = window.requestAnimationFrame(flush);
}

/** Ask for a frame from outside the driver (fonts loading, media queries). */
export function requestLiquidFlush() {
  requestFlush();
}

function onResize() {
  for (const entry of registry.values()) entry.task.invalidate?.();
  requestFlush();
}

function bind() {
  if (bound || typeof window === "undefined") return;
  bound = true;
  // Capture phase so nested scroll containers work too, not just the document.
  document.addEventListener("scroll", requestFlush, {
    passive: true,
    capture: true,
  });
  window.addEventListener("resize", onResize, { passive: true });
}

function unbind() {
  if (!bound) return;
  bound = false;
  document.removeEventListener("scroll", requestFlush, {
    capture: true,
  } as EventListenerOptions);
  window.removeEventListener("resize", onResize);
  if (frame !== 0) {
    window.cancelAnimationFrame(frame);
    frame = 0;
  }
}

function ensureObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === "undefined") return null;
  if (observer) return observer;
  observer = new IntersectionObserver(
    (entries) => {
      const leaving: Entry[] = [];
      let hasVisibleChange = false;

      for (const entry of entries) {
        const record = registry.get(entry.target);
        if (!record) continue;
        const wasVisible = record.visible;
        record.visible = entry.isIntersecting;
        if (record.visible || wasVisible) {
          hasVisibleChange = true;
        }
        // One last frame on the way out: a fast scroll would otherwise leave
        // words frozen mid-blur, and an invisible task is never painted again.
        if (wasVisible && !record.visible) {
          leaving.push(record);
        }
      }

      if (leaving.length > 0) {
        const viewport = window.innerHeight || 1;
        for (const record of leaving) record.task.measure(viewport);
        for (const record of leaving) record.task.paint(viewport);
      }

      if (hasVisibleChange) {
        requestFlush();
      }
    },
    { rootMargin: REACH_MARGIN }
  );
  return observer;
}

/**
 * Register an element whose task should run on scroll while it is near the
 * viewport. Starts `visible: false` when IntersectionObserver is available so
 * offscreen instances (e.g. inside CoverSheet) stay cold until observed.
 */
export function registerLiquidTask(el: Element, task: LiquidTask): () => void {
  const io = ensureObserver();
  registry.set(el, { task, visible: io === null });

  bind();
  if (io) {
    io.observe(el);
  } else {
    requestFlush();
  }

  return () => {
    registry.delete(el);
    io?.unobserve(el);
    if (registry.size === 0) {
      observer?.disconnect();
      observer = null;
      unbind();
    }
  };
}
