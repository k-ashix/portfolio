"use client";

import type { StaticImageData } from "next/image";
import Image from "next/image";
import { Tooltip } from "@/app/components/Tooltip";

export type StackInlineKind = "cpp" | "groq" | "mdns";

export type StoryStackItem =
  | { name: string; kind: "image"; icon: StaticImageData }
  | { name: string; kind: StackInlineKind };

function StackInlineIcon({
  kind,
  size,
  viewBox,
}: {
  kind: StackInlineKind;
  size: number;
  viewBox: string;
}) {
  if (kind === "cpp") {
    return (
      <svg
        width={size}
        height={size}
        viewBox={viewBox}
        fill="none"
        aria-hidden="true"
        className="block shrink-0"
        style={{ width: size, height: size }}
      >
        <path
          d="M12 2 20.66 7v10L12 22 3.34 17V7L12 2Z"
          fill="#00599C"
        />
        <path
          d="M12 15.6a3.6 3.6 0 1 1 2.95-5.67l-1.56.9a1.8 1.8 0 1 0 0 2.34l1.56.9A3.59 3.59 0 0 1 12 15.6Z"
          fill="#FFFFFF"
        />
        <path
          d="M16.5 11v2m-1-1h2m2.2-1v2m-1-1h2"
          stroke="#FFFFFF"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (kind === "groq") {
    return (
      <svg
        width={size}
        height={size}
        viewBox={viewBox}
        fill="none"
        aria-hidden="true"
        className="block shrink-0"
        style={{ width: size, height: size }}
      >
        <path
          d="M14.7 2 5 13.7h6.3l-2.6 8.3L18.4 10.3h-6.3L14.7 2Z"
          fill="#F43E01"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="block shrink-0"
      style={{ width: size, height: size }}
    >
      <path d="M16.247 7.761a6 6 0 0 1 0 8.478m2.828-11.306a10 10 0 0 1 0 14.134m-14.15 0a10 10 0 0 1 0-14.134m2.828 11.306a6 6 0 0 1 0-8.478" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

/**
 * Icon-only tech stack row.
 *
 * Delegates desktop hover/focus, viewport edge-clamping, and touch
 * tap-to-toggle + outside-tap/Escape dismissal to `Tooltip`.
 */
export function StoryStackIcons({
  items,
  iconSize,
  viewBox,
  ariaLabel,
}: {
  items: readonly StoryStackItem[];
  iconSize: number;
  viewBox: string;
  ariaLabel: string;
}) {
  return (
    <ul
      aria-label={ariaLabel}
      className="m-0 flex list-none flex-wrap items-center gap-4 p-0 select-none sm:gap-5"
    >
      {items.map((item) => (
        <li key={item.name} className="select-none">
          <Tooltip label={item.name} touchToggle>
            <button
              type="button"
              aria-label={item.name}
              className="story-fg inline-flex min-h-9 min-w-9 cursor-default items-center justify-center rounded-[4px] border-0 bg-transparent p-0.5 select-none focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)]"
            >
              {item.kind === "image" ? (
                <Image
                  src={item.icon}
                  alt=""
                  width={iconSize}
                  height={iconSize}
                  draggable={false}
                  className="block shrink-0 select-none"
                  style={{ width: iconSize, height: iconSize }}
                />
              ) : (
                <StackInlineIcon
                  kind={item.kind}
                  size={iconSize}
                  viewBox={viewBox}
                />
              )}
            </button>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}
