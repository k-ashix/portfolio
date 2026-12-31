// --- PUBLIC TYPES ---

export interface ComponentNavEntry {
  id: string;
  label: string;
  href?: string;
  active?: boolean;
}

export interface ComponentSearchEntry {
  id: string;
  label: string;
  group: string;
  href: string;
}

// --- COMPONENT PAGE DATA ---

export const COMPONENT_NAV_LINKS: ReadonlyArray<ComponentNavEntry> = [
  { id: "component", label: "Component", href: "/component", active: true },
  { id: "home", label: "Home", href: "/" },
  { id: "about", label: "About", href: "/about" },
  { id: "journal", label: "Journal" },
];

export const ROUTE_SEARCH_ENTRIES: ReadonlyArray<ComponentSearchEntry> = [
  { id: "component", label: "Component", group: "Pages", href: "/component" },
  { id: "home", label: "Home", group: "Pages", href: "/" },
  { id: "about", label: "About", group: "Pages", href: "/about" },
  { id: "work", label: "Work", group: "Pages", href: "/#engineering" },
];

// Add real UI and 3D component entries here as they ship on /component.
export const COMPONENT_SEARCH_ITEMS: ReadonlyArray<ComponentSearchEntry> = [];

export const ALL_SEARCH_ENTRIES: ReadonlyArray<ComponentSearchEntry> = [
  ...COMPONENT_SEARCH_ITEMS,
  ...ROUTE_SEARCH_ENTRIES,
];

// --- COMPONENT PAGE DATA (END) ---
