"use client";

import { useId, useState } from "react";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { GalleryVerticalEnd, LayoutGridCircles } from "lucide-react";
import { Tooltip } from "@/app/components/Tooltip";
import "./SwitchView.css";

// --- PUBLIC TYPES ---

export type SwitchViewMode = "grid" | "sheet";

export interface SwitchViewProps {
  /** Controlled active view mode. */
  value?: SwitchViewMode;
  /** Initial view mode when uncontrolled. Defaults to `"sheet"`. */
  defaultValue?: SwitchViewMode;
  /** Called when the user selects a different view mode. */
  onChange?: (mode: SwitchViewMode) => void;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

const VIEW_OPTIONS: ReadonlyArray<{
  id: SwitchViewMode;
  label: string;
  tooltip: string;
  Icon: typeof LayoutGridCircles;
}> = [
  { id: "grid", label: "grid", tooltip: "Grid", Icon: LayoutGridCircles },
  { id: "sheet", label: "sheet", tooltip: "Sheet", Icon: GalleryVerticalEnd },
];

// Matches button width (2.75rem = 44px) + group gap (0.75rem = 12px).
const STEP_PX = 56;
const CALM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Two-option view mode switcher (`grid` and `sheet`) with a liquid metaball
 * gliding pill indicator, `Tooltip` labels, and fill-only `:focus-visible`.
 */
export function SwitchView({
  value,
  defaultValue = "sheet",
  onChange,
  className,
}: SwitchViewProps) {
  const [internalMode, setInternalMode] = useState<SwitchViewMode>(defaultValue);
  const activeMode = value ?? internalMode;
  const prefersReducedMotion = useReducedMotion();
  const gooFilterId = `switch-view-goo-${useId().replace(/:/g, "")}`;
  const targetX = activeMode === "sheet" ? STEP_PX : 0;

  const handleSelect = (mode: SwitchViewMode) => {
    if (value === undefined) {
      setInternalMode(mode);
    }
    if (mode !== activeMode) {
      onChange?.(mode);
    }
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <div
        role="group"
        aria-label="View mode"
        className={`switch-view-group ${className ?? ""}`}
      >
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          className="pointer-events-none absolute"
        >
          <defs>
            <filter id={gooFilterId}>
              <feGaussianBlur
                in="SourceGraphic"
                stdDeviation="5.5"
                result="blur"
              />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
        </svg>

        <div
          aria-hidden="true"
          className="switch-view-liquid-layer"
          style={
            prefersReducedMotion
              ? undefined
              : { filter: `url(#${gooFilterId})` }
          }
        >
          {/* Leading droplet arrives first; trailing droplet stretches the neck. */}
          <m.span
            className="switch-view-blob"
            initial={false}
            animate={{
              x: targetX,
              scaleY: 1,
            }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.34, ease: CALM_EASE }
            }
          />
          <m.span
            className="switch-view-blob"
            initial={false}
            animate={{
              x: targetX,
              scaleX: [1, 1.18, 1],
              scaleY: [1, 0.72, 1],
            }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    x: { duration: 0.44, delay: 0.045, ease: CALM_EASE },
                    scaleX: { duration: 0.44, ease: CALM_EASE },
                    scaleY: { duration: 0.44, ease: CALM_EASE },
                  }
            }
          />
        </div>

        {VIEW_OPTIONS.map(({ id, label, tooltip, Icon }) => {
          const isActive = activeMode === id;
          return (
            <Tooltip key={id} label={tooltip} placement="bottom" touchToggle>
              <button
                type="button"
                aria-label={label}
                aria-pressed={isActive}
                data-active={isActive ? "true" : "false"}
                onClick={() => handleSelect(id)}
                className="switch-view-btn"
              >
                <Icon
                  size={20}
                  fill="currentColor"
                  strokeWidth={id === "grid" ? 0 : 1.75}
                  aria-hidden="true"
                />
              </button>
            </Tooltip>
          );
        })}
      </div>
    </LazyMotion>
  );
}
