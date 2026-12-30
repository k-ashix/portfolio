"use client";

import { useEffect, useState } from "react";

const IST_OFFSET_MINUTES = 330; // UTC+5:30

function formatOffsetLabel(diffMinutes: number): string {
  if (diffMinutes === 0) return "same time";
  const abs = Math.abs(diffMinutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  const duration =
    hours > 0 && mins > 0
      ? `${hours}h ${mins}m`
      : hours > 0
        ? `${hours}h`
        : `${mins}m`;
  return `${duration} ${diffMinutes > 0 ? "ahead" : "behind"}`;
}

function getIstSnapshot(): { time: string; offset: string } {
  const now = new Date();
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(now);

  const localOffsetMinutes = -now.getTimezoneOffset();
  const diffMinutes = IST_OFFSET_MINUTES - localOffsetMinutes;

  return {
    time,
    offset: formatOffsetLabel(diffMinutes),
  };
}

/**
 * Live Indian Standard Time (IST) readout with relative offset from the visitor's clock.
 * Hydrates cleanly after mount to prevent SSR/client timezone mismatches.
 */
export function LocalTimeStatus() {
  const [snapshot, setSnapshot] = useState<{
    time: string;
    offset: string;
  } | null>(null);

  useEffect(() => {
    const update = () => setSnapshot(getIstSnapshot());
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!snapshot) {
    return (
      <span className="about-colophon-value inline-block min-h-[1.35rem] whitespace-nowrap tabular-nums">
        &mdash; <span className="text-[var(--theme-muted)]">// IST</span>
      </span>
    );
  }

  return (
    <span className="about-colophon-value inline-block min-h-[1.35rem] whitespace-nowrap tabular-nums">
      {snapshot.time}{" "}
      <span className="text-[var(--theme-muted)]">// {snapshot.offset}</span>
    </span>
  );
}
