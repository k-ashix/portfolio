import React, { memo } from "react";
import { Tag, Trash2, X } from "lucide-react";
import {
  CINEMATIC_HEADER_TRANSITION_STYLE,
  FROSTED_GLASS_PILL_STYLE,
  useScrollHeaderVisibility,
} from "./BackButton";
import { useTheme, type ThemeMode } from "./Theme";

export type DeleteButtonVariant = "trash" | "cross" | "tag";
export type DeleteButtonSize = "sm" | "md";
export type DeleteButtonTone = "neutral" | "danger";

export interface DeleteButtonSpecInput {
  /** Icon / layout variant ('trash' for Trash2 icon, 'cross' for compact X icon, 'tag' for Tag + X pill) */
  variant?: DeleteButtonVariant;
  /** Visual size preset ('sm' = 24px compact/inline, 'md' = 36px header-matched circle/pill) */
  size?: DeleteButtonSize;
  /** Surface color tone ('neutral' matches BackButton/ThreeDotButton, 'danger' adds a subtle destructive rose accent) */
  tone?: DeleteButtonTone;
  /** Optional tag label when `variant === 'tag'` */
  tagLabel?: string;
}

export interface ResolvedDeleteButtonSpec {
  variant: DeleteButtonVariant;
  size: DeleteButtonSize;
  tone: DeleteButtonTone;
  iconName: "Trash2" | "X" | "Tag+X";
  visualHeightPx: number;
  visualWidthPx: number | "auto";
  hitTargetPaddingPx: number;
  defaultAriaLabel: string;
  defaultTitle: string;
}

/**
 * Pure, deterministic resolver for `DeleteButton`, `CrossDeleteButton`, and `TagDeleteButton`
 * geometry, icon selection (`Trash2` vs `X` vs `Tag` + `X`), and accessibility labels.
 */
export function resolveDeleteButtonSpec(
  input: DeleteButtonSpecInput = {}
): ResolvedDeleteButtonSpec {
  const variant: DeleteButtonVariant = input.variant ?? "trash";
  const size: DeleteButtonSize =
    input.size ?? (variant === "cross" ? "sm" : "md");
  const tone: DeleteButtonTone = input.tone ?? "neutral";
  const trimmedLabel = (input.tagLabel ?? "").trim();

  if (variant === "tag") {
    const visualHeightPx = size === "sm" ? 28 : 36;
    return {
      variant: "tag",
      size,
      tone,
      iconName: "Tag+X",
      visualHeightPx,
      visualWidthPx: "auto",
      hitTargetPaddingPx: size === "sm" ? 6 : 8,
      defaultAriaLabel: trimmedLabel
        ? `Remove tag ${trimmedLabel}`
        : "Remove tag",
      defaultTitle: trimmedLabel ? `Remove ${trimmedLabel}` : "Remove tag",
    };
  }

  if (variant === "cross") {
    const dim = size === "sm" ? 24 : 36;
    return {
      variant: "cross",
      size,
      tone,
      iconName: "X",
      visualHeightPx: dim,
      visualWidthPx: dim,
      hitTargetPaddingPx: size === "sm" ? 6 : 8,
      defaultAriaLabel: trimmedLabel ? `Remove ${trimmedLabel}` : "Remove item",
      defaultTitle: trimmedLabel ? `Remove ${trimmedLabel}` : "Remove",
    };
  }

  const dim = size === "sm" ? 28 : 36;
  return {
    variant: "trash",
    size,
    tone,
    iconName: "Trash2",
    visualHeightPx: dim,
    visualWidthPx: dim,
    hitTargetPaddingPx: size === "sm" ? 6 : 8,
    defaultAriaLabel: trimmedLabel ? `Delete ${trimmedLabel}` : "Delete",
    defaultTitle: trimmedLabel ? `Delete ${trimmedLabel}` : "Delete",
  };
}

export interface DeleteButtonProps {
  /** Click handler invoked when the user clicks/taps the delete button */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Delete button variant:
   * - `'trash'` (default): Uses the `Trash2` icon from `lucide-react` in a `36px × 36px` frosted circle matching `BackButton`.
   * - `'cross'`: Uses the compact `X` (cross) icon from `lucide-react` for places where `Trash2` is too heavy.
   * - `'tag'`: Uses the `Tag` icon and `X` (cross) icon from `lucide-react` for tag/chip deletion contexts.
   */
  variant?: DeleteButtonVariant;
  /** Size preset ('md' = 36px header-matched default for 'trash', 'sm' = compact 24px/28px for inline/tag usage) */
  size?: DeleteButtonSize;
  /** Surface color tone ('neutral' matches BackButton frosted glass, 'danger' applies a subtle rose/red tint) */
  tone?: DeleteButtonTone;
  /** Optional tag text displayed alongside the `Tag` and `X` icons when `variant="tag"` */
  tagLabel?: string;
  /** Whether to show the leading `Tag` icon when `variant="tag"` (default: true) */
  showTagIcon?: boolean;
  /** Controlled visibility state (optional; defaults to true or scroll-driven when `autoHideOnScroll` is enabled) */
  visible?: boolean;
  /** Automatically hide while scrolling and reappear when scrolling stops (default: false) */
  autoHideOnScroll?: boolean;
  /** Idle delay in ms after scrolling stops before reappearing (default: 380ms) */
  scrollIdleDelayMs?: number;
  /** Whether the button is disabled */
  disabled?: boolean;
  /** Theme mode ('light' | 'dark'); automatically reads from ThemeProvider if omitted */
  theme?: ThemeMode;
  /** Accessible aria-label override */
  ariaLabel?: string;
  /** Optional tooltip title override */
  title?: string;
  /** Optional data-testid (default: 'liquid-glass-delete-button') */
  testId?: string;
  /** Optional className override */
  className?: string;
}

/**
 * Standalone, reusable Frosted-Glass Delete Button (`src/components/DeleteButton.tsx`):
 * - Built in the exact architectural style of `BackButton` (`FROSTED_GLASS_PILL_STYLE`,
 *   `CINEMATIC_HEADER_TRANSITION_STYLE`, `useScrollHeaderVisibility`, `useTheme`, `React.memo`).
 * - Supports three dedicated variants:
 *   1. `'trash'` (default): Uses `Trash2` from `lucide-react` inside a `36px × 36px` (`w-9 h-9`)
 *      frosted-glass circle with a `52px × 52px` (`-inset-2`) transparent hit area.
 *   2. `'cross'`: Uses the lightweight `X` (cross) icon from `lucide-react` for compact/inline contexts
 *      where `Trash2` cannot be used.
 *   3. `'tag'`: Combines `Tag` and `X` (cross) from `lucide-react` for tag/chip removal contexts.
 */
const DeleteButtonComponent: React.FC<DeleteButtonProps> = ({
  onClick,
  variant = "trash",
  size,
  tone = "neutral",
  tagLabel,
  showTagIcon = true,
  visible: controlledVisible,
  autoHideOnScroll = false,
  scrollIdleDelayMs = 380,
  disabled = false,
  theme: propTheme,
  ariaLabel,
  title,
  testId = "liquid-glass-delete-button",
  className = "",
}) => {
  const { tokens, isDark } = useTheme(propTheme);
  const { visible } = useScrollHeaderVisibility({
    autoHideOnScroll,
    scrollIdleDelayMs,
    visible: controlledVisible,
  });

  const spec = resolveDeleteButtonSpec({
    variant,
    size,
    tone,
    tagLabel,
  });

  const resolvedAriaLabel = ariaLabel || spec.defaultAriaLabel;
  const resolvedTitle = title || spec.defaultTitle;
  const applyStandaloneFade = autoHideOnScroll;

  const surfaceToneClass =
    spec.tone === "danger"
      ? isDark
        ? "bg-rose-500/18 text-rose-200 border border-rose-400/25 hover:bg-rose-500/28 hover:text-rose-100"
        : "bg-rose-500/12 text-rose-700 border border-rose-500/20 hover:bg-rose-500/20 hover:text-rose-800"
      : tokens.menuTriggerSurfaceClass;

  if (spec.variant === "tag") {
    const isSmall = spec.size === "sm";
    return (
      <button
        type="button"
        data-testid={testId}
        data-variant="tag"
        data-size={spec.size}
        data-tone={spec.tone}
        data-visible={visible ? "true" : "false"}
        data-theme={tokens.mode}
        aria-label={resolvedAriaLabel}
        disabled={disabled}
        onClick={onClick}
        title={resolvedTitle}
        className={`relative z-10 inline-flex items-center justify-center ${
          isSmall ? "h-7" : "h-9"
        } shrink-0 rounded-full p-0 bg-transparent border-none outline-none shadow-none select-none transition-transform duration-200 active:scale-95 ${
          disabled
            ? "opacity-45 cursor-not-allowed"
            : visible
              ? "cursor-pointer pointer-events-auto"
              : "pointer-events-none"
        } ${className}`}
      >
        <span
          data-testid={`${testId}-hit-area`}
          aria-hidden="true"
          className={`absolute ${
            isSmall ? "-inset-1.5" : "-inset-2"
          } z-0 rounded-full bg-transparent border-none shadow-none`}
        />
        <span
          data-testid={`${testId}-visual`}
          style={{
            ...FROSTED_GLASS_PILL_STYLE,
            ...(applyStandaloneFade ? CINEMATIC_HEADER_TRANSITION_STYLE : {}),
          }}
          className={`relative z-10 inline-flex items-center gap-1.5 ${
            isSmall ? "h-7 px-2.5 text-[12px]" : "h-9 px-3 text-[13px]"
          } rounded-full overflow-hidden font-medium tracking-[-0.01em] transition-colors duration-200 ${
            applyStandaloneFade
              ? visible
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-1.5"
              : ""
          } ${surfaceToneClass}`}
        >
          {showTagIcon && (
            <Tag
              aria-hidden="true"
              className={
                isSmall
                  ? "w-3 h-3 stroke-[2.1] opacity-80"
                  : "w-3.5 h-3.5 stroke-[2.1] opacity-80"
              }
            />
          )}
          {tagLabel && (
            <span className="truncate max-w-[120px]">{tagLabel}</span>
          )}
          <X
            aria-hidden="true"
            className={
              isSmall ? "w-3.5 h-3.5 stroke-[2.2]" : "w-4 h-4 stroke-[2.2]"
            }
          />
        </span>
      </button>
    );
  }

  const isCompactCircle = spec.visualHeightPx < 36;
  const circleSizeClass =
    spec.visualHeightPx === 24
      ? "w-6 h-6"
      : spec.visualHeightPx === 28
        ? "w-7 h-7"
        : "w-9 h-9";

  return (
    <button
      type="button"
      data-testid={testId}
      data-variant={spec.variant}
      data-size={spec.size}
      data-tone={spec.tone}
      data-visible={visible ? "true" : "false"}
      data-theme={tokens.mode}
      aria-label={resolvedAriaLabel}
      disabled={disabled}
      onClick={onClick}
      title={resolvedTitle}
      className={`relative z-10 flex items-center justify-center ${circleSizeClass} shrink-0 rounded-full p-0 bg-transparent border-none outline-none shadow-none select-none transition-transform duration-200 active:scale-95 ${
        disabled
          ? "opacity-45 cursor-not-allowed"
          : visible
            ? "cursor-pointer pointer-events-auto"
            : "pointer-events-none"
      } ${className}`}
    >
      {/* Transparent expanded hit area matching BackButton & ThreeDotButton */}
      <span
        data-testid={`${testId}-hit-area`}
        aria-hidden="true"
        className={`absolute ${
          isCompactCircle ? "-inset-1.5" : "-inset-2"
        } z-0 rounded-full bg-transparent border-none shadow-none`}
      />

      {/* Frosted-Glass visual circle */}
      <span
        data-testid={`${testId}-visual`}
        style={{
          ...FROSTED_GLASS_PILL_STYLE,
          ...(applyStandaloneFade ? CINEMATIC_HEADER_TRANSITION_STYLE : {}),
        }}
        className={`relative z-10 flex items-center justify-center ${circleSizeClass} rounded-full overflow-hidden transition-colors duration-200 ${
          applyStandaloneFade
            ? visible
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-1.5"
            : ""
        } ${surfaceToneClass}`}
      >
        {spec.variant === "cross" ? (
          <X
            aria-hidden="true"
            className={
              spec.visualHeightPx <= 24
                ? "w-3.5 h-3.5 stroke-[2.2]"
                : "w-4 h-4 stroke-[2.2]"
            }
          />
        ) : (
          <Trash2
            aria-hidden="true"
            className={
              spec.visualHeightPx <= 28
                ? "w-3.5 h-3.5 stroke-[2.1]"
                : "w-4 h-4 stroke-[2.1]"
            }
          />
        )}
      </span>
    </button>
  );
};

export const DeleteButton = memo(DeleteButtonComponent);
DeleteButton.displayName = "DeleteButton";

export type CrossDeleteButtonProps = Omit<DeleteButtonProps, "variant">;

/**
 * Compact Cross (`X`) Delete Button (`CrossDeleteButton`):
 * - Uses the `X` icon from `lucide-react` inside a frosted-glass circle for inline/tag/chip contexts
 *   where the heavier `Trash2` icon cannot be used.
 */
export const CrossDeleteButton = memo<CrossDeleteButtonProps>((props) => (
  <DeleteButton
    testId="liquid-glass-cross-delete-button"
    size="sm"
    {...props}
    variant="cross"
  />
));
CrossDeleteButton.displayName = "CrossDeleteButton";

export type TagDeleteButtonProps = Omit<DeleteButtonProps, "variant">;

/**
 * Frosted-Glass Tag Delete Button (`TagDeleteButton`):
 * - Combines the `Tag` icon and `X` (cross) icon from `lucide-react` for tag/chip deletion contexts
 *   where `Trash2` is too heavy.
 */
export const TagDeleteButton = memo<TagDeleteButtonProps>((props) => (
  <DeleteButton
    testId="liquid-glass-tag-delete-button"
    size="sm"
    {...props}
    variant="tag"
  />
));
TagDeleteButton.displayName = "TagDeleteButton";

export default DeleteButton;
