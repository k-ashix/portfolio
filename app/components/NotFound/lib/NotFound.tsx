"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  WheelEvent as ReactWheelEvent,
} from "react";
import { setNavbarSuppressToken } from "@/app/lib/navbar-suppress";
import { NOT_FOUND_FIELD_STYLE } from "./notFoundFields";
import { NotFoundPlateBody } from "./notFoundForms";
import { notFoundPlateAt, notFoundPlatesForTheme } from "./notFoundPlates";
import { useNotFoundLayers } from "./useNotFoundLayers";
import { useNotFoundClock } from "./useNotFoundClock";
import type { NotFoundProps } from "./notFoundTypes";
import "./NotFound.css";

type ActiveShade = "dark" | "light";

const DOUBLE_TAP_WINDOW_MS = 380;
const DOUBLE_TAP_MAX_DIST_PX = 40;
const SWIPE_THRESHOLD_PX = 48;
const WHEEL_MIN_DELTA = 14;
const WHEEL_COOLDOWN_MS = 420;
const WHEEL_FAST_COOLDOWN_MS = 220;
const WHEEL_FAST_DELTA = 90;
const EXIT_NAV_DELAY_MS = 500;
const REDUCE_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function readDocumentShade(): ActiveShade {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "light"
    ? "light"
    : "dark";
}

// --- MEMOIZED PLATE ---

const NotFoundPlate = memo(function NotFoundPlate({
  plateIndex,
  theme,
  className,
  hidden,
}: {
  plateIndex: number;
  theme: ActiveShade;
  className: string;
  hidden: boolean;
}) {
  const plate = notFoundPlateAt(plateIndex, theme);
  return (
    <section
      className={className}
      style={NOT_FOUND_FIELD_STYLE[plate.field]}
      aria-hidden={hidden || undefined}
    >
      <NotFoundPlateBody plate={plate} />
    </section>
  );
});

// --- MEMOIZED PLATE (END) ---

// --- NOT-FOUND STAGE ---

export function NotFound({
  interval = 5200,
  start = "random",
  className,
}: NotFoundProps) {
  const [theme, setTheme] = useState<ActiveShade>("dark");
  const [isLeaving, setIsLeaving] = useState(false);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(
    null
  );
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const wheelLockUntilRef = useRef(0);
  const exitTimerRef = useRef<number | null>(null);
  const didNavigateRef = useRef(false);

  useEffect(() => {
    const sync = () => setTheme(readDocumentShade());
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const totalPlates = notFoundPlatesForTheme(theme).length;
  const { index, step } = useNotFoundClock({
    total: totalPlates,
    interval,
    start,
    paused: isLeaving,
  });
  const { displayed, phase } = useNotFoundLayers(index);
  const gate = notFoundPlateAt(displayed, theme);
  const livePos = (index % totalPlates) + 1;
  const shown = String(livePos).padStart(2, "0");

  useEffect(() => {
    setNavbarSuppressToken("not-found", true);
    return () => {
      setNavbarSuppressToken("not-found", false);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const handleStagePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      swipeStartRef.current = { x: event.clientX, y: event.clientY };
    },
    []
  );

  const finishExitNavigation = useCallback(() => {
    if (didNavigateRef.current) return;
    didNavigateRef.current = true;
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    window.location.assign("/");
  }, []);

  // Keep the 404 plate visible as it softly yields to "/" (no blank black curtain).
  const goHome = useCallback(() => {
    if (isLeaving || didNavigateRef.current) return;
    if (window.matchMedia(REDUCE_MOTION_QUERY).matches) {
      finishExitNavigation();
      return;
    }
    setIsLeaving(true);
    exitTimerRef.current = window.setTimeout(
      finishExitNavigation,
      EXIT_NAV_DELAY_MS
    );
  }, [finishExitNavigation, isLeaving]);

  const isHomeLinkTarget = (target: EventTarget | null) =>
    target instanceof Element && target.closest("a") !== null;

  // Touch/pen: horizontal swipe changes frame; double-tap navigates home.
  const handleStagePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      if (isHomeLinkTarget(event.target)) return;

      const startPoint = swipeStartRef.current;
      swipeStartRef.current = null;
      if (startPoint) {
        const dx = event.clientX - startPoint.x;
        const dy = event.clientY - startPoint.y;
        if (
          Math.abs(dx) >= SWIPE_THRESHOLD_PX &&
          Math.abs(dx) > Math.abs(dy) * 1.2
        ) {
          lastTapRef.current = null;
          step(dx < 0 ? 1 : -1);
          return;
        }
      }

      const now = event.timeStamp;
      const prev = lastTapRef.current;
      if (
        prev &&
        now - prev.time <= DOUBLE_TAP_WINDOW_MS &&
        Math.hypot(event.clientX - prev.x, event.clientY - prev.y) <=
          DOUBLE_TAP_MAX_DIST_PX
      ) {
        lastTapRef.current = null;
        goHome();
        return;
      }

      lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };
    },
    [goHome, step]
  );

  // Desktop: scroll wheel changes frame with velocity-aware pacing.
  const handleStageWheel = useCallback(
    (event: ReactWheelEvent<HTMLElement>) => {
      const dominantDelta =
        Math.abs(event.deltaY) >= Math.abs(event.deltaX)
          ? event.deltaY
          : event.deltaX;
      if (Math.abs(dominantDelta) < WHEEL_MIN_DELTA) return;

      const now = performance.now();
      if (now < wheelLockUntilRef.current) return;

      const isFast = Math.abs(dominantDelta) >= WHEEL_FAST_DELTA;
      wheelLockUntilRef.current =
        now + (isFast ? WHEEL_FAST_COOLDOWN_MS : WHEEL_COOLDOWN_MS);
      step(dominantDelta > 0 ? 1 : -1);
    },
    [step]
  );

  // Desktop: double-click anywhere outside links returns home.
  const handleDoubleClick = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      if (isHomeLinkTarget(event.target)) return;
      goHome();
    },
    [goHome]
  );

  const handleHomeLinkClick = useCallback(
    (event: ReactMouseEvent<HTMLAnchorElement>) => {
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return;
      }
      event.preventDefault();
      goHome();
    },
    [goHome]
  );

  const plateClass =
    phase === "out"
      ? "nf-plate nf-plate-out"
      : phase === "in"
        ? "nf-plate nf-plate-in"
        : "nf-plate";

  return (
    <main
      className={`not-found${isLeaving ? " is-leaving" : ""}${className ? ` ${className}` : ""}`}
      style={NOT_FOUND_FIELD_STYLE[gate.field]}
      onPointerDown={handleStagePointerDown}
      onPointerUp={handleStagePointerUp}
      onWheel={handleStageWheel}
      onDoubleClick={handleDoubleClick}
    >
      <h1 className="sr-only">404, nothing here</h1>
      <div
        className="paper-texture pointer-events-none absolute inset-0 z-50"
        aria-hidden="true"
      />
      <p className="sr-only">
        This address does not resolve to a page. Double-click on desktop or
        double-tap on touch devices to return home. Scroll on desktop or swipe
        on touch devices to browse frames.
      </p>

      <div className="nf-top">
        <Link
          href="/"
          className="nf-top-mark"
          aria-label="404 — return home"
          onClick={handleHomeLinkClick}
        >
          404
        </Link>
      </div>

      <div
        className="nf-stage"
        role="region"
        aria-label="404 typographic sequence"
      >
        <NotFoundPlate
          key={displayed}
          plateIndex={displayed}
          theme={theme}
          className={plateClass}
          hidden={false}
        />

        <span className="nf-crop nf-crop-a" aria-hidden="true" />
        <span className="nf-crop nf-crop-b" aria-hidden="true" />
        <span className="nf-crop nf-crop-c" aria-hidden="true" />
        <span className="nf-crop nf-crop-d" aria-hidden="true" />
      </div>

      <div className="nf-bot">
        <div className="nf-folio">
          <div className="nf-folio-meta">
            <span className="nf-folio-label">
              frame <b>{shown}</b> / {totalPlates}
            </span>
            <span className="nf-hint nf-hint-touch">
              Double-tap to go home · Swipe to browse
            </span>
            <span className="nf-hint nf-hint-desktop">
              Double-click to go home · Scroll to browse
            </span>
          </div>
          <span
            className="nf-rail"
            aria-hidden="true"
            style={
              {
                "--done": livePos / totalPlates,
              } as CSSProperties
            }
          />
        </div>
      </div>
    </main>
  );
}

// --- NOT-FOUND STAGE (END) ---
