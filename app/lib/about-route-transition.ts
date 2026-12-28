"use client";

type RouterLike = {
  push: (href: string) => void;
};

type ClickEventLike = {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  preventDefault: () => void;
};

const ROUTE_EXIT_ATTR = "routeTransition";
const ROUTE_EXIT_VALUE = "exit-about";
const RESOLVE_TIMEOUT_MS = 450;

let pendingResolve: (() => void) | null = null;
let fallbackTimerId: number | null = null;

function flushPendingResolve() {
  if (fallbackTimerId !== null) {
    window.clearTimeout(fallbackTimerId);
    fallbackTimerId = null;
  }
  const resolve = pendingResolve;
  pendingResolve = null;
  resolve?.();
}

/**
 * Signal that the destination route has committed to the DOM so an active
 * `/about` exit View Transition can capture the incoming screen underneath.
 */
export function notifyAboutExited() {
  flushPendingResolve();
}

/**
 * Navigate away from `/about` while keeping a GPU snapshot of `/about` sliding
 * out left-to-right above the incoming route. Falls back directly to `router.push`
 * when View Transitions are unavailable, reduced motion is active, or not on `/about`.
 */
export function exitAboutWithTransition(href: string, router: RouterLike) {
  if (typeof window === "undefined" || window.location.pathname !== "/about") {
    router.push(href);
    return;
  }

  const root = document.documentElement;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const themeSwitching = root.getAttribute("data-theme-switching") === "true";

  if (
    typeof document.startViewTransition !== "function" ||
    reducedMotion ||
    themeSwitching ||
    pendingResolve !== null
  ) {
    router.push(href);
    return;
  }

  root.dataset[ROUTE_EXIT_ATTR] = ROUTE_EXIT_VALUE;

  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        pendingResolve = resolve;
        fallbackTimerId = window.setTimeout(
          flushPendingResolve,
          RESOLVE_TIMEOUT_MS
        );
        router.push(href);
      })
  );

  void transition.finished.finally(() => {
    flushPendingResolve();
    if (root.dataset[ROUTE_EXIT_ATTR] === ROUTE_EXIT_VALUE) {
      delete root.dataset[ROUTE_EXIT_ATTR];
    }
  });
}

function isPlainLeftClick(event: ClickEventLike): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Intercept a plain left click leaving `/about` and run the scoped exit View
 * Transition. Returns true when handled so callers can return early.
 */
export function interceptAboutExitClick(
  event: ClickEventLike,
  href: string,
  router: RouterLike
): boolean {
  if (
    typeof window === "undefined" ||
    window.location.pathname !== "/about" ||
    href === "/about" ||
    !isPlainLeftClick(event)
  ) {
    return false;
  }

  event.preventDefault();
  exitAboutWithTransition(href, router);
  return true;
}
