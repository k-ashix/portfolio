"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FocusEvent } from "react";
import Lenis from "lenis";
import { animate, useMotionValue } from "motion/react";
import {
  POST_FOOTER_STAGE_HEIGHT,
  POST_FOOTER_STAGE_WIDTH,
} from "./ashixWordmark";

const OVERSCROLL_THRESHOLD_PX = 280;
const TOUCH_OVERSCROLL_THRESHOLD_PX = 90;
const OVERSCROLL_RESET_MS = 350;
const BOTTOM_SETTLE_MS = 350;
const IDLE_AUTO_HIDE_MS = 3500;
const BOTTOM_TOLERANCE_PX = 6;
const SCROLL_STOP_SETTLE_FRAMES = 8;

const REVEAL_HEIGHT_DURATION_S = 0.92;
const REVEAL_OPACITY_DURATION_S = 0.55;
const HIDE_IDLE_DURATION_S = 0.65;
const HIDE_WHEEL_DURATION_S = 0.72;
const HIDE_SETTLE_DURATION_S = 0.45;
const POST_FOOTER_EASE: [number, number, number, number] = [0.42, 0, 0.58, 1];

export const AUTOHIDE_ATTR = "data-postfooter-autohide";

type HideMode = "programmatic" | "scroll" | "instant";
type ScrollTriggerKind = "wheel" | "other";

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const easeOutQuart = (t: number): number => 1 - Math.pow(1 - t, 4);

function getLenis(): Lenis | undefined {
  if (typeof document === "undefined") return undefined;
  return Lenis.get(document.documentElement);
}

function stopLenisSmoothScroll(lenis: Lenis | undefined): void {
  if (!lenis?.isSmooth) return;
  lenis.stop();
  lenis.start();
}

function isAtPageBottom(): boolean {
  if (typeof window === "undefined") return false;
  const doc = document.documentElement;
  return (
    window.scrollY + window.innerHeight >=
    doc.scrollHeight - BOTTOM_TOLERANCE_PX
  );
}

function getCollapsedMaxScroll(currentHeight: number): number {
  if (typeof window === "undefined") return 0;
  const doc = document.documentElement;
  return Math.max(
    0,
    doc.scrollHeight - Math.ceil(currentHeight) - window.innerHeight
  );
}

function setAutoHideAttr(): void {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute(AUTOHIDE_ATTR, "");
  }
}

function clearAutoHideAttr(): void {
  if (typeof document !== "undefined") {
    document.documentElement.removeAttribute(AUTOHIDE_ATTR);
  }
}

/**
 * Manages the overscroll-gated reveal and offscreen-scroll-out auto-hide
 * state for `PostFooter`. Animates deterministic numeric pixel heights
 * (avoiding `"auto"` measurement scroll clamps) and keeps the blueprint plate
 * opaque until completely below the viewport before collapsing height to 0.
 */
export function usePostFooterReveal(reducedMotion: boolean) {
  const [isVisible, setIsVisible] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);

  const shellRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const height = useMotionValue(0);
  const contentOpacity = useMotionValue(1);

  const reducedMotionRef = useRef(reducedMotion);
  const visibleRef = useRef(isVisible);
  const interactingRef = useRef(isInteracting);
  const isRevealingRef = useRef(false);
  const isHidingRef = useRef(false);
  const hideModeRef = useRef<HideMode | null>(null);
  const isAutoScrollingRef = useRef(false);
  const isTouchingRef = useRef(false);

  const bottomReachedAtRef = useRef<number | null>(null);
  const overscrollAccumRef = useRef(0);
  const overscrollResetTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const lastScrollYRef = useRef(0);

  const heightAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const opacityAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const watchRafRef = useRef<number | null>(null);
  const clearAttrRafRef = useRef<number | null>(null);
  const finishRevealRafRef = useRef<number | null>(null);
  const disposedRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    visibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    interactingRef.current = isInteracting;
  }, [isInteracting]);

  const setShellHeight = useCallback(
    (px: number) => {
      height.set(px);
      if (shellRef.current) {
        shellRef.current.style.height = `${px}px`;
      }
    },
    [height]
  );

  const measureStageHeight = useCallback((): number => {
    const stageEl = stageRef.current;
    if (stageEl) {
      const rectHeight = stageEl.getBoundingClientRect().height;
      if (rectHeight > 0) return rectHeight;
    }
    const width = shellRef.current?.getBoundingClientRect().width ?? 0;
    return width > 0
      ? (width * POST_FOOTER_STAGE_HEIGHT) / POST_FOOTER_STAGE_WIDTH
      : 0;
  }, []);

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const stopRevealAnimations = useCallback(() => {
    heightAnimRef.current?.stop();
    heightAnimRef.current = null;
    opacityAnimRef.current?.stop();
    opacityAnimRef.current = null;
    isRevealingRef.current = false;
  }, []);

  const stopHideWatcher = useCallback(() => {
    if (watchRafRef.current !== null) {
      window.cancelAnimationFrame(watchRafRef.current);
      watchRafRef.current = null;
    }
  }, []);

  const cancelClearAutoHideAttr = useCallback(() => {
    if (clearAttrRafRef.current !== null) {
      window.cancelAnimationFrame(clearAttrRafRef.current);
      clearAttrRafRef.current = null;
    }
  }, []);

  // Wait two frames so any queued `scroll` -> `useNavbarState` rAF reads AUTOHIDE_ATTR first.
  const scheduleFinishAutoHideScroll = useCallback(() => {
    cancelClearAutoHideAttr();
    clearAttrRafRef.current = window.requestAnimationFrame(() => {
      clearAttrRafRef.current = window.requestAnimationFrame(() => {
        clearAttrRafRef.current = null;
        isAutoScrollingRef.current = false;
        clearAutoHideAttr();
      });
    });
  }, [cancelClearAutoHideAttr]);

  const collapseOffscreen = useCallback(
    (preserveLenisMotion: boolean) => {
      stopHideWatcher();
      setShellHeight(0);
      contentOpacity.set(1);

      const lenis = getLenis();
      if (lenis) {
        if (preserveLenisMotion) {
          lenis.dimensions.resize();
        } else {
          lenis.resize();
        }
      }

      lastScrollYRef.current = window.scrollY;
      isHidingRef.current = false;
      hideModeRef.current = null;
      scheduleFinishAutoHideScroll();
    },
    [
      contentOpacity,
      scheduleFinishAutoHideScroll,
      setShellHeight,
      stopHideWatcher,
    ]
  );

  const startScrollOut = useCallback(
    (
      collapsedTarget: number,
      duration: number,
      easing: (t: number) => number,
      isProgrammatic: boolean
    ) => {
      const lenis = getLenis();
      if (!lenis || reducedMotionRef.current) {
        window.scrollTo({ top: collapsedTarget, behavior: "instant" });
        collapseOffscreen(false);
        return;
      }

      if (
        Math.abs(lenis.actualScroll - lenis.targetScroll) >= 0.5 &&
        !lenis.isSmooth
      ) {
        lenis.resize();
      }

      lenis.scrollTo(collapsedTarget, {
        duration,
        easing,
        force: true,
        programmatic: isProgrammatic,
        onComplete: () => {
          if (disposedRef.current || !isHidingRef.current) return;
          const latestHeight =
            shellRef.current?.getBoundingClientRect().height ?? height.get();
          const latestCollapsedMax = getCollapsedMaxScroll(latestHeight);
          if (window.scrollY > latestCollapsedMax + 0.5) {
            window.scrollTo({ top: latestCollapsedMax, behavior: "instant" });
          }
          collapseOffscreen(false);
        },
      });
    },
    [collapseOffscreen, height]
  );

  const startHideWatcher = useCallback(() => {
    stopHideWatcher();
    let prevScrollY = window.scrollY;
    let settledFrames = 0;

    const tick = () => {
      watchRafRef.current = null;
      if (!isHidingRef.current) return;

      const currentHeight =
        shellRef.current?.getBoundingClientRect().height ?? height.get();
      const collapsedMax = getCollapsedMaxScroll(currentHeight);

      if (currentHeight <= 0.5 || window.scrollY <= collapsedMax) {
        collapseOffscreen(Boolean(getLenis()?.isSmooth));
        return;
      }

      const lenis = getLenis();
      const moved = Math.abs(window.scrollY - prevScrollY) > 0.25;
      prevScrollY = window.scrollY;
      settledFrames = moved ? 0 : settledFrames + 1;

      if (
        !lenis?.isScrolling &&
        !isTouchingRef.current &&
        settledFrames >= SCROLL_STOP_SETTLE_FRAMES
      ) {
        const isProgrammatic = hideModeRef.current === "programmatic";
        startScrollOut(
          collapsedMax,
          HIDE_SETTLE_DURATION_S,
          isProgrammatic ? easeInOutCubic : easeOutQuart,
          isProgrammatic
        );
        return;
      }

      watchRafRef.current = window.requestAnimationFrame(tick);
    };

    watchRafRef.current = window.requestAnimationFrame(tick);
  }, [collapseOffscreen, height, startScrollOut, stopHideWatcher]);

  const hide = useCallback(
    (
      mode: HideMode = "programmatic",
      triggerKind: ScrollTriggerKind = "other"
    ) => {
      if (!visibleRef.current && !isHidingRef.current) return;

      overscrollAccumRef.current = 0;
      clearIdleTimer();
      stopRevealAnimations();
      stopHideWatcher();
      cancelClearAutoHideAttr();

      visibleRef.current = false;
      interactingRef.current = false;
      setIsInteracting(false);
      setIsVisible(false);

      const currentHeight =
        shellRef.current?.getBoundingClientRect().height ?? height.get();
      setShellHeight(currentHeight);
      contentOpacity.set(1);

      const collapsedMax = getCollapsedMaxScroll(currentHeight);
      if (currentHeight <= 0.5 || window.scrollY <= collapsedMax) {
        collapseOffscreen(Boolean(getLenis()?.isSmooth));
        return;
      }

      const lenis = getLenis();
      if (mode === "instant" || reducedMotionRef.current || !lenis) {
        if (mode !== "scroll") {
          setAutoHideAttr();
          isAutoScrollingRef.current = true;
          window.scrollTo({ top: collapsedMax, behavior: "instant" });
        }
        collapseOffscreen(false);
        return;
      }

      isHidingRef.current = true;
      hideModeRef.current = mode;

      if (mode === "programmatic") {
        setAutoHideAttr();
        isAutoScrollingRef.current = true;
        if (
          Math.abs(lenis.targetScroll - collapsedMax) < 0.5 &&
          Math.abs(lenis.actualScroll - collapsedMax) >= 0.5
        ) {
          lenis.resize();
        }
        startScrollOut(
          collapsedMax,
          HIDE_IDLE_DURATION_S,
          easeInOutCubic,
          true
        );
        startHideWatcher();
        return;
      }

      // User-initiated scroll up (`mode === "scroll"`): preserve Navbar reveal and let upward momentum run.
      clearAutoHideAttr();
      isAutoScrollingRef.current = false;

      if (triggerKind === "wheel") {
        queueMicrotask(() => {
          if (
            disposedRef.current ||
            !isHidingRef.current ||
            hideModeRef.current !== "scroll"
          ) {
            return;
          }
          const activeLenis = getLenis();
          if (!activeLenis?.isSmooth) return;
          const latestHeight =
            shellRef.current?.getBoundingClientRect().height ?? height.get();
          const latestCollapsedMax = getCollapsedMaxScroll(latestHeight);
          if (activeLenis.targetScroll > latestCollapsedMax + 0.5) {
            activeLenis.scrollTo(latestCollapsedMax, {
              programmatic: false,
              duration: HIDE_WHEEL_DURATION_S,
              easing: easeOutQuart,
            });
          }
        });
      }

      startHideWatcher();
    },
    [
      cancelClearAutoHideAttr,
      clearIdleTimer,
      collapseOffscreen,
      contentOpacity,
      height,
      setShellHeight,
      startHideWatcher,
      startScrollOut,
      stopHideWatcher,
      stopRevealAnimations,
    ]
  );

  const scheduleIdleHide = useCallback(() => {
    clearIdleTimer();
    if (!visibleRef.current || interactingRef.current) return;
    idleTimerRef.current = window.setTimeout(() => {
      hide("programmatic");
    }, IDLE_AUTO_HIDE_MS);
  }, [clearIdleTimer, hide]);

  const reveal = useCallback(() => {
    if (visibleRef.current && !isHidingRef.current) return;

    overscrollAccumRef.current = 0;
    clearIdleTimer();
    stopHideWatcher();
    stopRevealAnimations();
    cancelClearAutoHideAttr();
    clearAutoHideAttr();

    isHidingRef.current = false;
    hideModeRef.current = null;

    const targetHeight = measureStageHeight();
    if (targetHeight <= 0) return;

    visibleRef.current = true;
    setIsVisible(true);

    const lenis = getLenis();
    const finishReveal = () => {
      if (disposedRef.current) return;
      isRevealingRef.current = false;
      if (finishRevealRafRef.current !== null) {
        window.cancelAnimationFrame(finishRevealRafRef.current);
      }
      finishRevealRafRef.current = window.requestAnimationFrame(() => {
        finishRevealRafRef.current = null;
        if (disposedRef.current) return;
        lastScrollYRef.current = window.scrollY;
        isAutoScrollingRef.current = false;
      });
    };

    if (reducedMotionRef.current) {
      isAutoScrollingRef.current = true;
      setShellHeight(targetHeight);
      contentOpacity.set(1);
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      window.scrollTo({ top: maxScroll, behavior: "instant" });
      lenis?.resize();
      finishReveal();
      return;
    }

    isRevealingRef.current = true;
    isAutoScrollingRef.current = true;
    stopLenisSmoothScroll(lenis);

    const startHeight = height.get();
    if (Math.abs(targetHeight - startHeight) < 0.5) {
      setShellHeight(targetHeight);
      contentOpacity.set(1);
      // Defer past any synchronous `wheel` -> Lenis.onVirtualScroll handler on the same tick.
      queueMicrotask(() => {
        if (
          disposedRef.current ||
          !visibleRef.current ||
          !isRevealingRef.current
        ) {
          return;
        }
        const activeLenis = getLenis();
        const expandedMax = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        if (activeLenis) {
          activeLenis.resize();
          activeLenis.scrollTo(expandedMax, {
            duration: 0.55,
            easing: easeInOutCubic,
            force: true,
            onComplete: finishReveal,
          });
        } else {
          window.scrollTo({ top: expandedMax, behavior: "instant" });
          finishReveal();
        }
      });
      return;
    }

    if (startHeight < 1) {
      contentOpacity.set(0.35);
    }
    opacityAnimRef.current = animate(contentOpacity, 1, {
      duration: REVEAL_OPACITY_DURATION_S,
      ease: POST_FOOTER_EASE,
    });

    heightAnimRef.current = animate(height, targetHeight, {
      duration: REVEAL_HEIGHT_DURATION_S,
      ease: POST_FOOTER_EASE,
      onUpdate: (latest) => {
        if (!visibleRef.current) return;
        if (shellRef.current) {
          shellRef.current.style.height = `${latest}px`;
        }
        const activeLenis = getLenis();
        stopLenisSmoothScroll(activeLenis);
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        window.scrollTo({ top: maxScroll, behavior: "instant" });
        activeLenis?.dimensions.resize();
        lastScrollYRef.current = window.scrollY;
      },
      onComplete: () => {
        if (!visibleRef.current) return;
        const settledHeight = measureStageHeight() || targetHeight;
        setShellHeight(settledHeight);
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        window.scrollTo({ top: maxScroll, behavior: "instant" });
        getLenis()?.resize();
        finishReveal();
      },
    });
  }, [
    cancelClearAutoHideAttr,
    clearIdleTimer,
    contentOpacity,
    height,
    measureStageHeight,
    setShellHeight,
    stopHideWatcher,
    stopRevealAnimations,
  ]);

  // Keep expanded height synced if viewport width changes while visible or hiding
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (!visibleRef.current && !isHidingRef.current) return;
      if (isRevealingRef.current) return;

      const nextHeight = measureStageHeight();
      if (nextHeight <= 0) return;
      setShellHeight(nextHeight);
      const lenis = getLenis();
      if (lenis) {
        if (lenis.isSmooth) {
          lenis.dimensions.resize();
        } else {
          lenis.resize();
        }
      }
      if (visibleRef.current && isAtPageBottom()) {
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        window.scrollTo({ top: maxScroll, behavior: "instant" });
        lastScrollYRef.current = window.scrollY;
      }
    });

    observer.observe(stageEl);
    return () => observer.disconnect();
  }, [measureStageHeight, setShellHeight]);

  // Arm/pause idle auto-hide timer whenever visibility or interaction changes
  useEffect(() => {
    if (isVisible && !isInteracting) {
      scheduleIdleHide();
    } else {
      clearIdleTimer();
    }
    return clearIdleTimer;
  }, [isVisible, isInteracting, scheduleIdleHide, clearIdleTimer]);

  // Global overscroll effort (post-settle), upward-scroll hide, and window blur hide
  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    bottomReachedAtRef.current = isAtPageBottom() ? Date.now() : null;

    const isSettledAtBottom = (): boolean => {
      if (!isAtPageBottom()) {
        bottomReachedAtRef.current = null;
        return false;
      }
      if (bottomReachedAtRef.current === null) {
        bottomReachedAtRef.current = Date.now();
        return false;
      }
      return Date.now() - bottomReachedAtRef.current >= BOTTOM_SETTLE_MS;
    };

    const resetOverscrollSoon = () => {
      if (overscrollResetTimerRef.current !== null) {
        window.clearTimeout(overscrollResetTimerRef.current);
      }
      overscrollResetTimerRef.current = window.setTimeout(() => {
        overscrollAccumRef.current = 0;
      }, OVERSCROLL_RESET_MS);
    };

    const handleWheel = (e: WheelEvent) => {
      if (isHidingRef.current) {
        if (e.deltaY > 6) {
          reveal();
        } else if (e.deltaY < -6 && hideModeRef.current === "programmatic") {
          // User took over with upward wheel mid-idle-hide: switch to scroll mode so Navbar may reveal.
          hideModeRef.current = "scroll";
          isAutoScrollingRef.current = false;
          cancelClearAutoHideAttr();
          clearAutoHideAttr();
        } else if (e.deltaY > 0) {
          // Ignore tiny positive wheel jitter so Lenis does not stall the active scroll-out.
          queueMicrotask(() => {
            if (!isHidingRef.current) return;
            const activeLenis = getLenis();
            const currentHeight =
              shellRef.current?.getBoundingClientRect().height ?? height.get();
            const collapsedMax = getCollapsedMaxScroll(currentHeight);
            if (
              activeLenis?.isSmooth &&
              activeLenis.targetScroll > collapsedMax + 0.5
            ) {
              activeLenis.scrollTo(collapsedMax, {
                programmatic: hideModeRef.current === "programmatic",
                duration: HIDE_SETTLE_DURATION_S,
                easing:
                  hideModeRef.current === "programmatic"
                    ? easeInOutCubic
                    : easeOutQuart,
              });
            }
          });
        }
        return;
      }

      if (visibleRef.current) {
        if (e.deltaY < -6) {
          hide("scroll", "wheel");
        }
        return;
      }

      if (e.deltaY > 0 && isSettledAtBottom()) {
        overscrollAccumRef.current += e.deltaY;
        resetOverscrollSoon();
        if (overscrollAccumRef.current >= OVERSCROLL_THRESHOLD_PX) {
          reveal();
        }
      } else {
        overscrollAccumRef.current = 0;
      }
    };

    const handleScroll = () => {
      const currentY = window.scrollY;
      const movedUp = currentY < lastScrollYRef.current - 4;

      if (isAutoScrollingRef.current) {
        lastScrollYRef.current = currentY;
        if (isRevealingRef.current && movedUp) {
          hide("scroll", "other");
        }
        return;
      }

      lastScrollYRef.current = currentY;

      if (isHidingRef.current) return;

      if (isAtPageBottom()) {
        if (bottomReachedAtRef.current === null) {
          bottomReachedAtRef.current = Date.now();
        }
      } else {
        bottomReachedAtRef.current = null;
        overscrollAccumRef.current = 0;
      }

      if (visibleRef.current && movedUp) {
        hide("scroll", "other");
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      isTouchingRef.current = true;
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const handleTouchEnd = () => {
      isTouchingRef.current = false;
      touchStartYRef.current = null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const startY = touchStartYRef.current;
      const currentY = e.touches[0]?.clientY;
      if (startY === null || currentY === undefined) return;

      const dragUpDelta = startY - currentY;
      if (isHidingRef.current) {
        if (dragUpDelta > 12) {
          touchStartYRef.current = null;
          reveal();
        }
        return;
      }

      if (visibleRef.current) {
        if (dragUpDelta < -12) {
          hide("scroll", "other");
        }
        return;
      }

      if (dragUpDelta > TOUCH_OVERSCROLL_THRESHOLD_PX && isSettledAtBottom()) {
        touchStartYRef.current = null;
        reveal();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (visibleRef.current || isHidingRef.current) {
        if (e.key === "Escape") {
          if (visibleRef.current) hide("programmatic");
        } else if (e.key === "ArrowUp" || e.key === "PageUp") {
          if (isHidingRef.current && hideModeRef.current === "programmatic") {
            hideModeRef.current = "scroll";
            isAutoScrollingRef.current = false;
            cancelClearAutoHideAttr();
            clearAutoHideAttr();
          } else if (visibleRef.current) {
            hide("scroll", "other");
          }
        }
        return;
      }

      if (!isSettledAtBottom()) return;
      if (e.key === "PageDown" || e.key === "End") {
        reveal();
      } else if (e.key === "ArrowDown") {
        overscrollAccumRef.current += 140;
        resetOverscrollSoon();
        if (overscrollAccumRef.current >= OVERSCROLL_THRESHOLD_PX) {
          reveal();
        }
      }
    };

    const handleWindowBlur = () => {
      if (visibleRef.current) hide("programmatic");
    };

    const handleVisibilityChange = () => {
      if (document.hidden && (visibleRef.current || isHidingRef.current)) {
        hide("instant");
      }
    };

    disposedRef.current = false;

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      disposedRef.current = true;
      isHidingRef.current = false;
      isRevealingRef.current = false;
      if (finishRevealRafRef.current !== null) {
        window.cancelAnimationFrame(finishRevealRafRef.current);
        finishRevealRafRef.current = null;
      }
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchEnd);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", handleWindowBlur);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (overscrollResetTimerRef.current !== null) {
        window.clearTimeout(overscrollResetTimerRef.current);
      }
      stopRevealAnimations();
      stopHideWatcher();
      cancelClearAutoHideAttr();
      clearAutoHideAttr();
    };
  }, [
    cancelClearAutoHideAttr,
    height,
    hide,
    reveal,
    stopHideWatcher,
    stopRevealAnimations,
  ]);

  const interactionHandlers = useMemo(
    () => ({
      onPointerEnter: () => setIsInteracting(true),
      onPointerMove: () => {
        if (!interactingRef.current) setIsInteracting(true);
      },
      onPointerLeave: () => setIsInteracting(false),
      onFocusCapture: () => setIsInteracting(true),
      onBlurCapture: (e: FocusEvent<HTMLElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsInteracting(false);
        }
      },
    }),
    []
  );

  return {
    shellRef,
    stageRef,
    height,
    contentOpacity,
    isVisible,
    interactionHandlers,
  };
}
