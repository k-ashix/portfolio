"use client";

import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Tooltip } from "@/app/components/Tooltip";
import type {
  ContributionDay,
  ContributionsData,
} from "./getCachedContributions";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const LEVEL_ALPHAS = [0.04, 0.16, 0.32, 0.52, 0.78] as const;
const FALLBACK_COLS = 53;
const ROWS = 7;

const FALLBACK_MONTH_MARKERS = MONTHS.map((label, idx) => {
  const col = Math.floor((idx * FALLBACK_COLS) / MONTHS.length) + 1;
  const nextCol =
    idx < MONTHS.length - 1
      ? Math.floor(((idx + 1) * FALLBACK_COLS) / MONTHS.length) + 1
      : FALLBACK_COLS + 1;
  return {
    label,
    col,
    span: Math.max(1, nextCol - col),
    key: `${label}-${idx}`,
  };
});

function formatTotal(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10_000 ? 0 : 1)}K`;
  }
  return String(count);
}

function formatDateLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

function formatContributionLabel(day: ContributionDay): string {
  return `${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`;
}

interface TooltipAnchor {
  label: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ActiveTooltipState extends TooltipAnchor {
  date: string;
}

function ContributionsLegend() {
  return (
    <div
      className="flex items-center gap-1.5 self-end sm:self-auto"
      aria-hidden="true"
    >
      <span className="about-meta m-0">Less</span>
      <div className="flex items-center gap-[3px]">
        {LEVEL_ALPHAS.map((alpha) => (
          <span
            key={alpha}
            className="h-2.5 w-2.5"
            style={{
              backgroundColor: `light-dark(rgba(0, 0, 0, ${alpha}), rgba(245, 245, 240, ${alpha}))`,
            }}
          />
        ))}
      </div>
      <span className="about-meta m-0">More</span>
    </div>
  );
}

/**
 * Neutral monochrome placeholder matching the exact `53×7` heatmap footprint
 * while the cached contributions promise streams in via `<Suspense>`.
 */
export function GitHubContributionsFallback({
  githubProfileUrl = "https://github.com/k-ashix",
}: {
  githubProfileUrl?: string;
} = {}) {
  return (
    <div className="flex flex-col gap-2.5 px-4 py-4 sm:px-5">
      <div className="about-heatmap-scroll [scrollbar-width:none]">
        <div
          className="about-heatmap-track"
          style={{ "--hm-cols": String(FALLBACK_COLS) } as CSSProperties}
        >
          <div className="about-heatmap-months text-[0.68rem] text-[var(--theme-muted)]">
            {FALLBACK_MONTH_MARKERS.map((marker) => (
              <span
                key={marker.key}
                className="about-meta m-0 whitespace-nowrap"
                style={{
                  gridRow: 1,
                  gridColumn: `${marker.col} / span ${marker.span}`,
                }}
              >
                {marker.label}
              </span>
            ))}
          </div>

          <div
            className="about-heatmap-grid"
            role="img"
            aria-label="Loading GitHub contributions"
          >
            {Array.from({ length: ROWS }, (_, row) =>
              Array.from({ length: FALLBACK_COLS }, (_, col) => (
                <span
                  key={`${row}-${col}`}
                  className="aspect-square w-full bg-[var(--about-chip-bg)]"
                  aria-hidden="true"
                />
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-start gap-2 pt-0.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="about-meta m-0">
          Activity loading. Source:{" "}
          <a
            href={githubProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[var(--about-line-strong)] underline-offset-[3px] hover:text-[var(--theme-fg)] focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]"
          >
            GitHub
          </a>
          .
        </p>
        <ContributionsLegend />
      </div>
    </div>
  );
}

export interface GitHubContributionsProps {
  username: string;
  contributions: Promise<ContributionsData | null>;
  githubProfileUrl: string;
}

/**
 * Live GitHub contributions heatmap resolved via React 19 `use()` from a
 * server-cached promise (`getCachedContributions`). Matches the monochrome
 * drafting theme and keeps zero layout shift with `GitHubContributionsFallback`.
 */
export function GitHubContributions({
  username,
  contributions,
  githubProfileUrl,
}: GitHubContributionsProps) {
  const data = use(contributions);
  const days = data?.days ?? null;
  const totalCount = data?.totalCount ?? null;

  const stageRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const userScrolledRef = useRef(false);
  const lastAnchoredLeftRef = useRef<number | null>(null);
  const pointerDownRef = useRef<{
    x: number;
    y: number;
    pointerType: string;
  } | null>(null);
  const lastHoverDateRef = useRef<string | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [active, setActive] = useState<ActiveTooltipState | null>(null);
  const [lastAnchor, setLastAnchor] = useState<TooltipAnchor | null>(null);
  const [rovingDate, setRovingDate] = useState<string | null>(null);

  const { columns, rangeLabel, dayByDate, orderedDates, lastDate } =
    useMemo(() => {
      if (!days || days.length === 0) {
        return {
          columns: null,
          rangeLabel: null,
          dayByDate: new Map<string, ContributionDay>(),
          orderedDates: [] as string[],
          lastDate: null as string | null,
        };
      }

      const padded: (ContributionDay | null)[] = [];
      const firstDate = new Date(`${days[0].date}T00:00:00Z`);
      const leadingBlanks = Number.isNaN(firstDate.getTime())
        ? 0
        : firstDate.getUTCDay();

      for (let i = 0; i < leadingBlanks; i++) {
        padded.push(null);
      }
      padded.push(...days);

      const weeks: (ContributionDay | null)[][] = [];
      for (let i = 0; i < padded.length; i += ROWS) {
        weeks.push(padded.slice(i, i + ROWS));
      }

      const trimmed = weeks.slice(-53);
      const byDate = new Map<string, ContributionDay>();
      const dates: string[] = [];
      let lastActiveDate: string | null = null;
      for (const week of trimmed) {
        for (const day of week) {
          if (!day) continue;
          byDate.set(day.date, day);
          dates.push(day.date);
          if (day.count >= 1) lastActiveDate = day.date;
        }
      }

      const start = days[0].date;
      const end = days[days.length - 1].date;

      return {
        columns: trimmed,
        rangeLabel: `${formatDateLabel(start)} – ${formatDateLabel(end)}`,
        dayByDate: byDate,
        orderedDates: dates,
        lastDate:
          lastActiveDate ?? (dates.length > 0 ? dates[dates.length - 1] : null),
      };
    }, [days]);

  const effectiveRovingDate =
    rovingDate && dayByDate.has(rovingDate) ? rovingDate : lastDate;

  const colCount = columns ? columns.length : FALLBACK_COLS;

  const cancelHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const clearActive = useCallback(() => {
    cancelHideTimer();
    lastHoverDateRef.current = null;
    setActive((prev) => (prev === null ? prev : null));
  }, [cancelHideTimer]);

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current !== null) return;
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      lastHoverDateRef.current = null;
      setActive((prev) => (prev === null ? prev : null));
    }, 80);
  }, []);

  useEffect(() => {
    return () => cancelHideTimer();
  }, [cancelHideTimer]);

  const showTooltipForElement = useCallback(
    (cell: HTMLElement) => {
      const stage = stageRef.current;
      const date = cell.dataset.contribDate;
      if (!stage || !date) return;
      const day = dayByDate.get(date);
      if (!day || day.count < 1) {
        scheduleHide();
        return;
      }

      cancelHideTimer();
      const stageRect = stage.getBoundingClientRect();
      const cellRect = cell.getBoundingClientRect();
      const anchor: TooltipAnchor = {
        label: formatContributionLabel(day),
        left: cellRect.left - stageRect.left,
        top: cellRect.top - stageRect.top,
        width: cellRect.width,
        height: cellRect.height,
      };

      setLastAnchor(anchor);
      setActive({ date, ...anchor });
    },
    [cancelHideTimer, dayByDate, scheduleHide]
  );

  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearActive();
      }
    };

    const handlePointerDownOutside = (e: PointerEvent) => {
      if (!stageRef.current?.contains(e.target as Node)) {
        clearActive();
      }
    };

    const handleResize = () => {
      clearActive();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDownOutside);
    window.addEventListener("resize", handleResize);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDownOutside);
      window.removeEventListener("resize", handleResize);
    };
  }, [active, clearActive]);

  const focusCell = useCallback(
    (date: string) => {
      const grid = gridRef.current;
      if (!grid) return;
      const target = grid.querySelector<HTMLElement>(
        `[data-contrib-date="${date}"]`
      );
      if (!target) return;

      setRovingDate(date);
      const scrollEl = scrollRef.current;
      if (scrollEl && scrollEl.scrollWidth > scrollEl.clientWidth + 1) {
        const scrollRect = scrollEl.getBoundingClientRect();
        const cellRect = target.getBoundingClientRect();
        if (cellRect.left < scrollRect.left + 8) {
          userScrolledRef.current = true;
          scrollEl.scrollLeft -= scrollRect.left + 8 - cellRect.left;
        } else if (cellRect.right > scrollRect.right - 8) {
          userScrolledRef.current = true;
          scrollEl.scrollLeft += cellRect.right - (scrollRect.right - 8);
        }
      }

      target.focus({ preventScroll: true });
      showTooltipForElement(target);
    },
    [showTooltipForElement]
  );

  const handleGridPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      pointerDownRef.current = {
        x: e.clientX,
        y: e.clientY,
        pointerType: e.pointerType,
      };
    },
    []
  );

  const handleGridPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse") return;
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return;
      }
      const cell = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-contrib-date]"
      );
      if (!cell) return;
      const date = cell.dataset.contribDate;
      if (!date || date === lastHoverDateRef.current) return;
      lastHoverDateRef.current = date;
      const day = dayByDate.get(date);
      if (!day || day.count < 1) {
        scheduleHide();
        return;
      }
      showTooltipForElement(cell);
    },
    [dayByDate, scheduleHide, showTooltipForElement]
  );

  const handleGridPointerLeave = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse") return;
      clearActive();
    },
    [clearActive]
  );

  const handleGridClick = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      const cell = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-contrib-date]"
      );
      if (!cell) return;
      const date = cell.dataset.contribDate;
      if (!date) return;

      const down = pointerDownRef.current;
      pointerDownRef.current = null;

      if (down && down.pointerType !== "mouse") {
        const dx = Math.abs(e.clientX - down.x);
        const dy = Math.abs(e.clientY - down.y);
        if (dx > 8 || dy > 8) return;
      }

      setRovingDate(date);
      if (active?.date === date && down?.pointerType !== "mouse") {
        clearActive();
        return;
      }
      showTooltipForElement(cell);
    },
    [active, clearActive, showTooltipForElement]
  );

  const handleGridFocus = useCallback(
    (e: React.FocusEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      const date = target.dataset.contribDate;
      if (!date) return;
      setRovingDate(date);
      if (target.matches(":focus-visible")) {
        showTooltipForElement(target);
      }
    },
    [showTooltipForElement]
  );

  const handleGridBlur = useCallback(
    (e: React.FocusEvent<HTMLDivElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        clearActive();
      }
    },
    [clearActive]
  );

  const handleGridKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (!columns || orderedDates.length === 0) return;
      const target = e.target as HTMLElement;
      const colRaw = target.dataset.contribCol;
      const rowRaw = target.dataset.contribRow;
      if (colRaw === undefined || rowRaw === undefined) return;

      const col = Number(colRaw);
      const row = Number(rowRaw);
      let nextDate: string | null = null;

      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const step = e.key === "ArrowLeft" ? -1 : 1;
        for (let c = col + step; c >= 0 && c < columns.length; c += step) {
          const day = columns[c][row];
          if (day) {
            nextDate = day.date;
            break;
          }
        }
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        const idx = orderedDates.indexOf(target.dataset.contribDate ?? "");
        if (idx !== -1) {
          const nextIdx =
            e.key === "ArrowUp"
              ? Math.max(0, idx - 1)
              : Math.min(orderedDates.length - 1, idx + 1);
          nextDate = orderedDates[nextIdx];
        }
      } else if (e.key === "Home") {
        nextDate = orderedDates[0];
      } else if (e.key === "End") {
        nextDate = orderedDates[orderedDates.length - 1];
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const date = target.dataset.contribDate;
        if (active?.date === date) {
          clearActive();
        } else {
          showTooltipForElement(target);
        }
        return;
      }

      if (nextDate && nextDate !== target.dataset.contribDate) {
        e.preventDefault();
        focusCell(nextDate);
      }
    },
    [
      active,
      clearActive,
      columns,
      focusCell,
      orderedDates,
      showTooltipForElement,
    ]
  );

  useEffect(() => {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !columns) return;

    let rafId: number | null = null;
    const anchorToLatest = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll <= 1) {
          userScrolledRef.current = false;
          lastAnchoredLeftRef.current = null;
          return;
        }
        if (userScrolledRef.current) return;
        lastAnchoredLeftRef.current = maxScroll;
        el.scrollTo({ left: maxScroll, behavior: "instant" });
      });
    };

    const onHorizontalScroll = () => {
      clearActive();
      const anchored = lastAnchoredLeftRef.current;
      if (anchored === null) return;
      if (Math.abs(el.scrollLeft - anchored) > 2) {
        userScrolledRef.current = true;
      }
    };

    anchorToLatest();
    el.addEventListener("scroll", onHorizontalScroll, { passive: true });

    const observer = new ResizeObserver(anchorToLatest);
    observer.observe(el);
    if (track) observer.observe(track);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      el.removeEventListener("scroll", onHorizontalScroll);
      observer.disconnect();
    };
  }, [clearActive, columns]);

  const monthMarkers = useMemo(() => {
    if (!columns) {
      return FALLBACK_MONTH_MARKERS;
    }

    const raw: { label: string; col: number; key: string }[] = [];
    let lastMonth = -1;

    columns.forEach((week, colIndex) => {
      const firstDay = week.find((d): d is ContributionDay => d !== null);
      if (!firstDay) return;
      const month = new Date(`${firstDay.date}T00:00:00Z`).getUTCMonth();
      if (month !== lastMonth) {
        raw.push({
          label: MONTHS[month],
          col: colIndex + 1,
          key: `${month}-${colIndex}`,
        });
        lastMonth = month;
      }
    });

    return raw
      .map((entry, idx) => {
        const nextCol =
          idx < raw.length - 1 ? raw[idx + 1].col : columns.length + 1;
        return {
          ...entry,
          span: Math.max(1, nextCol - entry.col),
        };
      })
      .filter((entry, idx) => !(idx === 0 && entry.span < 2));
  }, [columns]);

  return (
    <div className="flex flex-col gap-2.5 px-4 py-4 sm:px-5">
      <div ref={stageRef} className="relative">
        <div
          ref={scrollRef}
          className="about-heatmap-scroll [scrollbar-width:none]"
        >
          <div
            ref={trackRef}
            className="about-heatmap-track"
            style={{ "--hm-cols": String(colCount) } as CSSProperties}
          >
            <div className="about-heatmap-months text-[0.68rem] text-[var(--theme-muted)]">
              {monthMarkers.map((marker) => (
                <span
                  key={marker.key}
                  className="about-meta m-0 whitespace-nowrap"
                  style={{
                    gridRow: 1,
                    gridColumn: `${marker.col} / span ${marker.span}`,
                  }}
                >
                  {marker.label}
                </span>
              ))}
            </div>

            <div
              ref={gridRef}
              className="about-heatmap-grid"
              role="group"
              aria-label={
                totalCount !== null && rangeLabel
                  ? `${totalCount} GitHub contributions from ${rangeLabel}`
                  : `GitHub contributions grid for ${username}`
              }
              onPointerDown={handleGridPointerDown}
              onPointerMove={handleGridPointerMove}
              onPointerLeave={handleGridPointerLeave}
              onClick={handleGridClick}
              onFocusCapture={handleGridFocus}
              onBlurCapture={handleGridBlur}
              onKeyDown={handleGridKeyDown}
            >
              {Array.from({ length: ROWS }, (_, row) =>
                columns
                  ? columns.map((week, col) => {
                      const day = week[row];
                      if (!day) {
                        return (
                          <span
                            key={`${row}-${col}`}
                            className="aspect-square w-full"
                            aria-hidden="true"
                          />
                        );
                      }
                      const alpha = LEVEL_ALPHAS[day.level] ?? LEVEL_ALPHAS[0];
                      const hasContributions = day.count >= 1;
                      const isActive =
                        hasContributions && active?.date === day.date;
                      const isRoving = effectiveRovingDate === day.date;
                      return (
                        <span
                          key={day.date}
                          role={hasContributions ? "button" : "img"}
                          tabIndex={isRoving ? 0 : -1}
                          data-contrib-date={day.date}
                          data-contrib-col={col}
                          data-contrib-row={row}
                          data-active={isActive ? "true" : undefined}
                          data-empty={hasContributions ? undefined : "true"}
                          aria-label={formatContributionLabel(day)}
                          className="about-heatmap-cell aspect-square w-full"
                          style={
                            {
                              "--hm-cell-bg": `light-dark(rgba(0, 0, 0, ${alpha}), rgba(245, 245, 240, ${alpha}))`,
                            } as CSSProperties
                          }
                        />
                      );
                    })
                  : Array.from({ length: FALLBACK_COLS }, (_, col) => (
                      <span
                        key={`${row}-${col}`}
                        className="aspect-square w-full bg-[var(--about-chip-bg)]"
                        aria-hidden="true"
                      />
                    ))
              )}
            </div>
          </div>
        </div>

        {/* Single shared Tooltip parked at last cell so it glides smoothly and never snaps to (0,0) */}
        <div
          className="about-heatmap-tooltip-anchor pointer-events-none absolute top-0 left-0"
          data-open={active ? "true" : undefined}
          style={
            (active ?? lastAnchor)
              ? {
                  transform: `translate3d(${(active ?? lastAnchor)!.left}px, ${(active ?? lastAnchor)!.top}px, 0)`,
                  width: `${(active ?? lastAnchor)!.width}px`,
                  height: `${(active ?? lastAnchor)!.height}px`,
                }
              : {
                  width: 0,
                  height: 0,
                }
          }
          aria-hidden="true"
        >
          <Tooltip
            label={active ? active.label : (lastAnchor?.label ?? "")}
            open={active !== null}
            placement="top"
            align="center"
            className="about-heatmap-tooltip h-full w-full"
          >
            <span className="block h-full w-full" aria-hidden="true" />
          </Tooltip>
        </div>
      </div>

      <div className="flex flex-col items-start gap-2 pt-0.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="about-meta m-0">
          {totalCount !== null && rangeLabel ? (
            <>
              <span className="tabular-nums">{formatTotal(totalCount)}</span>{" "}
              contributions, {rangeLabel}. Source:{" "}
            </>
          ) : (
            <>Activity unavailable. Source: </>
          )}
          <a
            href={githubProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[var(--about-line-strong)] underline-offset-[3px] hover:text-[var(--theme-fg)] focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]"
          >
            GitHub
          </a>
          .
        </p>

        <ContributionsLegend />
      </div>
    </div>
  );
}
