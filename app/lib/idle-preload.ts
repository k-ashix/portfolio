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
  "Tab",
]);

/**
 * Invokes `callback` once on the first user scroll/navigation intent (or
 * immediately if the page is already scrolled below `y = 0`), keeping idle
 * initial page loads free of deferred chunks while warming on real input.
 */
export function onFirstScrollOrIntent(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  let fired = false;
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
    window.removeEventListener("scroll", trigger);
    window.removeEventListener("wheel", trigger);
    window.removeEventListener("touchstart", trigger);
    window.removeEventListener("keydown", onKeyDown);
  };

  if (window.scrollY > 0) {
    trigger();
    return cleanup;
  }

  window.addEventListener("scroll", trigger, { once: true, passive: true });
  window.addEventListener("wheel", trigger, { once: true, passive: true });
  window.addEventListener("touchstart", trigger, { once: true, passive: true });
  window.addEventListener("keydown", onKeyDown, { passive: true });

  return cleanup;
}

/**
 * Invokes `callback` once when `element` enters `rootMargin` proximity OR on
 * the first user scroll/navigation intent — whichever occurs first.
 */
export function onElementProximityOrIntent(
  element: Element | null,
  rootMargin: string,
  callback: () => void
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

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
  }

  cancelIntent = onFirstScrollOrIntent(trigger);

  return () => {
    cancelIntent?.();
    observer?.disconnect();
  };
}
