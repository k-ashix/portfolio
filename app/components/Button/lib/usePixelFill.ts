"use client";

import { useCallback, useEffect, useRef } from "react";
import type gsap from "gsap";
import {
  PIXEL_COLS,
  PIXEL_DURATION_S,
  PIXEL_MAX_FRAME,
  PIXEL_ROWS,
  isPixelMaskDecoded,
  pixelSCurve,
  preloadPixelMask,
} from "@/app/lib/pixel-mask";
import "./PixelButton.css";

// Desktop viewport threshold (> 991px) for the dithered pixel-mask hover
const DESKTOP_MIN_WIDTH_PX = 992;

function sizePixelGrid(host: HTMLElement, bg: HTMLElement) {
  const { width, height } = host.getBoundingClientRect();
  if (!width || !height) return;

  const dpr = window.devicePixelRatio || 1;
  const unit = Math.max((width + 2) / PIXEL_COLS, (height + 2) / PIXEL_ROWS);
  const snappedUnit = Math.ceil(unit * dpr) / dpr;

  bg.style.width = `${snappedUnit * PIXEL_COLS}px`;
  bg.style.height = `${snappedUnit * PIXEL_ROWS}px`;
}

function canUsePixelMask(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  if (!window.matchMedia("(hover: hover)").matches) return false;
  return window.innerWidth >= DESKTOP_MIN_WIDTH_PX;
}

function setMaskFrame(bg: HTMLElement, frame: number) {
  const clamped = Math.max(0, Math.min(PIXEL_MAX_FRAME, Math.round(frame)));
  const pos = `${(clamped / PIXEL_MAX_FRAME) * 100}% 0`;
  bg.style.webkitMaskPosition = pos;
  bg.style.maskPosition = pos;
}

/**
 * Attaches a calm, interruptible 24x6 dithered pixel-mask reveal (20 aligned
 * sprite frames) to a `.pixel-fill-host` element containing `.pixel-fill-bg`.
 */
export function usePixelFill(lockedActive = false) {
  const hostRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLSpanElement | null>(null);
  const lockedRef = useRef(lockedActive);
  const isHoveredRef = useRef(false);
  const exitTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const wasLocked = lockedRef.current;
    lockedRef.current = lockedActive;

    if (wasLocked && !lockedActive && !isHoveredRef.current) {
      exitTriggerRef.current?.();
    }
  }, [lockedActive]);

  useEffect(() => {
    const host = hostRef.current;
    const bg = bgRef.current;
    if (!host || !bg) return;

    let observer: ResizeObserver | null = null;
    const syncGrid = () => sizePixelGrid(host, bg);
    // Defer layout reads/writes and ResizeObserver until first desktop hover/focus
    // (or initial lockedActive) so mount avoids forced reflows while the fill is hidden.
    const ensureGridReady = () => {
      if (!canUsePixelMask()) return;
      syncGrid();
      if (!observer && typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(syncGrid);
        observer.observe(host);
      }
    };

    if (lockedRef.current) {
      ensureGridReady();
      void preloadPixelMask();
    }

    const state = { frame: 0 };
    let activeTween: gsap.core.Tween | null = null;
    let tweenGeneration = 0;
    let disposed = false;

    const resetClasses = () => {
      host.classList.remove(
        "is-fill-active",
        "is-fill-entered",
        "is-fill-exiting"
      );
      state.frame = 0;
      setMaskFrame(bg, 0);
    };

    const tweenToFrame = (targetFrame: number, onDone: () => void) => {
      tweenGeneration += 1;
      const runId = tweenGeneration;
      activeTween?.kill();
      activeTween = null;

      const delta = Math.abs(targetFrame - state.frame);
      if (delta < 0.5) {
        state.frame = targetFrame;
        setMaskFrame(bg, targetFrame);
        onDone();
        return;
      }

      const duration = Math.max(
        0.14,
        PIXEL_DURATION_S * (delta / PIXEL_MAX_FRAME)
      );

      void Promise.all([import("gsap"), preloadPixelMask()]).then(
        ([{ default: gsapLib }]) => {
          if (disposed || runId !== tweenGeneration) return;
          activeTween = gsapLib.to(state, {
            frame: targetFrame,
            duration,
            ease: pixelSCurve,
            onUpdate: () => setMaskFrame(bg, state.frame),
            onComplete: onDone,
          });
        }
      );
    };

    const playExit = () => {
      if (!canUsePixelMask()) {
        activeTween?.kill();
        resetClasses();
        return;
      }

      host.classList.remove("is-fill-active", "is-fill-entered");
      host.classList.add("is-fill-exiting");

      tweenToFrame(0, () => {
        if (!isHoveredRef.current && !lockedRef.current) {
          resetClasses();
        }
      });
    };

    exitTriggerRef.current = playExit;

    const applyActiveAndTween = () => {
      if (disposed || (!isHoveredRef.current && !lockedRef.current)) {
        return;
      }

      setMaskFrame(bg, state.frame);
      host.classList.remove("is-fill-exiting", "is-fill-entered");
      host.classList.add("is-fill-active");

      tweenToFrame(PIXEL_MAX_FRAME, () => {
        if (isHoveredRef.current || lockedRef.current) {
          setMaskFrame(bg, PIXEL_MAX_FRAME);
          host.classList.add("is-fill-entered");
        } else {
          playExit();
        }
      });
    };

    const handlePointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      isHoveredRef.current = true;

      if (!canUsePixelMask()) {
        activeTween?.kill();
        state.frame = PIXEL_MAX_FRAME;
        setMaskFrame(bg, PIXEL_MAX_FRAME);
        host.classList.add("is-fill-active", "is-fill-entered");
        return;
      }

      ensureGridReady();

      if (isPixelMaskDecoded()) {
        applyActiveAndTween();
        return;
      }

      // Wait for mask SVG decode before revealing `.is-fill-active` so the first
      // hover never flashes an unmasked solid fill.
      tweenGeneration += 1;
      const runId = tweenGeneration;
      activeTween?.kill();
      activeTween = null;

      void Promise.all([import("gsap"), preloadPixelMask()]).then(() => {
        if (disposed || runId !== tweenGeneration) return;
        if (!isHoveredRef.current && !lockedRef.current) {
          resetClasses();
          return;
        }
        applyActiveAndTween();
      });
    };

    const handlePointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      isHoveredRef.current = false;

      if (lockedRef.current) return;
      playExit();
    };

    const handleFocus = () => {
      if (canUsePixelMask()) {
        ensureGridReady();
        void preloadPixelMask();
      }
    };

    host.addEventListener("pointerenter", handlePointerEnter);
    host.addEventListener("pointerleave", handlePointerLeave);
    host.addEventListener("focus", handleFocus);

    return () => {
      disposed = true;
      tweenGeneration += 1;
      exitTriggerRef.current = null;
      host.removeEventListener("pointerenter", handlePointerEnter);
      host.removeEventListener("pointerleave", handlePointerLeave);
      host.removeEventListener("focus", handleFocus);
      observer?.disconnect();
      activeTween?.kill();
      resetClasses();
    };
  }, []);

  const setHostRef = useCallback((node: HTMLElement | null) => {
    hostRef.current = node;
  }, []);

  return { setHostRef, bgRef };
}
