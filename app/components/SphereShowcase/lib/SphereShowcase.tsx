"use client";

import type { ComponentType } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";
import {
  buildSphereTrackClasses,
  buildSphereTrackStyle,
  mergeSphereConfig,
} from "./sphere-math";
import type { SphereShowcaseProps } from "./types";

type RuntimeComponent = ComponentType<SphereShowcaseProps>;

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
 * Keeps `three` and 3D loaders out of initial idle page loads, then warms the
 * runtime chunk on first user scroll/navigation intent or proximity entry.
 */
export function SphereShowcase(props: SphereShowcaseProps) {
  const [Runtime, setRuntime] = useState<RuntimeComponent | null>(
    () => cachedRuntime
  );
  const shellRef = useRef<HTMLElement>(null);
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

  if (Runtime) {
    return <Runtime {...props} />;
  }

  const trackClasses = buildSphereTrackClasses(props.fonts, props.className);
  const trackStyle = buildSphereTrackStyle(mergedConfig, props.fonts);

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
        className={`ss-sticky-viewport ${
          props.canvasMode === "fixed" ? "ss-sticky-viewport--fixed" : ""
        }`}
      >
        <div className="ss-backdrop-light" aria-hidden="true">
          <div className="paper-texture pointer-events-none absolute inset-0" />
        </div>
      </div>
    </section>
  );
}
