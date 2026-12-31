import React, { useEffect, useRef, useState } from "react";
import { LayoutGroup } from "motion/react";
import { ColorSphere } from "@/registry/color-sphere";
import { HapticFeedback, useTheme } from "@/registry/ui-controls";
import { FolderMascot } from "../../folderMascot";
import { FolderAnimation } from "../animations/FolderAnimation";
import { folderStyles } from "../styles/Folder.styles";
import {
  DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  computeFolderInteractionZones,
  pickRandomBehavior,
  useScreenFocusLifecycle,
  type AxolotlBehavior,
  type FolderInteractionZoneType,
  type FolderProps,
} from "../types/Folder.types";
import { FolderFront } from "./FolderFront";
import { FolderFrostedBackdrop, FolderGlass } from "./FolderGlass";
import { FolderRename, useFolderRename } from "./FolderRename";

/**
 * Reusable Two-Panel Frosted-Glass Folder Component (`Folder`) with Three Distinct Interaction Zones:
 * - Zone 1 (`open` — Green region): Strictly within the actual folder height (`folderHeight`) covering
 *   the right 70% of the folder and the upper-left back-panel area above the front-panel zipper plateau.
 *   Clicking toggles the folder's active `isOpen` state and triggers a playful Axolotl movement while keeping
 *   the folder panels themselves static.
 * - Zone 2 (`zipper` — Purple region): Left 30% over the front-panel zipper (minimum 36 × 36 logical px
 *   invisible touch target without changing visible appearance). Takes priority over the opening zone
 *   and exclusively opens the 3D `ColorSphere` tint picker to tint the folder.
 * - Zone 3 (`naming` — Gray region): Lower 25% of the folder across 100% width. Takes priority over
 *   the opening zone and opens the reusable `FolderRename` interface.
 */
const FolderComponent: React.FC<FolderProps> = ({
  id,
  label = "3D Axolotl Folder",
  folderName: controlledFolderName,
  defaultFolderName = "",
  onFolderNameChange,
  onRenameClick,
  tintColor: controlledTintColor,
  defaultTintColor = "",
  onTintColorChange,
  enableColorSphere = true,
  containedColorSphere = false,
  isColorSphereOpen: controlledColorSphereOpen,
  onColorSphereOpenChange,
  onZipperClick,
  onColorSphereClick,
  onZoneInteract,
  showTouchZones = false,
  noteCount,
  isOpen: controlledOpen,
  defaultOpen = false,
  onToggle,
  onBehaviorTrigger,
  size = 264,
  theme: propTheme,
  mascotMode = "3d",
  behavior: controlledBehavior,
  actionTick: controlledTick,
  animationEnabled = true,
  reducedMotion: propReducedMotion,
  isScreenFocused: controlledScreenFocused,
  idleTimeoutMs = DEFAULT_AXOLOTL_IDLE_TIMEOUT_MS,
  enableCursorTracking = true,
  cursorTrackingRadiusPx = 220,
  mascotScale = 1,
  stageHeightMultiplier = 1.38,
  showMascot = true,
  accessibilityLabel,
  className = "",
}) => {
  const { theme } = useTheme(propTheme);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const layoutScopeId = id || "reusable-folder";

  const [uncontrolledOpen, setUncontrolledOpen] =
    useState<boolean>(defaultOpen);
  const [idleBehavior, setIdleBehavior] = useState<AxolotlBehavior>("idle");
  const [internalTick, setInternalTick] = useState<number>(1);

  const [internalTintColor, setInternalTintColor] =
    useState<string>(defaultTintColor);
  const [internalColorSphereOpen, setInternalColorSphereOpen] =
    useState<boolean>(false);

  const [lastZone, setLastZone] = useState<FolderInteractionZoneType | "none">(
    "none"
  );
  const [colorSphereOpenCount, setColorSphereOpenCount] = useState<number>(0);

  // Reusable FolderRename state & validation module
  const {
    effectiveFolderName,
    isRenaming,
    draftName,
    renameOpenCount,
    setDraftName,
    startRenaming,
    commitRename,
    cancelRename,
  } = useFolderRename({
    controlledName: controlledFolderName,
    defaultName: defaultFolderName,
    onNameChange: onFolderNameChange,
    onRenameStart: onRenameClick,
  });

  const effectiveTintColor =
    controlledTintColor !== undefined ? controlledTintColor : internalTintColor;

  const isColorSphereOpen =
    controlledColorSphereOpen !== undefined
      ? controlledColorSphereOpen
      : internalColorSphereOpen;

  const setColorSphereOpenState = (nextOpen: boolean) => {
    if (controlledColorSphereOpen === undefined) {
      setInternalColorSphereOpen(nextOpen);
    }
    onColorSphereOpenChange?.(nextOpen);
  };

  // Track window focus, page visibility, and 10-second user inactivity timeout when internal mascot is enabled
  const windowAndIdleFocused = useScreenFocusLifecycle(
    showMascot ? controlledScreenFocused : true,
    showMascot ? idleTimeoutMs : 0
  );
  const [isInViewport, setIsInViewport] = useState<boolean>(true);

  useEffect(() => {
    if (!showMascot) return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInViewport(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [showMascot]);

  const isScreenFocused =
    controlledScreenFocused !== undefined
      ? controlledScreenFocused
      : windowAndIdleFocused && isInViewport;

  const isOpen =
    controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const reducedMotion = Boolean(propReducedMotion) || !animationEnabled;

  useEffect(() => {
    if (controlledBehavior !== undefined && controlledBehavior !== "idle") {
      setIdleBehavior(controlledBehavior);
      setInternalTick((prev) => prev + 1);
      const settleTimer = window.setTimeout(() => {
        setIdleBehavior("idle");
      }, 1800);
      return () => window.clearTimeout(settleTimer);
    } else if (controlledBehavior === "idle") {
      setIdleBehavior("idle");
    }
  }, [controlledBehavior]);

  useEffect(() => {
    if (idleBehavior === "idle") return;
    const settleTimer = window.setTimeout(() => {
      setIdleBehavior("idle");
    }, 1800);
    return () => window.clearTimeout(settleTimer);
  }, [idleBehavior, internalTick]);

  const activeBehavior = idleBehavior;
  const actionTick =
    controlledTick !== undefined ? controlledTick : internalTick;

  const folderWidth = size;
  const folderHeight = Math.round(size * 0.84);
  const stageHeight = Math.round(folderHeight * stageHeightMultiplier);

  // 1. Opening Zone Handler (Green region: strictly within folderHeight, right 70% + upper-left back panel)
  const handleOpeningZoneClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    // If rename interface is open, an outside tap in the folder opening zone must ONLY auto-save and dismiss rename without opening the folder
    if (isRenaming) {
      commitRename();
      return;
    }
    if (isColorSphereOpen) {
      return;
    }

    const nextOpen = !isOpen;
    if (controlledOpen === undefined) {
      setUncontrolledOpen(nextOpen);
    }
    setLastZone("open");
    onToggle?.(nextOpen);

    const nextRandomBehavior = pickRandomBehavior(activeBehavior);
    setIdleBehavior(nextRandomBehavior);
    setInternalTick((prev) => prev + 1);
    onBehaviorTrigger?.(nextRandomBehavior);

    onZoneInteract?.({
      zone: "open",
      isOpen: nextOpen,
      folderName: effectiveFolderName,
      tintColor: effectiveTintColor,
      colorSphereOpenCount,
      renameOpenCount,
    });
  };

  // 2. Zipper / ColorSphere Zone Handler (Purple region: left 30%, >= 36x36px, priority over Opening zone)
  //    Exclusively enables/opens the 3D ColorSphere picker.
  const handleZipperZoneClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isRenaming) {
      commitRename();
      return;
    }
    if (isColorSphereOpen) {
      return;
    }

    const nextCount = colorSphereOpenCount + 1;
    setColorSphereOpenCount(nextCount);
    setLastZone("zipper");
    if (enableColorSphere) {
      setColorSphereOpenState(true);
    }
    onZipperClick?.();
    onColorSphereClick?.();

    onZoneInteract?.({
      zone: "zipper",
      isOpen,
      folderName: effectiveFolderName,
      tintColor: effectiveTintColor,
      colorSphereOpenCount: nextCount,
      renameOpenCount,
    });
  };

  // 3. Naming / Rename Zone Handler (Gray region: bottom 25% across full width, priority over Opening zone)
  const handleNamingZoneClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isColorSphereOpen) {
      return;
    }
    if (isRenaming) {
      commitRename();
      return;
    }

    const nextRenameCount = startRenaming();
    setLastZone("naming");

    onZoneInteract?.({
      zone: "naming",
      isOpen,
      folderName: effectiveFolderName,
      tintColor: effectiveTintColor,
      colorSphereOpenCount,
      renameOpenCount: nextRenameCount,
    });
  };

  // Applies the selected hex color from ColorSphere immediately to tint the folder
  const handleSelectSphereColor = (hexColor: string) => {
    if (controlledTintColor === undefined) {
      setInternalTintColor(hexColor);
    }
    onTintColorChange?.(hexColor);
  };

  const displayTitle = effectiveFolderName || label;
  const resolvedAriaLabel =
    accessibilityLabel ||
    `${displayTitle}${noteCount !== undefined ? ` (${noteCount} notes)` : ""}, ${
      isOpen ? "Expanded" : "Collapsed"
    }`;

  return (
    <>
      <HapticFeedback
        type="soft"
        onType="soft"
        offType="light"
        watchValue={isOpen}
        triggerOnClick={false}
        testId={id ? `folder-${id}-haptic` : "reusable-folder-haptic"}
      >
        <LayoutGroup id={layoutScopeId}>
          <div
            ref={rootRef}
            role="group"
            aria-label={`${displayTitle} folder container`}
            data-testid={id ? `folder-${id}-stage` : "reusable-folder-stage"}
            data-last-zone={lastZone}
            data-folder-name={effectiveFolderName}
            data-tint-color={effectiveTintColor}
            data-color-sphere-open={isColorSphereOpen ? "true" : "false"}
            data-color-sphere-clicks={colorSphereOpenCount}
            data-rename-clicks={renameOpenCount}
            data-renaming={isRenaming ? "true" : "false"}
            className={`relative inline-flex items-center justify-center rounded-3xl ${className}`}
            style={{
              ...folderStyles.rootButton,
              width: folderWidth,
              height: stageHeight,
            }}
          >
            <FolderAnimation
              isOpen={isOpen}
              behavior={activeBehavior}
              reducedMotion={reducedMotion}
            >
              {({ openProgress }) => {
                const zones = computeFolderInteractionZones(
                  folderWidth,
                  folderHeight,
                  stageHeight,
                  openProgress
                );

                return (
                  <div
                    data-testid="folder-stage-box"
                    style={{
                      ...folderStyles.stageContainer,
                      width: folderWidth,
                      height: stageHeight,
                    }}
                  >
                    {/* Layer 1: Straight Stationary Frosted-Glass Back Larger Panel (tinted via ColorSphere with Framer Motion layoutId & animate) */}
                    <FolderGlass
                      width={folderWidth}
                      height={folderHeight}
                      isOpen={isOpen}
                      openProgress={openProgress}
                      theme={theme}
                      tintColor={effectiveTintColor || undefined}
                      layoutScopeId={layoutScopeId}
                    />

                    {/* Layer 2: Emerging 3D Pastel-Pink Axolotl Mascot (Between Both Folder Panels; omitted when grid uses shared single swimming mascot) */}
                    {showMascot && (
                      <FolderMascot
                        folderWidth={folderWidth}
                        folderHeight={folderHeight}
                        isOpen={isOpen}
                        mode={mascotMode}
                        behavior={activeBehavior}
                        actionTick={actionTick}
                        animationEnabled={animationEnabled}
                        reducedMotion={reducedMotion}
                        isScreenFocused={isScreenFocused}
                        enableCursorTracking={enableCursorTracking}
                        cursorTrackingRadiusPx={cursorTrackingRadiusPx}
                        mascotScale={mascotScale}
                      />
                    )}

                    {/* Layer 3: Smaller Frosted-Glass Front Panel (static contour, tinted via ColorSphere with Framer Motion layoutId & animate) */}
                    <FolderFront
                      width={folderWidth}
                      height={folderHeight}
                      isOpen={isOpen}
                      openProgress={openProgress}
                      theme={theme}
                      tintColor={effectiveTintColor || undefined}
                      layoutScopeId={layoutScopeId}
                    />

                    {/* Strictly Bounded Folder Interaction Zones & Rename Slot Container (exact folderWidth x folderHeight with rounded folder corners & overflow hidden) */}
                    <div
                      data-testid="folder-hit-zones-bounds"
                      style={{
                        position: "absolute",
                        left: 0,
                        bottom: 0,
                        width: folderWidth,
                        height: folderHeight,
                        borderRadius: zones.borderRadius,
                        overflow: "hidden",
                        zIndex: 4,
                        pointerEvents: "auto",
                      }}
                    >
                      {/* Zone 1 (zIndex 4): Opening Zone — Green-marked region strictly inside folderHeight (right 70% + upper-left back panel) */}
                      <button
                        id={id}
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={resolvedAriaLabel}
                        data-testid={id ? `folder-${id}` : "reusable-folder"}
                        data-zone="open"
                        data-open={isOpen ? "true" : "false"}
                        data-theme={theme}
                        data-tint-color={effectiveTintColor}
                        data-mascot-mode="3d"
                        data-behavior={activeBehavior}
                        data-animation-enabled={
                          animationEnabled ? "true" : "false"
                        }
                        data-screen-focused={isScreenFocused ? "true" : "false"}
                        data-zone-width={zones.openingZone.width}
                        data-zone-height={zones.openingZone.height}
                        onClick={handleOpeningZoneClick}
                        className="focus-visible:ring-2 focus-visible:ring-rose-400"
                        style={{
                          ...folderStyles.openingZoneHitButton,
                          left: zones.openingZone.left,
                          bottom: zones.openingZone.bottom,
                          width: zones.openingZone.width,
                          height: zones.openingZone.height,
                          borderTopLeftRadius: zones.borderRadius,
                          borderTopRightRadius: zones.borderRadius,
                        }}
                      />

                      {/* Zone 2 (zIndex 6, Priority): Zipper / ColorSphere Zone — Left 30% over zipper (>= 36x36px) */}
                      <button
                        type="button"
                        aria-label="Open ColorSphere tint picker"
                        data-testid="folder-zipper-zone"
                        data-zone="zipper"
                        data-zone-width={zones.zipperZone.width}
                        data-zone-height={zones.zipperZone.height}
                        data-color-sphere-clicks={colorSphereOpenCount}
                        onClick={handleZipperZoneClick}
                        className="focus-visible:ring-2 focus-visible:ring-violet-400"
                        style={{
                          ...folderStyles.priorityZoneHitButton,
                          left: zones.zipperZone.left,
                          bottom: zones.zipperZone.bottom,
                          width: zones.zipperZone.width,
                          height: zones.zipperZone.height,
                          borderTopLeftRadius: zones.borderRadius,
                        }}
                      />

                      {/* Zone 3 (zIndex 6, Priority): Naming / Rename Zone — Lower 25% across full folder width */}
                      <button
                        type="button"
                        aria-label={
                          effectiveFolderName
                            ? `Rename folder ${effectiveFolderName}`
                            : "Create folder name"
                        }
                        data-testid="folder-naming-zone"
                        data-zone="naming"
                        data-zone-width={zones.namingZone.width}
                        data-zone-height={zones.namingZone.height}
                        data-folder-name={effectiveFolderName}
                        onClick={handleNamingZoneClick}
                        className="focus-visible:ring-2 focus-visible:ring-stone-400"
                        style={{
                          ...folderStyles.priorityZoneHitButton,
                          left: zones.namingZone.left,
                          bottom: zones.namingZone.bottom,
                          width: zones.namingZone.width,
                          height: zones.namingZone.height,
                          borderBottomLeftRadius: zones.borderRadius,
                          borderBottomRightRadius: zones.borderRadius,
                        }}
                      />

                      {/* Reusable FolderRename Module strictly inside clipped folder bounds so text never flashes above the folder */}
                      <FolderRename
                        isRenaming={isRenaming}
                        folderName={effectiveFolderName}
                        draftName={draftName}
                        theme={theme}
                        zoneHeight={zones.namingZone.height}
                        layoutScopeId={layoutScopeId}
                        onDraftChange={setDraftName}
                        onCommit={() => {
                          commitRename();
                        }}
                        onCancel={cancelRename}
                      />
                    </div>

                    {/* Optional Diagnostic Touch-Zone Visualizer (strictly clipped to folderWidth x folderHeight & rounded corners) */}
                    {showTouchZones && !isColorSphereOpen && (
                      <>
                        <div
                          data-testid="folder-touch-zones-visualizer"
                          aria-hidden="true"
                          className="pointer-events-none absolute left-0 bottom-0 z-10 overflow-hidden"
                          style={{
                            width: folderWidth,
                            height: folderHeight,
                            borderRadius: zones.borderRadius,
                          }}
                        >
                          {/* Opening Zone — Covers actual folder area above 25% Rename Zone */}
                          <div
                            data-testid="visualizer-open-zone-right"
                            style={{
                              position: "absolute",
                              left: 0,
                              top: 0,
                              width: folderWidth,
                              height: folderHeight - zones.namingZone.height,
                              borderTopLeftRadius: zones.borderRadius,
                              borderTopRightRadius: zones.borderRadius,
                              background:
                                "color-mix(in srgb, var(--theme-fg, #ffffff) 5%, transparent)",
                              border:
                                "1px dashed color-mix(in srgb, var(--theme-fg, #ffffff) 38%, transparent)",
                            }}
                          />

                          {/* Color Zone — Left 30% over the front-panel zipper */}
                          <div
                            data-testid="visualizer-zipper-zone"
                            style={{
                              position: "absolute",
                              left: zones.zipperZone.left,
                              bottom: zones.zipperZone.bottom,
                              width: zones.zipperZone.width,
                              height: zones.zipperZone.height,
                              borderTopLeftRadius: zones.borderRadius,
                              background:
                                "color-mix(in srgb, var(--theme-reveal-heat, #fa3600) 14%, transparent)",
                              border:
                                "1px dashed color-mix(in srgb, var(--theme-reveal-heat, #fa3600) 72%, transparent)",
                            }}
                          />

                          {/* Rename Zone — Bottom 25% matching folder bottom rounded corners */}
                          <div
                            data-testid="visualizer-naming-zone"
                            style={{
                              position: "absolute",
                              left: zones.namingZone.left,
                              bottom: zones.namingZone.bottom,
                              width: zones.namingZone.width,
                              height: zones.namingZone.height,
                              borderBottomLeftRadius: zones.borderRadius,
                              borderBottomRightRadius: zones.borderRadius,
                              background:
                                "color-mix(in srgb, var(--theme-bg, #000000) 36%, transparent)",
                              border:
                                "1px dashed color-mix(in srgb, var(--theme-muted, #a1a1aa) 58%, transparent)",
                            }}
                          />
                        </div>

                        {/* Outside blueprint callout arrows & labels (unclipped) */}
                        <svg
                          aria-hidden="true"
                          className="pointer-events-none absolute left-0 bottom-0 z-20 overflow-visible"
                          width={folderWidth}
                          height={folderHeight}
                          viewBox={`0 0 ${folderWidth} ${folderHeight}`}
                          fill="none"
                        >
                          {/* Open callout: vertical line above top-right into open zone */}
                          <line
                            x1={folderWidth * 0.72}
                            y1={-20}
                            x2={folderWidth * 0.72}
                            y2={20}
                            stroke="var(--theme-fg, #ffffff)"
                            strokeOpacity="0.55"
                            strokeWidth="1"
                          />
                          <circle
                            cx={folderWidth * 0.72}
                            cy={20}
                            r="2.25"
                            fill="var(--theme-fg, #ffffff)"
                          />
                          <text
                            x={folderWidth * 0.72}
                            y={-26}
                            textAnchor="middle"
                            fontSize="10"
                            letterSpacing="0.06em"
                            fill="var(--theme-fg, #ffffff)"
                            style={{
                              fontFamily:
                                "var(--font-tech, ui-monospace, monospace)",
                            }}
                          >
                            OPEN
                          </text>

                          {/* Color callout: left horizontal leader into 30% zipper zone */}
                          <line
                            x1={-16}
                            y1={
                              folderHeight -
                              zones.namingZone.height -
                              zones.zipperZone.height * 0.5
                            }
                            x2={14}
                            y2={
                              folderHeight -
                              zones.namingZone.height -
                              zones.zipperZone.height * 0.5
                            }
                            stroke="var(--theme-reveal-heat, #fa3600)"
                            strokeOpacity="0.85"
                            strokeWidth="1"
                          />
                          <circle
                            cx={14}
                            cy={
                              folderHeight -
                              zones.namingZone.height -
                              zones.zipperZone.height * 0.5
                            }
                            r="2.25"
                            fill="var(--theme-reveal-heat, #fa3600)"
                          />
                          <text
                            x={-21}
                            y={
                              folderHeight -
                              zones.namingZone.height -
                              zones.zipperZone.height * 0.5 +
                              3.5
                            }
                            textAnchor="end"
                            fontSize="10"
                            letterSpacing="0.06em"
                            fill="var(--theme-reveal-heat, #fa3600)"
                            style={{
                              fontFamily:
                                "var(--font-tech, ui-monospace, monospace)",
                            }}
                          >
                            COLOR
                          </text>

                          {/* Rename callout: bottom vertical leader up into 25% naming zone */}
                          <line
                            x1={folderWidth * 0.5}
                            y1={folderHeight + 18}
                            x2={folderWidth * 0.5}
                            y2={folderHeight - 10}
                            stroke="var(--theme-muted, #a1a1aa)"
                            strokeOpacity="0.75"
                            strokeWidth="1"
                          />
                          <circle
                            cx={folderWidth * 0.5}
                            cy={folderHeight - 10}
                            r="2.25"
                            fill="var(--theme-muted, #a1a1aa)"
                          />
                          <text
                            x={folderWidth * 0.5}
                            y={folderHeight + 31}
                            textAnchor="middle"
                            fontSize="10"
                            letterSpacing="0.06em"
                            fill="var(--theme-muted, #a1a1aa)"
                            style={{
                              fontFamily:
                                "var(--font-tech, ui-monospace, monospace)",
                            }}
                          >
                            RENAME
                          </text>
                        </svg>
                      </>
                    )}
                  </div>
                );
              }}
            </FolderAnimation>
          </div>
        </LayoutGroup>
      </HapticFeedback>

      {/* Full-Screen Frosted-Glass Blur Backdrop (reusing FolderGlass blur with 100% width & height and zero tint) */}
      {enableColorSphere && !containedColorSphere && (
        <FolderFrostedBackdrop visible={isColorSphereOpen} />
      )}

      {/* Integrated 3D ColorSphere (opened exclusively by clicking the 30% Zipper / ColorSphere zone; instant auto-dismiss with smooth easeInOut; 10s non-tinting idle timeout) */}
      {enableColorSphere && (
        <ColorSphere
          visible={isColorSphereOpen}
          contained={containedColorSphere}
          initialColor={effectiveTintColor || undefined}
          onSelectColor={handleSelectSphereColor}
          onDismiss={() => setColorSphereOpenState(false)}
          autoDismissOnSelect={true}
          dismissDelayMs={0}
          idleTimeoutMs={idleTimeoutMs}
        />
      )}
    </>
  );
};

export const Folder = React.memo(FolderComponent);
Folder.displayName = "Folder";

export default Folder;
