"use client";

import { useState } from "react";
import {
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  GraduationCapIcon,
} from "lucide-react";
import type { AboutEducationEntry } from "./aboutPageData";

interface EducationRowProps {
  entry: AboutEducationEntry;
  hasTopRule: boolean;
}

/**
 * Education entry row matching the /about blueprint feel:
 * full-bleed hairline divider, full-header hover highlight trigger,
 * L-shaped stem into the chip row, and collapsible topic chips/details.
 */
export function EducationRow({ entry, hasTopRule }: EducationRowProps) {
  const [expanded, setExpanded] = useState(false);
  const hasTags = Boolean(entry.tags && entry.tags.length > 0);
  const hasDetails = Boolean(entry.details && entry.details.length > 0);

  return (
    <li className={`relative z-10 w-full ${hasTopRule ? "drafting-band" : ""}`}>
      <div className="drafting-rail flex items-start gap-3 px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex flex-col items-center self-stretch">
          <span className="about-icon-tile mt-0.5" aria-hidden="true">
            <GraduationCapIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>

          {hasTags ? (
            <span className="about-edu-stem" aria-hidden="true" />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {hasDetails ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="about-edu-header-btn"
            >
              <div className="flex min-w-0 flex-col gap-1 text-left">
                <h3 className="about-item-title m-0">{entry.institution}</h3>
                <p className="about-meta m-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <span className="tabular-nums">{entry.period}</span>
                  <span className="about-meta-sep" aria-hidden="true" />
                  <span>{entry.degree}</span>
                  {entry.field ? (
                    <>
                      <span className="about-meta-sep" aria-hidden="true" />
                      <span>{entry.field}</span>
                    </>
                  ) : null}
                </p>
              </div>

              <span className="about-edu-chevron shrink-0" aria-hidden="true">
                {expanded ? (
                  <ChevronsDownUpIcon className="h-3.5 w-3.5" />
                ) : (
                  <ChevronsUpDownIcon className="h-3.5 w-3.5" />
                )}
              </span>
            </button>
          ) : (
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="about-item-title m-0">{entry.institution}</h3>
              <p className="about-meta m-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span className="tabular-nums">{entry.period}</span>
                <span className="about-meta-sep" aria-hidden="true" />
                <span>{entry.degree}</span>
                {entry.field ? (
                  <>
                    <span className="about-meta-sep" aria-hidden="true" />
                    <span>{entry.field}</span>
                  </>
                ) : null}
              </p>
            </div>
          )}

          {hasDetails ? (
            <div
              className="about-collapsible"
              data-open={expanded ? "true" : "false"}
              aria-hidden={!expanded}
              inert={!expanded}
            >
              <div className="about-collapsible-inner">
                <ul className="m-0 flex list-disc flex-col gap-1.5 pl-4 pb-1">
                  {entry.details!.map((item) => (
                    <li key={item.text} className="about-prose m-0">
                      {item.text}
                      {item.subItems && item.subItems.length > 0 ? (
                        <ul className="mt-1.5 flex list-[circle] flex-col gap-1 pl-5">
                          {item.subItems.map((sub) => (
                            <li key={sub} className="about-prose m-0">
                              {sub}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {hasTags ? (
            <ul
              aria-label={`${entry.degree} topics`}
              className="m-0 flex list-none flex-wrap gap-1.5 p-0 pt-0.5"
            >
              {entry.tags!.map((tag) => (
                <li key={tag} className="about-chip about-chip-muted">
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </li>
  );
}
