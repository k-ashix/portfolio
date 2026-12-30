"use client";

import {
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { scheduleBackgroundTask } from "@/app/lib/idle-preload";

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

interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ContributionsPayload {
  total?: Record<string, number>;
  contributions?: ContributionDay[];
}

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

/**
 * Live GitHub contributions heatmap for `k-ashix` via the public
 * `github-contributions-api.jogruber.de` endpoint (no API token required).
 * Falls back gracefully to a neutral placeholder grid if offline.
 */
export function GitHubContributions({ username }: { username: string }) {
  const [days, setDays] = useState<ContributionDay[] | null>(null);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const userScrolledRef = useRef(false);
  const lastAnchoredLeftRef = useRef<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      try {
        const res = await fetch(
          `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`,
          { signal: controller.signal }
        );
        if (!res.ok || !active) return;
        const json = (await res.json()) as ContributionsPayload;
        if (
          !Array.isArray(json.contributions) ||
          json.contributions.length === 0 ||
          !active
        ) {
          return;
        }
        const nextDays = json.contributions;
        const total =
          typeof json.total?.lastYear === "number"
            ? json.total.lastYear
            : nextDays.reduce((sum, day) => sum + day.count, 0);
        startTransition(() => {
          setDays(nextDays);
          setTotalCount(total);
        });
      } catch {
        // Offline or aborted: keep neutral placeholder grid silently.
      }
    }

    const cancelScheduledLoad = scheduleBackgroundTask(() => {
      if (active) {
        void load();
      }
    }, 400);

    return () => {
      active = false;
      cancelScheduledLoad();
      controller.abort();
    };
  }, [username]);

  const { columns, rangeLabel } = useMemo(() => {
    if (!days || days.length === 0) {
      return { columns: null, rangeLabel: null };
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
    const start = days[0].date;
    const end = days[days.length - 1].date;

    return {
      columns: trimmed,
      rangeLabel: `${formatDateLabel(start)} – ${formatDateLabel(end)}`,
    };
  }, [days]);

  const colCount = columns ? columns.length : FALLBACK_COLS;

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
  }, [columns]);

  const monthMarkers = useMemo(() => {
    if (!columns) {
      return MONTHS.map((label, idx) => {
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

  const heatmapStyle = {
    "--hm-cols": String(colCount),
  } as CSSProperties;

  return (
    <div className="flex flex-col gap-2.5 px-4 py-4 sm:px-5">
      <div
        ref={scrollRef}
        className="about-heatmap-scroll [scrollbar-width:none]"
      >
        <div
          ref={trackRef}
          className="about-heatmap-track"
          style={heatmapStyle}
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
            className="about-heatmap-grid"
            role="img"
            aria-label={
              totalCount !== null && rangeLabel
                ? `${totalCount} GitHub contributions from ${rangeLabel}`
                : `GitHub contributions grid for ${username}`
            }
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
                    return (
                      <span
                        key={day.date}
                        title={`${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`}
                        className="aspect-square w-full"
                        style={{
                          backgroundColor: `light-dark(rgba(0, 0, 0, ${alpha}), rgba(245, 245, 240, ${alpha}))`,
                        }}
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

      <div className="flex flex-col items-start gap-2 pt-0.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="about-meta m-0">
          {totalCount !== null && rangeLabel ? (
            <>
              <span className="tabular-nums">{formatTotal(totalCount)}</span>{" "}
              contributions, {rangeLabel}. Source:{" "}
            </>
          ) : (
            <>Activity loading. Source: </>
          )}
          <a
            href={`https://github.com/${username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[var(--about-line-strong)] underline-offset-[3px] hover:text-[var(--theme-fg)] focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]"
          >
            GitHub
          </a>
          .
        </p>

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
      </div>
    </div>
  );
}
