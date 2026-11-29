"use client";
/* eslint-disable @next/next/no-img-element */

import React from "react";
import type { FooterProps } from "./types";
import { DEFAULT_PROJECTS, useSlotsRotation } from "./state";
import { UiLogo } from "./ui-logo";
import "./Footer.css";

export function FooterCore({
  projects = DEFAULT_PROJECTS,
  copyrightText = "© Copyright 2025 — 2026  ASHIX",
  showProjectTitles = false,
  brandLogo,
  enableAudioFeedback = true,
  className = "",
  onProjectClick,
}: FooterProps) {
  const {
    slots,
    visibleIndex,
    hoveredIndex,
    isPointer,
    onSlotEnter,
    onSlotsLeave,
  } = useSlotsRotation(projects, enableAudioFeedback);

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReduced ? "auto" : "smooth",
      });
    }
  };

  return (
    <footer
      className={`the-footer relative flex w-full flex-col justify-end bg-black pt-12 pb-8 text-white md:pt-20 md:pb-10 ${className}`}
    >
      {/* Interactive Slots / Cursor Reveal Section */}
      <div
        className={`footer-cells the-footer__slots group relative grid h-[16.25rem] w-full grid-cols-4 gap-[0.3125rem] px-[1.625rem] max-[767px]:h-48 max-[767px]:grid-cols-2 ${
          isPointer ? "is-pointer" : ""
        }`}
        onMouseLeave={onSlotsLeave}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            onSlotsLeave();
          }
        }}
      >
        {slots.map((project, index) => {
          const isVisible = index === visibleIndex;
          const isHovered = index === hoveredIndex;
          const cellClassName = `footer-cells__cell relative block h-full select-none outline-none ${
            isVisible ? "is-visible" : ""
          } ${isHovered ? "is-hovered" : ""}`;

          const cellBody = (
            <>
              {showProjectTitles && project?.name && (
                <span className="footer-cells__title pointer-events-none absolute bottom-[calc(100%+0.625rem)] left-[0.0625rem] whitespace-nowrap text-[0.75rem] font-medium text-white opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.45,0,0.55,1)] group-[.is-pointer]:duration-[120ms]">
                  {project.name}
                </span>
              )}

              <span className="footer-cells__frame relative block h-full w-full overflow-hidden bg-black">
                {project?.video ? (
                  <video
                    src={project.video}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="footer-cells__video absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.45,0,0.55,1)] group-[.is-pointer]:duration-[120ms]"
                  />
                ) : project?.image ? (
                  <img
                    src={project.image}
                    alt={project.name}
                    loading="lazy"
                    className="footer-cells__image absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.45,0,0.55,1)] group-[.is-pointer]:duration-[120ms]"
                  />
                ) : null}
              </span>
            </>
          );

          if (!project) {
            return (
              <div
                key={`empty-slot-${index}`}
                aria-hidden="true"
                onMouseEnter={() => onSlotEnter(index)}
                className={cellClassName}
              >
                {cellBody}
              </div>
            );
          }

          return (
            <a
              key={`${project.id}-${index}`}
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (onProjectClick) {
                  e.preventDefault();
                  onProjectClick(project, index);
                }
              }}
              onMouseEnter={() => onSlotEnter(index)}
              onFocus={() => onSlotEnter(index)}
              className={cellClassName}
            >
              {cellBody}
            </a>
          );
        })}
      </div>

      {/* Bottom Bar: Logo, Copyright & Back to Top */}
      <div className="the-footer__bottom-row z-10 mt-8 flex items-end justify-between px-[1.625rem]">
        <div className="flex max-w-sm flex-col gap-2.5 pl-2 sm:pl-0">
          <div className="the-footer__logo">{brandLogo || <UiLogo />}</div>
          <p className="the-footer__copyright whitespace-pre-line text-[0.75rem] font-normal leading-[1.0625rem] tracking-tight text-white/80">
            {copyrightText}
          </p>
        </div>

        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll back to top"
          className="the-footer__top flex h-[2.125rem] w-[2.125rem] items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-200 hover:bg-white hover:text-black max-[767px]:hidden"
        >
          <svg
            viewBox="0 0 12 12"
            className="the-footer__top-arrow h-3 w-3 fill-none stroke-current stroke-[1.5]"
          >
            <path
              d="M6 10V2M6 2L2 6M6 2L10 6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </footer>
  );
}
