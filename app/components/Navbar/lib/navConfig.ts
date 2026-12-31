import {
  ENGINEERING_PROJECTS,
  WORK_QUERY_PARAM,
} from "@/app/components/Engineering";
import { isFeatureEnabled, type FeatureFlagId } from "@/app/lib/feature-flags";
import type { MobileNavContent, MobileNavItem } from "./MobileNav";

export interface NavSubItem {
  id: string;
  label: string;
  note?: string;
  href?: string;
  /** Canonical project ID for opening its `CoverSheet` directly on `/`. */
  workId?: string;
}

export interface NavItem {
  id: string;
  label: string;
  variant?: "default" | "accent";
  href?: string;
  /** Optional feature flag gating visibility across desktop and mobile navigation. */
  featureFlag?: FeatureFlagId;
  children?: ReadonlyArray<NavSubItem>;
}

export const BRAND_NAME = "ASHISH";
export const HERO_STATUS_LABEL = "OPEN TO NEW WORK";
export const CONTACT_EMAIL = "officialashish8434@gmail.com";

// --- PRIMARY NAVIGATION CONFIG ---

/**
 * Primary navigation items derived from live sections and `ENGINEERING_PROJECTS`.
 * Unbuilt dedicated routes (`/elements`, and full-README `/work/[slug]` pages)
 * are intentionally kept as TODOs rather than stub routes.
 */
export const NAV_ITEMS: ReadonlyArray<NavItem> = [
  {
    id: "work",
    label: "WORK",
    children: [
      ...ENGINEERING_PROJECTS.map((project) => ({
        id: project.id,
        label: project.title,
        // Opens the project's CoverSheet over `/`; future SEO routes can target
        // `/work/<slug>` rendering the full README/story instead of the sheet.
        href: `/?${WORK_QUERY_PARAM}=${project.id}`,
        workId: project.id,
      })),
    ],
  },
  {
    id: "about",
    label: "ABOUT",
    href: "/about",
  },
  {
    id: "component",
    label: "COMPONENT",
    href: "/component",
    featureFlag: "component",
  },
  {
    id: "journal",
    label: "JOURNAL",
    featureFlag: "journal",
    // TODO: href: "/journal" when Journal page ships
  },
  {
    id: "contact",
    label: "CONTACT",
    variant: "accent",
    href: `mailto:${CONTACT_EMAIL}`,
    // TODO: Switch to "/#contact" if a dedicated contact section is added.
  },
];

// Keep `/about` drafting-rail Navbar aligned with enabled navigation items.
export const ABOUT_NAV_ITEMS: ReadonlyArray<NavItem> = [
  {
    id: "work",
    label: "WORK",
    children: [
      ...ENGINEERING_PROJECTS.map((project) => ({
        id: project.id,
        label: project.title,
        href: `/?${WORK_QUERY_PARAM}=${project.id}`,
        workId: project.id,
      })),
    ],
  },
  {
    id: "about",
    label: "ABOUT",
    href: "/about",
  },
  {
    id: "journal",
    label: "JOURNAL",
    featureFlag: "journal",
    // TODO: href: "/journal" when Journal page ships
  },
  {
    id: "contact",
    label: "CONTACT",
    variant: "accent",
    href: `mailto:${CONTACT_EMAIL}`,
  },
];

function filterEnabledNavItems(
  items: ReadonlyArray<NavItem>
): ReadonlyArray<NavItem> {
  return items.filter(
    (item) => !item.featureFlag || isFeatureEnabled(item.featureFlag)
  );
}

export const ACTIVE_NAV_ITEMS: ReadonlyArray<NavItem> =
  filterEnabledNavItems(NAV_ITEMS);

export const ACTIVE_ABOUT_NAV_ITEMS: ReadonlyArray<NavItem> =
  filterEnabledNavItems(ABOUT_NAV_ITEMS);

// --- PRIMARY NAVIGATION CONFIG (END) ---

const mobileContactItem = ACTIVE_NAV_ITEMS.find(
  (item) => item.variant === "accent"
);

export const MOBILE_NAV_CONTENT: MobileNavContent = {
  brand: {
    name: BRAND_NAME,
    href: "/",
    ariaLabel: `${BRAND_NAME}, home`,
  },
  items: ACTIVE_NAV_ITEMS.filter((item) => item.variant !== "accent")
    .sort((a, b) => (a.id === "component" ? 1 : b.id === "component" ? -1 : 0))
    .map((item): MobileNavItem =>
      item.children?.length
        ? {
            id: item.id,
            kind: "group",
            label: item.label,
            count: String(item.children.length).padStart(2, "0"),
            children: item.children.map((sub) => ({
              id: sub.id,
              label: sub.label,
              href: sub.href,
            })),
          }
        : {
            id: item.id,
            kind: "link",
            label: item.label,
            href: item.href,
          }
    ),
  primaryAction: mobileContactItem
    ? {
        label: "Get in Touch",
        href: `mailto:${CONTACT_EMAIL}`,
      }
    : undefined,
  meta: [
    {
      value: CONTACT_EMAIL,
      href: `mailto:${CONTACT_EMAIL}`,
    },
  ],
};
