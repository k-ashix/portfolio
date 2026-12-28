"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { interceptAboutExitClick } from "@/app/lib/about-route-transition";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import type { FooterProps } from "./types";
import { DEFAULT_PROJECTS, useSlotsRotation } from "./state";
import {
  FOOTER_CONNECT_LINKS,
  FOOTER_CONTACT,
  FOOTER_EXPLORE_LINKS,
  type FooterNavLink,
} from "./footerConfig";
import { UiLogo } from "./ui-logo";
import "./Footer.css";

interface FooterLinkColumnProps {
  heading: string;
  links: ReadonlyArray<FooterNavLink>;
  onHomeClick?: () => void;
}

function FooterLinkColumn({
  heading,
  links,
  onHomeClick,
}: FooterLinkColumnProps) {
  const router = useRouter();

  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-[0.8125rem] font-normal tracking-normal text-white/50">
        {heading}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {links.map((item) => {
          const isExternal = Boolean(item.href?.startsWith("http"));
          return (
            <li key={item.id}>
              {item.href ? (
                isExternal ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="the-footer__link inline-block text-[0.9375rem] font-medium leading-snug text-white/90"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    onClick={(e) => {
                      if (
                        item.href === "/" &&
                        typeof window !== "undefined" &&
                        window.location.pathname === "/" &&
                        onHomeClick
                      ) {
                        e.preventDefault();
                        onHomeClick();
                        return;
                      }
                      if (item.href) {
                        interceptAboutExitClick(e, item.href, router);
                      }
                    }}
                    className="the-footer__link inline-block text-[0.9375rem] font-medium leading-snug text-white/90"
                  >
                    {item.label}
                  </Link>
                )
              ) : (
                <span className="the-footer__link the-footer__link--pending inline-block cursor-default text-[0.9375rem] font-medium leading-snug text-white/60">
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Intentionally disabled: UiLogo kept in module but hidden while ASHIX copyright and PostFooter carry the mark.
const SHOW_FOOTER_LOGO = false;

export function FooterCore({
  projects = DEFAULT_PROJECTS,
  copyrightText = "© Copyright 2026 — 2027  ASHIX",
  showProjectTitles = false,
  brandLogo,
  enableAudioFeedback = true,
  className = "",
  showSlots = true,
  showBackToHome = false,
  onProjectClick,
}: FooterProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const router = useRouter();
  const { scrollTo } = useSmoothScroll();
  const {
    slots,
    visibleIndex,
    hoveredIndex,
    isPointer,
    isMobile,
    mobileProject,
    onSlotEnter,
    onSlotsLeave,
  } = useSlotsRotation(projects, enableAudioFeedback);

  const [emailClicked, setEmailClicked] = useState(false);
  const emailClickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (emailClickTimerRef.current !== null) {
        window.clearTimeout(emailClickTimerRef.current);
      }
    };
  }, []);

  const handleEmailClick = () => {
    setEmailClicked(true);
    if (emailClickTimerRef.current !== null) {
      window.clearTimeout(emailClickTimerRef.current);
    }
    emailClickTimerRef.current = window.setTimeout(() => {
      setEmailClicked(false);
      emailClickTimerRef.current = null;
    }, 2000);
  };

  const scrollToTop = () => {
    scrollTo(0, { immediate: true });
  };

  return (
    <footer
      id="contact"
      className={`the-footer relative flex w-full flex-col justify-end bg-black pt-4 pb-6 text-white md:pt-6 md:pb-8 ${className}`}
    >
      {/* Interactive Slots / Cursor Reveal Section (4-col hover on desktop; 1-slot 2s loop on mobile) */}
      {showSlots && (
        <div
          className={`footer-cells the-footer__slots group relative grid h-[16.25rem] w-full grid-cols-4 gap-[0.3125rem] max-[767px]:h-48 max-[767px]:grid-cols-1 ${
            isPointer ? "is-pointer" : ""
          }`}
          onMouseLeave={onSlotsLeave}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              onSlotsLeave();
            }
          }}
        >
          {slots.map((slotProject, index) => {
            const isMobileActiveSlot = isMobile && index === 0;
            const project = isMobileActiveSlot ? mobileProject : slotProject;
            const isVisible = isMobileActiveSlot
              ? Boolean(project)
              : index === visibleIndex;
            const isHovered = !isMobile && index === hoveredIndex;
            const cellClassName = `footer-cells__cell relative block h-full select-none outline-none ${
              index > 0 ? "max-[767px]:hidden" : ""
            } ${isMobileActiveSlot ? "is-mobile-active" : ""} ${
              isVisible ? "is-visible" : ""
            } ${isHovered ? "is-hovered" : ""}`;

            const renderMedia = (targetProject: NonNullable<typeof project>) =>
              targetProject.video ? (
                <video
                  src={targetProject.video}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="footer-cells__video absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.45,0,0.55,1)] group-[.is-pointer]:duration-[120ms]"
                />
              ) : targetProject.image ? (
                <img
                  src={targetProject.image}
                  alt={targetProject.name}
                  loading="lazy"
                  className="footer-cells__image absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.45,0,0.55,1)] group-[.is-pointer]:duration-[120ms]"
                />
              ) : null;

            const cellBody = (
              <>
                {showProjectTitles && project?.name && (
                  <span className="footer-cells__title pointer-events-none absolute bottom-[calc(100%+0.625rem)] left-[0.0625rem] whitespace-nowrap text-[0.75rem] font-medium text-white opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.45,0,0.55,1)] group-[.is-pointer]:duration-[120ms]">
                    {project.name}
                  </span>
                )}

                <span className="footer-cells__frame relative block h-full w-full overflow-hidden bg-black">
                  {isMobileActiveSlot && project ? (
                    <AnimatePresence mode="wait" initial={false}>
                      <m.span
                        key={project.id}
                        initial={
                          reducedMotion ? false : { opacity: 0, scale: 1.015 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reducedMotion ? undefined : { opacity: 0 }}
                        transition={{
                          duration: reducedMotion ? 0 : 0.65,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute inset-0 block h-full w-full"
                      >
                        {renderMedia(project)}
                      </m.span>
                    </AnimatePresence>
                  ) : project ? (
                    renderMedia(project)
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
                aria-label={!showProjectTitles ? project.name : undefined}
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
      )}

      {/* Contact & Navigation Band (aligns with 4-column slot grid on desktop) */}
      <div className="the-footer__content z-10 mt-6 grid grid-cols-1 gap-8 px-[1.625rem] md:grid-cols-4 md:items-start md:gap-[0.3125rem]">
        <div className="flex min-w-0 flex-col gap-3.5 md:col-span-2 md:pr-8">
          <a
            href={`mailto:${FOOTER_CONTACT.email}`}
            onClick={handleEmailClick}
            data-clicked={emailClicked ? "true" : undefined}
            className="the-footer__cta inline-flex max-w-full w-fit items-center gap-2.5 text-[clamp(0.9375rem,4.4vw,1.5rem)] font-medium leading-tight tracking-[-0.02em] text-white sm:gap-3 md:gap-4 md:text-[clamp(1.5rem,2.6vw,2.375rem)]"
          >
            <span className="min-w-0">{FOOTER_CONTACT.email}</span>
            <span
              aria-hidden="true"
              className="the-footer__cta-badge inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-none sm:h-8 sm:w-8 md:h-10 md:w-10"
            >
              <svg
                viewBox="0 0 12 12"
                className="the-footer__cta-arrow h-3 w-3 fill-none stroke-current stroke-[1.5] md:h-3.5 md:w-3.5"
              >
                <path
                  d="M2 6H10M10 6L6.5 2.5M10 6L6.5 9.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </a>

          <p className="m-0 max-w-md text-[0.875rem] font-normal leading-relaxed text-white/60">
            {FOOTER_CONTACT.availabilityPrefix}
            <em className="the-footer__availability-italic">
              {FOOTER_CONTACT.availabilityEmphasis}
            </em>
            {FOOTER_CONTACT.availabilitySuffix}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:gap-12 md:col-span-2 md:gap-[0.3125rem]">
          <FooterLinkColumn
            heading="Explore"
            links={FOOTER_EXPLORE_LINKS}
            onHomeClick={scrollToTop}
          />
          <FooterLinkColumn heading="Connect" links={FOOTER_CONNECT_LINKS} />
        </div>
      </div>

      {/* Bottom Bar: Copyright & Back to Top */}
      <div className="the-footer__bottom-row z-10 mt-6 flex items-end justify-between px-[1.625rem] pt-6">
        <div className="flex max-w-sm flex-col gap-2.5 pl-2 sm:pl-0">
          {SHOW_FOOTER_LOGO && (
            <div className="the-footer__logo">{brandLogo || <UiLogo />}</div>
          )}
          <p className="the-footer__copyright whitespace-pre-line text-[0.6875rem] font-normal leading-4 tracking-tight text-white/80">
            {copyrightText}
          </p>
        </div>

        <div className="flex items-center gap-4 max-[767px]:hidden">
          {showBackToHome && (
            <Link
              href="/"
              onClick={(e) => interceptAboutExitClick(e, "/", router)}
              className="the-footer__home-btn text-[0.8125rem] font-medium tracking-tight"
            >
              <span aria-hidden="true" className="mr-1.5">
                &larr;
              </span>
              Back to home
            </Link>
          )}

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="the-footer__top flex h-10 w-10 items-center justify-center"
          >
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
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
      </div>
    </footer>
  );
}
