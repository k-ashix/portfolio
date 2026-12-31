import { isFeatureEnabled, type FeatureFlagId } from "@/app/lib/feature-flags";

// --- FOOTER DATA CONFIG ---

export interface FooterNavLink {
  id: string;
  label: string;
  // TODO: Add `href` when target section anchor or profile URL is ready.
  href?: string;
  /** Optional feature flag gating visibility in the footer. */
  featureFlag?: FeatureFlagId;
}

export interface FooterContactConfig {
  email: string;
  availabilityPrefix: string;
  availabilityEmphasis: string;
  availabilitySuffix: string;
}

export const FOOTER_CONTACT: FooterContactConfig = {
  email: "officialashish8434@gmail.com",
  availabilityPrefix: "Open to internships, roles & ",
  availabilityEmphasis: "open-source",
  availabilitySuffix: " collaboration.",
};

export const FOOTER_EXPLORE_LINKS: ReadonlyArray<FooterNavLink> = [
  {
    id: "home",
    label: "Home",
    href: "/",
  },
  {
    id: "about",
    label: "About",
    href: "/about",
  },
  {
    id: "engineering",
    label: "Work",
    href: "/#engineering",
  },
  {
    id: "component",
    label: "Component",
    href: "/component",
    featureFlag: "component",
  },
  {
    id: "journal",
    label: "Journal",
    featureFlag: "journal",
    // TODO: href: "/journal" when Journal page ships
  },
];

export const ACTIVE_FOOTER_EXPLORE_LINKS: ReadonlyArray<FooterNavLink> =
  FOOTER_EXPLORE_LINKS.filter(
    (link) => !link.featureFlag || isFeatureEnabled(link.featureFlag)
  );

export const FOOTER_CONNECT_LINKS: ReadonlyArray<FooterNavLink> = [
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/ashix/",
  },
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/k-ashix",
  },
  {
    id: "x",
    label: "X",
    href: "https://x.com/k_ashix",
  },
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/k.ashix/",
  },
];

// --- FOOTER DATA CONFIG (END) ---
