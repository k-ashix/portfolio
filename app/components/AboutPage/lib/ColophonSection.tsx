import Link from "next/link";
import { AshixSignature } from "@/app/components/BrandMark";
import { SITE_SEO } from "@/app/lib/site-seo";

interface ColophonSectionProps {
  projectCount: number;
}

const STACK_ITEMS = [
  "next@16.4.6",
  "react@19.3.0",
  "tailwindcss@4.3.3",
  "typescript@^7",
  "three@^0.187.0",
] as const;

const INSPIRED_BY_LEFT = [
  "Awwwards.com",
  "chanhdai.com",
  "Devouring Details",
  "Making Software",
] as const;

const INSPIRED_BY_RIGHT = [
  "Scrolly & Storytelling",
  "Lenis",
  "Heronai.com",
] as const;

const AGENT_LINKS = [
  { label: "llms.txt", href: "/llms.txt" },
  { label: "sitemap.xml", href: "/sitemap.xml" },
] as const;

const SOCIAL_LINKS = [
  { label: "X", href: "https://x.com/k_ashix" },
  { label: "GitHub", href: "https://github.com/k-ashix" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/ashix/" },
  { label: "Instagram", href: "https://www.instagram.com/k.ashix/" },
] as const;

const BUILD_VERSION = "1.26.1228";
const BUILD_DATE = "2026-12-28";

const LINK_CLASS =
  "inline-block w-fit underline decoration-[var(--about-line-strong)] underline-offset-[3px] transition-colors duration-150 hover:text-[var(--theme-fg)] hover:decoration-current focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]";

function CellLabel({ children }: { children: string }) {
  return <span className="about-colophon-label m-0 uppercase">{children}</span>;
}

/**
 * Editorial colophon matching the /about blueprint grid:
 * site summary, metadata strip, package stack, analytics, agent routes,
 * inspirations, social links, and signature approval cell.
 */
export function ColophonSection({ projectCount }: ColophonSectionProps) {
  return (
    <section
      id="colophon"
      aria-label="Colophon"
      className="drafting-band drafting-band-end relative z-10 scroll-mt-20"
    >
      <div className="drafting-rail flex flex-col">
        {/* --- SITE SUMMARY --- */}
        <div
          className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-b px-4 py-3 sm:px-5"
          style={{ borderColor: "var(--about-line)" }}
        >
          <span className="about-item-title m-0 text-[0.9rem]">
            {SITE_SEO.brand}
          </span>
          {/* TODO: Refine colophon summary line later (cinematic / storytelling wording). */}
          <span className="about-prose m-0 text-[0.84rem]">
            A pixel-perfect dev portfolio.
          </span>
        </div>
        {/* --- SITE SUMMARY (END) --- */}

        {/* --- METADATA ROW 1 --- */}
        <div
          className="grid grid-cols-2 border-b sm:grid-cols-4"
          style={{ borderColor: "var(--about-line)" }}
        >
          <div
            className="flex flex-col gap-1 border-r border-b px-4 py-2.5 sm:border-b-0 sm:px-5 sm:py-3"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Crafted by</CellLabel>
            <a
              href="https://github.com/k-ashix"
              target="_blank"
              rel="noopener noreferrer"
              className={`about-colophon-value ${LINK_CLASS}`}
            >
              @k-ashix
            </a>
          </div>

          <div
            className="flex flex-col gap-1 border-b px-4 py-2.5 sm:border-r sm:border-b-0 sm:px-5 sm:py-3"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Build</CellLabel>
            <span className="about-colophon-value tabular-nums">
              {BUILD_VERSION}
            </span>
          </div>

          <div
            className="flex flex-col gap-1 border-r px-4 py-2.5 sm:px-5 sm:py-3"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Build date</CellLabel>
            <span className="about-colophon-value tabular-nums">
              {BUILD_DATE}
            </span>
          </div>

          <div className="flex flex-col gap-1 px-4 py-2.5 sm:px-5 sm:py-3">
            <CellLabel>Projects</CellLabel>
            <span className="about-colophon-value tabular-nums">
              {projectCount} items
            </span>
          </div>
        </div>
        {/* --- METADATA ROW 1 (END) --- */}

        {/* --- METADATA ROW 2 --- */}
        <div
          className="grid grid-cols-2 border-b sm:grid-cols-4"
          style={{ borderColor: "var(--about-line)" }}
        >
          <div
            className="flex flex-col gap-1 border-r border-b px-4 py-2.5 sm:border-b-0 sm:px-5 sm:py-3"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Deployed on</CellLabel>
            {/* TODO: Replace placeholder once production deployment platform is live. */}
            <span
              className="about-colophon-value text-[var(--theme-muted)]"
              aria-label="To be added"
            >
              &mdash;
            </span>
          </div>

          <div
            className="flex flex-col gap-1 border-b px-4 py-2.5 sm:border-r sm:border-b-0 sm:px-5 sm:py-3"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Source code</CellLabel>
            <a
              href="https://github.com/k-ashix"
              target="_blank"
              rel="noopener noreferrer"
              className={`about-colophon-value ${LINK_CLASS}`}
            >
              GitHub
            </a>
          </div>

          <div
            className="flex flex-col gap-1 border-r px-4 py-2.5 sm:px-5 sm:py-3"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>License</CellLabel>
            <span className="about-colophon-value">All Rights Reserved</span>
          </div>

          <div className="flex flex-col gap-1 px-4 py-2.5 sm:px-5 sm:py-3">
            <CellLabel>Typeface</CellLabel>
            <span className="about-colophon-value">
              Jost <span className="text-[var(--theme-muted)]">|</span> Inter
            </span>
          </div>
        </div>
        {/* --- METADATA ROW 2 (END) --- */}

        {/* --- STACK, ANALYTICS & FOR AGENTS --- */}
        <div
          className="grid grid-cols-2 border-b sm:grid-cols-4"
          style={{ borderColor: "var(--about-line)" }}
        >
          <div
            className="col-span-2 flex flex-col gap-1.5 border-b px-4 py-3.5 sm:border-r sm:border-b-0 sm:px-5 sm:py-4"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Stack</CellLabel>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {STACK_ITEMS.map((item) => (
                <li key={item} className="about-colophon-value tabular-nums">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div
            className="flex flex-col gap-1.5 border-r px-4 py-3.5 sm:px-5 sm:py-4"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Analytics</CellLabel>
            {/* TODO: Replace placeholder once analytics provider is configured. */}
            <span
              className="about-colophon-value text-[var(--theme-muted)]"
              aria-label="To be added"
            >
              &mdash;
            </span>
          </div>

          <div className="flex flex-col gap-1.5 px-4 py-3.5 sm:px-5 sm:py-4">
            <CellLabel>For agents</CellLabel>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {AGENT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`about-colophon-value ${LINK_CLASS}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {/* --- STACK, ANALYTICS & FOR AGENTS (END) --- */}

        {/* --- INSPIRED BY, SOCIAL & APPROVED BY --- */}
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <div
            className="col-span-2 flex flex-col gap-1.5 border-b px-4 py-3.5 sm:border-r sm:border-b-0 sm:px-5 sm:py-4"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Inspired by</CellLabel>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1">
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {INSPIRED_BY_LEFT.map((name) => (
                  <li key={name} className="about-colophon-value">
                    {name}
                  </li>
                ))}
              </ul>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {INSPIRED_BY_RIGHT.map((name) => (
                  <li key={name} className="about-colophon-value">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div
            className="flex flex-col gap-1.5 border-r px-4 py-3.5 sm:px-5 sm:py-4"
            style={{ borderColor: "var(--about-line)" }}
          >
            <CellLabel>Social</CellLabel>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.href}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`about-colophon-value ${LINK_CLASS}`}
                  >
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
            <CellLabel>Approved by</CellLabel>
            <div className="flex flex-col gap-1.5">
              <AshixSignature className="w-28 max-w-full sm:w-32" />
              <div
                className="border-t pt-1.5"
                style={{ borderColor: "var(--about-line)" }}
              >
                <span className="about-item-title text-[0.78rem] uppercase tracking-[0.04em]">
                  Ashish Kumar
                </span>
              </div>
            </div>
          </div>
        </div>
        {/* --- INSPIRED BY, SOCIAL & APPROVED BY (END) --- */}
      </div>
    </section>
  );
}
