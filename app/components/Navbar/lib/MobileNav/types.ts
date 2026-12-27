export type MobileNavLink = {
  id: string;
  kind?: "link";
  label: string;
  /** Add an href to turn this row into a link. Without one it shows as static text. */
  href?: string;
  /** Small superscript shown beside the label, for example a project count. */
  count?: string;
};

export type MobileNavSubLink = {
  /** Optional stable identifier used to mark visited items across desktop and mobile. */
  id?: string;
  label: string;
  /** Optional. Add an href to make this row a link. */
  href?: string;
  /** Optional 1:1 image. The reference uses 44px square images. */
  image?: string;
  imageAlt?: string;
};

export type MobileNavGroup = {
  id: string;
  kind: "group";
  label: string;
  count?: string;
  children: MobileNavSubLink[];
  /** Optional row shown after the children, for example "All services". */
  footerLink?: {
    label: string;
    href?: string;
  };
};

export type MobileNavItem = MobileNavLink | MobileNavGroup;

export type MobileNavMeta = {
  label?: string;
  /** Use "\n" for a deliberate line break. */
  value: string;
  /** Optional. Add an href to turn the value into a link. */
  href?: string;
};

export type MobileNavContent = {
  brand: {
    name: string;
    /** Optional. Add an href to turn the wordmark into a link. */
    href?: string;
    ariaLabel?: string;
  };
  items: MobileNavItem[];
  primaryAction?: {
    label: string;
    /** Optional. Add an href to turn the button into a link. */
    href?: string;
  };
  meta?: MobileNavMeta[];
  labels?: {
    /** Trigger label while the menu is closed. Default: "Menu". */
    open?: string;
    /** Trigger label while the menu is open. Default: "Close". */
    close?: string;
    /** Accessible name of the navigation. Default: "Menu". */
    menu?: string;
  };
};

export type MobileNavProps = {
  content: MobileNavContent;
  className?: string;
  /** Hide and disable the mobile trigger bar (e.g. during loader or suppressed sections). */
  hidden?: boolean;
  /** Close the panel after a link is selected. Default: true. */
  closeOnNavigate?: boolean;
  /** Called before the panel closes after a link selection. */
  onNavigate?: (href: string) => void;
  /** Called whenever the drawer open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Optional set of visited sub-link IDs (synced with desktop Navbar until refresh). */
  visitedIds?: ReadonlySet<string>;
  /** Called when a sub-link with an `id` is selected. */
  onMarkVisited?: (id: string) => void;
};
