"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import type { FooterProject } from "./types";

// TODO: Populate with real portfolio projects (each with image/video & redirect url).
// Supports any pool size (> 4 projects supported automatically on hover rotation).
export const DEFAULT_PROJECTS: FooterProject[] = [];

export function useAudioTick() {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTick = useCallback(() => {
    try {
      if (typeof window === "undefined") return;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(250, ctx.currentTime + 0.04);

      gain.gain.setValueAtTime(0.02, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch {
      // Audio autoplay policy grace
    }
  }, []);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  return playTick;
}

const SLOTS_COUNT = 4;

export function useSlotsRotation(
  projects: FooterProject[] = DEFAULT_PROJECTS,
  enableAudio = true
) {
  const lastProjectIdRef = useRef<string | null>(null);
  const recentProjectIdsRef = useRef<string[]>([]);

  const pickRandomProject = useCallback(
    (excludeId?: string): FooterProject | null => {
      if (projects.length === 0) return null;
      if (projects.length === 1) return projects[0];

      const targetExclude = excludeId ?? lastProjectIdRef.current ?? undefined;
      let candidates = targetExclude
        ? projects.filter((p) => p.id !== targetExclude)
        : projects;

      if (projects.length >= 4 && recentProjectIdsRef.current.length > 1) {
        const strictCandidates = candidates.filter(
          (p) => !recentProjectIdsRef.current.slice(-2).includes(p.id)
        );
        if (strictCandidates.length > 0) {
          candidates = strictCandidates;
        }
      }

      const pool = candidates.length > 0 ? candidates : projects;
      const picked = pool[Math.floor(Math.random() * pool.length)];

      lastProjectIdRef.current = picked.id;
      recentProjectIdsRef.current.push(picked.id);
      if (recentProjectIdsRef.current.length > 6) {
        recentProjectIdsRef.current.shift();
      }

      return picked;
    },
    [projects]
  );

  // Initialize 4 slots from provided projects, or empty skeleton slots when none exist yet
  const [slotOverrides, setSlotOverrides] = useState<
    Record<number, FooterProject>
  >({});

  const slots = useMemo(
    () =>
      Array.from({ length: SLOTS_COUNT }, (_, i) => {
        if (projects.length === 0) return null;
        const override = slotOverrides[i];
        if (override && projects.some((p) => p.id === override.id)) {
          return override;
        }
        return projects[i % projects.length];
      }),
    [projects, slotOverrides]
  );

  // Reveal strictly on mouse hover / keyboard focus (no idle auto-reveal)
  const [visibleIndex, setVisibleIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileIndex, setMobileIndex] = useState(0);
  const hoveredIndexRef = useRef<number | null>(null);
  const visibleIndexRef = useRef<number | null>(null);
  const slotsRef = useRef(slots);
  const playTick = useAudioTick();

  useEffect(() => {
    hoveredIndexRef.current = hoveredIndex;
    visibleIndexRef.current = visibleIndex;
    slotsRef.current = slots;
  }, [hoveredIndex, visibleIndex, slots]);

  useEffect(() => {
    if (typeof window === "undefined" || projects.length === 0) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mq.matches);
    if (mq.matches) sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [projects.length]);

  // On touch/smaller viewports (< 768px), auto-rotate the single visible slot every 2s
  useEffect(() => {
    if (!isMobile || projects.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setMobileIndex((prev) => (prev + 1) % projects.length);
    }, 2000);

    return () => window.clearInterval(intervalId);
  }, [isMobile, projects.length]);

  // Preload media whenever real projects are passed
  useEffect(() => {
    if (typeof window === "undefined" || projects.length === 0) return;
    projects.forEach((p) => {
      if (p.image) {
        const img = new Image();
        img.src = p.image;
      }
    });
  }, [projects]);

  const onSlotEnter = useCallback(
    (index: number) => {
      if (hoveredIndexRef.current === index) return;

      if (
        enableAudio &&
        visibleIndexRef.current !== index &&
        projects.length > 0
      ) {
        playTick();
      }

      const currentActive =
        visibleIndexRef.current !== null
          ? slotsRef.current[visibleIndexRef.current]
          : undefined;
      const freshProject = pickRandomProject(currentActive?.id);

      if (freshProject) {
        setSlotOverrides((prev) => ({
          ...prev,
          [index]: freshProject,
        }));
      }

      hoveredIndexRef.current = index;
      visibleIndexRef.current = index;
      setHoveredIndex(index);
      setVisibleIndex(index);
    },
    [projects.length, enableAudio, playTick, pickRandomProject]
  );

  const onSlotsLeave = useCallback(() => {
    hoveredIndexRef.current = null;
    visibleIndexRef.current = null;
    setHoveredIndex(null);
    setVisibleIndex(null);
  }, []);

  return {
    slots,
    visibleIndex,
    hoveredIndex,
    isPointer: hoveredIndex !== null,
    isMobile,
    mobileProject:
      projects.length > 0 ? projects[mobileIndex % projects.length] : null,
    onSlotEnter,
    onSlotsLeave,
  };
}
