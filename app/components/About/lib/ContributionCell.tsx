"use client";

import { useCallback, useState, type MouseEvent, type ReactNode } from "react";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";

const MIN_SCROLL_DURATION_S = 1.45;
const MAX_SCROLL_DURATION_S = 2.4;

function calmEaseInOut(t: number): number {
  // Cinematic S-curve: 0-20% slow launch, 20-70% fast cruise, 70-100% slow settle.
  const v = 4 / 3;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < 0.2) {
    const u = t / 0.2;
    return 0.1 * v * u * u;
  }
  if (t <= 0.7) {
    return 0.1 * v + v * (t - 0.2);
  }
  const w = (1 - t) / 0.3;
  return 1 - 0.15 * v * w * w;
}

function getCalmScrollDuration(targetY: number): number {
  const viewportHeight = Math.max(window.innerHeight, 1);
  const screens = Math.abs(targetY - window.scrollY) / viewportHeight;
  return Math.min(
    MAX_SCROLL_DURATION_S,
    Math.max(MIN_SCROLL_DURATION_S, 1.2 + screens * 0.24)
  );
}

// Scoped to ContributionsStrip; consider promoting to SmoothScroll if Navbar/Footer need it.
interface ContributionAnchorLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

export function ContributionAnchorLink({
  href,
  className,
  children,
}: ContributionAnchorLinkProps) {
  const { scrollTo } = useSmoothScroll();

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      if (!href.startsWith("#")) return;
      const targetEl = document.querySelector<HTMLElement>(href);
      if (!targetEl) return;

      event.preventDefault();

      // Compute exact un-stuck scroll offset for desktop sticky SheetStack slots.
      const stackEl = targetEl.matches("[data-sheet-slot]")
        ? targetEl.closest<HTMLElement>(".sheet-stack")
        : null;
      const isDesktopSticky =
        stackEl !== null &&
        window.matchMedia("(min-width: 1024px)").matches &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (isDesktopSticky && stackEl) {
        const slotIndex = Number(targetEl.dataset.sheetIndex ?? "0");
        const stackTop = stackEl.getBoundingClientRect().top + window.scrollY;
        const peekTop = parseFloat(window.getComputedStyle(targetEl).top) || 0;
        const exactY = Math.max(
          0,
          stackTop + slotIndex * targetEl.offsetHeight - peekTop
        );
        scrollTo(exactY, {
          duration: getCalmScrollDuration(exactY),
          easing: calmEaseInOut,
        });
      } else {
        const targetY = targetEl.getBoundingClientRect().top + window.scrollY;
        scrollTo(targetEl, {
          duration: getCalmScrollDuration(targetY),
          easing: calmEaseInOut,
        });
      }

      window.history.replaceState(null, "", href);
    },
    [href, scrollTo]
  );

  return (
    <a href={href} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}

interface UpcomingContributionCellProps {
  revealLabel: string;
}

export function UpcomingContributionCell({
  revealLabel,
}: UpcomingContributionCellProps) {
  const [visible, setVisible] = useState(false);

  const show = useCallback(() => setVisible(true), []);
  const hide = useCallback(() => setVisible(false), []);
  const handleClick = useCallback(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover)").matches
    ) {
      setVisible(true);
      return;
    }
    setVisible((prev) => !prev);
  }, []);

  return (
    <button
      type="button"
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={handleClick}
      aria-label={`Upcoming contribution: ${revealLabel}`}
      className="about-contrib-link flex h-full w-full cursor-default items-center justify-center border-0 bg-transparent px-3 py-3 text-sm font-medium tracking-[0.01em]"
    >
      <span
        data-visible={visible}
        aria-hidden="true"
        className="about-contrib-soon"
      >
        {revealLabel}
      </span>
    </button>
  );
}

interface SelfContributionCellProps {
  label: string;
  feedbackLabel: string;
}

export function SelfContributionCell({
  label,
  feedbackLabel,
}: SelfContributionCellProps) {
  const [showFeedback, setShowFeedback] = useState(false);

  const hide = useCallback(() => setShowFeedback(false), []);

  const handleClick = useCallback(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover)").matches
    ) {
      setShowFeedback(true);
      return;
    }
    setShowFeedback((prev) => !prev);
  }, []);

  return (
    <button
      type="button"
      onPointerLeave={hide}
      onBlur={hide}
      onClick={handleClick}
      aria-live="polite"
      className="about-contrib-link flex h-full w-full cursor-pointer items-center justify-center border-0 bg-transparent px-3 py-3 text-sm font-medium tracking-[0.01em]"
    >
      <span className="about-contrib-swap">
        <span
          data-active={!showFeedback}
          aria-hidden={showFeedback}
          className="about-contrib-swap-layer whitespace-nowrap"
        >
          {label}
        </span>
        <span
          data-active={showFeedback}
          aria-hidden={!showFeedback}
          className="about-contrib-swap-layer about-contrib-swap-feedback whitespace-nowrap"
        >
          {feedbackLabel}
        </span>
      </span>
    </button>
  );
}
