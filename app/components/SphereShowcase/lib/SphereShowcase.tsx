"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

import { HoverField } from "@/app/components/ui/HoverField";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import { createSphereEngine } from "./sphere-engine";
import { SphareShowcaseCard, SphareShowcaseStage } from "./SphareShowcaseCard";
import {
  INTRO_BLUR_START,
  easeOutQuad,
  mapScrollToEngineProgress,
  mergeSphereConfig,
  rangeProgress,
} from "./sphere-math";
import type {
  SphereEngineHandle,
  SpherePanelClickPayload,
  SphereShowcaseProps,
} from "./types";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const NAVBAR_SUPPRESS_ATTR = "data-navbar-suppress";

// Cutscene trigger tuning (keep CUTSCENE_FORWARD_TRIGGER <= INTRO_SCROLL_END in sphere-math.ts):
// - CUTSCENE_FORWARD_TRIGGER (0.345) triggers right when the top vents + crown + both lenses are framed.
// - CUTSCENE_REVERSE_TRIGGER (0.585) triggers as you scroll back up from CUTSCENE_FORWARD_TARGET (0.61) and lands at CUTSCENE_REVERSE_TARGET (0.30).
const CUTSCENE_FORWARD_TRIGGER = 0.345;
const CUTSCENE_FORWARD_TARGET = 0.61;
const CUTSCENE_REVERSE_TRIGGER = 0.585;
const CUTSCENE_REVERSE_TARGET = 0.3;
const INTRO_EXIT_START = 0.31;
const INTRO_EXIT_END = 0.345;
const SPHERE_FIELD_FADE_IN_START = 0.58;
const SPHERE_FIELD_FADE_IN_END = 0.61;
const SPHERE_FIELD_FADE_OUT_START = 0.615;
const SPHERE_FIELD_FADE_OUT_END = 0.675;
const REVEAL_FIELD_FADE_IN_START = 0.69;
const REVEAL_FIELD_FADE_IN_END = 0.86;
const SPHERE_HOVER_FIELD_OPTIONS = {
  lineColor: "rgba(246, 245, 240, 0.07)",
  markColor: "rgba(246, 245, 240, 0.16)",
} as const;
const WORD_SETTLE_BLUR_THRESHOLD = 0.8;
const WORD_SETTLE_DELAY_MS = 220;
const WORD_SETTLE_DURATION_S = 0.8;

const FOCUS_WORD_WINDOWS: readonly {
  enterStart: number;
  enterEnd: number;
  holdEnd: number;
  exitEnd: number;
}[] = [
    { enterStart: 0, enterEnd: 0, holdEnd: INTRO_BLUR_START, exitEnd: 0.125 },
    { enterStart: 0.085, enterEnd: 0.145, holdEnd: 0.195, exitEnd: 0.255 },
    { enterStart: 0.215, enterEnd: 0.275, holdEnd: 1, exitEnd: 1 },
  ];

function smoothstep01(t: number): number {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return x * x * (3 - 2 * x);
}

function findBlurredWordSettleTarget(
  scrollP: number,
  wordCount: number
): number | null {
  const total = Math.max(1, wordCount);
  if (total <= 1) return null;

  for (let i = 0; i < total - 1; i++) {
    const win = FOCUS_WORD_WINDOWS[i];
    const nextWin = FOCUS_WORD_WINDOWS[i + 1];
    if (!win || !nextWin) continue;

    const exitProgress = smoothstep01(
      rangeProgress(scrollP, win.holdEnd, win.exitEnd)
    );
    if (
      exitProgress > WORD_SETTLE_BLUR_THRESHOLD &&
      scrollP < nextWin.enterEnd - 0.002
    ) {
      return nextWin.enterEnd;
    }
  }
  return null;
}

const INTRO_WORD_FLIPS: Record<string, { index: number; axis: "x" | "y" }> = {
  "Innovations.": { index: 1, axis: "x" },
  "Thinking.": { index: 4, axis: "x" },
  "Creations.": { index: 5, axis: "y" },
};

function renderIntroWord(word: string): React.ReactNode {
  const spec = INTRO_WORD_FLIPS[word];
  if (!spec || spec.index < 0 || spec.index >= word.length) {
    return word;
  }

  const before = word.slice(0, spec.index);
  const glyph = word[spec.index];
  const after = word.slice(spec.index + 1);

  return (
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
  );
}

function isInternalRoute(href: string, target?: "_self" | "_blank"): boolean {
  return href.startsWith("/") && target !== "_blank";
}

const ITALIC_REVEAL_WORDS = new Set(["element", "ownership"]);

function renderRevealToken(word: string, accentPunctuation: boolean) {
  const match = /^(.+?)([.,])$/.exec(word);
  const core = match ? match[1] : word;
  const punct = match ? match[2] : "";
  const isItalic = ITALIC_REVEAL_WORDS.has(core.toLowerCase());

  return (
    <>
      {isItalic ? <em className="ss-reveal-word-italic">{core}</em> : core}
      {punct ? (
        accentPunctuation ? (
          <span className="ss-reveal-punct">{punct}</span>
        ) : (
          punct
        )
      ) : null}
    </>
  );
}

// --- SPHERE SHOWCASE COMPONENT ---
export function SphereShowcase({
  config,
  slides,
  headsetModelUrl,
  hdrUrl,
  fonts,
  canvasMode = "sticky",
  smoothScroll = false,
  progress: controlledProgress,
  onProgress,
  onReady,
  onWebGLError,
  fallback,
  className = "",
}: SphereShowcaseProps) {
  const mergedConfig = useMemo(
    () => mergeSphereConfig({ config, slides, headsetModelUrl, hdrUrl }),
    [config, slides, headsetModelUrl, hdrUrl]
  );

  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkBackdropRef = useRef<HTMLDivElement>(null);
  const sphereFieldRef = useRef<HTMLDivElement>(null);
  const revealFieldRef = useRef<HTMLDivElement>(null);
  const introStageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const introWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const revealWrapRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const ctaWrapRef = useRef<HTMLDivElement>(null);

  const engineRef = useRef<SphereEngineHandle | null>(null);
  const configRef = useRef(mergedConfig);
  const lastSlidesSigRef = useRef("");
  const onProgressRef = useRef(onProgress);
  const onReadyRef = useRef(onReady);
  const onWebGLErrorRef = useRef(onWebGLError);
  const controlledProgressRef = useRef(controlledProgress);
  const mutedInkRef = useRef(mergedConfig.palette.mutedInk);
  const reducedMotionRef = useRef(false);
  const introWordCountRef = useRef(mergedConfig.copy.introWords.length);
  const lastTitleHiddenRef = useRef(false);
  const lastRevealVisibleRef = useRef(false);
  const lastDarkAlphaRef = useRef(-1);
  const lastSphereFieldAlphaRef = useRef(-1);
  const lastRevealFieldAlphaRef = useRef(-1);

  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activePanel, setActivePanel] = useState<SpherePanelClickPayload | null>(null);
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [isSpherePaused, setIsSpherePaused] = useState(false);
  const isModalActive = isCardOpen || isSpherePaused;
  const isModalActiveRef = useRef(false);
  const { stop: stopSmoothScroll, start: startSmoothScroll } = useSmoothScroll();

  useEffect(() => {
    isModalActiveRef.current = isModalActive;
    if (isModalActive && trackRef.current) {
      trackRef.current.style.cursor = "";
    }
  }, [isModalActive]);

  // Block all behind controls and background page/sphere scrolling while a card is open or closing.
  useEffect(() => {
    if (!isModalActive) return;

    stopSmoothScroll();

    let lastTouchY = 0;
    const isInsideStoryScroll = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest('[data-testid="sphare-showcase-details"]')
        : null;

    const handleWheelLock = (event: WheelEvent) => {
      const detailsEl = isInsideStoryScroll(event.target);
      if (!detailsEl) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const { scrollTop, scrollHeight, clientHeight } = detailsEl;
      const canScroll = scrollHeight > clientHeight + 1;
      const atTop = scrollTop <= 0 && event.deltaY < 0;
      const atBottom =
        scrollTop + clientHeight >= scrollHeight - 1 && event.deltaY > 0;
      if (!canScroll || atTop || atBottom) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const handleTouchStartLock = (event: TouchEvent) => {
      lastTouchY = event.touches[0]?.clientY ?? 0;
    };

    const handleTouchMoveLock = (event: TouchEvent) => {
      const detailsEl = isInsideStoryScroll(event.target);
      if (!detailsEl) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const currentY = event.touches[0]?.clientY ?? lastTouchY;
      const deltaY = lastTouchY - currentY;
      lastTouchY = currentY;
      const { scrollTop, scrollHeight, clientHeight } = detailsEl;
      const canScroll = scrollHeight > clientHeight + 1;
      const atTop = scrollTop <= 0 && deltaY < 0;
      const atBottom =
        scrollTop + clientHeight >= scrollHeight - 1 && deltaY > 0;
      if (!canScroll || atTop || atBottom) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const handleKeyLock = (event: KeyboardEvent) => {
      const scrollKeys = [
        " ",
        "Spacebar",
        "PageUp",
        "PageDown",
        "Home",
        "End",
        "ArrowUp",
        "ArrowDown",
      ];
      if (!scrollKeys.includes(event.key)) return;
      const detailsEl = isInsideStoryScroll(document.activeElement);
      if (!detailsEl) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const { scrollTop, scrollHeight, clientHeight } = detailsEl;
      const canScroll = scrollHeight > clientHeight + 1;
      const movingUp = event.key === "ArrowUp" || event.key === "PageUp" || event.key === "Home";
      const movingDown = event.key === "ArrowDown" || event.key === "PageDown" || event.key === "End" || event.key === " " || event.key === "Spacebar";
      const atTop = scrollTop <= 0 && movingUp;
      const atBottom = scrollTop + clientHeight >= scrollHeight - 1 && movingDown;
      if (!canScroll || atTop || atBottom) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("wheel", handleWheelLock, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchstart", handleTouchStartLock, {
      passive: true,
      capture: true,
    });
    window.addEventListener("touchmove", handleTouchMoveLock, {
      passive: false,
      capture: true,
    });
    window.addEventListener("keydown", handleKeyLock, { capture: true });

    return () => {
      window.removeEventListener("wheel", handleWheelLock, { capture: true });
      window.removeEventListener("touchstart", handleTouchStartLock, {
        capture: true,
      });
      window.removeEventListener("touchmove", handleTouchMoveLock, {
        capture: true,
      });
      window.removeEventListener("keydown", handleKeyLock, { capture: true });
      startSmoothScroll();
    };
  }, [isModalActive, stopSmoothScroll, startSmoothScroll]);

  const handleCloseCard = useCallback(() => {
    setIsCardOpen(false);
  }, []);

  const handleSpherePauseChange = useCallback((paused: boolean) => {
    setIsSpherePaused(paused);
    engineRef.current?.setPaused(paused);
    if (!paused) {
      setActivePanel(null);
    }
  }, []);

  const introWords = mergedConfig.copy.introWords;
  const revealLines = useMemo(
    () =>
      mergedConfig.copy.revealStatement
        .split(/\r?\n/)
        .map((line) => line.split(/\s+/).filter(Boolean))
        .filter((line) => line.length > 0),
    [mergedConfig.copy.revealStatement]
  );
  const words = useMemo(() => revealLines.flat(), [revealLines]);

  const slidesSignature = useMemo(
    () => mergedConfig.slides.map((item) => `${item.id}:${item.src}`).join("|"),
    [mergedConfig.slides]
  );

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    onWebGLErrorRef.current = onWebGLError;
  }, [onWebGLError]);

  useEffect(() => {
    controlledProgressRef.current = controlledProgress;
  }, [controlledProgress]);

  useEffect(() => {
    configRef.current = mergedConfig;
    mutedInkRef.current = mergedConfig.palette.mutedInk;
    introWordCountRef.current = mergedConfig.copy.introWords.length;
  }, [mergedConfig]);

  useEffect(() => {
    if (introWordRefs.current.length > introWords.length) {
      introWordRefs.current.length = introWords.length;
    }
  }, [introWords.length]);

  useEffect(() => {
    if (wordRefs.current.length > words.length) {
      wordRefs.current.length = words.length;
    }
  }, [words.length]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedMotionRef.current = mq.matches;
      setReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const settledWordStateRef = useRef<{
    anchorScrollP: number;
    targetP: number;
    currentP: number;
  } | null>(null);

  const applyIntroWords = useCallback((wordP: number) => {
    const reduced = reducedMotionRef.current;
    const total = Math.max(1, introWordCountRef.current);

    for (let i = 0; i < total; i++) {
      const span = introWordRefs.current[i];
      if (!span) continue;

      if (total === 1) {
        span.style.opacity = "1";
        span.style.transform = "translate3d(0, 0, 0) scale(1)";
        span.style.filter = "none";
        continue;
      }

      const win = FOCUS_WORD_WINDOWS[i] ?? {
        enterStart: (i / total) * INTRO_EXIT_START,
        enterEnd: (i / total) * INTRO_EXIT_START + 0.032,
        holdEnd: ((i + 1) / total) * INTRO_EXIT_START - 0.028,
        exitEnd: ((i + 1) / total) * INTRO_EXIT_START,
      };

      const enterProgress =
        i === 0
          ? 1
          : smoothstep01(rangeProgress(wordP, win.enterStart, win.enterEnd));
      const exitProgress =
        i === total - 1
          ? 0
          : smoothstep01(rangeProgress(wordP, win.holdEnd, win.exitEnd));
      const alpha = Math.min(enterProgress, 1 - exitProgress);

      if (reduced) {
        span.style.opacity = alpha.toFixed(3);
        span.style.transform = "translate3d(0, 0, 0) scale(1)";
        span.style.filter = "none";
      } else {
        const blurPx = (1 - alpha) * 8;
        const wordScale = 1 + (1 - enterProgress) * 0.02 - exitProgress * 0.03;
        span.style.opacity = alpha.toFixed(3);
        span.style.transform = `translate3d(0, 0, 0) scale(${wordScale.toFixed(4)})`;
        span.style.filter =
          blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : "none";
      }
    }
  }, []);

  // Imperative DOM choreography with phase gating to skip writes for hidden layers
  const applyDomChoreography = useCallback(
    (scrollP: number, engineP: number) => {
      onProgressRef.current?.(scrollP);
      const reduced = reducedMotionRef.current;

      const darkBackdrop = darkBackdropRef.current;
      if (darkBackdrop) {
        const darkAlpha = rangeProgress(engineP, 0.18, 0.25);
        if (Math.abs(darkAlpha - lastDarkAlphaRef.current) > 1e-4) {
          lastDarkAlphaRef.current = darkAlpha;
          darkBackdrop.style.opacity = darkAlpha.toFixed(3);
        }
      }

      const sphereField = sphereFieldRef.current;
      if (sphereField) {
        const fadeIn = rangeProgress(
          scrollP,
          SPHERE_FIELD_FADE_IN_START,
          SPHERE_FIELD_FADE_IN_END
        );
        const fadeOut =
          1 -
          rangeProgress(
            scrollP,
            SPHERE_FIELD_FADE_OUT_START,
            SPHERE_FIELD_FADE_OUT_END
          );
        const fieldAlpha = fadeIn * fadeOut;
        if (Math.abs(fieldAlpha - lastSphereFieldAlphaRef.current) > 1e-4) {
          lastSphereFieldAlphaRef.current = fieldAlpha;
          sphereField.style.opacity = fieldAlpha.toFixed(3);
          sphereField.style.visibility =
            fieldAlpha <= 0.01 ? "hidden" : "visible";
        }
      }

      const titleEl = titleRef.current;
      if (titleEl) {
        const exitT = rangeProgress(scrollP, INTRO_EXIT_START, INTRO_EXIT_END);
        const titleAlpha = 1 - exitT;
        const hidden = titleAlpha <= 0.01;
        if (!hidden || !lastTitleHiddenRef.current) {
          // Cinema depth recede (matching see text.mp4): stay anchored at center and
          // quietly soften into the dark depth as the heavy headset rises in front.
          const breathT = rangeProgress(scrollP, 0, INTRO_EXIT_START);
          const scale = reduced ? 1 : 1 - 0.015 * breathT - 0.045 * exitT;
          const exitBlurPx = reduced ? 0 : exitT * 6;
          titleEl.style.opacity = titleAlpha.toFixed(3);
          titleEl.style.visibility = hidden ? "hidden" : "visible";
          titleEl.style.pointerEvents = hidden ? "none" : "auto";
          titleEl.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
          titleEl.style.filter =
            exitBlurPx > 0.05 ? `blur(${exitBlurPx.toFixed(2)}px)` : "none";
          lastTitleHiddenRef.current = hidden;
        }

        if (!hidden) {
          let effectiveWordP = scrollP;
          const settled = settledWordStateRef.current;
          if (settled) {
            if (
              scrollP >= settled.targetP ||
              scrollP < settled.anchorScrollP - 0.005
            ) {
              settledWordStateRef.current = null;
            } else {
              effectiveWordP = Math.max(scrollP, settled.currentP);
            }
          }
          applyIntroWords(effectiveWordP);
        }
      }

      const revealWrap = revealWrapRef.current;
      const revealField = revealFieldRef.current;
      if (revealField) {
        const revealFieldAlpha = smoothstep01(
          rangeProgress(
            engineP,
            REVEAL_FIELD_FADE_IN_START,
            REVEAL_FIELD_FADE_IN_END
          )
        );
        if (Math.abs(revealFieldAlpha - lastRevealFieldAlphaRef.current) > 1e-4) {
          lastRevealFieldAlphaRef.current = revealFieldAlpha;
          revealField.style.opacity = revealFieldAlpha.toFixed(3);
          revealField.style.visibility =
            revealFieldAlpha <= 0.01 ? "hidden" : "visible";
        }
      }
      const revealVisible = engineP >= 0.69;
      const prevRevealVisible = lastRevealVisibleRef.current;
      if (revealWrap && revealVisible !== prevRevealVisible) {
        revealWrap.style.opacity = revealVisible ? "1" : "0";
        revealWrap.style.visibility = revealVisible ? "visible" : "hidden";
        revealWrap.classList.toggle("is-active", revealVisible);
      }

      if (revealVisible || prevRevealVisible) {
        const wordTotal = Math.max(1, wordRefs.current.length);
        for (let i = 0; i < wordRefs.current.length; i++) {
          const span = wordRefs.current[i];
          if (!span) continue;
          const wordStart = 0.7 + (i / wordTotal) * 0.15;
          const wordAlpha = rangeProgress(
            engineP,
            wordStart,
            wordStart + 0.085
          );
          const wordY = reduced ? 0 : (1 - easeOutQuad(wordAlpha)) * 18;
          const settled = engineP >= wordStart + 0.085;
          const keepHighlighted = span.dataset.keepHighlighted === "true";
          span.style.opacity = wordAlpha.toFixed(3);
          span.style.transform = `translate3d(0, ${wordY.toFixed(2)}px, 0)`;
          span.style.color =
            settled && !keepHighlighted ? mutedInkRef.current : "#ffffff";
        }

        const ctaWrap = ctaWrapRef.current;
        if (ctaWrap) {
          const ctaAlpha = rangeProgress(engineP, 0.78, 0.9);
          const ctaY = reduced ? 0 : 14 * (1 - ctaAlpha);
          ctaWrap.style.opacity = ctaAlpha.toFixed(3);
          ctaWrap.style.pointerEvents = ctaAlpha > 0.25 ? "auto" : "none";
          ctaWrap.style.transform = `translate3d(0, ${ctaY.toFixed(2)}px, 0)`;
        }
      }

      lastRevealVisibleRef.current = revealVisible;
    },
    [applyIntroWords]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const track = trackRef.current;
    if (!canvas || !track) return;

    const initialConfig = {
      ...configRef.current,
      headsetModelUrl: mergedConfig.headsetModelUrl,
      hdrUrl: mergedConfig.hdrUrl,
      dracoDecoderPath: mergedConfig.dracoDecoderPath,
    };
    const engine = createSphereEngine(canvas, initialConfig, {
      visibilityTarget: track,
      onReady: () => onReadyRef.current?.(),
      onWebGLError: (reason) => {
        setWebglUnsupported(true);
        onWebGLErrorRef.current?.(reason);
      },
      onPanelClick: (payload) => {
        setActivePanel(payload);
        setIsCardOpen(true);
      },
      onPanelHoverChange: (hovering) => {
        if (trackRef.current) {
          trackRef.current.style.cursor =
            hovering && !isModalActiveRef.current ? "pointer" : "";
        }
      },
    });
    engineRef.current = engine;

    let lenisInstance: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;

    if (smoothScroll && !reducedMotionRef.current) {
      const instance = new Lenis({
        autoRaf: false,
        lerp: 0.1,
        smoothWheel: true,
      });
      instance.on("scroll", ScrollTrigger.update);
      tickerCallback = (time: number) => {
        instance.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback, false, true);
      gsap.ticker.lagSmoothing(0);
      lenisInstance = instance;
    }

    let cutsceneTween: gsap.core.Tween | null = null;
    let cutsceneActive = false;
    let cutsceneStartedAt = 0;
    let cutsceneCooldownUntil = 0;
    let cutsceneDirection: 1 | -1 = 1;
    let lastProgress = 0;
    let lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;
    let lastScrollTime =
      typeof performance !== "undefined" ? performance.now() : 0;
    let scrollVelocityPxPerSec = 0;
    let wordSettleTimer: ReturnType<typeof setTimeout> | null = null;
    let wordSettleTween: gsap.core.Tween | null = null;

    function cancelWordSettle() {
      if (wordSettleTimer !== null) {
        clearTimeout(wordSettleTimer);
        wordSettleTimer = null;
      }
      if (wordSettleTween) {
        wordSettleTween.kill();
        wordSettleTween = null;
      }
    }

    function launchWordSettle(fromP: number, targetP: number) {
      if (
        reducedMotionRef.current ||
        typeof controlledProgressRef.current === "number"
      ) {
        return;
      }
      cancelWordSettle();

      const startP = Math.max(
        fromP,
        settledWordStateRef.current?.currentP ?? fromP
      );
      if (startP >= targetP - 0.001) return;

      const proxy = { p: startP };
      settledWordStateRef.current = {
        anchorScrollP: fromP,
        targetP,
        currentP: startP,
      };

      wordSettleTween = gsap.to(proxy, {
        p: targetP,
        duration: WORD_SETTLE_DURATION_S,
        ease: "sine.inOut",
        onUpdate: () => {
          if (settledWordStateRef.current) {
            settledWordStateRef.current.currentP = proxy.p;
          }
          if (!lastTitleHiddenRef.current) {
            applyIntroWords(proxy.p);
          }
        },
        onComplete: () => {
          wordSettleTween = null;
          if (settledWordStateRef.current) {
            settledWordStateRef.current.currentP = targetP;
          }
          if (!lastTitleHiddenRef.current) {
            applyIntroWords(targetP);
          }
        },
      });
    }

    function cancelCutscene() {
      cancelWordSettle();
      if (cutsceneTween) {
        cutsceneTween.kill();
        cutsceneTween = null;
      }
      cutsceneActive = false;
      cutsceneCooldownUntil = performance.now() + 220;
      engine.setInteractive(true);
    }

    function launchCutscene(targetP: number, dir: 1 | -1) {
      if (
        !track ||
        reducedMotionRef.current ||
        typeof controlledProgressRef.current === "number"
      ) {
        return;
      }
      cancelCutscene();
      settledWordStateRef.current = null;

      const activeLenisAtStart =
        lenisInstance ?? Lenis.get(document.documentElement);
      const rect = track.getBoundingClientRect();
      const trackTop =
        (activeLenisAtStart ? activeLenisAtStart.scroll : window.scrollY) +
        rect.top;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const startY = activeLenisAtStart
        ? activeLenisAtStart.scroll
        : window.scrollY;
      const targetY = trackTop + scrollable * targetP;
      const deltaY = targetY - startY;
      // Cutscene duration tuning: 1.28s (~15% slower / ~0.85x speed vs 1.1s) for a calm, polished glide.
      const durationS = 1.28;

      // Symmetric calm-entry S-curve for both forward & reverse cutscenes:
      // 1) Calm entry tangent [0.25..0.65] * |deltaY| preserves gentle scroll momentum without stalling or rushing.
      // 2) Blending 35% Hermite + 65% easeInOutCubic peaks speed at the visor/sphere handoff (~t=0.5), then eases calmly to 0.
      const rawM0 = scrollVelocityPxPerSec * durationS;
      const sameDirMag = deltaY >= 0 ? rawM0 : -rawM0;
      const clampedMag = Math.max(
        Math.abs(deltaY) * 0.25,
        Math.min(Math.abs(deltaY) * 0.65, Math.max(0, sameDirMag))
      );
      const m0Norm = deltaY === 0 ? 0 : clampedMag / Math.abs(deltaY);
      const proxy = { t: 0 };

      cutsceneActive = true;
      cutsceneStartedAt = performance.now();
      cutsceneDirection = dir;
      engine.setInteractive(false);

      cutsceneTween = gsap.to(proxy, {
        t: 1,
        duration: durationS,
        ease: "none",
        onUpdate: () => {
          const t = proxy.t;
          const t2 = t * t;
          const t3 = t2 * t;
          const hermiteNorm = (t3 - 2 * t2 + t) * m0Norm + (-2 * t3 + 3 * t2);
          const cubicNorm = t < 0.5 ? 4 * t3 : 1 - Math.pow(-2 * t + 2, 3) / 2;
          const s = 0.35 * hermiteNorm + 0.65 * cubicNorm;
          const y = startY + deltaY * s;

          const activeLenis =
            lenisInstance ?? Lenis.get(document.documentElement);
          if (activeLenis) {
            activeLenis.scrollTo(y, { immediate: true });
          } else {
            window.scrollTo(0, y);
          }
          const cutsceneP = Math.max(
            0,
            Math.min(1, (y - trackTop) / scrollable)
          );
          const mappedP = mapScrollToEngineProgress(cutsceneP);
          engine.setProgress(mappedP, Boolean(activeLenis));
          applyDomChoreography(cutsceneP, mappedP);
        },
        onComplete: () => {
          cutsceneTween = null;
          cutsceneActive = false;
          ScrollTrigger.update();
          lastProgress = targetP;
          lastScrollY = targetY;
          lastScrollTime = performance.now();
          scrollVelocityPxPerSec = 0;
          const activeLenis =
            lenisInstance ?? Lenis.get(document.documentElement);
          const mappedTarget = mapScrollToEngineProgress(targetP);
          engine.setProgress(mappedTarget, Boolean(activeLenis));
          applyDomChoreography(targetP, mappedTarget);
          cutsceneCooldownUntil = performance.now() + 260;
          engine.setInteractive(true);
        },
      });
    }

    function handleWheelOverride(e: WheelEvent) {
      if (isModalActiveRef.current) return;
      cancelWordSettle();
      if (!cutsceneActive) return;
      const elapsed = performance.now() - cutsceneStartedAt;
      if (elapsed < 320) return;

      const oppositeDir =
        (cutsceneDirection === 1 && e.deltaY < -35) ||
        (cutsceneDirection === -1 && e.deltaY > 35);
      const strongForce = Math.abs(e.deltaY) >= 95;

      if (oppositeDir || strongForce) {
        cancelCutscene();
      }
    }

    let touchStartY = 0;
    function handleTouchStart(e: TouchEvent) {
      if (isModalActiveRef.current) return;
      cancelWordSettle();
      touchStartY = e.touches[0]?.clientY ?? 0;
    }
    function handleTouchMove(e: TouchEvent) {
      if (isModalActiveRef.current) return;
      if (!cutsceneActive) return;
      if (performance.now() - cutsceneStartedAt < 280) return;
      const delta = touchStartY - (e.touches[0]?.clientY ?? touchStartY);
      if (Math.abs(delta) >= 48) {
        cancelCutscene();
      }
    }

    window.addEventListener("wheel", handleWheelOverride, { passive: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    const applyArrivalOffset = (arrivalP: number) => {
      const stage = introStageRef.current;
      if (!stage) return;
      const offsetVh = reducedMotionRef.current ? 0 : -16 * (1 - arrivalP);
      stage.style.transform =
        Math.abs(offsetVh) < 0.05
          ? "translate3d(0, 0, 0)"
          : `translate3d(0, ${offsetVh.toFixed(2)}vh, 0)`;
    };

    const arrivalSt = ScrollTrigger.create({
      trigger: track,
      start: "top bottom",
      end: "top top",
      scrub: true,
      onUpdate: (self) => {
        applyArrivalOffset(self.progress);
      },
    });
    applyArrivalOffset(arrivalSt.progress);

    const setSphereNavbarSuppressed = (active: boolean) => {
      const rootEl = document.documentElement;
      const current = new Set(
        (rootEl.getAttribute(NAVBAR_SUPPRESS_ATTR) ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s && s !== "true")
      );
      if (active) {
        current.add("sphere");
      } else {
        current.delete("sphere");
      }
      if (current.size > 0) {
        rootEl.setAttribute(
          NAVBAR_SUPPRESS_ATTR,
          Array.from(current).join(",")
        );
      } else {
        rootEl.removeAttribute(NAVBAR_SUPPRESS_ATTR);
      }
    };

    // Start at top 25% (overlapping SheetStack's bottom 20% exit) and restore at bottom 85%
    // so Navbar reappears cleanly as soon as Footer enters the bottom of the viewport.
    const navSuppressSt = ScrollTrigger.create({
      trigger: track,
      start: "top 25%",
      end: "bottom 85%",
      onEnter: () => setSphereNavbarSuppressed(true),
      onLeave: () => setSphereNavbarSuppressed(false),
      onEnterBack: () => setSphereNavbarSuppressed(true),
      onLeaveBack: () => setSphereNavbarSuppressed(false),
    });
    setSphereNavbarSuppressed(navSuppressSt.isActive);

    const st = ScrollTrigger.create({
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        if (
          typeof controlledProgressRef.current === "number" ||
          cutsceneActive ||
          isModalActiveRef.current
        )
          return;
        cancelWordSettle();
        const activeLenis =
          lenisInstance ?? Lenis.get(document.documentElement);
        const now = performance.now();
        const currentY = activeLenis ? activeLenis.scroll : window.scrollY;
        const dtSec = (now - lastScrollTime) / 1000;
        if (dtSec > 0.001 && dtSec < 0.2) {
          const instVel = (currentY - lastScrollY) / dtSec;
          scrollVelocityPxPerSec =
            scrollVelocityPxPerSec * 0.55 + instVel * 0.45;
        } else if (dtSec >= 0.2) {
          scrollVelocityPxPerSec = 0;
        }
        lastScrollY = currentY;
        lastScrollTime = now;

        // Read continuous float animatedScroll from Lenis (avoids Chromium 1px window.scrollY staircase)
        let p = self.progress;
        if (activeLenis) {
          const scrollable = Math.max(1, self.end - self.start);
          p = Math.max(
            0,
            Math.min(1, (activeLenis.scroll - self.start) / scrollable)
          );
        }
        const movingForward = p > lastProgress;
        const mappedP = mapScrollToEngineProgress(p);
        // When Lenis owns smoothing, update & render synchronously in the same gsap.ticker frame
        engine.setProgress(mappedP, Boolean(activeLenis));
        applyDomChoreography(p, mappedP);

        if (
          !reducedMotionRef.current &&
          performance.now() >= cutsceneCooldownUntil
        ) {
          const movingForwardIntoBridge =
            movingForward &&
            p >= CUTSCENE_FORWARD_TRIGGER &&
            p < CUTSCENE_REVERSE_TRIGGER &&
            lastProgress < CUTSCENE_REVERSE_TRIGGER;
          const movingBackwardIntoBridge =
            p < lastProgress &&
            p <= CUTSCENE_REVERSE_TRIGGER &&
            p > CUTSCENE_FORWARD_TRIGGER &&
            lastProgress > CUTSCENE_FORWARD_TRIGGER;

          if (movingForwardIntoBridge) {
            launchCutscene(CUTSCENE_FORWARD_TARGET, 1);
          } else if (movingBackwardIntoBridge) {
            launchCutscene(CUTSCENE_REVERSE_TARGET, -1);
          } else if (
            movingForward &&
            self.isActive &&
            p < CUTSCENE_FORWARD_TRIGGER
          ) {
            const settleTarget = findBlurredWordSettleTarget(
              p,
              introWordCountRef.current
            );
            if (settleTarget !== null) {
              wordSettleTimer = setTimeout(() => {
                wordSettleTimer = null;
                if (!cutsceneActive) {
                  launchWordSettle(p, settleTarget);
                }
              }, WORD_SETTLE_DELAY_MS);
            }
          }
        }
        lastProgress = p;
      },
    });

    const stProgress =
      typeof controlledProgressRef.current === "number"
        ? controlledProgressRef.current
        : st.progress;
    lastProgress = stProgress;
    const mappedInitial = mapScrollToEngineProgress(stProgress);
    engine.setProgress(mappedInitial);
    applyDomChoreography(stProgress, mappedInitial);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      applyArrivalOffset(arrivalSt.progress);
      const currentP =
        typeof controlledProgressRef.current === "number"
          ? controlledProgressRef.current
          : st.progress;
      applyDomChoreography(currentP, mapScrollToEngineProgress(currentP));
    };
    mq.addEventListener("change", syncMotion);

    return () => {
      mq.removeEventListener("change", syncMotion);
      cancelCutscene();
      window.removeEventListener("wheel", handleWheelOverride);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      arrivalSt.kill();
      navSuppressSt.kill();
      setSphereNavbarSuppressed(false);
      st.kill();
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
      }
      lenisInstance?.destroy();
      engine.destroy();
      engineRef.current = null;
    };
  }, [
    mergedConfig.headsetModelUrl,
    mergedConfig.hdrUrl,
    mergedConfig.dracoDecoderPath,
    smoothScroll,
    applyIntroWords,
    applyDomChoreography,
  ]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (lastSlidesSigRef.current === slidesSignature) return;
    lastSlidesSigRef.current = slidesSignature;
    engineRef.current?.updateSlides(mergedConfig.slides);
  }, [mergedConfig.slides, slidesSignature]);

  useEffect(() => {
    engineRef.current?.updateConfig({
      idleSpinSpeed: mergedConfig.idleSpinSpeed,
      rgbShiftSphereAmount: mergedConfig.rgbShiftSphereAmount,
    });
  }, [mergedConfig.idleSpinSpeed, mergedConfig.rgbShiftSphereAmount]);

  useEffect(() => {
    if (typeof controlledProgress !== "number") return;
    const mapped = mapScrollToEngineProgress(controlledProgress);
    engineRef.current?.setProgress(mapped);
    applyDomChoreography(controlledProgress, mapped);
  }, [controlledProgress, applyDomChoreography]);

  const preloadSrcs = useMemo(
    () => Array.from(new Set(mergedConfig.slides.map((s) => s.src))),
    [mergedConfig.slides]
  );
  const currentSlide = activePanel?.slide ?? mergedConfig.slides[0];

  const trackClasses = ["ss-immersion-track", fonts?.className ?? "", className]
    .filter(Boolean)
    .join(" ");

  const trackStyle = {
    height: mergedConfig.trackHeight,
    "--ss-ink-dark": mergedConfig.palette.inkDark,
    "--ss-accent-violet": mergedConfig.palette.accentViolet,
    "--ss-muted-ink": mergedConfig.palette.mutedInk,
    "--ss-dark-bg": mergedConfig.palette.darkTop,
    "--ss-light-top": mergedConfig.palette.lightTop,
    "--ss-light-bottom": mergedConfig.palette.lightBottom,
    ...(fonts?.display ? { "--ss-font-display": fonts.display } : {}),
    ...(fonts?.editorial ? { "--ss-font-editorial": fonts.editorial } : {}),
    ...(fonts?.body ? { "--ss-font-body": fonts.body } : {}),
  } as React.CSSProperties;

  const ctaContent = (
    <>
      <span className="ss-cta-btn ss-cta-btn--round" aria-hidden="true">
        <svg
          viewBox="0 0 12 12"
          width="12"
          height="12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path
            d="M4.5 2.5L8 6L4.5 9.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="ss-cta-btn ss-cta-btn--pill">
        {(() => {
          const match = /^(.*?)(\.+)$/.exec(mergedConfig.copy.ctaLabel);
          if (!match) return mergedConfig.copy.ctaLabel;
          return (
            <>
              {match[1]}
              <span className="ss-cta-dots">{match[2]}</span>
            </>
          );
        })()}
      </span>
    </>
  );

  return (
    <section
      ref={trackRef}
      role="region"
      aria-label="Presentation Sphere Showcase"
      className={trackClasses}
      style={trackStyle}
    >
      <div
        className={`ss-sticky-viewport ${canvasMode === "fixed" ? "ss-sticky-viewport--fixed" : ""
          } ${isModalActive ? "pointer-events-none" : ""}`}
      >
        {/* Layer 0: Theme backdrop (with Light-Shade paper texture) fading to black for sphere */}
        <div className="ss-backdrop-light" aria-hidden="true">
          <div className="paper-texture pointer-events-none absolute inset-0" />
        </div>
        <HoverField className="ss-hover-field-mask" />
        <div
          ref={darkBackdropRef}
          className="ss-backdrop-dark"
          aria-hidden="true"
        />
        <div
          ref={sphereFieldRef}
          className="ss-sphere-field-wrap"
          aria-hidden="true"
        >
          <HoverField
            className="ss-sphere-field-mask"
            options={SPHERE_HOVER_FIELD_OPTIONS}
          />
        </div>
        <div
          ref={revealFieldRef}
          className="ss-reveal-field-wrap"
          aria-hidden="true"
        >
          <HoverField
            className="ss-reveal-field-mask"
            options={SPHERE_HOVER_FIELD_OPTIONS}
          />
        </div>

        {/* Layer 1: Centered intro headline cycles calm 3-word reveal before headset dive */}
        <div ref={introStageRef} className="ss-intro-stage">
          <h2 ref={titleRef} className="ss-intro-title">
            <span className="ss-intro-secondary ss-intro-line">
              {mergedConfig.copy.introPrimary}
            </span>
            <span className="ss-intro-connector ss-intro-line">
              {mergedConfig.copy.introAccent}
            </span>
            <span className="ss-intro-word-slot" aria-live="polite">
              {introWords.map((word, index) => (
                <em
                  key={`${word}-${index}`}
                  ref={(el) => {
                    introWordRefs.current[index] = el;
                  }}
                  aria-label={INTRO_WORD_FLIPS[word] ? word : undefined}
                  className="ss-intro-primary-word ss-intro-line ss-intro-word-item"
                >
                  {renderIntroWord(word)}
                </em>
              ))}
            </span>
          </h2>
        </div>

        {/* Layer 2: Transparent WebGL canvas renders 3D headset and sphere above intro headline */}
        {!webglUnsupported ? (
          <canvas
            ref={canvasRef}
            className="ss-webgl-canvas"
            aria-hidden="true"
          />
        ) : (
          (fallback ?? <div className="ss-webgl-fallback" aria-hidden="true" />)
        )}

        {/* Layer 3: Outro reveal statement and CTA */}
        <div ref={revealWrapRef} className="ss-reveal-block">
          <p className="ss-reveal-statement">
            {(() => {
              const firstPeriodIndex = words.findIndex((w) => w.endsWith("."));
              let globalIndex = 0;
              return revealLines.map((lineWords, lineIdx) => (
                <span key={`line-${lineIdx}`} className="ss-reveal-line">
                  {lineWords.map((word, wordIdx) => {
                    const currentIndex = globalIndex++;
                    const accentPunctuation =
                      firstPeriodIndex !== -1 &&
                      currentIndex > firstPeriodIndex;
                    const keepHighlighted =
                      word.replace(/[.,]/g, "").toLowerCase() === "ownership";
                    return (
                      <React.Fragment key={`${word}-${currentIndex}`}>
                        <span
                          ref={(el) => {
                            wordRefs.current[currentIndex] = el;
                          }}
                          data-keep-highlighted={
                            keepHighlighted ? "true" : undefined
                          }
                          className="ss-reveal-word"
                        >
                          {renderRevealToken(word, accentPunctuation)}
                        </span>
                        {wordIdx < lineWords.length - 1 ||
                          lineIdx < revealLines.length - 1
                          ? " "
                          : ""}
                      </React.Fragment>
                    );
                  })}
                </span>
              ));
            })()}
          </p>

          <div ref={ctaWrapRef} className="ss-cta-wrap">
            {isInternalRoute(
              mergedConfig.copy.ctaHref,
              mergedConfig.copy.ctaTarget
            ) ? (
              <Link href={mergedConfig.copy.ctaHref} className="ss-cta-group">
                {ctaContent}
              </Link>
            ) : (
              <a
                href={mergedConfig.copy.ctaHref}
                target={mergedConfig.copy.ctaTarget}
                rel={
                  mergedConfig.copy.ctaTarget === "_blank"
                    ? "noopener noreferrer"
                    : undefined
                }
                className="ss-cta-group"
              >
                {ctaContent}
              </a>
            )}
          </div>
        </div>
      </div>

      <SphareShowcaseStage preload={preloadSrcs}>
        {currentSlide && (
          <SphareShowcaseCard
            src={currentSlide.src}
            alt={currentSlide.alt}
            eyebrow={currentSlide.eyebrow}
            title={currentSlide.title}
            subtitle={currentSlide.subtitle}
            description={currentSlide.description}
            open={isCardOpen}
            originRect={activePanel?.originRect ?? null}
            priority
            onClose={handleCloseCard}
            onSpherePauseChange={handleSpherePauseChange}
          >
            {currentSlide.storyParagraphs?.map((paragraph, idx) => (
              <p key={`story-p-${idx}`}>{paragraph}</p>
            ))}
          </SphareShowcaseCard>
        )}
      </SphareShowcaseStage>
    </section>
  );
}
// --- SPHERE SHOWCASE COMPONENT (END) ---
