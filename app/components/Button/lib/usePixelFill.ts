"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import "./PixelButton.css";

const FILL_DURATION_S = 0.58;
const PIXEL_COLS = 24;
const PIXEL_ROWS = 6;
// 20 frames in pixel-mask.svg (viewBox 480..5280, 240px per frame) => 19 steps
const PIXEL_STEPS = "steps(19)";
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
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (!window.matchMedia("(hover: hover)").matches) return false;
  return window.innerWidth >= DESKTOP_MIN_WIDTH_PX;
}

/**
 * Attaches a 24x6 dithered pixel-mask reveal (`580ms steps(19)`)
 * to a `.pixel-fill-host` element containing a `.pixel-fill-bg` layer.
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

    const syncGrid = () => sizePixelGrid(host, bg);
    syncGrid();

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(syncGrid)
        : null;
    observer?.observe(host);

    let isEntered = false;
    let enterTween: gsap.core.Tween | null = null;
    let exitTween: gsap.core.Tween | null = null;

    const resetClasses = () => {
      host.classList.remove(
        "is-fill-active",
        "is-fill-entered",
        "is-fill-exiting"
      );
      isEntered = false;
      gsap.set(bg, { webkitMaskPosition: "0% 0", maskPosition: "0% 0" });
    };

    const playExit = () => {
      enterTween?.kill();
      enterTween = null;
      exitTween?.kill();

      if (!canUsePixelMask()) {
        resetClasses();
        return;
      }

      host.classList.remove("is-fill-active", "is-fill-entered");
      host.classList.add("is-fill-exiting");

      exitTween = gsap.fromTo(
        bg,
        { webkitMaskPosition: "100% 0", maskPosition: "100% 0" },
        {
          webkitMaskPosition: "0% 0",
          maskPosition: "0% 0",
          duration: FILL_DURATION_S,
          ease: PIXEL_STEPS,
          onComplete: () => {
            if (!isHoveredRef.current && !lockedRef.current) {
              resetClasses();
            }
          },
        }
      );
    };

    exitTriggerRef.current = playExit;

    const handlePointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      isHoveredRef.current = true;

      if (!canUsePixelMask()) {
        host.classList.add("is-fill-active", "is-fill-entered");
        isEntered = true;
        return;
      }

      exitTween?.kill();
      exitTween = null;
      enterTween?.kill();

      host.classList.remove("is-fill-exiting", "is-fill-entered");
      host.classList.add("is-fill-active");
      isEntered = false;

      enterTween = gsap.fromTo(
        bg,
        { webkitMaskPosition: "0% 0", maskPosition: "0% 0" },
        {
          webkitMaskPosition: "100% 0",
          maskPosition: "100% 0",
          duration: FILL_DURATION_S,
          ease: PIXEL_STEPS,
          onComplete: () => {
            if (isHoveredRef.current || lockedRef.current) {
              isEntered = true;
              host.classList.add("is-fill-entered");
            } else {
              playExit();
            }
          },
        }
      );
    };

    const handlePointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      isHoveredRef.current = false;

      if (lockedRef.current) return;

      if (!canUsePixelMask()) {
        resetClasses();
        return;
      }

      if (!isEntered && enterTween?.isActive()) {
        return;
      }

      playExit();
    };

    host.addEventListener("pointerenter", handlePointerEnter);
    host.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      exitTriggerRef.current = null;
      host.removeEventListener("pointerenter", handlePointerEnter);
      host.removeEventListener("pointerleave", handlePointerLeave);
      observer?.disconnect();
      enterTween?.kill();
      exitTween?.kill();
      resetClasses();
    };
  }, []);

  const setHostRef = (node: HTMLElement | null) => {
    hostRef.current = node;
  };

  return { setHostRef, bgRef };
}
