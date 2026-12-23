import type { ReactNode } from "react";
import { EngineeringStage } from "./EngineeringStage";
import { ENGINEERING_PROJECTS, type EngineeringProject } from "./projects";
import "./Engineering.css";

// --- PUBLIC TYPES ---

export interface EngineeringMedia {
  src: string;
  alt: string;
}

export interface EngineeringProps {
  /** Section heading rendered inside the embedded TitleBand. */
  title?: string;
  /** Top-right monospace filler eyebrow inside the stage. */
  eyebrow?: string;
  /** Optional media for the right-hand frame; renders a sharp skeleton when omitted. */
  media?: EngineeringMedia;
  /** Ordered list of engineering projects stacked below the intro sheet. */
  projects?: readonly EngineeringProject[];
  /** Optional additional stage content rendered below the sheet stack. */
  children?: ReactNode;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

export const DEFAULT_ENGINEERING_TITLE = "From Idea to Engineering";
export const DEFAULT_ENGINEERING_EYEBROW =
  "IDEATE. THOUGHT. CONTRIBUTE INTO THE WORLD";

/**
 * Full-height section below About with an embedded `TitleBand`, an intro stage
 * with `SwitchView` (`sheet` / `grid`), and either `SheetStack` or
 * `EngineeringLayoutGrid` for the engineering projects.
 */
export function Engineering({
  title = DEFAULT_ENGINEERING_TITLE,
  eyebrow = DEFAULT_ENGINEERING_EYEBROW,
  media,
  projects = ENGINEERING_PROJECTS,
  children,
  className,
}: EngineeringProps) {
  return (
    <EngineeringStage
      title={title}
      eyebrow={eyebrow}
      media={media}
      projects={projects}
      className={className}
    >
      {children}
    </EngineeringStage>
  );
}
