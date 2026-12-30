"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";

const REDUCE_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export type NotFoundDirection = 1 | -1;

// --- NOT-FOUND CLOCK ---

export function useNotFoundClock({
  total,
  interval,
  start,
  paused = false,
}: {
  total: number;
  interval: number;
  start: number | "random";
  paused?: boolean;
}) {
  const safeTotal = Math.max(1, Math.trunc(total));
  const [state, setState] = useState<{
    index: number;
    direction: NotFoundDirection;
    bump: number;
  }>(() => ({
    index:
      typeof start === "number"
        ? ((Math.trunc(start) % safeTotal) + safeTotal) % safeTotal
        : 0,
    direction: 1,
    bump: 0,
  }));
  const [running, setRunning] = useState(false);

  // Land on a random plate before first paint when start="random".
  useLayoutEffect(() => {
    if (start === "random") {
      setState({
        index: Math.floor(Math.random() * safeTotal),
        direction: 1,
        bump: 0,
      });
    }
  }, [start, safeTotal]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const motion = window.matchMedia(REDUCE_MOTION_QUERY);
    const sync = () =>
      setRunning(!motion.matches && !document.hidden && document.hasFocus());
    sync();

    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("blur", sync);
    window.addEventListener("focus", sync);
    return () => {
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("blur", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  useEffect(() => {
    if (!running || paused || safeTotal <= 1) return;
    const id = window.setTimeout(
      () =>
        setState((prev) => ({
          index: (prev.index + 1) % safeTotal,
          direction: 1,
          bump: prev.bump + 1,
        })),
      Math.max(250, interval)
    );
    return () => window.clearTimeout(id);
  }, [state.index, state.bump, interval, running, paused, safeTotal]);

  const step = useCallback(
    (delta: NotFoundDirection) => {
      if (safeTotal <= 1) return;
      setState((prev) => ({
        index: (((prev.index + delta) % safeTotal) + safeTotal) % safeTotal,
        direction: delta,
        bump: prev.bump + 1,
      }));
    },
    [safeTotal]
  );

  return { index: state.index, direction: state.direction, step };
}

// --- NOT-FOUND CLOCK (END) ---
