import type { MobileNavContent, MobileNavItem } from "./MobileNav";

export interface NavSubItem {
  id: string;
  label: string;
  note?: string;
  // TODO: Add `href` when target section/route is created (e.g. "/#featured-builds")
  href?: string;
}

export interface NavItem {
  id: string;
  label: string;
  variant?: "default" | "accent";
  // TODO: Add `href` when target section/route is created (e.g. "/#experience")
  href?: string;
  children?: ReadonlyArray<NavSubItem>;
}

export const BRAND_NAME = "ASHISH";
export const HERO_STATUS_LABEL = "OPEN TO NEW WORK";

/**
 * Primary navigation items.
 * Section anchors (`href`) are intentionally left commented out until the
 * corresponding portfolio sections are created.
 */
export const NAV_ITEMS: ReadonlyArray<NavItem> = [
  {
    id: "work",
    label: "WORK",
    children: [
      {
        id: "featured-builds",
        label: "Featured Builds",
        note: "Section coming soon",
        // TODO: href: "/#work",
      },
      {
        id: "experiments",
        label: "3D & Experiments",
        note: "Section coming soon",
        // TODO: href: "/#experiments",
      },
    ],
  },
  {
    id: "experience",
    label: "EXPERIENCE",
    // TODO: href: "/#experience",
  },
  {
    id: "stack",
    label: "STACK",
    children: [
      {
        id: "frontend-motion",
        label: "Frontend & Motion",
        note: "Section coming soon",
        // TODO: href: "/#stack",
      },
      {
        id: "tools-workflow",
        label: "Tools & Workflow",
        note: "Section coming soon",
        // TODO: href: "/#tools",
      },
    ],
  },
  {
    id: "about",
    label: "ABOUT",
    // TODO: href: "/#about",
  },
  {
    id: "contact",
    label: "CONTACT",
    variant: "accent",
    // TODO: href: "/#contact",
  },
];

const mobileContactItem = NAV_ITEMS.find((item) => item.variant === "accent");

export const MOBILE_NAV_CONTENT: MobileNavContent = {
  brand: {
    name: BRAND_NAME,
    href: "/",
    ariaLabel: `${BRAND_NAME}, home`,
  },
  items: NAV_ITEMS.filter((item) => item.variant !== "accent").map(
    (item): MobileNavItem =>
      item.children?.length
        ? {
            id: item.id,
            kind: "group",
            label: item.label,
            count: String(item.children.length).padStart(2, "0"),
            children: item.children.map((sub) => ({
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
        href: "mailto:officialashish8434@gmail.com",
      }
    : undefined,
  meta: [
    {
      value: "officialashish8434@gmail.com",
      href: "mailto:officialashish8434@gmail.com",
    },
  ],
};
