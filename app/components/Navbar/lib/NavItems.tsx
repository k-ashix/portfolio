/**
 * Reusable row renderers for navigation entries.
 *
 * NavDirectAction — a top-level nav cell (desktop or mobile), optionally
 *                   linked, with an optional accent arrow.
 * NavSubItemRow   — a dropdown / sub-menu row with optional note text.
 */

import type { MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePixelFill } from "@/app/components/Button";
import {
  WORK_QUERY_PARAM,
  dispatchOpenWorkSheet,
} from "@/app/components/Engineering";
import { interceptAboutExitClick } from "@/app/lib/about-route-transition";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import type { NavItem, NavSubItem } from "./navConfig";
import { BoxFlipLabel } from "./BoxFlipLabel";
import { ArrowIndicator } from "./NavIcons";

function isExternalHref(href: string): boolean {
  return href.startsWith("mailto:") || href.startsWith("tel:");
}

function getSamePageHash(href: string): string | null {
  if (typeof window === "undefined" || window.location.pathname !== "/") {
    return null;
  }
  return href.startsWith("/#") ? href.slice(1) : null;
}

function getSamePageWorkId(href: string): string | null {
  if (typeof window === "undefined" || window.location.pathname !== "/") {
    return null;
  }
  if (!href.startsWith("/?")) return null;
  return new URLSearchParams(href.slice(2)).get(WORK_QUERY_PARAM);
}

export function NavDirectAction({
  item,
  layout,
  onNavigate,
}: {
  item: NavItem;
  layout: "desktop" | "mobile";
  onNavigate: () => void;
}) {
  const isAccent = item.variant === "accent";
  const router = useRouter();
  const { setHostRef, bgRef } = usePixelFill();
  const { scrollTo } = useSmoothScroll();

  const layoutClasses =
    layout === "desktop"
      ? "h-full min-h-[3.75rem] flex-col justify-between"
      : "min-h-[3rem] items-center justify-between";

  const sharedClasses = `pixel-fill-host navbar-cell-btn flex w-full px-3.5 py-2.5 text-left text-xs font-medium uppercase tracking-[0.06em] ${layoutClasses} ${
    isAccent ? "navbar-cell-accent" : ""
  }`;

  const arrow = isAccent ? (
    <ArrowIndicator
      className={`navbar-arrow-indicator relative z-10 ${
        layout === "desktop" ? "self-end" : ""
      }`}
    />
  ) : null;

  const bg =
    layout === "desktop" ? (
      <span ref={bgRef} className="pixel-fill-bg" aria-hidden="true" />
    ) : null;

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (item.href) {
      const hash = getSamePageHash(item.href);
      if (hash) {
        event.preventDefault();
        scrollTo(hash);
        onNavigate();
        return;
      }
      if (interceptAboutExitClick(event, item.href, router)) {
        onNavigate();
        return;
      }
    }
    onNavigate();
  };

  if (item.href) {
    if (isExternalHref(item.href)) {
      return (
        <a
          ref={layout === "desktop" ? setHostRef : undefined}
          href={item.href}
          onClick={onNavigate}
          className={sharedClasses}
        >
          {bg}
          <BoxFlipLabel label={item.label} className="relative z-10" />
          {arrow}
        </a>
      );
    }

    return (
      <Link
        ref={layout === "desktop" ? setHostRef : undefined}
        href={item.href}
        onClick={handleLinkClick}
        className={sharedClasses}
      >
        {bg}
        <BoxFlipLabel label={item.label} className="relative z-10" />
        {arrow}
      </Link>
    );
  }

  return (
    <button
      ref={layout === "desktop" ? setHostRef : undefined}
      type="button"
      aria-disabled="true"
      className={sharedClasses}
    >
      {bg}
      <BoxFlipLabel label={item.label} className="relative z-10" />
      {arrow}
    </button>
  );
}

export function NavSubItemRow({
  sub,
  index,
  isVisited = false,
  compact,
  onMarkVisited,
  onNavigate,
}: {
  sub: NavSubItem;
  index?: number;
  isVisited?: boolean;
  compact?: boolean;
  onMarkVisited?: (id: string) => void;
  onNavigate: () => void;
}) {
  const router = useRouter();
  const { scrollTo } = useSmoothScroll();

  if (sub.href) {
    const handleSubClick = (event: MouseEvent<HTMLAnchorElement>) => {
      onMarkVisited?.(sub.id);
      const targetWorkId = sub.workId ?? getSamePageWorkId(sub.href!);
      if (
        targetWorkId &&
        typeof window !== "undefined" &&
        window.location.pathname === "/"
      ) {
        event.preventDefault();
        dispatchOpenWorkSheet(targetWorkId);
        onNavigate();
        return;
      }

      const hash = getSamePageHash(sub.href!);
      if (hash) {
        event.preventDefault();
        scrollTo(hash);
        onNavigate();
        return;
      }

      if (interceptAboutExitClick(event, sub.href!, router)) {
        onNavigate();
        return;
      }

      onNavigate();
    };

    return (
      <Link
        href={sub.href}
        data-visited={isVisited}
        onClick={handleSubClick}
        className={`navbar-subitem flex items-center justify-between gap-2 font-medium uppercase tracking-[0.05em] ${
          compact ? "px-4 py-2 text-[0.7rem]" : "px-3.5 py-2.5 text-xs"
        }`}
      >
        <span>{sub.label}</span>
        {typeof index === "number" && (
          <span
            aria-hidden="true"
            className="navbar-subitem-marker"
            data-visited={isVisited}
          >
            <span className="navbar-subitem-index text-[0.65rem] font-normal tracking-[0.04em]">
              {String(index).padStart(2, "0")}
            </span>
            <svg
              className="navbar-subitem-check"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2.25 6.25 4.9 8.9 9.75 3.25" />
            </svg>
          </span>
        )}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-disabled="true"
      className={`navbar-subitem flex w-full cursor-default flex-col gap-0.5 text-left ${
        compact ? "px-4 py-2" : "px-3.5 py-2.5"
      }`}
    >
      <span
        className={`font-medium uppercase tracking-[0.05em] ${
          compact ? "text-[0.7rem]" : "text-xs"
        }`}
      >
        {sub.label}
      </span>
      {sub.note && (
        <span
          className={`tracking-[0.03em] opacity-65 ${
            compact ? "text-[0.6rem]" : "text-[0.65rem]"
          }`}
        >
          {sub.note}
        </span>
      )}
    </button>
  );
}
