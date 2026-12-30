/**
 * Schedules a non-blocking background task using `requestIdleCallback` when
 * available, falling back to a short timeout, and returns a cancel callback.
 */
export function scheduleBackgroundTask(
  task: () => void,
  timeoutMs = 500
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const win = window as Window & {
    requestIdleCallback?: (
      cb: () => void,
      opts?: { timeout: number }
    ) => number;
    cancelIdleCallback?: (id: number) => void;
  };

  if (typeof win.requestIdleCallback === "function") {
    const idleId = win.requestIdleCallback(task, { timeout: timeoutMs });
    return () => {
      win.cancelIdleCallback?.(idleId);
    };
  }

  const timerId = window.setTimeout(task, timeoutMs);
  return () => {
    window.clearTimeout(timerId);
  };
}

const NAVIGATION_KEYS = new Set([
  "ArrowDown",
  "PageDown",
  "End",
  " ",
  "Spacebar",
]);

/**
 * Invokes `callback` once on the first user scroll/navigation intent (or
 * on the next frame if the page loaded scrolled below `y = 0`), keeping idle
 * initial page loads free of deferred chunks and synchronous `scrollY` reflows.
 */
export function onFirstScrollOrIntent(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  let fired = false;
  let rafId: number | null = null;

  const trigger = () => {
    if (fired) return;
    fired = true;
    cleanup();
    callback();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (NAVIGATION_KEYS.has(event.key)) {
      trigger();
    }
  };

  const cleanup = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener("scroll", trigger);
    window.removeEventListener("wheel", trigger);
    window.removeEventListener("touchmove", trigger);
    window.removeEventListener("keydown", onKeyDown);
  };

  window.addEventListener("scroll", trigger, { once: true, passive: true });
  window.addEventListener("wheel", trigger, { once: true, passive: true });
  window.addEventListener("touchmove", trigger, { once: true, passive: true });
  window.addEventListener("keydown", onKeyDown, { passive: true });

  // Defer the initial scrollY read to the next animation frame so multiple
  // sections mounting together do not force synchronous layout after styles write.
  rafId = window.requestAnimationFrame(() => {
    rafId = null;
    if (window.scrollY > 0) {
      trigger();
    }
  });

  return cleanup;
}

export interface ElementProximityOptions {
  mode?: "proximity" | "proximity-or-intent";
}

/**
 * Invokes `callback` once when `element` enters `rootMargin` proximity (and,
 * when `mode` is `"proximity-or-intent"` [default], also on the first user
 * scroll/navigation intent — whichever occurs first).
 */
export function onElementProximityOrIntent(
  element: Element | null,
  rootMargin: string,
  callback: () => void,
  options?: ElementProximityOptions
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const mode = options?.mode ?? "proximity-or-intent";
  let fired = false;
  let cancelIntent: (() => void) | null = null;
  let observer: IntersectionObserver | null = null;

  const trigger = () => {
    if (fired) return;
    fired = true;
    cancelIntent?.();
    cancelIntent = null;
    observer?.disconnect();
    observer = null;
    callback();
  };

  if (element && typeof IntersectionObserver !== "undefined") {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          trigger();
        }
      },
      { rootMargin }
    );
    observer.observe(element);
  } else if (
    mode === "proximity" &&
    typeof IntersectionObserver === "undefined"
  ) {
    trigger();
  }

  if (mode !== "proximity") {
    cancelIntent = onFirstScrollOrIntent(trigger);
  }

  return () => {
    cancelIntent?.();
    observer?.disconnect();
  };
}
