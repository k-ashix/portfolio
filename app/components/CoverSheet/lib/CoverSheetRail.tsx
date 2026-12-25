"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { revealTheme, useTheme } from "@/app/context";
import { CALM_EASE } from "@/app/lib/motion";
import type { CoverSheetSection } from "./types";
import "./CoverSheetRail.css";

export interface CoverSheetRailItem {
  id: string;
  label: string;
}

export interface CoverSheetRailProps {
  /** Navigable sections to expose as dots and hover labels. */
  sections: readonly CoverSheetSection[];
  /** Scroll container (`CoverSheet`'s `.cover-sheet-scroll`) for active tracking. */
  scrollRef: RefObject<HTMLDivElement | null>;
  /** Whether the parent sheet is open and mounted in the DOM. */
  isOpen: boolean;
  /** Called when the user clicks a chapter dot/label to scroll to that section. */
  onNavigate?: (sectionId: string) => void;
}

const SCROLLABLE_RAIL_THRESHOLD = 10;

function ShadeToggleButton({
  className = "cover-sheet-rail-theme",
}: {
  className?: string;
}) {
  const { theme, setTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const isDark = theme === "dark";
  const nextShade = isDark ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={(e) => revealTheme(() => setTheme(nextShade), e.currentTarget)}
      aria-label={isDark ? "Switch to Light shade" : "Switch to Dark shade"}
      aria-pressed={isDark}
      className={className}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <m.svg
            key="sun"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotate: -65, scale: 0.65 }
            }
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotate: 65, scale: 0.65 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.3,
              ease: CALM_EASE,
            }}
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </m.svg>
        ) : (
          <m.svg
            key="moon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotate: 65, scale: 0.65 }
            }
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotate: -65, scale: 0.65 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.3,
              ease: CALM_EASE,
            }}
          >
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </m.svg>
        )}
      </AnimatePresence>
    </button>
  );
}

/**
 * Reusable desktop chapter jump & progress rail.
 *
 * Displays a quiet vertical stack of dots along the right margin at rest
 * with an integrated Sun/Moon Shade toggle above; hovering near the rail or
 * moving keyboard focus into it smoothly reveals clickable chapter labels.
 */
export function CoverSheetRail({
  sections,
  scrollRef,
  isOpen,
  onNavigate,
}: CoverSheetRailProps) {
  const items = useMemo<CoverSheetRailItem[]>(
    () =>
      sections
        .filter((s): s is CoverSheetSection & { navLabel: string } =>
          Boolean(s.navLabel?.trim())
        )
        .map((s) => ({ id: s.id, label: s.navLabel.trim() })),
    [sections]
  );

  const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null);
  const [expanded, setExpanded] = useState(false);

  const effectiveActiveId =
    activeId && items.some((item) => item.id === activeId)
      ? activeId
      : (items[0]?.id ?? null);

  useEffect(() => {
    if (!isOpen || items.length < 2) return;
    const scroller = scrollRef.current;
    if (!scroller) return;

    const targets = items
      .map((item) =>
        scroller.querySelector<HTMLElement>(
          `[data-cover-section="${CSS.escape(item.id)}"]`
        )
      )
      .filter((el): el is HTMLElement => el !== null);

    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]) {
          const id = visible[0].target.getAttribute("data-cover-section");
          if (id) setActiveId(id);
        }
      },
      {
        root: scroller,
        rootMargin: "-22% 0px -58% 0px",
        threshold: 0,
      }
    );

    for (const target of targets) {
      observer.observe(target);
    }

    return () => {
      observer.disconnect();
    };
  }, [isOpen, items, scrollRef]);

  if (items.length < 2) return null;

  const isScrollable = items.length > SCROLLABLE_RAIL_THRESHOLD;

  const handleSelect = (id: string) => {
    setActiveId(id);
    if (onNavigate) {
      onNavigate(id);
      return;
    }

    const scroller = scrollRef.current;
    const target = scroller?.querySelector<HTMLElement>(
      `[data-cover-section="${CSS.escape(id)}"]`
    );
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="Story chapters"
      data-expanded={expanded ? "true" : undefined}
      data-scrollable={isScrollable ? "true" : undefined}
      className="cover-sheet-rail hidden lg:block"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setExpanded(false);
        }
      }}
    >
      <div className="flex flex-col items-end">
        <ShadeToggleButton />
        <ul
          data-lenis-prevent={isScrollable ? "" : undefined}
          className="cover-sheet-rail-list m-0 list-none"
          style={{ "--rail-count": items.length } as CSSProperties}
        >
          {items.map((item, index) => {
            const isActive = item.id === effectiveActiveId;
            const chapterNumber = String(index + 1).padStart(2, "0");
            const cleanLabel = item.label.replace(/^\d+\s*[·|/-]\s*/, "");
            return (
              <li
                key={item.id}
                style={{ "--rail-index": index } as CSSProperties}
              >
                <button
                  type="button"
                  data-active={isActive ? "true" : undefined}
                  aria-current={isActive ? "location" : undefined}
                  aria-label={`${cleanLabel} ${chapterNumber}`}
                  className="cover-sheet-rail-item"
                  onClick={() => handleSelect(item.id)}
                >
                  <span className="cover-sheet-rail-label">
                    <span>{cleanLabel}</span>
                    <span aria-hidden="true" className="cover-sheet-rail-sep">
                      |
                    </span>
                    <span className="cover-sheet-rail-num">
                      {chapterNumber}
                    </span>
                  </span>
                  <span aria-hidden="true" className="cover-sheet-rail-dot" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
