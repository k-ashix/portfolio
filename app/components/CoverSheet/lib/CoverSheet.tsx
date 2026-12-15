"use client";

import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import Lenis from "lenis";
import gsap from "gsap";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "motion/react";
import { PixelButton } from "@/app/components/Button";
import { MediaFrame } from "@/app/components/MediaFrame";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import { CALM_EASE } from "@/app/lib/motion";
import { filterValidSections } from "./filterSections";
import { useBoundaryOverscroll } from "./useBoundaryOverscroll";
import type { CoverSheetProps, CoverSheetSection } from "./types";
import "./CoverSheet.css";

const emptySubscribe = () => () => {};
const NAVBAR_SUPPRESS_ATTR = "data-navbar-suppress";
const UNDERLYING_DRIFT_PX = 16;
const UNDERLYING_DIM_OPACITY = 0.25;
const ENTER_DURATION_S = 0.72;
const EXIT_DURATION_S = 0.78;

/**
 * Isolated Close control so scroll-driven hide/reveal never re-renders the
 * CoverSheet story body. Auto-hides on downward scroll past 48px and reveals
 * on upward scroll or near the top across all viewport sizes.
 */
function CoverSheetControls({
  scrollRef,
  isOpen,
  title,
  onClose,
}: {
  scrollRef: RefObject<HTMLDivElement | null>;
  isOpen: boolean;
  title: string;
  onClose: () => void;
}) {
  const [hideControls, setHideControls] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const scroller = scrollRef.current;
    if (!scroller) return;

    let lastTop = scroller.scrollTop;

    const onScroll = () => {
      const nextTop = scroller.scrollTop;
      const delta = nextTop - lastTop;
      if (nextTop < 48) {
        setHideControls(false);
      } else if (delta > 6) {
        setHideControls(true);
      } else if (delta < -6) {
        setHideControls(false);
      }
      lastTop = nextTop;
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      setHideControls(false);
    };
  }, [isOpen, scrollRef]);

  return (
    <div
      className="cover-sheet-controls"
      data-hidden={hideControls ? "true" : undefined}
    >
      <PixelButton
        label="Close"
        onClick={onClose}
        ariaLabel={`Close ${title}`}
      />
    </div>
  );
}

const CoverSheetBody = memo(function CoverSheetBody({
  validSections,
  children,
}: {
  validSections: readonly CoverSheetSection[];
  children?: ReactNode;
}) {
  return (
    <>
      {children}
      {validSections.map((section) => (
        <section
          key={section.id}
          data-cover-section={section.id}
          className="w-full"
        >
          {section.body ??
            (section.kind === "media" && section.media?.src ? (
              <div className="mx-auto w-full max-w-[1320px] px-5 py-6 sm:px-8 md:px-10 xl:max-w-[1400px]">
                <MediaFrame
                  src={section.media.src}
                  alt={section.media.alt}
                  fit="natural"
                  sizes="(min-width: 1024px) 75vw, 92vw"
                  seam
                  className="story-media-frameless"
                />
              </div>
            ) : null)}
        </section>
      ))}
    </>
  );
});

/**
 * Full-viewport, click-driven lateral Sheet that slides in from the opposite
 * edge of its trigger to present a deep-dive scrollytelling canvas.
 *
 * Mirrors `SheetStack` horizontally:
 * - Leading-edge 1px hairline border + theme-aware backdrop scrim.
 * - Subtle 16px horizontal drift + 0.25 dim on the underlying sheet content.
 * - Background Lenis scroll locked while open; internal scroll container runs
 *   a scoped Lenis instance for smooth vertical scrollytelling with deliberate
 *   top/bottom overscroll thresholds.
 */
export function CoverSheet({
  isOpen,
  onClose,
  direction,
  title,
  sections,
  onOverscrollNext,
  underlyingElementRef,
  children,
}: CoverSheetProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const topEdgeRef = useRef<HTMLDivElement>(null);
  const bottomEdgeRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { stop, start } = useSmoothScroll();

  // Omit missing/empty optional sections cleanly (dev-only console.warn, zero
  // dead space or error UI in production).
  const validSections = useMemo(
    () => filterValidSections(sections, title),
    [sections, title]
  );

  // Lock background Lenis scroll and keep Navbar suppressed while inside CoverSheet.
  // Note: Until the user exits both CoverSheet and Engineering's SheetStack,
  // Navbar stays suppressed (`data-navbar-suppress="true"`) for an uninterrupted
  // editorial reading experience.
  useEffect(() => {
    if (!isOpen) return;

    stop();
    const hadSuppressAttr =
      document.documentElement.hasAttribute(NAVBAR_SUPPRESS_ATTR);
    document.documentElement.setAttribute(NAVBAR_SUPPRESS_ATTR, "true");

    // Reset internal scroll to the top and move keyboard focus into the sheet
    // so PageDown/Arrow keys scroll CoverSheet immediately without clicking.
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    const rafId = window.requestAnimationFrame(() => {
      const scroller = scrollRef.current;
      if (scroller) {
        scroller.scrollTop = 0;
        scroller.focus({ preventScroll: true });
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      start();
      if (!hadSuppressAttr) {
        document.documentElement.removeAttribute(NAVBAR_SUPPRESS_ATTR);
      }
    };
  }, [isOpen, stop, start]);

  // Scoped Lenis smooth scrolling inside `.cover-sheet-scroll` so wheel
  // movement and scroll-driven reveals interpolate smoothly without native
  // wheel-step jitter.
  useEffect(() => {
    if (!isOpen || prefersReducedMotion) return;
    const wrapper = scrollRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      autoRaf: false,
      duration: 0.85,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      wheelMultiplier: 0.9,
      smoothWheel: true,
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick, false, true);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [isOpen, prefersReducedMotion]);

  // Mirror SheetStack's 16px drift + 0.25 dim horizontally on the underlying
  // sheet content while CoverSheet is open.
  useEffect(() => {
    const target = underlyingElementRef?.current;
    if (!target) return;

    if (prefersReducedMotion) {
      const controls = animate(
        target,
        { x: 0, opacity: isOpen ? UNDERLYING_DIM_OPACITY : 1 },
        { duration: 0 }
      );
      return () => {
        controls.stop();
      };
    }

    const driftX =
      direction === "from-right" ? -UNDERLYING_DRIFT_PX : UNDERLYING_DRIFT_PX;
    const controls = animate(
      target,
      isOpen
        ? { x: driftX, opacity: UNDERLYING_DIM_OPACITY }
        : { x: 0, opacity: 1 },
      {
        duration: isOpen ? ENTER_DURATION_S : EXIT_DURATION_S,
        ease: CALM_EASE,
      }
    );

    return () => {
      controls.stop();
    };
  }, [isOpen, direction, underlyingElementRef, prefersReducedMotion]);

  // Escape key dismissal.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useBoundaryOverscroll({
    scrollRef,
    topEdgeRef,
    bottomEdgeRef,
    isOpen,
    onTopThreshold: onClose,
    onBottomThreshold: onOverscrollNext,
  });

  if (!mounted) return null;

  const offscreenX = direction === "from-right" ? "100%" : "-100%";

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="cover-sheet-backdrop"
            className="cover-sheet-backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              transition: {
                duration: prefersReducedMotion ? 0.15 : EXIT_DURATION_S,
                ease: CALM_EASE,
              },
            }}
            transition={{
              duration: prefersReducedMotion ? 0.15 : ENTER_DURATION_S,
              ease: CALM_EASE,
            }}
          />

          <motion.div
            key="cover-sheet-panel"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            data-cover-direction={direction}
            className="cover-sheet-panel"
            initial={prefersReducedMotion ? { opacity: 0 } : { x: offscreenX }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: "0%" }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    x: offscreenX,
                    transition: { duration: EXIT_DURATION_S, ease: CALM_EASE },
                  }
            }
            transition={{
              duration: prefersReducedMotion ? 0.15 : ENTER_DURATION_S,
              ease: CALM_EASE,
            }}
            onAnimationComplete={() => {
              if (isOpen) {
                scrollRef.current?.dispatchEvent(new Event("scroll"));
              }
            }}
          >
            {/* Subtle theme-aware hairline cues for deliberate top/bottom overscroll */}
            <div
              ref={topEdgeRef}
              aria-hidden="true"
              data-edge="top"
              className="cover-sheet-edge-cue"
            />
            <div
              ref={bottomEdgeRef}
              aria-hidden="true"
              data-edge="bottom"
              className="cover-sheet-edge-cue"
            />

            <CoverSheetControls
              scrollRef={scrollRef}
              isOpen={isOpen}
              title={title}
              onClose={onClose}
            />

            <div
              ref={scrollRef}
              tabIndex={-1}
              data-lenis-prevent=""
              className="cover-sheet-scroll"
            >
              <div ref={contentRef} className="cover-sheet-scroll-content">
                <CoverSheetBody validSections={validSections}>
                  {children}
                </CoverSheetBody>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
