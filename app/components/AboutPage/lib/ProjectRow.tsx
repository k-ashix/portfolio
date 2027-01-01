"use client";

import { useState, type ReactNode } from "react";
import {
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  FolderGit2Icon,
} from "lucide-react";
import beNoteIcon from "@/public/assets/projects/be-note.webp";
import eduBabuIcon from "@/public/assets/projects/edu-babu.webp";
import windhawkIcon from "@/public/assets/projects/windhawk.png";
import type { AboutInlineLink, AboutProjectEntry } from "./aboutPageData";
import { ProjectLinks, ProjectPrimaryLink } from "./ProjectLinks";

function renderLinkedText(
  text: string,
  inlineLinks?: readonly AboutInlineLink[]
): ReactNode {
  if (!inlineLinks || inlineLinks.length === 0) return text;

  const escaped = inlineLinks
    .map((link) => link.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(${escaped.join("|")})`, "g");
  const linkMap = new Map(inlineLinks.map((link) => [link.label, link.href]));

  return text.split(pattern).map((part, index) => {
    const href = linkMap.get(part);
    if (!href) return part;

    return (
      <a
        key={`${part}-${index}`}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-[var(--about-line-strong)] underline-offset-[3px] transition-colors duration-150 hover:text-[var(--theme-fg)] hover:decoration-current focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]"
      >
        {part}
      </a>
    );
  });
}

interface ProjectRowProps {
  project: AboutProjectEntry;
}

/**
 * Collapsible project row with a centered icon rail, full-width header divider
 * inside the rail, and full-width expanded body (description, highlights, chips, and links).
 */
export function ProjectRow({ project }: ProjectRowProps) {
  const [expanded, setExpanded] = useState(false);
  const isPortfolio = project.id === "portfolio";
  const isBeNote = project.id === "be-note";
  const maskUrl =
    project.id === "edu-babu"
      ? eduBabuIcon.src
      : isBeNote
        ? beNoteIcon.src
        : project.id === "windhawk"
          ? windhawkIcon.src
          : null;
  const hasHighlights = Boolean(
    project.highlights && project.highlights.length > 0
  );

  return (
    <li className="about-row-divider relative z-10 w-full">
      <div className="flex flex-col">
        <div
          className={`about-project-header flex items-stretch ${
            expanded ? "about-project-header-open" : ""
          }`}
        >
          <div
            className="flex w-16 shrink-0 items-center justify-center border-r border-dashed sm:w-20"
            style={{ borderColor: "var(--about-line-strong)" }}
            aria-hidden="true"
          >
            {isPortfolio ? (
              <span
                className="inline-flex h-7 w-7 select-none items-center justify-center text-[1.45rem] font-extrabold leading-none tracking-[-0.04em] text-[var(--theme-fg)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                A
              </span>
            ) : maskUrl ? (
              <span
                className={
                  isBeNote
                    ? "about-icon-mask-alpha inline-block h-10 w-10 scale-125"
                    : "about-icon-mask inline-block h-7 w-7"
                }
                style={{
                  maskImage: `url(${maskUrl})`,
                  WebkitMaskImage: `url(${maskUrl})`,
                }}
              />
            ) : (
              <span className="about-icon-tile">
                <FolderGit2Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="flex min-w-0 flex-1 touch-manipulation select-none flex-col gap-0.5 border-0 bg-transparent p-0 text-left text-inherit cursor-pointer [-webkit-touch-callout:none] focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)]"
            >
              <h3 className="about-item-title m-0">{project.name}</h3>
              <p className="about-meta m-0">
                {project.category.includes("∞") ? (
                  <>
                    {project.category.replace("∞", "")}
                    <span className="about-infinity">∞</span>
                  </>
                ) : (
                  project.category
                )}
              </p>
            </button>

            <div className="flex shrink-0 items-center gap-1.5">
              {!expanded ? <ProjectPrimaryLink project={project} /> : null}

              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={expanded}
                aria-label={
                  expanded
                    ? `Collapse ${project.name} details`
                    : `Expand ${project.name} details`
                }
                className="about-project-icon-btn"
              >
                {expanded ? (
                  <ChevronsDownUpIcon
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronsUpDownIcon
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          </div>
        </div>

        <div
          className="about-collapsible"
          data-open={expanded ? "true" : "false"}
          aria-hidden={!expanded}
          inert={!expanded}
        >
          <div className="about-collapsible-inner">
            <div className="flex flex-col gap-3 px-4 py-4 sm:px-5">
              <p className="about-prose m-0">
                {renderLinkedText(project.description, project.inlineLinks)}
              </p>

              {hasHighlights ? (
                <ul className="m-0 flex list-disc flex-col gap-1.5 pl-4">
                  {project.highlights!.map((item) => (
                    <li key={item} className="about-prose m-0">
                      {renderLinkedText(item, project.inlineLinks)}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <ul
                  aria-label={`${project.name} technologies`}
                  className="m-0 flex list-none flex-wrap gap-1.5 p-0"
                >
                  {project.languages.map((lang) => (
                    <li key={lang} className="about-chip about-chip-muted">
                      {lang}
                    </li>
                  ))}
                </ul>

                <ProjectLinks project={project} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
