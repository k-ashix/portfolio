import Link from "next/link";
import { CompassIcon, LayersIcon } from "lucide-react";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { Footer } from "@/app/components/Footer";
import { ShadeToggleButton } from "@/app/components/CoverSheet";
import { AboutDoubleClickHome } from "./AboutDoubleClickHome";
import { ABOUT_PAGE_DATA, type AboutPageData } from "./aboutPageData";
import { CapabilitiesGrid } from "./CapabilitiesGrid";
import { ColophonSection } from "./ColophonSection";
import { EducationRow } from "./EducationRow";
import { ProfileHeaderSection } from "./ProfileHeaderSection";
import { ProjectRow } from "./ProjectRow";
import { SectionHeading } from "./SectionHeading";
import { TimeGreeting } from "./TimeGreeting";
import "./AboutPage.css";

// --- PUBLIC TYPES ---

export interface AboutPageProps {
  data?: AboutPageData;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

export function AboutPage({
  data = ABOUT_PAGE_DATA,
  className,
}: AboutPageProps) {
  return (
    <>
      <div className="about-shade-toggle">
        <ShadeToggleButton className="about-shade-btn" />
      </div>

      <AboutDoubleClickHome />

      <main
        className={`about-page relative isolate flex flex-1 flex-col ${className ?? ""}`}
      >
        <PaperTexture />

        {/* --- PROFILE HEADER --- */}
        <ProfileHeaderSection />
        {/* --- PROFILE HEADER (END) --- */}

        {/* --- GREETING & INTRO --- */}
        <section
          aria-labelledby="about-greeting-heading"
          className="about-band relative z-10"
        >
          <div className="about-heading-band">
            <div className="about-rail px-4 py-3.5 sm:px-5">
              <h2
                id="about-greeting-heading"
                className="about-section-heading m-0"
              >
                <TimeGreeting />
              </h2>
            </div>
          </div>

          <div className="about-rail px-4 py-5 sm:px-5 sm:py-6">
            {/* TODO: Placeholder copy — replace greeting intro bullets with final text once finalized. */}
            <ul className="m-0 flex list-disc flex-col gap-2.5 pl-4">
              <li className="about-prose m-0">
                I design and build calm, offline-first, and interactive software
                across Frontend Design &amp; Development (FDD) and
                Forward-Deployed Engineering (FDE) &mdash; since mid-2024.
              </li>
              <li className="about-prose m-0">
                I built{" "}
                <Link
                  href="/?work=edu-babu"
                  className="underline decoration-[var(--about-line-strong)] underline-offset-[3px] transition-colors duration-150 hover:text-[var(--theme-fg)] hover:decoration-current focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]"
                >
                  Edu Babu
                </Link>{" "}
                (offline-first rural education),{" "}
                <a
                  href="https://blendx.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-[var(--about-line-strong)] underline-offset-[3px] transition-colors duration-150 hover:text-[var(--theme-fg)] hover:decoration-current focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]"
                >
                  Blend X
                </a>{" "}
                (studio operations platform),{" "}
                <Link
                  href="/?work=be-note"
                  className="underline decoration-[var(--about-line-strong)] underline-offset-[3px] transition-colors duration-150 hover:text-[var(--theme-fg)] hover:decoration-current focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]"
                >
                  Be Note
                </Link>{" "}
                (on-device voice transcription), and{" "}
                <a
                  href="https://windhawk.net/mods"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-[var(--about-line-strong)] underline-offset-[3px] transition-colors duration-150 hover:text-[var(--theme-fg)] hover:decoration-current focus:outline-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:text-[var(--theme-fg)]"
                >
                  Windhawk Mods
                </a>{" "}
                (4 mods merged upstream, 500+ users).
              </li>
            </ul>
          </div>
        </section>
        {/* --- GREETING & INTRO (END) --- */}

        <div className="about-hatch-band relative z-10" aria-hidden="true">
          <div className="about-rail h-full" />
        </div>

        {/* --- STACK --- */}
        <section
          id="stack"
          aria-labelledby="about-stack-heading"
          className="about-band relative z-10 scroll-mt-20"
        >
          <SectionHeading
            id="about-stack-heading"
            anchorId="stack"
            title="Stack"
          />

          <div className="about-rail">
            <CapabilitiesGrid />
          </div>
        </section>
        {/* --- STACK (END) --- */}

        <div className="about-hatch-band relative z-10" aria-hidden="true">
          <div className="about-rail h-full" />
        </div>

        {/* --- HOW I WORK --- */}
        <section
          id="principles"
          aria-labelledby="about-principles-heading"
          className="about-band relative z-10 scroll-mt-20"
        >
          <SectionHeading
            id="about-principles-heading"
            anchorId="principles"
            title={data.principlesHeading}
          />

          <div className="about-rail">
            <ol className="m-0 flex list-none flex-col p-0">
              {data.principles.map((principle) => (
                <li
                  key={principle.index}
                  className="about-row-divider flex items-start gap-3 px-4 py-4 sm:px-5"
                >
                  <span className="about-icon-tile mt-0.5" aria-hidden="true">
                    <CompassIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="about-item-title m-0">
                        {principle.title}
                      </h3>
                      <span className="about-stack-index shrink-0">
                        {principle.index}
                      </span>
                    </div>
                    <p className="about-prose m-0">{principle.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        {/* --- HOW I WORK (END) --- */}

        <div className="about-hatch-band relative z-10" aria-hidden="true">
          <div className="about-rail h-full" />
        </div>

        {/* --- EDUCATION --- */}
        <section
          id="education"
          aria-labelledby="about-education-heading"
          className="about-band relative z-10 scroll-mt-20"
        >
          <SectionHeading
            id="about-education-heading"
            anchorId="education"
            title={data.educationHeading}
          />

          <ul className="m-0 flex list-none flex-col p-0">
            {data.education.map((entry, index) => (
              <EducationRow
                key={entry.id}
                entry={entry}
                hasTopRule={index > 0}
              />
            ))}
          </ul>
        </section>
        {/* --- EDUCATION (END) --- */}

        <div className="about-hatch-band relative z-10" aria-hidden="true">
          <div className="about-rail h-full" />
        </div>

        {/* --- EXPERIENCE --- */}
        <section
          id="experience"
          aria-labelledby="about-experience-heading"
          className="about-band relative z-10 scroll-mt-20"
        >
          <SectionHeading
            id="about-experience-heading"
            anchorId="experience"
            title={data.experienceHeading}
          />

          <div className="about-rail">
            <ul className="m-0 flex list-none flex-col p-0">
              {data.experience.map((entry) => (
                <li
                  key={entry.id}
                  className="about-row-divider flex items-start gap-3 px-4 py-4 sm:px-5"
                >
                  <span className="about-icon-tile mt-0.5" aria-hidden="true">
                    <LayersIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h3 className="about-item-title m-0">{entry.title}</h3>
                    <p className="about-meta m-0">
                      {entry.period} &middot; {entry.organization}
                    </p>
                    <p className="about-prose m-0 pt-0.5">{entry.summary}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
        {/* --- EXPERIENCE (END) --- */}

        <div className="about-hatch-band relative z-10" aria-hidden="true">
          <div className="about-rail h-full" />
        </div>

        {/* --- PROJECTS --- */}
        <section
          id="projects"
          aria-labelledby="about-work-heading"
          className="about-band relative z-10 scroll-mt-20"
        >
          <SectionHeading
            id="about-work-heading"
            anchorId="projects"
            title="Projects"
            count={data.projects.length}
          />

          <div className="about-rail">
            <ul className="m-0 flex list-none flex-col p-0">
              {data.projects.map((project) => (
                <ProjectRow key={project.id} project={project} />
              ))}
            </ul>
          </div>
        </section>
        {/* --- PROJECTS (END) --- */}

        <div className="about-hatch-band relative z-10" aria-hidden="true">
          <div className="about-rail h-full" />
        </div>

        {/* --- COLOPHON --- */}
        <ColophonSection projectCount={data.projects.length} />
        {/* --- COLOPHON (END) --- */}
      </main>

      <Footer showSlots={false} showBackToHome />
    </>
  );
}
