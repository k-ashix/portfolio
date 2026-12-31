import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { m } from "motion/react";
import { useClosingAnimation } from "./animations/useClosingAnimation";
import {
  findNormalForHexColor,
  rotationForInitialColor,
  updateRecentColors,
} from "./colorMapping/colorMath";
import { RecentColorsBar } from "./components/RecentColorsBar";
import { SurfaceCalloutOverlay } from "./components/SurfaceCalloutOverlay";
import { SphereGestureController } from "./gestures/gestureController";
import { SphereSceneManager } from "./scene/SphereSceneManager";
import {
  ColorSphereProps,
  DEFAULT_COLOR_SPHERE_IDLE_TIMEOUT_MS,
  SelectedCalloutState,
} from "./types";
import { copyHexToClipboard } from "./utils/clipboard";

const HOLD_TO_COPY_MS = 320;
const MAX_RECENT_COLORS = 5;
const EASE_IN_OUT_CURVE: [number, number, number, number] = [0.4, 0, 0.2, 1];

// Shared recent colors cache so user-picked colors persist across opens and across multiple folders
let sharedRecentColorsCache: string[] = [];

/**
 * Self-Contained Feature Module: 3D ColorSphere component with Public API Boundary.
 * - Enforces Single-Hero Scene Invariant, Visual Reference Matching, and Exact Match Invariant.
 * - Renders purely as a transparent, background-free 3D sphere without inbuilt dark/light theme backgrounds.
 * - Centered at (0, 0) horizontally and vertically (with the Recent Colors bar positioned below it).
 * - Uses On-Demand Loading and Resource Lifecycle Management to allocate its WebGL context only while
 *   `visible` is true and dispose it on close so idle folders consume zero WebGL contexts.
 * - Enforces a 10-second (`idleTimeoutMs = 10000`) inactivity timeout: if the user opens the ColorSphere
 *   and leaves the screen untouched for 10 seconds, it smoothly closes/dismisses itself without changing
 *   or tinting any folder automatically (behaving identically to clicking outside the sphere).
 */
export const ColorSphere: React.FC<ColorSphereProps> = React.memo(
  ({
    visible,
    initialColor,
    onSelectColor,
    onDismiss,
    dismissDelayMs = 0,
    autoDismissOnSelect = true,
    enableIdleRotation = true,
    idleResumeDelayMs = 1000,
    idleTimeoutMs = DEFAULT_COLOR_SPHERE_IDLE_TIMEOUT_MS,
    onCopyColor,
    initialRecentColors,
    contained = false,
    showOverlays = true,
  }) => {
    const stageContainerRef = useRef<HTMLDivElement | null>(null);
    const canvasMountRef = useRef<HTMLDivElement | null>(null);
    const sceneManagerRef = useRef<SphereSceneManager | null>(null);
    const gestureControllerRef = useRef<SphereGestureController | null>(null);
    const activePointerIdRef = useRef<number | null>(null);
    const wasVisibleRef = useRef<boolean>(false);
    const initialColorRef = useRef<string | undefined>(initialColor);
    initialColorRef.current = initialColor;

    const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const copiedResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
      null
    );
    const holdTriggeredRef = useRef<boolean>(false);

    // User-picked/used recent colors only (never auto-generated), synced with shared cache
    const [recentColors, setRecentColors] = useState<string[]>(() => {
      if (initialRecentColors && initialRecentColors.length > 0) {
        sharedRecentColorsCache = initialRecentColors.slice(
          0,
          MAX_RECENT_COLORS
        );
      }
      return sharedRecentColorsCache;
    });

    const [callout, setCallout] = useState<SelectedCalloutState | null>(null);
    const calloutRef = useRef<SelectedCalloutState | null>(null);
    calloutRef.current = callout;

    // Tracks the sphere rotation at the moment the callout was placed so the tap indicator stays locked at the exact clicked pixel unless the sphere rotates
    const calloutPlacedRotationRef = useRef<{ x: number; y: number } | null>(
      null
    );

    const [isHolding, setIsHolding] = useState<boolean>(false);
    const [copiedHex, setCopiedHex] = useState<string | null>(null);

    if (!gestureControllerRef.current) {
      gestureControllerRef.current = new SphereGestureController({
        enableIdleRotation,
        idleResumeDelayMs,
      });
    }

    const onSelectColorRef = useRef(onSelectColor);
    const onDismissRef = useRef(onDismiss);
    const onCopyColorRef = useRef(onCopyColor);
    const dismissDelayRef = useRef(dismissDelayMs);
    const autoDismissRef = useRef(autoDismissOnSelect);

    useEffect(() => {
      onSelectColorRef.current = onSelectColor;
      onDismissRef.current = onDismiss;
      onCopyColorRef.current = onCopyColor;
      dismissDelayRef.current = dismissDelayMs;
      autoDismissRef.current = autoDismissOnSelect;
    }, [
      onSelectColor,
      onDismiss,
      onCopyColor,
      dismissDelayMs,
      autoDismissOnSelect,
    ]);

    // Pause idle auto-rotation while a callout is actively inspected so the clicked area stays stationary
    useEffect(() => {
      gestureControllerRef.current?.updateConfig({
        enableIdleRotation: enableIdleRotation && !callout,
        idleResumeDelayMs,
      });
    }, [enableIdleRotation, idleResumeDelayMs, callout]);

    const {
      closingFrame,
      isClosingOrHolding,
      resetClosing,
      scheduleCloseAfterSelection,
      closeImmediately,
      cancelClosing,
    } = useClosingAnimation({
      holdDelayMs: dismissDelayMs,
      durationMs: 240,
    });

    const clearHoldTimers = useCallback(() => {
      if (holdTimerRef.current !== null) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      setIsHolding(false);
    }, []);

    /**
     * Smoothly closes and dismisses the ColorSphere without calling `onSelectColor`
     * or modifying any folder tint. Used both when clicking outside the sphere
     * and when the 10-second (`idleTimeoutMs`) user inactivity timeout expires.
     */
    const dismissWithoutTinting = useCallback(() => {
      clearHoldTimers();
      if (calloutRef.current) {
        setCallout(null);
        calloutPlacedRotationRef.current = null;
      }
      closeImmediately(() => {
        sceneManagerRef.current?.setActive(false);
        onDismissRef.current();
      });
    }, [clearHoldTimers, closeImmediately]);

    // 10-Second Idle Timeout: if the user opens the ColorSphere and leaves the screen untouched
    // for more than `idleTimeoutMs` (10,000ms), smoothly dismiss the sphere without tinting any folder.
    useEffect(() => {
      if (
        !visible ||
        isClosingOrHolding ||
        idleTimeoutMs <= 0 ||
        typeof window === "undefined"
      ) {
        return;
      }

      let idleTimerId: ReturnType<typeof setTimeout> | null = null;
      let lastScheduleTimeMs = 0;

      const restartIdleTimer = (isContinuousMove: boolean) => {
        const now = performance.now();
        if (isContinuousMove && now - lastScheduleTimeMs < 180) {
          return;
        }
        lastScheduleTimeMs = now;
        if (idleTimerId !== null) {
          clearTimeout(idleTimerId);
        }
        idleTimerId = setTimeout(() => {
          idleTimerId = null;
          dismissWithoutTinting();
        }, idleTimeoutMs);
      };

      const handleDiscreteActivity = () => restartIdleTimer(false);
      const handleContinuousActivity = () => restartIdleTimer(true);

      restartIdleTimer(false);

      window.addEventListener("pointerdown", handleDiscreteActivity, {
        passive: true,
      });
      window.addEventListener("pointerup", handleDiscreteActivity, {
        passive: true,
      });
      window.addEventListener("touchstart", handleDiscreteActivity, {
        passive: true,
      });
      window.addEventListener("keydown", handleDiscreteActivity, {
        passive: true,
      });
      window.addEventListener("pointermove", handleContinuousActivity, {
        passive: true,
      });
      window.addEventListener("touchmove", handleContinuousActivity, {
        passive: true,
      });
      window.addEventListener("wheel", handleContinuousActivity, {
        passive: true,
      });

      return () => {
        if (idleTimerId !== null) {
          clearTimeout(idleTimerId);
        }
        window.removeEventListener("pointerdown", handleDiscreteActivity);
        window.removeEventListener("pointerup", handleDiscreteActivity);
        window.removeEventListener("touchstart", handleDiscreteActivity);
        window.removeEventListener("keydown", handleDiscreteActivity);
        window.removeEventListener("pointermove", handleContinuousActivity);
        window.removeEventListener("touchmove", handleContinuousActivity);
        window.removeEventListener("wheel", handleContinuousActivity);
      };
    }, [visible, isClosingOrHolding, idleTimeoutMs, dismissWithoutTinting]);

    const recordRecentColor = useCallback((hex: string) => {
      setRecentColors((prev) => {
        const next = updateRecentColors(
          prev.length > 0 ? prev : sharedRecentColorsCache,
          hex,
          MAX_RECENT_COLORS
        );
        sharedRecentColorsCache = next;
        return next;
      });
    }, []);

    // Commits a color when held or when the callout pill is clicked (also copies hex to clipboard)
    const commitUsedColor = useCallback(
      (usedHex: string) => {
        copyHexToClipboard(usedHex);
        setCopiedHex(usedHex);
        onSelectColorRef.current(usedHex);
        onCopyColorRef.current?.(usedHex);
        recordRecentColor(usedHex);

        if (copiedResetTimerRef.current !== null) {
          clearTimeout(copiedResetTimerRef.current);
        }
        copiedResetTimerRef.current = setTimeout(() => {
          setCopiedHex(null);
          copiedResetTimerRef.current = null;
        }, 1600);

        if (autoDismissRef.current) {
          if (dismissDelayRef.current <= 0) {
            setCallout(null);
            calloutPlacedRotationRef.current = null;
          }
          scheduleCloseAfterSelection(() => {
            sceneManagerRef.current?.setActive(false);
            onDismissRef.current();
          }, dismissDelayRef.current);
        }
      },
      [recordRecentColor, scheduleCloseAfterSelection]
    );

    // Lazily mount Three.js scene only while `visible` is true so idle folders consume zero WebGL contexts
    useEffect(() => {
      const container = canvasMountRef.current;
      const gestureCtrl = gestureControllerRef.current;
      if (!visible || !container || !gestureCtrl) {
        if (!visible && wasVisibleRef.current) {
          wasVisibleRef.current = false;
          clearHoldTimers();
          setCallout(null);
          calloutPlacedRotationRef.current = null;
          cancelClosing();
          gestureCtrl?.resetAll();
          if (sceneManagerRef.current) {
            sceneManagerRef.current.dispose();
            sceneManagerRef.current = null;
          }
        }
        return;
      }

      setRecentColors(sharedRecentColorsCache);

      if (!sceneManagerRef.current) {
        const manager = new SphereSceneManager(container, gestureCtrl, () => {
          const current = calloutRef.current;
          if (!current || !sceneManagerRef.current) return;

          const rot = gestureCtrl.getRotation();
          const placedRot = calloutPlacedRotationRef.current;
          if (
            placedRot &&
            Math.abs(rot.x - placedRot.x) < 1e-4 &&
            Math.abs(rot.y - placedRot.y) < 1e-4
          ) {
            return;
          }

          const projected = sceneManagerRef.current.projectLocalNormalToStage(
            current.localNormal
          );
          if (
            Math.abs(projected.stageX - current.stageX) > 0.25 ||
            Math.abs(projected.stageY - current.stageY) > 0.25 ||
            projected.visible !== current.visible
          ) {
            setCallout((prev) =>
              prev
                ? {
                    ...prev,
                    stageX: projected.stageX,
                    stageY: projected.stageY,
                    visible: projected.visible,
                  }
                : null
            );
          }
        });
        sceneManagerRef.current = manager;
      }

      const manager = sceneManagerRef.current;
      wasVisibleRef.current = true;
      resetClosing();
      setCallout(null);
      calloutPlacedRotationRef.current = null;
      const initialRot = rotationForInitialColor(initialColorRef.current);
      gestureCtrl.resetAll();
      gestureCtrl.setRotation(initialRot);
      manager.setClosingTransform(1, 1, 0);
      manager.resize();
      manager.setActive(true);
      manager.renderFrameOnce();

      const handleResize = () => {
        manager.resize();
        const current = calloutRef.current;
        if (current) {
          const projected = manager.projectLocalNormalToStage(
            current.localNormal
          );
          setCallout((prev) =>
            prev
              ? {
                  ...prev,
                  stageX: projected.stageX,
                  stageY: projected.stageY,
                  visible: projected.visible,
                }
              : null
          );
        }
      };
      window.addEventListener("resize", handleResize);

      const prevOverflow = document.body.style.overflow;
      const prevTouchAction = document.body.style.touchAction;
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";

      return () => {
        window.removeEventListener("resize", handleResize);
        document.body.style.overflow = prevOverflow;
        document.body.style.touchAction = prevTouchAction;
        clearHoldTimers();
        if (copiedResetTimerRef.current !== null) {
          clearTimeout(copiedResetTimerRef.current);
        }
        cancelClosing();
        gestureCtrl.resetAll();
        if (sceneManagerRef.current) {
          sceneManagerRef.current.dispose();
          sceneManagerRef.current = null;
        }
        wasVisibleRef.current = false;
      };
    }, [visible, resetClosing, cancelClosing, clearHoldTimers]);

    // Sync closing animation frame into Three.js sphere group
    useEffect(() => {
      const manager = sceneManagerRef.current;
      if (!manager) return;
      manager.setClosingTransform(
        closingFrame.scale,
        closingFrame.opacity,
        closingFrame.extraRotationY
      );
    }, [closingFrame]);

    // Handle pointer down on the interactive surface
    const handlePointerDown = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        if (!visible || isClosingOrHolding) return;
        const manager = sceneManagerRef.current;
        const gestureCtrl = gestureControllerRef.current;
        if (!manager || !gestureCtrl) return;

        const pick = manager.pickColorAtClientPoint(e.clientX, e.clientY);
        if (!pick.hit || !pick.hexColor || !pick.localNormal) {
          // Outside tap: smoothly close without modifying the folder's tint or propagating to the folder
          e.preventDefault();
          dismissWithoutTinting();
          return;
        }

        activePointerIdRef.current = e.pointerId;
        holdTriggeredRef.current = false;

        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore in synthetic test environments
        }

        gestureCtrl.onPointerDown(e.clientX, e.clientY, Date.now());

        // Start Hold-to-Use/Copy timer for the clicked surface area
        clearHoldTimers();
        setIsHolding(true);
        const heldHex = pick.hexColor;
        const heldNormal = pick.localNormal;
        const heldStageX = pick.stageX;
        const heldStageY = pick.stageY;

        holdTimerRef.current = setTimeout(() => {
          holdTimerRef.current = null;
          holdTriggeredRef.current = true;
          setIsHolding(false);

          if (!autoDismissRef.current || dismissDelayRef.current > 0) {
            calloutPlacedRotationRef.current = gestureCtrl.getRotation();
            setCallout({
              hex: heldHex,
              localNormal: heldNormal,
              stageX: heldStageX,
              stageY: heldStageY,
              visible: true,
            });
          }
          commitUsedColor(heldHex);
        }, HOLD_TO_COPY_MS);
      },
      [
        visible,
        isClosingOrHolding,
        clearHoldTimers,
        dismissWithoutTinting,
        commitUsedColor,
      ]
    );

    const handlePointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        if (!visible || isClosingOrHolding) return;
        if (
          activePointerIdRef.current !== null &&
          e.pointerId !== activePointerIdRef.current
        ) {
          return;
        }
        const gestureCtrl = gestureControllerRef.current;
        const manager = sceneManagerRef.current;
        if (!gestureCtrl || !manager) return;

        const rotated = gestureCtrl.onPointerMove(
          e.clientX,
          e.clientY,
          Date.now()
        );
        if (rotated) {
          clearHoldTimers();
          if (calloutRef.current) {
            setCallout(null);
            calloutPlacedRotationRef.current = null;
          }
          manager.renderFrameOnce();
        }
      },
      [visible, isClosingOrHolding, clearHoldTimers]
    );

    const finishPointerGesture = useCallback(
      (
        clientX: number,
        clientY: number,
        pointerId: number,
        target: EventTarget & HTMLDivElement
      ) => {
        if (
          activePointerIdRef.current !== null &&
          pointerId !== activePointerIdRef.current
        ) {
          return;
        }
        activePointerIdRef.current = null;
        clearHoldTimers();

        try {
          if (target.hasPointerCapture?.(pointerId)) {
            target.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore
        }

        const gestureCtrl = gestureControllerRef.current;
        const manager = sceneManagerRef.current;
        if (!gestureCtrl || !manager) return;

        const result = gestureCtrl.onPointerUp(clientX, clientY, Date.now());

        if (holdTriggeredRef.current) {
          holdTriggeredRef.current = false;
          return;
        }

        if (result.isTap && !isClosingOrHolding) {
          const pick = manager.pickColorAtClientPoint(clientX, clientY);
          if (pick.hit && pick.hexColor && pick.localNormal) {
            // 1. Immediately apply selected color via public callback
            onSelectColorRef.current(pick.hexColor);

            // 2. Always record applied folder color in the 5 Recent Colors
            recordRecentColor(pick.hexColor!);

            // 3. Place the callout at the exact clicked pixel if staying open or holding before close
            if (!autoDismissRef.current || dismissDelayRef.current > 0) {
              calloutPlacedRotationRef.current = gestureCtrl.getRotation();
              setCallout({
                hex: pick.hexColor,
                localNormal: pick.localNormal,
                stageX: pick.stageX,
                stageY: pick.stageY,
                visible: true,
              });
            } else {
              setCallout(null);
              calloutPlacedRotationRef.current = null;
            }

            // 4. Trigger instant smooth ease-in-out closing sequence
            if (autoDismissRef.current) {
              scheduleCloseAfterSelection(() => {
                manager.setActive(false);
                onDismissRef.current();
              }, dismissDelayRef.current);
            }
          }
        }
      },
      [
        isClosingOrHolding,
        clearHoldTimers,
        recordRecentColor,
        scheduleCloseAfterSelection,
      ]
    );

    const handlePointerUp = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        if (!visible) return;
        finishPointerGesture(
          e.clientX,
          e.clientY,
          e.pointerId,
          e.currentTarget
        );
      },
      [visible, finishPointerGesture]
    );

    const handlePointerCancel = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        activePointerIdRef.current = null;
        clearHoldTimers();
        try {
          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
        gestureControllerRef.current?.onPointerUp(
          e.clientX,
          e.clientY,
          Date.now()
        );
      },
      [clearHoldTimers]
    );

    // Clicking a user-picked Recent Color bubble applies that color immediately, updates recent order, and triggers auto-dismiss
    const handleSelectRecentBubble = useCallback(
      (bubbleHex: string) => {
        if (!visible || isClosingOrHolding) return;
        const manager = sceneManagerRef.current;
        const gestureCtrl = gestureControllerRef.current;
        if (!manager || !gestureCtrl) return;

        onSelectColorRef.current(bubbleHex);
        recordRecentColor(bubbleHex);

        const targetNormal = findNormalForHexColor(bubbleHex);
        let projected = manager.projectLocalNormalToStage(targetNormal);

        if (!projected.visible) {
          const rot = rotationForInitialColor(bubbleHex);
          gestureCtrl.setRotation(rot);
          manager.renderFrameOnce();
          projected = manager.projectLocalNormalToStage(targetNormal);
        }

        if (!autoDismissRef.current || dismissDelayRef.current > 0) {
          calloutPlacedRotationRef.current = gestureCtrl.getRotation();
          setCallout({
            hex: bubbleHex,
            localNormal: targetNormal,
            stageX: projected.stageX,
            stageY: projected.stageY,
            visible: true,
          });
        } else {
          setCallout(null);
          calloutPlacedRotationRef.current = null;
        }

        if (autoDismissRef.current) {
          scheduleCloseAfterSelection(() => {
            manager.setActive(false);
            onDismissRef.current();
          }, dismissDelayRef.current);
        }
      },
      [
        visible,
        isClosingOrHolding,
        recordRecentColor,
        scheduleCloseAfterSelection,
      ]
    );

    const isClosingPhase =
      closingFrame.phase === "closing" || closingFrame.phase === "completed";
    const isActivelyShown = visible && !isClosingPhase;

    // On-Demand Loading & Resource Lifecycle Management: mount portal DOM only while visible or actively closing/holding
    if (!visible && !isClosingOrHolding) {
      return null;
    }

    const overlayNode = (
      <div
        role="dialog"
        aria-modal={visible}
        aria-label="3D Color Sphere Picker"
        aria-hidden={!visible}
        data-testid={
          visible ? "color-sphere-overlay" : "color-sphere-overlay-idle"
        }
        data-visible={visible ? "true" : "false"}
        data-phase={closingFrame.phase}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className={`${
          contained ? "absolute bg-transparent" : "fixed bg-transparent"
        } inset-0 z-50 flex flex-col items-center justify-center select-none overflow-hidden ${
          visible ? "pointer-events-auto" : "pointer-events-none invisible"
        }`}
        style={{
          touchAction: "none",
        }}
      >
        {/* Sphere centered at (0, 0) horizontally and vertically with Framer Motion easeInOut opening/closing */}
        <m.div
          ref={stageContainerRef}
          data-testid={
            visible ? "color-sphere-stage" : "color-sphere-stage-idle"
          }
          initial={{ opacity: 0, scale: 0.9, x: 0, y: 0 }}
          animate={
            isActivelyShown
              ? { opacity: 1, scale: 1, x: 0, y: 0 }
              : { opacity: 0, scale: 0.9, x: 0, y: 0 }
          }
          transition={{
            duration: 0.24,
            ease: EASE_IN_OUT_CURVE,
          }}
          className={`relative ${
            contained
              ? "w-[min(78%,240px)] h-[min(78%,240px)]"
              : "w-[min(78vw,66vh,420px)] h-[min(78vw,66vh,420px)]"
          } cursor-grab active:cursor-grabbing overflow-visible`}
          style={{
            touchAction: "none",
            willChange: "transform, opacity",
          }}
        >
          {/* Dedicated empty mount container for WebGL canvas */}
          <div
            ref={canvasMountRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
          {showOverlays && (
            <>
              <SurfaceCalloutOverlay
                callout={isClosingPhase ? null : callout}
                stageElement={stageContainerRef.current}
                isHolding={isHolding}
                copiedHex={copiedHex}
                onUseColor={commitUsedColor}
              />

              {/* Separated Recent Colors component positioned below the centered sphere */}
              <RecentColorsBar
                recentColors={recentColors}
                opacity={isActivelyShown ? 1 : 0}
                onSelectRecentColor={handleSelectRecentBubble}
              />
            </>
          )}
        </m.div>
      </div>
    );

    if (!contained && typeof document !== "undefined" && document.body) {
      return createPortal(overlayNode, document.body);
    }

    return overlayNode;
  }
);

ColorSphere.displayName = "ColorSphere";

export default ColorSphere;
