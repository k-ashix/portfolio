"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  DownloadIcon,
  GlobeIcon,
  Link2Icon,
} from "lucide-react";
import { Tooltip } from "@/app/components/Tooltip";
import githubIcon from "@/assets/images/stack-icons/icons/color/github.svg";
import type { AboutProjectEntry } from "./aboutPageData";

function hasCaseStudy(project: AboutProjectEntry): boolean {
  return project.id !== "portfolio" || Boolean(project.caseStudyHref);
}

/**
 * Single priority-ordered action link for collapsed project headers:
 * Live -> Release -> GitHub -> Case study.
 */
export function ProjectPrimaryLink({
  project,
}: {
  project: AboutProjectEntry;
}) {
  if (project.liveUrl) {
    return (
      <Tooltip label="Live" placement="top" align="end" touchToggle>
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${project.name} live site`}
          className="about-project-icon-btn"
        >
          <Link2Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </Tooltip>
    );
  }

  if (project.downloadUrl) {
    return (
      <Tooltip label="Release" placement="top" align="end" touchToggle>
        <a
          href={project.downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${project.name} release`}
          className="about-project-icon-btn"
        >
          <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </Tooltip>
    );
  }

  if (project.codeRepository) {
    return (
      <Tooltip label="GitHub" placement="top" align="end" touchToggle>
        <a
          href={project.codeRepository}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${project.name} on GitHub`}
          className="about-project-icon-btn"
        >
          <Image
            src={githubIcon}
            alt=""
            width={14}
            height={14}
            loading="eager"
            unoptimized
            draggable={false}
            className="about-cap-mono-invert block h-3.5 w-3.5 shrink-0 select-none"
          />
        </a>
      </Tooltip>
    );
  }

  if (hasCaseStudy(project)) {
    return (
      <Tooltip
        label={project.caseStudyHref ? "Visit" : "Case study"}
        placement="top"
        align="end"
        touchToggle
      >
        <Link
          href={project.caseStudyHref ?? `/?work=${project.id}`}
          aria-label={
            project.caseStudyHref
              ? `Visit ${project.name}`
              : `${project.name} case study`
          }
          className="about-project-icon-btn"
        >
          <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </Tooltip>
    );
  }

  return null;
}

/**
 * Compact chip-styled link group rendered inside the expanded project row.
 */
export function ProjectLinks({ project }: { project: AboutProjectEntry }) {
  const showCaseStudy = hasCaseStudy(project);
  const hasAny =
    showCaseStudy ||
    Boolean(project.liveUrl) ||
    Boolean(project.codeRepository) ||
    Boolean(project.downloadUrl);

  if (!hasAny) return null;

  return (
    <ul
      aria-label={`${project.name} links`}
      className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0"
    >
      {showCaseStudy ? (
        <li>
          <Link
            href={project.caseStudyHref ?? `/?work=${project.id}`}
            aria-label={
              project.caseStudyHref
                ? `Visit ${project.name}`
                : `${project.name} case study`
            }
            className="about-chip about-project-chip-link no-underline"
          >
            <ArrowUpRightIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{project.caseStudyHref ? "Visit" : "Case study"}</span>
          </Link>
        </li>
      ) : null}

      {project.liveUrl ? (
        <li>
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${project.name} live site`}
            className="about-chip about-project-chip-link no-underline"
          >
            <GlobeIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Live</span>
          </a>
        </li>
      ) : null}

      {project.codeRepository ? (
        <li>
          <a
            href={project.codeRepository}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${project.name} on GitHub`}
            className="about-chip about-project-chip-link no-underline"
          >
            <Image
              src={githubIcon}
              alt=""
              width={12}
              height={12}
              loading="eager"
              unoptimized
              draggable={false}
              className="about-cap-mono-invert block h-3 w-3 shrink-0 select-none"
            />
            <span>GitHub</span>
          </a>
        </li>
      ) : null}

      {project.downloadUrl ? (
        <li>
          <a
            href={project.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${project.name} release`}
            className="about-chip about-project-chip-link no-underline"
          >
            <DownloadIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Release</span>
          </a>
        </li>
      ) : null}
    </ul>
  );
}
