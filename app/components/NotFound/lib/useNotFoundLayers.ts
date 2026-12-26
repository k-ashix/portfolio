"use client";

import { useEffect, useState } from "react";

// Pure single-plate fade-out -> quiet breath -> fade-in timings (zero clash).
export const NOT_FOUND_OUT_MS = 340;
export const NOT_FOUND_BREATH_MS = 60;
export const NOT_FOUND_IN_MS = 460;

export type NotFoundPhase = "idle" | "out" | "in";

type LayersState = {
  displayed: number;
  phase: NotFoundPhase;
  booted: boolean;
};

// --- SINGLE-PLATE FADE STATE ---

export function useNotFoundLayers(index: number) {
  const [state, setState] = useState<LayersState>(() => ({
    displayed: index,
    phase: "idle",
    booted: false,
  }));

  useEffect(() => {
    setState((prev) => (prev.booted ? prev : { ...prev, booted: true }));
  }, []);

  // Swap immediately before first paint (random start), otherwise fade out cleanly first.
  useEffect(() => {
    if (!state.booted) {
      if (state.displayed !== index) {
        setState((prev) => ({ ...prev, displayed: index, phase: "idle" }));
      }
      return;
    }

    if (state.displayed === index) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState((prev) => ({ ...prev, displayed: index, phase: "idle" }));
      return;
    }

    setState((prev) =>
      prev.phase === "out" ? prev : { ...prev, phase: "out" }
    );
    const swapId = window.setTimeout(() => {
      setState((prev) => ({ ...prev, displayed: index, phase: "in" }));
    }, NOT_FOUND_OUT_MS + NOT_FOUND_BREATH_MS);

    return () => window.clearTimeout(swapId);
  }, [index, state.booted, state.displayed]);

  useEffect(() => {
    if (state.phase !== "in") return;
    const settleId = window.setTimeout(() => {
      setState((prev) => ({ ...prev, phase: "idle" }));
    }, NOT_FOUND_IN_MS);
    return () => window.clearTimeout(settleId);
  }, [state.phase, state.displayed]);

  return { displayed: state.displayed, phase: state.phase };
}

// --- SINGLE-PLATE FADE STATE (END) ---
