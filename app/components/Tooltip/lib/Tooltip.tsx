import type { ReactNode } from "react";

export type TooltipPlacement = "bottom" | "top";

export interface TooltipProps {
  /** Visible micro-label shown on hover and keyboard focus. */
  label: string;
  /** Interactive trigger element (must carry its own `aria-label`). */
  children: ReactNode;
  /** Vertical placement relative to the trigger. Defaults to `"bottom"`. */
  placement?: TooltipPlacement;
  className?: string;
}

/**
 * Shade-aware, fill-only custom tooltip (ADR-0004) replacing native HTML
 * `title` tooltips. Uses `group-hover` and `group-focus-within` so keyboard
 * users and mouse users see the exact same solid-fill micro-label while
 * screen readers rely cleanly on the trigger's `aria-label`.
 */
export function Tooltip({
  label,
  children,
  placement = "bottom",
  className = "",
}: TooltipProps) {
  const positionClasses =
    placement === "top"
      ? "bottom-full mb-2 -translate-y-0.5 group-hover:translate-y-0 group-focus-within:translate-y-0"
      : "top-full mt-2 translate-y-0.5 group-hover:translate-y-0 group-focus-within:translate-y-0";

  return (
    <span className={`group relative inline-flex ${className}`.trim()}>
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 text-[0.65rem] leading-none tracking-[0.08em] uppercase opacity-0 transition-all duration-150 group-hover:opacity-100 group-focus-within:opacity-100 ${positionClasses}`}
        style={{
          fontFamily: "var(--font-tech)",
          backgroundColor: "var(--theme-fg)",
          color: "var(--theme-bg)",
        }}
      >
        {label}
      </span>
    </span>
  );
}
