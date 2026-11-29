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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ReturnType<typeof createMeshEngine> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setIsReducedMotion(motionQuery.matches);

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

    return () => {
      motionQuery.removeEventListener("change", onMotionChange);
      themeObserver.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, [initialSignal]);

  useEffect(() => {
    engineRef.current?.setSignal(activeSignal);
  }, [activeSignal]);

  useEffect(() => {
    if (cycleIntervalMs <= 0 || isReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveSignal(getNextSignal);
    }, cycleIntervalMs);

    return () => window.clearInterval(timer);
  }, [cycleIntervalMs, isReducedMotion]);

  return (
    <div
      className={className ? `mesh-stage ${className}` : "mesh-stage"}
      onClick={() => setActiveSignal(getNextSignal)}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="mesh-canvas" />
    </div>
  );
}
