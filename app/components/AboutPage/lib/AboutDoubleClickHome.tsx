"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { exitAboutWithTransition } from "@/app/lib/about-route-transition";

const TABLET_OR_DESKTOP_QUERY = "(min-width: 640px)";
const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const DOUBLE_TAP_WINDOW_MS = 380;
const DOUBLE_TAP_MAX_DIST_PX = 40;
const TAP_MAX_DRIFT_PX = 10;

const IGNORED_TARGET_SELECTOR = [
  "a",
  "button",
  "input",
  "textarea",
  "select",
  "label",
  "summary",
  "[role='button']",
  "[role='link']",
  "[contenteditable='true']",
  "header",
  "footer",
  "nav",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "span",
  "code",
  "pre",
  "img",
  "svg",
  "time",
  ".about-chip",
  ".about-heatmap-scroll",
].join(", ");

function isEmptyAboutSpace(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(IGNORED_TARGET_SELECTOR)) return false;
  if (!target.closest(".about-page") && target !== document.body) return false;
  return !window.getSelection()?.toString().trim();
}

/**
 * Desktop and tablet shortcut (`>= 640px`, disabled on mobile):
 * double-clicking (mouse/trackpad) or double-tapping (touch/pen) empty
 * non-interactive space on `/about` returns to `/` with the exit uncover transition.
 */
export function AboutDoubleClickHome() {
  const router = useRouter();

  useEffect(() => {
    const tabletOrDesktopQuery = window.matchMedia(TABLET_OR_DESKTOP_QUERY);
    const finePointerQuery = window.matchMedia(FINE_POINTER_QUERY);

    let activeDown: { x: number; y: number; pointerId: number } | null = null;
    let lastTap: { time: number; x: number; y: number } | null = null;

    const handleDoubleClick = (event: MouseEvent) => {
      if (!tabletOrDesktopQuery.matches || !finePointerQuery.matches) return;
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (!isEmptyAboutSpace(event.target)) return;

      lastTap = null;
      exitAboutWithTransition("/", router);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (
        !tabletOrDesktopQuery.matches ||
        !event.isPrimary ||
        (event.pointerType !== "touch" && event.pointerType !== "pen")
      ) {
        activeDown = null;
        return;
      }
      activeDown = {
        x: event.clientX,
        y: event.clientY,
        pointerId: event.pointerId,
      };
    };

    const handlePointerCancel = () => {
      activeDown = null;
    };

    const handlePointerUp = (event: PointerEvent) => {
      const start = activeDown;
      activeDown = null;

      if (
        !start ||
        !tabletOrDesktopQuery.matches ||
        !event.isPrimary ||
        event.pointerId !== start.pointerId ||
        (event.pointerType !== "touch" && event.pointerType !== "pen")
      ) {
        return;
      }

      // Ignore scroll/drag gestures so swiping never counts as a tap.
      if (
        Math.hypot(event.clientX - start.x, event.clientY - start.y) >
        TAP_MAX_DRIFT_PX
      ) {
        lastTap = null;
        return;
      }

      if (!isEmptyAboutSpace(event.target)) {
        lastTap = null;
        return;
      }

      const now = performance.now();
      if (
        lastTap &&
        now - lastTap.time <= DOUBLE_TAP_WINDOW_MS &&
        Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) <=
          DOUBLE_TAP_MAX_DIST_PX
      ) {
        lastTap = null;
        exitAboutWithTransition("/", router);
        return;
      }

      lastTap = { time: now, x: event.clientX, y: event.clientY };
    };

    document.addEventListener("dblclick", handleDoubleClick);
    document.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    document.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("pointercancel", handlePointerCancel, {
      passive: true,
    });

    return () => {
      document.removeEventListener("dblclick", handleDoubleClick);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [router]);

  return null;
}
