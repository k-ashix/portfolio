import { Tooltip } from "@/app/components/Tooltip";

export interface WorkLinkItem {
  label: string;
  href?: string;
}

/**
 * Crisp SVG icon primitives for Engineering project links.
 *
 * Rendering & performance guardrails (keep intact for future icons):
 * 1. Always render at a 1:1 integer pixel ratio with `viewBox="0 0 24 24"` (`size = 24`).
 *    Non-integer overrides (e.g. 26px) inside GPU-composited `SheetStack` / `CoverSheet`
 *    layers (`translate3d` / `will-change: transform`) force bitmap resampling and blur edges.
 * 2. Use integer coordinates, even `strokeWidth="2"`, `round` caps/joins, and
 *    `shapeRendering="geometricPrecision"` so diagonals and curves never stair-step.
 * 3. Transition only `opacity` and `background-color` on link wrappers—never animate all properties.
 */
export function WorkLinkIcon({
  label,
  size = 24,
}: {
  label: string;
  size?: number;
}) {
  const key = label.toLowerCase();

  if (key.includes("github")) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        shapeRendering="geometricPrecision"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
      </svg>
    );
  }

  if (
    key.includes("live") ||
    key.includes("demo") ||
    key.includes("website") ||
    key.includes("visit") ||
    key.includes("preview")
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        shapeRendering="geometricPrecision"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M7 17 17 7" />
        <path d="M9 7h8v8" />
      </svg>
    );
  }

  // Default / Download icon (integer coordinates aligned to 24x24 pixel grid)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M12 4v11" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 19h14" />
    </svg>
  );
}

/**
 * Accessible icon-only external link row with optional leading 1px vertical
 * hairline pipe and fill-only `:focus-visible` indicator (ADR-0001).
 */
export function WorkLinkIconRow({
  links,
  workTitle,
  showDivider = true,
  dividerHeightClass = "h-7",
  iconSize = 24,
  linkClassName = "story-fg",
}: {
  links?: readonly WorkLinkItem[];
  workTitle?: string;
  showDivider?: boolean;
  dividerHeightClass?: string;
  iconSize?: number;
  linkClassName?: string;
}) {
  const activeLinks = (links ?? []).filter((link) =>
    Boolean(link.href?.trim())
  );
  if (activeLinks.length === 0) return null;

  return (
    <div className="flex items-center gap-4 sm:gap-5">
      {showDivider && (
        <span
          aria-hidden="true"
          className={`w-px shrink-0 ${dividerHeightClass}`}
          style={{
            backgroundColor:
              "light-dark(rgba(0, 0, 0, 0.18), rgba(246, 245, 240, 0.2))",
          }}
        />
      )}
      <div className="flex items-center gap-3 sm:gap-4">
        {activeLinks.map((link) => {
          const href = link.href!.trim();
          const isExternal = /^https?:\/\//i.test(href);
          const accessibleLabel = workTitle
            ? `${workTitle} — ${link.label}`
            : link.label;

          return (
            <Tooltip key={link.label} label={link.label}>
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                aria-label={accessibleLabel}
                className={`inline-flex min-h-11 min-w-11 touch-manipulation items-center justify-center p-2 outline-none shadow-none transition-[opacity,background-color] duration-200 ease-[var(--ease-calm)] motion-reduce:transition-none hover:opacity-65 active:opacity-50 focus-visible:bg-[var(--theme-btn-focus-bg)] ${linkClassName}`}
              >
                <WorkLinkIcon label={link.label} size={iconSize} />
              </a>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
