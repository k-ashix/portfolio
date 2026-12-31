"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "@/app/context";
import { Tooltip } from "@/app/components/Tooltip";
import { ProgressiveBlur } from "@/registry/progressive-blur";
import {
  BackButton,
  DeleteButton,
  GlobalSearchBar,
  OnOffToggle,
  ThemeProvider as ShowcaseThemeProvider,
  ThreeDotMenu,
} from "@/registry/ui-controls";

const LazyFolder = dynamic(
  () => import("@/registry/frosted-folder").then((m) => m.Folder),
  { ssr: false }
);

const LazyColorSphere = dynamic(
  () => import("@/registry/color-sphere").then((m) => m.ColorSphere),
  { ssr: false }
);

const LazySketchScene = dynamic(
  () => import("@/registry/living-sketch").then((m) => m.SketchScene),
  { ssr: false }
);

export type PreviewRenderMode = "stage" | "tile";

const EIGHT_FOLDER_LABELS = [
  "ASHISH",
  "Notes",
  "Ideas",
  "Archive",
  "Drafts",
  "Voice",
  "Journal",
  "Saved",
] as const;

function FolderPreview({
  shade,
  isActive,
  mode,
}: {
  shade: "dark" | "light";
  isActive: boolean;
  mode: PreviewRenderMode;
}) {
  const [showGrid, setShowGrid] = useState(false);
  const [openMap, setOpenMap] = useState<Record<number, boolean>>({ 0: true });
  const [names, setNames] = useState<string[]>([...EIGHT_FOLDER_LABELS]);
  const [tints, setTints] = useState<Record<number, string | undefined>>({});
  const folderSize = showGrid
    ? mode === "tile"
      ? 112
      : 140
    : mode === "tile"
      ? 175
      : 210;

  return (
    <div
      className="component-preview-folder-pair"
      data-mode={mode}
      data-grid={showGrid ? "8" : "2"}
    >
      <div className="absolute top-3 left-3 z-30">
        <BackButton
          onClick={(event) => {
            event.stopPropagation();
            setShowGrid((current) => !current);
          }}
          ariaLabel="Back"
          title=""
        />
      </div>

      {showGrid ? (
        <div className="component-preview-folder-grid-8">
          {names.map((folderName, idx) => (
            <LazyFolder
              key={idx}
              id={`preview-folder-grid-${mode}-${idx}`}
              label={folderName}
              folderName={folderName}
              onFolderNameChange={(next) =>
                setNames((prev) =>
                  prev.map((value, i) => (i === idx ? next : value))
                )
              }
              tintColor={tints[idx]}
              onTintColorChange={(next) =>
                setTints((prev) => ({ ...prev, [idx]: next }))
              }
              isOpen={Boolean(openMap[idx])}
              theme={shade}
              size={folderSize}
              showMascot={idx === 0}
              animationEnabled={isActive}
              enableCursorTracking={isActive && idx === 0}
              containedColorSphere={true}
              onToggle={(next) =>
                setOpenMap((prev) => ({ ...prev, [idx]: next }))
              }
            />
          ))}
        </div>
      ) : (
        <>
          <LazyFolder
            id={`preview-folder-mascot-${mode}`}
            label={names[0]}
            folderName={names[0]}
            onFolderNameChange={(next) =>
              setNames((prev) => prev.map((v, i) => (i === 0 ? next : v)))
            }
            tintColor={tints[0]}
            onTintColorChange={(next) =>
              setTints((prev) => ({ ...prev, 0: next }))
            }
            isOpen={Boolean(openMap[0])}
            theme={shade}
            size={folderSize}
            showMascot={true}
            animationEnabled={isActive}
            enableCursorTracking={isActive}
            containedColorSphere={true}
            onToggle={(next) => setOpenMap((prev) => ({ ...prev, 0: next }))}
          />
          <div className="pointer-events-none select-none" aria-hidden="true">
            <LazyFolder
              id={`preview-folder-plain-${mode}`}
              label={names[1]}
              folderName={names[1]}
              isOpen={false}
              theme={shade}
              size={folderSize}
              showMascot={false}
              showTouchZones={true}
              animationEnabled={false}
              enableCursorTracking={false}
              containedColorSphere={true}
            />
          </div>
        </>
      )}
    </div>
  );
}

function ColorSpherePreview({ isActive }: { isActive: boolean }) {
  const [selected, setSelected] = useState("#E8A87C");

  return (
    <div className="component-preview-sphere-tile">
      <LazyColorSphere
        visible={true}
        contained={true}
        showOverlays={false}
        initialColor={selected}
        autoDismissOnSelect={false}
        enableIdleRotation={isActive}
        idleTimeoutMs={0}
        onSelectColor={(hex) => setSelected(hex)}
        onDismiss={() => {}}
      />
    </div>
  );
}

function LivingSketchPreview({
  shade,
  isActive,
  mode,
}: {
  shade: "dark" | "light";
  isActive: boolean;
  mode: PreviewRenderMode;
}) {
  const [manualPaused, setManualPaused] = useState(false);
  const shouldPlay = isActive && !manualPaused;

  return (
    <div className="component-preview-sketch" data-mode={mode}>
      {mode === "stage" && (
        <div className="component-preview-meta">
          <span>Living Sketch · Three.js + pencil.glb</span>
          <button
            type="button"
            className="component-preview-action"
            onClick={() => setManualPaused((p) => !p)}
          >
            {manualPaused ? "Play" : "Pause"}
          </button>
        </div>
      )}
      <div className="component-preview-sketch-stage" data-mode={mode}>
        <LazySketchScene playing={shouldPlay} loop={true} theme={shade} />
      </div>
    </div>
  );
}

function ProgressiveBlurPreview({ mode }: { mode: PreviewRenderMode }) {
  return (
    <div className="component-preview-blur" data-mode={mode}>
      <div
        className="component-preview-blur-scroll"
        data-lenis-prevent
        tabIndex={0}
        aria-label="Scrollable progressive blur preview"
      >
        <p className="component-preview-blur-lead">Hello, this is Ashish.</p>
        <p className="component-preview-blur-cue">Scroll me ↓</p>
        <p className="component-preview-blur-row">
          A design engineer from India crafting calm, tactile interfaces across
          web, mobile, and real-time 3D. Focused on the small details that make
          software feel intentional rather than assembled.
        </p>
        <p className="component-preview-blur-row">
          Most days are spent bridging visual craft and systems engineering —
          pairing React, TypeScript, and WebGL with crisp typography, motion
          physics, and predictable component architecture.
        </p>
        <p className="component-preview-blur-row">
          Scroll down with your mouse wheel or touch to watch this multi-layer
          progressive blur soften text smoothly at the edge — no hard seams, no
          sudden cutoffs.
        </p>
        <p className="component-preview-blur-row">
          Instead of relying on a single heavy backdrop filter, stacked masked
          layers ramp blur strength gradually along a quintic curve so headlines
          and paragraphs melt naturally into the surface beneath.
        </p>
        <p className="component-preview-blur-row">
          Every element in this showcase is isolated inside its own deep module
          so it can be reused, adapted, and tested independently without pulling
          in unrelated page chrome.
        </p>
        <p className="component-preview-blur-row">
          Built to feel equally composed on high-density desktop displays and
          real phones — keeping scroll physics native, contrast legible, and
          frame times sharp in both light and dark shades.
        </p>
        <p className="component-preview-blur-row">
          Keep scrolling to test the bottom fade across denser copy, or swipe
          back up to watch every line sharpen back into focus in real time.
        </p>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0">
        <ProgressiveBlur direction="bottom" height={88} />
      </div>
    </div>
  );
}

function OnOffTogglePreview({ shade }: { shade: "dark" | "light" }) {
  const [enabled, setEnabled] = useState(true);

  return (
    <div className="component-preview-controls">
      <div className="component-preview-controls-row">
        <Tooltip label={enabled ? "On" : "Off"} placement="top">
          <OnOffToggle
            checked={enabled}
            onChange={setEnabled}
            ariaLabel="Demo toggle"
            theme={shade}
          />
        </Tooltip>
      </div>
    </div>
  );
}

function UiControlsPreview({
  shade,
  mode,
}: {
  shade: "dark" | "light";
  mode: PreviewRenderMode;
}) {
  const [enabled, setEnabled] = useState(true);
  const [query, setQuery] = useState("");
  const [deletedCount, setDeletedCount] = useState(0);

  return (
    <div className="component-preview-controls" data-mode={mode}>
      <div className="component-preview-controls-row">
        <Tooltip label="Back" placement="top">
          <BackButton
            onClick={() => setQuery("")}
            ariaLabel="Demo back"
            title=""
          />
        </Tooltip>
        <Tooltip label="Delete" placement="top">
          <DeleteButton
            onClick={() => setDeletedCount((c) => c + 1)}
            ariaLabel="Demo delete"
            title=""
          />
        </Tooltip>
        <Tooltip label="More options" placement="top">
          <ThreeDotMenu
            className="relative"
            theme={shade}
            transparentFill={enabled}
            onTransparentFillChange={setEnabled}
            inactivityTimeoutMs={0}
            autoHideOnScroll={false}
          />
        </Tooltip>
      </div>
      {mode === "stage" && (
        <>
          <div className="component-preview-search-wrap">
            <GlobalSearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search preview..."
            />
          </div>
          <p className="component-preview-note">
            Delete triggers: {deletedCount}
          </p>
        </>
      )}
    </div>
  );
}

export interface ComponentPreviewStageProps {
  slug?: string;
  /** Whether this preview is the single actively running interactive tile. */
  isActive?: boolean;
  /** `"stage"` fills the List-view preview panel; `"tile"` fits a bento cell. */
  mode?: PreviewRenderMode;
}

export function ComponentPreviewStage({
  slug,
  isActive = true,
  mode = "stage",
}: ComponentPreviewStageProps) {
  const { theme } = useTheme();
  const shade: "dark" | "light" = theme === "light" ? "light" : "dark";

  if (!slug) return null;

  return (
    <ShowcaseThemeProvider theme={shade}>
      <div
        className="component-preview-stage"
        data-mode={mode}
        data-active={isActive}
      >
        {slug === "frosted-folder" ? (
          <FolderPreview shade={shade} isActive={isActive} mode={mode} />
        ) : slug === "color-sphere" ? (
          <ColorSpherePreview isActive={isActive} />
        ) : slug === "living-sketch" ? (
          <LivingSketchPreview shade={shade} isActive={isActive} mode={mode} />
        ) : slug === "progressive-blur" ? (
          <ProgressiveBlurPreview mode={mode} />
        ) : slug === "on-off-toggle" ? (
          <OnOffTogglePreview shade={shade} />
        ) : slug === "ui-controls" ? (
          <UiControlsPreview shade={shade} mode={mode} />
        ) : (
          <div className="component-preview-fallback">Preview unavailable.</div>
        )}
      </div>
    </ShowcaseThemeProvider>
  );
}
