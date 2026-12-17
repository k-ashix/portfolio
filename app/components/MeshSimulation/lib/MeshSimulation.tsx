"use client";

import { useEffect, useRef, useState } from "react";
import {
  createMeshEngine,
  DARK_MESH_PALETTE,
  LIGHT_MESH_PALETTE,
} from "./meshEngine";
import { getNextSignal, type MeshSignalId } from "./meshSignals";
import "./MeshSimulation.css";

export interface MeshSimulationProps {
  initialSignal?: MeshSignalId;
  cycleIntervalMs?: number;
  className?: string;
}

const DEFAULT_CYCLE_INTERVAL_MS = 10500;

function readThemePalette() {
  if (typeof document === "undefined") return DARK_MESH_PALETTE;
  return document.documentElement.dataset.theme === "light"
    ? LIGHT_MESH_PALETTE
    : DARK_MESH_PALETTE;
}

export function MeshSimulation({
  initialSignal = "structure",
  cycleIntervalMs = DEFAULT_CYCLE_INTERVAL_MS,
  className,
}: MeshSimulationProps) {
  const [activeSignal, setActiveSignal] = useState<MeshSignalId>(initialSignal);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ReturnType<typeof createMeshEngine> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const engine = createMeshEngine({
      canvas,
      initialSignal,
      getPalette: readThemePalette,
      reducedMotion: motionQuery.matches,
    });
    engineRef.current = engine;

    const onMotionChange = (e: MediaQueryListEvent) => {
      setIsReducedMotion(e.matches);
      engine.setReducedMotion(e.matches);
    };
    motionQuery.addEventListener("change", onMotionChange);

    const themeObserver = new MutationObserver(() => {
      engine.redrawStatic();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        setIsInView(entries[0]?.isIntersecting ?? false);
      },
      { threshold: 0.05 },
    );
    visibilityObserver.observe(canvas);

    return () => {
      motionQuery.removeEventListener("change", onMotionChange);
      themeObserver.disconnect();
      visibilityObserver.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, [initialSignal]);

  useEffect(() => {
    engineRef.current?.setSignal(activeSignal);
  }, [activeSignal]);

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
    <div
      className={className ? `mesh-stage ${className}` : "mesh-stage"}
      role="button"
      tabIndex={0}
      aria-label="Cycle particle simulation pattern"
      onClick={() => setActiveSignal(getNextSignal)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setActiveSignal(getNextSignal);
        }
      }}
    >
      <canvas ref={canvasRef} className="mesh-canvas" aria-hidden="true" />
    </div>
  );
}
