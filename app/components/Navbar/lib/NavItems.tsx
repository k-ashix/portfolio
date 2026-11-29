/**
 * Reusable row renderers for navigation entries.
 *
 * NavDirectAction — a top-level nav cell (desktop or mobile), optionally
 *                   linked, with an optional accent arrow.
 * NavSubItemRow   — a dropdown / sub-menu row with optional note text.
 */

import Link from "next/link";
import { usePixelFill } from "@/app/components/Button";
import type { NavItem, NavSubItem } from "./navConfig";
import { BoxFlipLabel } from "./BoxFlipLabel";
import { ArrowIndicator } from "./NavIcons";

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
  const { setHostRef, bgRef } = usePixelFill();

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

  if (item.href) {
    return (
      <Link
        ref={layout === "desktop" ? setHostRef : undefined}
        href={item.href}
        onClick={onNavigate}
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
      className={`${sharedClasses} cursor-pointer`}
    >
      {bg}
      <BoxFlipLabel label={item.label} className="relative z-10" />
      {arrow}
    </button>
  );
}

export function NavSubItemRow({
  sub,
  compact,
  onNavigate,
}: {
  sub: NavSubItem;
  compact?: boolean;
  onNavigate: () => void;
}) {
  if (sub.href) {
    return (
      <Link
        href={sub.href}
        onClick={onNavigate}
        className={`navbar-subitem block font-medium uppercase tracking-[0.05em] ${compact ? "px-4 py-2 text-[0.7rem]" : "px-3.5 py-2.5 text-xs"
          }`}
      >
        {sub.label}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-disabled="true"
      className={`navbar-subitem flex w-full cursor-default flex-col gap-0.5 text-left ${compact ? "px-4 py-2" : "px-3.5 py-2.5"
        }`}
    >
      <span
        className={`font-medium uppercase tracking-[0.05em] ${compact ? "text-[0.7rem]" : "text-xs"
          }`}
      >
        {sub.label}
      </span>
      {sub.note && (
        <span
          className={`tracking-[0.03em] opacity-65 ${compact ? "text-[0.6rem]" : "text-[0.65rem]"
            }`}
        >
          {sub.note}
        </span>
      )}
    </button>
  );
}
