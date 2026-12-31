import { Code2Icon, HeartIcon, SparklesIcon, TerminalIcon } from "lucide-react";
import { DraftingFrame, DraftingRail } from "@/app/components/DraftingFrame";
import { Footer } from "@/app/components/Footer";
import { ComponentCatalogSection } from "./ComponentCatalogSection";
import { ComponentCommandBar } from "./ComponentCommandBar";
import {
  COMPONENT_FEATURES_ROWS,
  COMPONENT_HERO,
  type ComponentFeatureIcon,
} from "./componentData";
import "./ComponentPage.css";

function FeatureIcon({ name }: { name: ComponentFeatureIcon }) {
  switch (name) {
    case "heart":
      return (
        <HeartIcon
          className="h-3.5 w-3.5"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      );
    case "terminal":
      return (
        <TerminalIcon
          className="h-3.5 w-3.5"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      );
    case "code":
      return (
        <Code2Icon
          className="h-3.5 w-3.5"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      );
    case "sparkles":
      return (
        <SparklesIcon
          className="h-3.5 w-3.5"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      );
  }
}

export function ComponentPage() {
  return (
    <>
      <ComponentCommandBar />

      <DraftingFrame ariaLabel="Components" className="component-page">
        <section aria-labelledby="component-heading">
          {/* Top label row */}
          <div className="component-rule-row component-rule-row-first">
            <DraftingRail className="component-label-cell">
              <p className="component-label-text">{COMPONENT_HERO.label}</p>
            </DraftingRail>
          </div>

          {/* Tightly framed headline row */}
          <div className="component-rule-row">
            <DraftingRail className="component-headline-cell">
              <h1 id="component-heading" className="component-headline">
                Pixel-perfect<span className="component-headline-punct">,</span>{" "}
                uniquely crafted
                <span className="component-headline-punct">.</span>
              </h1>
            </DraftingRail>
          </div>
        </section>

        {/* Structural gap band — no data yet; reserved for future section intro/annotation */}
        <div className="component-gap-band" aria-hidden="true">
          <DraftingRail className="h-full" />
        </div>

        {/* 2x2 feature matrix with full-bleed horizontal rules and center vertical divider */}
        <section aria-label="Component highlights">
          {COMPONENT_FEATURES_ROWS.map((row) => (
            <div key={row[0].id} className="component-rule-row">
              <DraftingRail>
                <div className="component-feature-grid">
                  {row.map((feature) => (
                    <div key={feature.id} className="component-feature-cell">
                      <span
                        className="component-feature-icon-box"
                        aria-hidden="true"
                      >
                        <FeatureIcon name={feature.icon} />
                      </span>
                      <div className="component-feature-copy">
                        <h2 className="component-feature-title">
                          {feature.title}
                        </h2>
                        <p className="component-feature-desc">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </DraftingRail>
            </div>
          ))}
        </section>

        {/* Structural gap band — no data yet; reserved between highlights and install bar */}
        <div className="component-gap-band" aria-hidden="true">
          <DraftingRail className="h-full" />
        </div>

        {/* Interactive install bar, catalog toolbar, and preview stage */}
        <ComponentCatalogSection />

        {/* Remaining vertical rail extension */}
        <div className="flex flex-1 flex-col">
          <DraftingRail className="flex-1 px-4 py-12 sm:px-5 sm:py-16" />
        </div>
      </DraftingFrame>

      <Footer showSlots={false} showBackToHome />
    </>
  );
}
