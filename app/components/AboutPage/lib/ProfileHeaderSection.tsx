import Image from "next/image";
import {
  BadgeCheckIcon,
  ClockIcon,
  Code2Icon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from "lucide-react";
import { Tooltip } from "@/app/components/Tooltip";
import { SITE_SEO } from "@/app/lib/site-seo";
import { Suspense } from "react";
import { getCachedContributions } from "./getCachedContributions";
import {
  GitHubContributions,
  GitHubContributionsFallback,
} from "./GitHubContributions";
import { LocalTimeStatus } from "./LocalTimeStatus";
import { ProfileTaglineRotator } from "./ProfileTaglineRotator";

const SOCIAL_LINKS = [
  {
    id: "x",
    label: "X",
    href: "https://x.com/k_ashix",
    glyph: (
      <svg
        viewBox="0 0 24 24"
        width={14}
        height={14}
        fill="currentColor"
        aria-hidden="true"
        className="block h-3.5 w-3.5"
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/k-ashix",
    glyph: (
      <svg
        viewBox="0 0 24 24"
        width={14}
        height={14}
        fill="currentColor"
        aria-hidden="true"
        className="block h-3.5 w-3.5"
      >
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
    ),
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/ashix/",
    glyph: (
      <svg
        viewBox="0 0 24 24"
        width={14}
        height={14}
        fill="currentColor"
        aria-hidden="true"
        className="block h-3.5 w-3.5"
      >
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
] as const;

/**
 * Top blueprint profile section for /about matching the reference structure:
 * circular avatar placeholder, identity strip, quick-info matrix, social tiles,
 * and a neutral GitHub activity grid placeholder ready for live data.
 */
export function ProfileHeaderSection() {
  return (
    <>
      {/* --- TOP SPACER BAND --- */}
      <div
        className="drafting-band relative z-10 hidden sm:block"
        aria-hidden="true"
      >
        <div className="drafting-rail h-16" />
      </div>
      {/* --- TOP SPACER BAND (END) --- */}

      {/* --- IDENTITY HERO --- */}
      <section aria-label="Profile" className="drafting-band relative z-10">
        <div className="drafting-rail flex flex-row items-stretch">
          <div
            className="flex w-[7.75rem] shrink-0 items-center justify-center border-r p-2 sm:w-[11rem]"
            style={{ borderColor: "var(--about-line)" }}
          >
            <div className="about-avatar-circle">
              <Image
                src="/ashix.dark.webp"
                alt="Ashish Kumar"
                width={160}
                height={160}
                preload
                fetchPriority="high"
                loading="eager"
                className="h-full w-full origin-[50%_4%] scale-[1.62] object-cover object-top"
              />
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-end">
            <div
              className="flex items-center gap-1.5 border-t px-3 py-1.5 sm:gap-2 sm:px-5"
              style={{ borderColor: "var(--about-line)" }}
            >
              <h1 className="about-profile-name m-0 truncate">Ashish Kumar</h1>
              <BadgeCheckIcon
                className="h-4 w-4 shrink-0 text-[var(--theme-fg)] sm:h-[1.125rem] sm:w-[1.125rem]"
                fill="currentColor"
                stroke="var(--theme-bg)"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </div>

            <div
              className="border-t px-3 py-2 sm:px-5"
              style={{ borderColor: "var(--about-line)" }}
            >
              <ProfileTaglineRotator />
            </div>
          </div>
        </div>
      </section>
      {/* --- IDENTITY HERO (END) --- */}

      <div className="drafting-hatch-band relative z-10" aria-hidden="true">
        <div className="drafting-rail h-full" />
      </div>

      {/* --- QUICK INFO --- */}
      <section
        aria-label="Contact details"
        className="drafting-band relative z-10"
      >
        <div className="drafting-rail">
          <div className="grid grid-cols-1 gap-3 px-4 py-4 sm:grid-cols-2 sm:gap-0 sm:p-0">
            <div className="order-1 flex items-center gap-3 sm:col-start-1 sm:row-start-1 sm:px-5 sm:pt-4 sm:pb-1.5">
              <span className="about-icon-tile" aria-hidden="true">
                <Code2Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <span className="about-colophon-value">
                FDD | FDE &mdash; Design &amp; Engineering
              </span>
            </div>

            <div
              className="hidden sm:col-start-2 sm:row-start-1 sm:block sm:border-l sm:border-dashed"
              style={{ borderColor: "var(--about-line-strong)" }}
              aria-hidden="true"
            />

            <div className="order-2 flex items-center gap-3 sm:col-start-1 sm:row-start-2 sm:px-5 sm:py-1.5">
              <span className="about-icon-tile" aria-hidden="true">
                <MapPinIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <Tooltip label="Visit" placement="top" align="start" touchToggle>
                <a
                  href="https://www.google.com/maps/place/Deoghar,+Jharkhand/@24.474035,86.6796075,14z/data=!3m1!4b1!4m6!3m5!1s0x39f116280f130f01:0xed8ba5a38d873e4b!8m2!3d24.485179!4d86.694785!16zL20vMDVrZm1u?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="about-colophon-value about-link no-underline"
                >
                  Jharkhand, India
                </a>
              </Tooltip>
            </div>

            <div
              className="order-3 flex items-center gap-3 sm:col-start-2 sm:row-start-2 sm:border-l sm:border-dashed sm:px-5 sm:py-1.5"
              style={{ borderColor: "var(--about-line-strong)" }}
            >
              <span className="about-icon-tile" aria-hidden="true">
                <ClockIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <LocalTimeStatus />
            </div>

            <div className="order-4 flex items-center gap-3 sm:col-start-1 sm:row-start-3 sm:px-5 sm:pt-1.5 sm:pb-4">
              <span className="about-icon-tile" aria-hidden="true">
                <MailIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <a
                href={`mailto:${SITE_SEO.email}`}
                className="about-colophon-value about-link min-w-0 [overflow-wrap:anywhere] no-underline"
              >
                {SITE_SEO.email}
              </a>
            </div>

            <div
              className="order-5 flex items-center gap-3 sm:col-start-2 sm:row-start-3 sm:border-l sm:border-dashed sm:px-5 sm:pt-1.5 sm:pb-4"
              style={{ borderColor: "var(--about-line-strong)" }}
            >
              <span className="about-icon-tile" aria-hidden="true">
                <PhoneIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <a
                href="tel:+918434843602"
                className="about-colophon-value about-link tabular-nums no-underline"
              >
                +91 84348 43602
              </a>
            </div>
          </div>
        </div>
      </section>
      {/* --- QUICK INFO (END) --- */}

      {/* --- SOCIAL STRIP (FULL-BLEED DIVIDERS) --- */}
      <section
        aria-label="Social links"
        className="drafting-band relative z-10"
      >
        <div className="drafting-rail relative flex items-center gap-2 px-4 py-3.5 sm:px-5">
          <span
            className="about-follow-note pointer-events-none hidden lg:flex"
            aria-hidden="true"
          >
            <span>follow me</span>
            <svg
              width="26"
              height="24"
              viewBox="0 0 26 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="block"
            >
              <path d="M2 2c1 10 8 15 21 16" />
              <path d="M18 13l5 5-5 4" />
            </svg>
          </span>

          {SOCIAL_LINKS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.label}
              className="about-social-tile"
            >
              {item.glyph}
            </a>
          ))}
        </div>
      </section>
      {/* --- SOCIAL STRIP (END) --- */}

      {/* --- GITHUB CONTRIBUTIONS --- */}
      <section
        aria-label="Contributions"
        className="drafting-band relative z-10"
      >
        <div className="drafting-rail">
          <Suspense
            fallback={
              <GitHubContributionsFallback githubProfileUrl="https://github.com/k-ashix" />
            }
          >
            <GitHubContributions
              username="k-ashix"
              contributions={getCachedContributions("k-ashix")}
              githubProfileUrl="https://github.com/k-ashix"
            />
          </Suspense>
        </div>
      </section>
      {/* --- GITHUB CONTRIBUTIONS (END) --- */}

      <div className="drafting-hatch-band relative z-10" aria-hidden="true">
        <div className="drafting-rail h-full" />
      </div>
    </>
  );
}
