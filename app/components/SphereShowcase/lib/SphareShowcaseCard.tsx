"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import Image, { type StaticImageData } from "next/image";
import type { DomRectLike, SphareRibbonConfig } from "./ribbon-math";
import {
  RibbonStageEngine,
  type SphareCustomScrollSource,
  type SphareLenisLike,
  type SphareScrollSource,
  acquireDefaultRibbonEngine,
} from "./ribbon-stage-engine";

export type {
  DomRectLike,
  SphareRibbonConfig,
  SphareScrollSource,
  SphareLenisLike,
  SphareCustomScrollSource,
};

function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const StageEngineContext = createContext<RibbonStageEngine | null>(null);

export interface SphareShowcaseStageProps {
  scrollSource?: SphareScrollSource | null;
  config?: SphareRibbonConfig;
  preload?: readonly (string | StaticImageData)[];
  className?: string;
  children: React.ReactNode;
}

/**
 * Shared WebGL2 stage provider for grouping `SphareShowcaseCard` items
 * with an existing Lenis instance or custom ribbon calibration.
 */
export function SphareShowcaseStage({
  scrollSource = null,
  config,
  preload,
  className,
  children,
}: SphareShowcaseStageProps) {
  const [engine] = useState(
    () => new RibbonStageEngine({ scrollSource, config })
  );

  useEffect(() => {
    engine.init();
    return () => {
      engine.dispose();
    };
  }, [engine]);

  useEffect(() => {
    engine.setScrollSource(scrollSource);
  }, [engine, scrollSource]);

  const preloadKey =
    preload
      ?.map((item) => (typeof item === "string" ? item : item.src))
      .join("|") ?? "";

  const stablePreloadSrcs = useMemo(
    () => (preloadKey ? preloadKey.split("|") : []),
    [preloadKey]
  );

  useEffect(() => {
    if (stablePreloadSrcs.length === 0) return;
    engine.preload(stablePreloadSrcs);
  }, [engine, stablePreloadSrcs]);

  const depth = config?.depth;
  const velocityBulge = config?.velocityBulge;
  const velocityTwist = config?.velocityTwist;
  const diagonalShear = config?.diagonalShear;
  const hoverDentDepth = config?.hoverDentDepth;
  const hoverDentRadius = config?.hoverDentRadius;
  const borderRadius = config?.borderRadius;
  const shading = config?.shading;
  const sheen = config?.sheen;
  const flyLift = config?.flyLift;
  const flyStretch = config?.flyStretch;
  const flyWaveDepth = config?.flyWaveDepth;
  const flyDurationMs = config?.flyDurationMs;
  const mobileBreakpoint = config?.mobileBreakpoint;

  useEffect(() => {
    engine.setConfig({
      depth,
      velocityBulge,
      velocityTwist,
      diagonalShear,
      hoverDentDepth,
      hoverDentRadius,
      borderRadius,
      shading,
      sheen,
      flyLift,
      flyStretch,
      flyWaveDepth,
      flyDurationMs,
      mobileBreakpoint,
    });
  }, [
    engine,
    depth,
    velocityBulge,
    velocityTwist,
    diagonalShear,
    hoverDentDepth,
    hoverDentRadius,
    borderRadius,
    shading,
    sheen,
    flyLift,
    flyStretch,
    flyWaveDepth,
    flyDurationMs,
    mobileBreakpoint,
  ]);

  return (
    <StageEngineContext.Provider value={engine}>
      <div className={className}>{children}</div>
    </StageEngineContext.Provider>
  );
}

export interface SphareShowcaseCardProps {
  src: string | StaticImageData;
  alt: string;
  borderRadius?: number;
  priority?: boolean;
  sizes?: string;
  className?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  children?: React.ReactNode;
  open?: boolean;
  originRect?: DomRectLike | null;
  onClose?: () => void;
  onSpherePauseChange?: (paused: boolean) => void;
}

type ModalPhase =
  "closed" | "opening" | "revealed" | "closing-text" | "closing-card";

// Guard: Locked mobile & tablet text-exit choreography. Do not alter without explicit user confirmation.
const TEXT_TUCK_MS = 680;

/**
 * Self-contained 3D ribbon-wave showcase card synced to a shared WebGL2 canvas
 * with automatic static DOM fallback on reduced-motion, load, or WebGL context loss.
 */
export function SphareShowcaseCard({
  src,
  alt,
  borderRadius = 16,
  priority = false,
  sizes = "(max-width: 1023px) 92vw, 900px",
  className,
  eyebrow,
  title,
  subtitle,
  description,
  children,
  open,
  originRect = null,
  onClose,
  onSpherePauseChange,
}: SphareShowcaseCardProps) {
  const isModalMode = open !== undefined;
  const isOpen = Boolean(open);
  const resolvedSrc = typeof src === "string" ? src : src.src;
  const cardId = useId();
  const contextEngine = useContext(StageEngineContext);

  const childBlocks = useMemo(
    () => React.Children.toArray(children),
    [children]
  );
  const hasDetails = Boolean(
    eyebrow || title || subtitle || description || childBlocks.length > 0
  );

  const [prevOpen, setPrevOpen] = useState(false);
  const [phase, setPhase] = useState<ModalPhase>(() =>
    isModalMode && isOpen ? "opening" : "closed"
  );
  const [backdropVisible, setBackdropVisible] = useState(false);
  const [cardSettled, setCardSettled] = useState(false);
  const [glActive, setGlActive] = useState(false);
  const [glFailed, setGlFailed] = useState(false);

  if (isModalMode && isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    setCardSettled(false);
    if (isOpen) {
      setPhase("opening");
      setGlFailed(false);
    } else if (phase === "revealed" && hasDetails) {
      setPhase("closing-text");
    } else if (phase !== "closed") {
      setPhase("closing-card");
    }
  }

  const isMounted = !isModalMode || phase !== "closed";
  const textVisible = phase === "revealed";
  const isClosing = phase === "closing-text" || phase === "closing-card";
  const backVisible = cardSettled && isOpen && !isClosing;

  const slotRef = useRef<HTMLDivElement | null>(null);
  const hitRef = useRef<HTMLDivElement | null>(null);
  const textScrollRef = useRef<HTMLDivElement | null>(null);
  const activeEngineRef = useRef<RibbonStageEngine | null>(null);
  const registeredRef = useRef(false);

  const originRectRef = useRef(originRect);
  const lastOriginRectRef = useRef<DomRectLike | null>(originRect);
  const onCloseRef = useRef(onClose);
  const onSpherePauseChangeRef = useRef(onSpherePauseChange);
  const resolvedSrcRef = useRef(resolvedSrc);
  const borderRadiusRef = useRef(borderRadius);
  const isOpenRef = useRef(isOpen);
  const hasDetailsRef = useRef(hasDetails);

  useEffect(() => {
    originRectRef.current = originRect;
    if (originRect) {
      lastOriginRectRef.current = originRect;
    }
    onCloseRef.current = onClose;
    onSpherePauseChangeRef.current = onSpherePauseChange;
    resolvedSrcRef.current = resolvedSrc;
    borderRadiusRef.current = borderRadius;
    isOpenRef.current = isOpen;
    hasDetailsRef.current = hasDetails;
  }, [
    originRect,
    onClose,
    onSpherePauseChange,
    resolvedSrc,
    borderRadius,
    isOpen,
    hasDetails,
  ]);

  const handleCloseClick = useCallback(() => {
    onCloseRef.current?.();
  }, []);

  const handleStopPropagation = useCallback((event: React.MouseEvent) => {
    event.stopPropagation();
  }, []);

  const handleDetailsClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget && isOpenRef.current) {
        onCloseRef.current?.();
      }
    },
    []
  );

  useEffect(() => {
    if (isModalMode && phase === "opening" && textScrollRef.current) {
      textScrollRef.current.scrollTop = 0;
    }
  }, [isModalMode, phase, resolvedSrc]);

  useEffect(() => {
    if (!isModalMode) return;
    if (isOpen) {
      onSpherePauseChangeRef.current?.(true);
    }
  }, [isModalMode, isOpen]);

  useEffect(() => {
    if (!isModalMode || !isMounted) return;
    const nextBackdrop =
      phase === "opening" || phase === "revealed" || phase === "closing-text";
    if (nextBackdrop === backdropVisible) return;
    const raf = window.requestAnimationFrame(() => {
      setBackdropVisible(nextBackdrop);
    });
    return () => {
      window.cancelAnimationFrame(raf);
    };
  }, [isModalMode, isMounted, phase, backdropVisible]);

  useEffect(() => {
    if (!isModalMode || !isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isModalMode, isOpen]);

  useEffect(() => {
    if (!isMounted) return;
    const slotEl = slotRef.current;
    const hitEl = hitRef.current;
    if (!slotEl || !hitEl) return;

    let releaseDefault: (() => void) | null = null;
    let engine = contextEngine;
    if (!engine) {
      const acquired = acquireDefaultRibbonEngine();
      engine = acquired.engine;
      releaseDefault = acquired.release;
    }

    activeEngineRef.current = engine;
    registeredRef.current = true;

    const unregister = engine.registerCard({
      id: cardId,
      slotEl,
      hitEl,
      src: resolvedSrcRef.current,
      borderRadius: borderRadiusRef.current,
      initialFlight: isModalMode
        ? {
            mode: isOpenRef.current ? "opening" : "closing",
            originRect: originRectRef.current ?? null,
            heroReveal: hasDetailsRef.current,
            onHeroSettleStart: () => {
              setPhase((curr) => (curr === "opening" ? "revealed" : curr));
            },
            onOpenComplete: () => {
              setCardSettled(true);
            },
          }
        : null,
      onGlStateChange: (active) => {
        setGlActive((prev) => (prev === active ? prev : active));
        if (!active && !engine.isWebGLAvailable()) {
          setGlFailed(true);
        }
      },
    });

    if (!engine.isWebGLAvailable()) {
      const raf = window.requestAnimationFrame(() => {
        setGlFailed(true);
        if (isModalMode && isOpenRef.current) {
          setPhase("revealed");
          setCardSettled(true);
        }
      });
      return () => {
        window.cancelAnimationFrame(raf);
        registeredRef.current = false;
        activeEngineRef.current = null;
        unregister();
        releaseDefault?.();
      };
    }

    return () => {
      registeredRef.current = false;
      activeEngineRef.current = null;
      unregister();
      releaseDefault?.();
    };
  }, [contextEngine, cardId, isMounted, isModalMode]);

  useEffect(() => {
    if (!isMounted || !registeredRef.current || !activeEngineRef.current)
      return;
    activeEngineRef.current.updateCard(cardId, {
      src: resolvedSrc,
      borderRadius,
    });
  }, [cardId, resolvedSrc, borderRadius, isMounted]);

  const mountedFlightInitializedRef = useRef(false);

  useEffect(() => {
    mountedFlightInitializedRef.current = false;
  }, [isMounted]);

  useEffect(() => {
    if (!isModalMode || !isMounted) return;
    const engine = activeEngineRef.current;

    if (phase === "opening") {
      if (!mountedFlightInitializedRef.current) {
        mountedFlightInitializedRef.current = true;
        if (registeredRef.current && engine?.isWebGLAvailable()) {
          return;
        }
      }
      if (registeredRef.current && engine?.isWebGLAvailable()) {
        engine.setCardFlight(cardId, {
          mode: "opening",
          originRect: originRect ?? null,
          heroReveal: hasDetails,
          onHeroSettleStart: () => {
            setPhase((curr) => (curr === "opening" ? "revealed" : curr));
          },
          onOpenComplete: () => {
            setCardSettled(true);
          },
        });
      } else {
        const fallbackReveal = window.setTimeout(() => {
          setPhase((curr) => (curr === "opening" ? "revealed" : curr));
          setCardSettled(true);
        }, 180);
        return () => window.clearTimeout(fallbackReveal);
      }
      return;
    }

    if (phase === "closing-text") {
      const tuckTimer = window.setTimeout(() => {
        setPhase((curr) => (curr === "closing-text" ? "closing-card" : curr));
      }, TEXT_TUCK_MS);
      return () => {
        window.clearTimeout(tuckTimer);
      };
    }

    if (phase === "closing-card") {
      const returnRect = originRect ?? lastOriginRectRef.current ?? null;
      if (registeredRef.current && engine?.isWebGLAvailable()) {
        engine.setCardFlight(cardId, {
          mode: "closing",
          originRect: returnRect,
          heroReveal: false,
          onCloseComplete: () => {
            lastOriginRectRef.current = null;
            setPhase("closed");
            onSpherePauseChangeRef.current?.(false);
          },
        });
        return;
      }

      const fallbackTimer = window.setTimeout(() => {
        lastOriginRectRef.current = null;
        setPhase("closed");
        onSpherePauseChangeRef.current?.(false);
      }, 280);
      return () => {
        window.clearTimeout(fallbackTimer);
      };
    }
  }, [isModalMode, isMounted, phase, cardId, originRect, hasDetails]);

  if (!isMounted) {
    return null;
  }

  if (isModalMode) {
    return (
      <>
        {/* Guard: Locked frosted backdrop glass (blur 20px, saturate 180%, contrast 1.06) and fade timing. Do not alter without explicit user confirmation. */}
        <div
          data-testid="sphare-showcase-backdrop"
          aria-hidden="true"
          onClick={isOpen ? handleCloseClick : undefined}
          className={cn(
            "fixed inset-0 z-10 bg-black/52 backdrop-blur-[20px] backdrop-saturate-180 backdrop-contrast-[1.06] will-change-[opacity] transition-opacity duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            backdropVisible && !isClosing
              ? "pointer-events-auto opacity-100"
              : phase === "closing-text"
                ? "pointer-events-none opacity-100"
                : "pointer-events-none opacity-0"
          )}
        />

        {hasDetails && (
          <div
            data-testid="sphare-showcase-text-layer"
            className="pointer-events-none fixed inset-0 z-[15] flex justify-center"
          >
            <div className="flex h-full w-full max-w-[min(92vw,1320px)] flex-col px-4 pt-3 pb-5 sm:px-8 sm:pt-5 lg:grid lg:max-w-[min(92vw,1480px)] lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:px-0 lg:py-10 xl:max-w-[min(90vw,1600px)] xl:gap-14">
              <div
                aria-hidden="true"
                className="mb-3 h-11 shrink-0 sm:mb-4 lg:hidden"
              />
              <div
                aria-hidden="true"
                className="mx-auto aspect-video w-full max-w-[680px] shrink-0 sm:max-w-[min(740px,calc(45svh*16/9))] lg:block lg:max-w-[680px]"
              />

              {/* Guard: Locked mobile & tablet reveal/exit timings, curves, and reverse stagger. Do not alter without explicit user confirmation. */}
              <div
                ref={textScrollRef}
                data-testid="sphare-showcase-details"
                data-revealed={textVisible ? "true" : "false"}
                onClick={handleDetailsClick}
                className={cn(
                  "relative -mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth pt-9 pb-12 [mask-image:linear-gradient(to_bottom,transparent_0px,black_44px,black_calc(100%-24px),transparent_100%)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                  "mx-auto w-full max-w-[680px] sm:max-w-[min(740px,calc(45svh*16/9))]",
                  "lg:mt-0 lg:max-h-[min(80vh,700px)] lg:max-w-none lg:flex-initial lg:pt-4 lg:pr-3 lg:pb-6 lg:[mask-image:linear-gradient(to_bottom,transparent_0px,black_18px,black_calc(100%-22px),transparent_100%)]",
                  "transition-[opacity,transform] duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none",
                  !textVisible && "will-change-[transform,opacity]",
                  textVisible
                    ? "pointer-events-auto translate-y-0 opacity-100 sm:duration-[700ms] lg:translate-x-0 lg:duration-[600ms]"
                    : "pointer-events-none -translate-y-10 opacity-0 duration-[580ms] ease-[cubic-bezier(0.4,0,0.2,1)] sm:-translate-y-14 lg:translate-y-0 lg:-translate-x-14"
                )}
              >
                <article
                  onClick={handleStopPropagation}
                  className="space-y-4 sm:space-y-5"
                >
                  {eyebrow && (
                    <p
                      style={{
                        transitionDelay: textVisible
                          ? "40ms"
                          : `${(childBlocks.length + 3) * 50}ms`,
                      }}
                      className={cn(
                        "text-[11px] font-medium tracking-[0.22em] text-[#B8AFA6] uppercase md:text-xs lg:text-xs transition-[opacity,transform,filter] duration-[640ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none",
                        textVisible
                          ? "translate-y-0 opacity-100 blur-0 sm:duration-[740ms] lg:duration-[640ms]"
                          : "-translate-y-3 opacity-0 blur-[6px] duration-[560ms] ease-[cubic-bezier(0.4,0,0.2,1)] sm:-translate-y-5 lg:translate-y-0 lg:-translate-x-5"
                      )}
                    >
                      {eyebrow}
                    </p>
                  )}

                  {title && (
                    <h2
                      style={{
                        transitionDelay: textVisible
                          ? "95ms"
                          : `${(childBlocks.length + 2) * 50}ms`,
                      }}
                      className={cn(
                        "text-2xl font-medium tracking-[-0.02em] text-[#F5F1EC] sm:text-3xl md:text-[2.15rem] md:leading-[1.15] lg:text-[2.45rem] lg:leading-[1.15] xl:text-[2.75rem] transition-[opacity,transform,filter] duration-[640ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none",
                        textVisible
                          ? "translate-y-0 opacity-100 blur-0 sm:duration-[740ms] lg:duration-[640ms]"
                          : "-translate-y-3.5 opacity-0 blur-[6px] duration-[560ms] ease-[cubic-bezier(0.4,0,0.2,1)] sm:-translate-y-5 lg:translate-y-0 lg:-translate-x-5"
                      )}
                    >
                      {title}
                    </h2>
                  )}

                  {subtitle && (
                    <p
                      style={{
                        transitionDelay: textVisible
                          ? "145ms"
                          : `${(childBlocks.length + 1) * 50}ms`,
                      }}
                      className={cn(
                        "text-sm font-normal tracking-wide text-[#C9C1B8] sm:text-base md:text-[17px] lg:text-lg transition-[opacity,transform,filter] duration-[640ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none",
                        textVisible
                          ? "translate-y-0 opacity-100 blur-0 sm:duration-[740ms] lg:duration-[640ms]"
                          : "-translate-y-3.5 opacity-0 blur-[6px] duration-[560ms] ease-[cubic-bezier(0.4,0,0.2,1)] sm:-translate-y-5 lg:translate-y-0 lg:-translate-x-5"
                      )}
                    >
                      {subtitle}
                    </p>
                  )}

                  {description && (
                    <p
                      style={{
                        transitionDelay: textVisible
                          ? "195ms"
                          : `${childBlocks.length * 50}ms`,
                      }}
                      className={cn(
                        "text-sm leading-relaxed text-[#D8D2CA]/90 sm:text-[15px] md:text-base lg:text-base xl:text-[17px] transition-[opacity,transform,filter] duration-[640ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none",
                        textVisible
                          ? "translate-y-0 opacity-100 blur-0 sm:duration-[740ms] lg:duration-[640ms]"
                          : "-translate-y-3.5 opacity-0 blur-[6px] duration-[560ms] ease-[cubic-bezier(0.4,0,0.2,1)] sm:-translate-y-5 lg:translate-y-0 lg:-translate-x-5"
                      )}
                    >
                      {description}
                    </p>
                  )}

                  {childBlocks.length > 0 && (
                    <div className="space-y-3.5 text-sm leading-relaxed text-[#D8D2CA]/88 sm:text-[15px] md:text-base lg:text-base xl:text-[17px]">
                      {childBlocks.map((block, index) => (
                        <div
                          key={index}
                          style={{
                            transitionDelay: textVisible
                              ? `${240 + index * 55}ms`
                              : `${(childBlocks.length - 1 - index) * 50}ms`,
                          }}
                          className={cn(
                            "transition-[opacity,transform,filter] duration-[640ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none",
                            textVisible
                              ? "translate-y-0 opacity-100 blur-0 sm:duration-[740ms] lg:duration-[640ms]"
                              : "-translate-y-4 opacity-0 blur-[6px] duration-[560ms] ease-[cubic-bezier(0.4,0,0.2,1)] sm:-translate-y-5 lg:translate-y-0 lg:-translate-x-5"
                          )}
                        >
                          {block}
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              </div>
            </div>
          </div>
        )}

        <div
          data-testid="sphare-showcase-overlay"
          className="pointer-events-none fixed inset-0 z-30 flex justify-center"
        >
          {/* Guard: Locked desktop (lg/xl) and tablet (sm/md) container proportions and image slot sizing. Do not alter without explicit user confirmation. */}
          <div
            className={cn(
              "flex h-full w-full max-w-[min(92vw,1320px)] flex-col px-4 pt-3 pb-5 sm:px-8 sm:pt-5 lg:max-w-[min(92vw,1480px)] lg:px-0 lg:py-10 xl:max-w-[min(90vw,1600px)]",
              hasDetails
                ? "lg:grid lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] lg:items-center lg:gap-10 xl:gap-14"
                : "items-center justify-center"
            )}
          >
            <div
              className={cn(
                "mb-3 flex h-11 shrink-0 items-center sm:mb-4 lg:hidden",
                hasDetails &&
                  "mx-auto w-full max-w-[680px] sm:max-w-[min(740px,calc(45svh*16/9))]"
              )}
            >
              <button
                type="button"
                data-testid="sphare-showcase-back"
                aria-label="Back to sphere"
                aria-hidden={!backVisible}
                disabled={!backVisible}
                tabIndex={backVisible ? 0 : -1}
                onClick={isOpen ? handleCloseClick : undefined}
                className={cn(
                  "inline-flex h-11 touch-manipulation select-none items-center justify-center gap-2 rounded-full bg-[var(--color-light-tone)] px-4 text-[13px] font-medium tracking-wide text-[var(--color-black)] shadow-none will-change-[transform,opacity,filter] transition-[opacity,transform,filter,background-color] hover:bg-[#e8e6de] focus:outline-none focus-visible:bg-[#dcdcd4] focus-visible:outline-none focus-visible:shadow-none active:scale-95 motion-reduce:transition-none motion-reduce:transform-none",
                  backVisible
                    ? "pointer-events-auto translate-x-0 opacity-100 blur-0 duration-[640ms] ease-[cubic-bezier(0.37,0,0.63,1)]"
                    : "pointer-events-none -translate-x-2 opacity-0 blur-[6px] duration-[560ms] ease-[cubic-bezier(0.37,0,0.63,1)]"
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M19 12H5" />
                  <path d="m12 19-7-7 7-7" />
                </svg>
                <span>Back</span>
              </button>
            </div>

            <div
              ref={slotRef}
              data-testid="sphare-showcase-card"
              data-gl-active={glActive ? "true" : "false"}
              data-flight-state={phase}
              className={cn(
                "relative aspect-video shrink-0 select-none",
                hasDetails
                  ? "mx-auto w-full max-w-[680px] sm:max-w-[min(740px,calc(45svh*16/9))] lg:mx-0 lg:max-w-none"
                  : "w-[min(92vw,calc(86vh*16/9))]",
                className
              )}
            >
              <div
                ref={hitRef}
                role="dialog"
                aria-modal="true"
                aria-label={title ?? alt}
                onClick={(event) => event.stopPropagation()}
                style={{ borderRadius: `${borderRadius}px` }}
                className={cn(
                  "relative h-full w-full overflow-hidden transition-opacity duration-300 motion-reduce:transition-none",
                  isOpen && !isClosing
                    ? "pointer-events-auto"
                    : "pointer-events-none",
                  glFailed && !glActive ? "bg-[#121010]" : "bg-transparent",
                  glFailed && !glActive && backdropVisible && !isClosing
                    ? "opacity-100"
                    : glFailed && !glActive
                      ? "opacity-0"
                      : ""
                )}
              >
                <Image
                  src={src}
                  alt={alt}
                  fill
                  sizes={sizes}
                  priority={priority}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className={cn(
                    "block h-full w-full object-cover",
                    glActive || !glFailed ? "invisible" : "visible"
                  )}
                />
              </div>
            </div>

            {hasDetails && (
              <div aria-hidden="true" className="hidden lg:block" />
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <div
      ref={slotRef}
      data-testid="sphare-showcase-card"
      data-gl-active={glActive ? "true" : "false"}
      className={cn("relative aspect-video w-full select-none", className)}
    >
      <div
        ref={hitRef}
        style={{ borderRadius: `${borderRadius}px` }}
        className={cn(
          "relative h-full w-full overflow-hidden transition-colors duration-200",
          glActive ? "bg-transparent" : "bg-[#161212]"
        )}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          draggable={false}
          referrerPolicy="no-referrer"
          className={cn(
            "block h-full w-full object-cover",
            glActive ? "invisible" : "visible"
          )}
        />
      </div>
    </div>
  );
}
