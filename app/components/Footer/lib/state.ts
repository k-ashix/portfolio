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

  // Single-active-slot spotlight: only 1 slot shows media at a time across every breakpoint.
  const [visibleSlotCount, setVisibleSlotCount] = useState(4);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const hoveredIndexRef = useRef<number | null>(null);
  const activeSlotRef = useRef<number | null>(null);
  const lastSlotRef = useRef<number | null>(null);
  const slotsRef = useRef(slots);
  const playTick = useAudioTick();

  useEffect(() => {
    hoveredIndexRef.current = hoveredIndex;
    activeSlotRef.current = activeSlot;
    slotsRef.current = slots;
  }, [hoveredIndex, activeSlot, slots]);

  // Track visible slot count: 1 on mobile (<768px), 4 on tablet & desktop (matches teabels.mp4)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mobileMq = window.matchMedia("(max-width: 767px)");
    const sync = () => {
      setVisibleSlotCount(mobileMq.matches ? 1 : 4);
    };
    sync();
    mobileMq.addEventListener("change", sync);
    return () => {
      mobileMq.removeEventListener("change", sync);
    };
  }, []);

  // Auto-rotate: 1 random slot + 1 random decoded image (never repeating last slot or last image).
  // Pre-decodes the incoming image before fading in so it never flashes or jumps mid-dissolve.
  // On mobile (1 slot), fades out to a 1s pure-black rest between images.
  useEffect(() => {
    if (projects.length === 0 || hoveredIndex !== null) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let timerId: number | null = null;
    let rafId: number | null = null;
    let cancelled = false;

    const preloadImage = (src?: string): Promise<void> => {
      if (!src || typeof window === "undefined") return Promise.resolve();
      const img = new Image();
      img.src = src;
      if (typeof img.decode === "function") {
        return img.decode().catch(() => {});
      }
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    };

    const showNextRandom = () => {
      if (cancelled) return;
      let nextSlot = 0;
      if (visibleSlotCount > 1) {
        const candidates: number[] = [];
        for (let i = 0; i < visibleSlotCount; i++) {
          if (i !== lastSlotRef.current) candidates.push(i);
        }
        nextSlot = candidates[Math.floor(Math.random() * candidates.length)];
      }

      const freshProject = pickRandomProject(
        lastProjectIdRef.current ?? undefined
      );

      const commitSlot = () => {
        if (cancelled) return;
        if (freshProject) {
          setSlotOverrides((prev) => ({
            ...prev,
            [nextSlot]: freshProject,
          }));
        }

        // Wait one frame after swapping src so opacity transitions smoothly from 0 -> 1
        rafId = window.requestAnimationFrame(() => {
          if (cancelled) return;
          lastSlotRef.current = nextSlot;
          activeSlotRef.current = nextSlot;
          setActiveSlot(nextSlot);

          if (visibleSlotCount === 1) {
            // Mobile (1 slot): 1000ms fade-in + 800ms hold (1800ms), 1000ms fade-out + 1000ms black rest (2000ms)
            timerId = window.setTimeout(() => {
              if (cancelled) return;
              activeSlotRef.current = null;
              setActiveSlot(null);
              timerId = window.setTimeout(showNextRandom, 2000);
            }, 1800);
          } else {
            // Tablet & Desktop (4 cols): simultaneous 1000ms dissolve every 1800ms (~800ms hold)
            timerId = window.setTimeout(showNextRandom, 1800);
          }
        });
      };

      void preloadImage(freshProject?.image).then(commitSlot);
    };

    // Show first slot as soon as its image is decoded (no blank flash on mount)
    timerId = window.setTimeout(showNextRandom, 0);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [projects.length, hoveredIndex, visibleSlotCount, pickRandomProject]);

  // Preload a small random batch of slides up front instead of all 60
  useEffect(() => {
    if (typeof window === "undefined" || projects.length === 0) return;
    const count = Math.min(6, projects.length);
    for (let i = 0; i < count; i++) {
      const p = projects[i];
      if (p?.image) {
        const img = new Image();
        img.src = p.image;
      }
    }
  }, [projects]);

  const onSlotEnter = useCallback(
    (index: number) => {
      if (hoveredIndexRef.current === index) return;

      if (
        enableAudio &&
        activeSlotRef.current !== index &&
        projects.length > 0
      ) {
        playTick();
      }

      const currentActive =
        activeSlotRef.current !== null
          ? slotsRef.current[activeSlotRef.current]
          : undefined;
      const freshProject = pickRandomProject(currentActive?.id);

      if (freshProject) {
        setSlotOverrides((prev) => ({
          ...prev,
          [index]: freshProject,
        }));
      }

      hoveredIndexRef.current = index;
      lastSlotRef.current = index;
      activeSlotRef.current = index;
      setHoveredIndex(index);
      setActiveSlot(index);
    },
    [projects.length, enableAudio, playTick, pickRandomProject]
  );

  const onSlotsLeave = useCallback(() => {
    hoveredIndexRef.current = null;
    activeSlotRef.current = null;
    setHoveredIndex(null);
    setActiveSlot(null);
  }, []);

  return {
    slots,
    visibleIndex: hoveredIndex ?? activeSlot,
    hoveredIndex,
    isPointer: hoveredIndex !== null,
    onSlotEnter,
    onSlotsLeave,
  };
}
