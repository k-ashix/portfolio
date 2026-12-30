"use client";

import { useId, useState } from "react";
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

/**
 * Two-option view mode switcher (`grid` and `sheet`) keeping the SVG liquid
 * metaball goo filter while running both droplets purely on CSS compositor
 * transforms (zero `motion/react`).
 */
export function SwitchView({
  value,
  defaultValue = "sheet",
  onChange,
  className,
}: SwitchViewProps) {
  const [internalMode, setInternalMode] =
    useState<SwitchViewMode>(defaultValue);
  const [hasSwitched, setHasSwitched] = useState(false);
  const activeMode = value ?? internalMode;
  const gooFilterId = `switch-view-goo-${useId().replace(/:/g, "")}`;

  const handleSelect = (mode: SwitchViewMode) => {
    if (value === undefined) {
      setInternalMode(mode);
    }
    if (mode !== activeMode) {
      setHasSwitched(true);
      onChange?.(mode);
    }
  };

  return (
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
        data-mode={activeMode}
        data-switched={hasSwitched ? "true" : "false"}
        className="switch-view-liquid-layer"
        style={{ filter: `url(#${gooFilterId})` }}
      >
        {/* Leading droplet arrives first; trailing droplet stretches the neck. */}
        <span className="switch-view-blob switch-view-blob--lead" />
        <span className="switch-view-blob switch-view-blob--trail">
          <span className="switch-view-blob-shape" />
        </span>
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
  );
}
