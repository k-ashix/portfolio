"use client";

import { useEffect, useRef, useState } from "react";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";
import type { MeshEngineHandle } from "./meshEngine";
import {
  getNextSignal,
  readMeshThemePalette,
  type MeshSignalId,
} from "./meshSignals";
import "./MeshSimulation.css";

export interface MeshSimulationProps {
  initialSignal?: MeshSignalId;
  cycleIntervalMs?: number;
  className?: string;
}

const DEFAULT_CYCLE_INTERVAL_MS = 10500;

export function MeshSimulation({
  initialSignal = "structure",
  cycleIntervalMs = DEFAULT_CYCLE_INTERVAL_MS,
  className,
}: MeshSimulationProps) {
  const [activeSignal, setActiveSignal] = useState<MeshSignalId>(initialSignal);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [shouldLoadEngine, setShouldLoadEngine] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<MeshEngineHandle | null>(null);
  const activeSignalRef = useRef<MeshSignalId>(initialSignal);

  useEffect(() => {
    activeSignalRef.current = activeSignal;
    engineRef.current?.setSignal(activeSignal);
  }, [activeSignal]);

  // Load the Three.js mesh engine on first user scroll/navigation intent or
  // when `#about` approaches the viewport without firing at y = 0.
  useEffect(() => {
    if (shouldLoadEngine) return;
    return onElementProximityOrIntent(
      canvasRef.current,
      "250px 0px 40px 0px",
      () => setShouldLoadEngine(true),
      { mode: "proximity" }
    );
  }, [shouldLoadEngine]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldLoadEngine) return;

    let disposed = false;
    let engine: MeshEngineHandle | null = null;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const onMotionChange = (e: MediaQueryListEvent) => {
      setIsReducedMotion(e.matches);
      engine?.setReducedMotion(e.matches);
    };
    motionQuery.addEventListener("change", onMotionChange);

    const themeObserver = new MutationObserver(() => {
      engine?.refreshPalette();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        setIsInView(entries[0]?.isIntersecting ?? false);
      },
      { threshold: 0.05 }
    );
    visibilityObserver.observe(canvas);

    void import("./meshEngine")
      .then(({ createMeshEngine }) => {
        if (disposed) return;

        engine = createMeshEngine({
          canvas,
          initialSignal: activeSignalRef.current,
          getPalette: readMeshThemePalette,
          reducedMotion: motionQuery.matches,
        });
        engineRef.current = engine;
      })
      .catch(() => {});

    return () => {
      disposed = true;
      motionQuery.removeEventListener("change", onMotionChange);
      themeObserver.disconnect();
      visibilityObserver.disconnect();
      engine?.destroy();
      engineRef.current = null;
    };
  }, [shouldLoadEngine]);

  useEffect(() => {
    if (
      !isInView ||
      cycleIntervalMs <= 0 ||
      isReducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveSignal(getNextSignal);
    }, cycleIntervalMs);

    return () => window.clearInterval(timer);
  }, [cycleIntervalMs, isInView, isReducedMotion]);

  return (
    <button
      type="button"
      className={className ? `mesh-stage ${className}` : "mesh-stage"}
      aria-label="Cycle particle simulation pattern"
      onClick={() => setActiveSignal(getNextSignal)}
    >
      <canvas ref={canvasRef} className="mesh-canvas" aria-hidden="true" />
    </button>
  );
}
