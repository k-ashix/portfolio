"use client";

import type {
  ComponentType,
  MutableRefObject,
  ReactNode,
  RefObject,
} from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";
import {
  buildSphereTrackClasses,
  buildSphereTrackStyle,
  mergeSphereConfig,
} from "./sphere-math";
import type { SphereShowcaseProps } from "./types";

const INTRO_WORD_FLIPS: Record<string, { index: number; axis: "x" | "y" }> = {
  "Innovations.": { index: 1, axis: "x" },
  "Thinking.": { index: 4, axis: "x" },
  "Creations.": { index: 5, axis: "y" },
};

function renderIntroWord(word: string): ReactNode {
  const spec = INTRO_WORD_FLIPS[word];
  if (!spec || spec.index < 0 || spec.index >= word.length) {
    return word;
  }

  const before = word.slice(0, spec.index);
  const glyph = word[spec.index];
  const after = word.slice(spec.index + 1);

  return (
    <>
      <span className="sr-only">{word}</span>
      <span aria-hidden="true">
        {before}
        <span className="ss-intro-glyph-wrap">
          <span className="ss-intro-glyph-spacer">{glyph}</span>
          <span
            className={`ss-intro-glyph-flip ss-intro-glyph-flip--${spec.axis}`}
          >
            {glyph}
          </span>
        </span>
        {after}
      </span>
    </>
  );
}

interface SphereShowcaseSharedDom {
  trackRef: RefObject<HTMLElement | null>;
  portalTarget: HTMLDivElement | null;
  introStageRef: RefObject<HTMLDivElement | null>;
  titleRef: RefObject<HTMLHeadingElement | null>;
  introWordRefs: MutableRefObject<(HTMLSpanElement | null)[]>;
  onModalActiveChange?: (active: boolean) => void;
}

type RuntimeComponent = ComponentType<
  SphereShowcaseProps & { sharedDom?: SphereShowcaseSharedDom }
>;

let cachedRuntime: RuntimeComponent | null = null;
let inflightRuntime: Promise<RuntimeComponent> | null = null;

function loadSphereShowcaseRuntime(): Promise<RuntimeComponent> {
  if (cachedRuntime) return Promise.resolve(cachedRuntime);
  if (!inflightRuntime) {
    inflightRuntime = import("./SphereShowcaseRuntime")
      .then((mod) => {
        cachedRuntime = mod.SphereShowcaseRuntime;
        return mod.SphereShowcaseRuntime;
      })
      .catch((error) => {
        inflightRuntime = null;
        throw error;
      });
  }
  return inflightRuntime;
}

/**
 * Lightweight height-preserving SphereShowcase shell.
 *
 * Keeps `three` and 3D loaders out of initial idle page loads while keeping
 * `<section id="showcase">` and `.ss-intro-stage` persistently mounted across
 * runtime hydration so `#showcase` paints immediately with zero CLS.
 */
export function SphereShowcase(props: SphereShowcaseProps) {
  const [Runtime, setRuntime] = useState<RuntimeComponent | null>(
    () => cachedRuntime
  );
  const [isModalActive, setIsModalActive] = useState(false);
  const [portalTarget, setPortalTarget] = useState<HTMLDivElement | null>(null);

  const shellRef = useRef<HTMLElement>(null);
  const introStageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const introWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const loadStartedRef = useRef(Boolean(cachedRuntime));

  const mergedConfig = useMemo(
    () =>
      mergeSphereConfig({
        config: props.config,
        slides: props.slides,
        headsetModelUrl: props.headsetModelUrl,
        hdrUrl: props.hdrUrl,
      }),
    [props.config, props.slides, props.headsetModelUrl, props.hdrUrl]
  );

  useEffect(() => {
    if (Runtime) return;

    let active = true;

    const triggerLoad = () => {
      if (loadStartedRef.current) return;
      loadStartedRef.current = true;
      void loadSphereShowcaseRuntime()
        .then((LoadedRuntime) => {
          if (active) {
            setRuntime(() => LoadedRuntime);
          }
        })
        .catch(() => {
          loadStartedRef.current = false;
        });
    };

    if (typeof props.progress === "number") {
      triggerLoad();
      return () => {
        active = false;
      };
    }

    const cancelProximity = onElementProximityOrIntent(
      shellRef.current,
      "-16px 0px 250px 0px",
      triggerLoad,
      { mode: "proximity" }
    );

    return () => {
      active = false;
      cancelProximity();
    };
  }, [Runtime, props.progress]);

  const sharedDom = useMemo<SphereShowcaseSharedDom>(
    () => ({
      trackRef: shellRef,
      portalTarget,
      introStageRef,
      titleRef,
      introWordRefs,
      onModalActiveChange: setIsModalActive,
    }),
    [portalTarget]
  );

  const trackClasses = buildSphereTrackClasses(props.fonts, props.className);
  const trackStyle = buildSphereTrackStyle(mergedConfig, props.fonts);
  const hideIntroInitially =
    typeof props.progress === "number" && props.progress >= 0.345;

  return (
    <section
      id="showcase"
      ref={shellRef}
      role="region"
      aria-label="Presentation Sphere Showcase"
      className={trackClasses}
      style={trackStyle}
    >
      <div
        ref={setPortalTarget}
        className={`ss-sticky-viewport ${
          props.canvasMode === "fixed" ? "ss-sticky-viewport--fixed" : ""
        } ${isModalActive ? "pointer-events-none" : ""}`}
      >
        <div className="ss-backdrop-light" aria-hidden="true">
          <div className="paper-texture pointer-events-none absolute inset-0" />
        </div>

        {/* Layer 1: Centered intro headline stays mounted across runtime load (0 CLS) */}
        <div ref={introStageRef} className="ss-intro-stage">
          <h2
            ref={titleRef}
            className="ss-intro-title"
            style={
              hideIntroInitially
                ? { opacity: 0, visibility: "hidden", pointerEvents: "none" }
                : undefined
            }
          >
            <span className="ss-intro-secondary ss-intro-line">
              {mergedConfig.copy.introPrimary}
            </span>
            <span className="ss-intro-connector ss-intro-line">
              {mergedConfig.copy.introAccent}
            </span>
            <span className="ss-intro-word-slot" aria-live="polite">
              {mergedConfig.copy.introWords.map((word, index) => (
                <em
                  key={`${word}-${index}`}
                  ref={(el) => {
                    introWordRefs.current[index] = el;
                  }}
                  className="ss-intro-primary-word ss-intro-line ss-intro-word-item"
                >
                  {renderIntroWord(word)}
                </em>
              ))}
            </span>
          </h2>
        </div>
      </div>

      {Runtime && <Runtime {...props} sharedDom={sharedDom} />}
    </section>
  );
}
