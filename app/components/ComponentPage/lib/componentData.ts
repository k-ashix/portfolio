import { isFeatureEnabled, type FeatureFlagId } from "@/app/lib/feature-flags";

// --- PUBLIC TYPES ---

export interface ComponentNavEntry {
  id: string;
  label: string;
  href?: string;
  active?: boolean;
  /** Optional feature flag gating visibility in the `/component` command bar. */
  featureFlag?: FeatureFlagId;
}

export interface ComponentSearchEntry {
  id: string;
  label: string;
  group: string;
  href: string;
  /** Optional feature flag gating visibility in the `/component` search palette. */
  featureFlag?: FeatureFlagId;
}

export type PackageManagerId = "pnpm" | "yarn" | "npm" | "bun";

export interface PackageManagerOption {
  id: PackageManagerId;
  label: string;
  commandPrefix: string;
}

export type ComponentFeatureIcon = "heart" | "terminal" | "code" | "sparkles";

export interface ComponentFeatureEntry {
  id: string;
  icon: ComponentFeatureIcon;
  title: string;
  description: string;
}

export type ComponentViewMode = "list" | "grid";

export type ComponentEntryKind = "custom" | "registry" | "npm";

export interface ComponentCatalogItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  kind: ComponentEntryKind;
  /** Bento placement slot used when catalog switches to `grid` view. */
  bentoSpan?: "tall" | "wide" | "compact" | "full";
  /** Optional compact render cost/stats shown in the bento caption row (e.g. triangles/verts). */
  renderMeta?: string;
  /** Package name used for install commands when `kind === "npm"`. */
  packageName?: string;
  /** Optional route href for full component detail/preview pages. */
  href?: string;
}

// --- COMPONENT PAGE DATA ---

export const COMPONENT_REGISTRY_HANDLE = "@ashix/";

export const COMPONENT_HERO = {
  label: "Components",
} as const;

export const COMPONENT_FEATURES_ROWS: ReadonlyArray<
  Readonly<[ComponentFeatureEntry, ComponentFeatureEntry]>
> = [
  [
    {
      id: "built-with-care",
      icon: "heart",
      title: "Built with care",
      description: "Every pixel and interaction carefully refined.",
    },
    {
      id: "one-command-install",
      icon: "terminal",
      title: "One-command install",
      description: "Add components with one shadcn command.",
    },
  ],
  [
    {
      id: "yours-to-own",
      icon: "code",
      title: "Yours to own",
      description: "The source is in your repo. Make it your own.",
    },
    {
      id: "agent-ready",
      icon: "sparkles",
      title: "Agent-ready",
      description: "Markdown docs help agents use each one.",
    },
  ],
];

export const PACKAGE_MANAGERS: ReadonlyArray<PackageManagerOption> = [
  {
    id: "pnpm",
    label: "pnpm",
    commandPrefix: `pnpm dlx shadcn add ${COMPONENT_REGISTRY_HANDLE}`,
  },
  {
    id: "yarn",
    label: "yarn",
    commandPrefix: `yarn dlx shadcn add ${COMPONENT_REGISTRY_HANDLE}`,
  },
  {
    id: "npm",
    label: "npm",
    commandPrefix: `npx shadcn add ${COMPONENT_REGISTRY_HANDLE}`,
  },
  {
    id: "bun",
    label: "bun",
    commandPrefix: `bunx --bun shadcn add ${COMPONENT_REGISTRY_HANDLE}`,
  },
];

const RAW_COMPONENT_NAV_LINKS: ReadonlyArray<ComponentNavEntry> = [
  {
    id: "component",
    label: "Component",
    href: "/component",
    active: true,
    featureFlag: "component",
  },
  { id: "home", label: "Home", href: "/" },
  { id: "about", label: "About", href: "/about" },
  { id: "journal", label: "Journal", featureFlag: "journal" },
];

export const COMPONENT_NAV_LINKS: ReadonlyArray<ComponentNavEntry> =
  RAW_COMPONENT_NAV_LINKS.filter(
    (entry) => !entry.featureFlag || isFeatureEnabled(entry.featureFlag)
  );

const RAW_ROUTE_SEARCH_ENTRIES: ReadonlyArray<ComponentSearchEntry> = [
  {
    id: "component",
    label: "Component",
    group: "Pages",
    href: "/component",
    featureFlag: "component",
  },
  { id: "home", label: "Home", group: "Pages", href: "/" },
  { id: "about", label: "About", group: "Pages", href: "/about" },
  { id: "work", label: "Work", group: "Pages", href: "/#engineering" },
];

export const ROUTE_SEARCH_ENTRIES: ReadonlyArray<ComponentSearchEntry> =
  RAW_ROUTE_SEARCH_ENTRIES.filter(
    (entry) => !entry.featureFlag || isFeatureEnabled(entry.featureFlag)
  );

// Unified catalog entries for /component (`custom`, `registry`, and `npm`).
// Ordered for balanced 3-column bento packing when switched to `grid` view.
export const COMPONENT_CATALOG_ITEMS: ReadonlyArray<ComponentCatalogItem> = [
  {
    id: "frosted-folder",
    slug: "frosted-folder",
    name: "Frosted Folder & Axolotl",
    description:
      "Frosted-glass folder with rename, zipper color-sphere trigger, and 3D Three.js axolotl mascot.",
    kind: "custom",
    bentoSpan: "tall",
    renderMeta: "11,012+ tris",
  },
  {
    id: "on-off-toggle",
    slug: "on-off-toggle",
    name: "On / Off Toggle",
    description:
      "Accessible animated switch control with theme-aware track and crisp tactile transitions.",
    kind: "custom",
    bentoSpan: "compact",
  },
  {
    id: "ui-controls",
    slug: "ui-controls",
    name: "Interactive UI Controls",
    description:
      "Reusable micro-controls: DeleteButton, BackButton, GlobalSearchBar, and ThreeDotMenu.",
    kind: "custom",
    bentoSpan: "compact",
  },
  {
    id: "color-sphere",
    slug: "color-sphere",
    name: "Color Shape",
    description:
      "Raycasted GLSL color sphere with inertia drag, surface callout overlay, and recent colors bar.",
    kind: "custom",
    bentoSpan: "compact",
    renderMeta: "18,240 tris",
  },
  {
    id: "living-sketch",
    slug: "living-sketch",
    name: "Living Sketch Scene",
    description:
      "Mixed-media 3D pencil (pencil.glb) and hand-drawn character sketch animation with graphite dust.",
    kind: "custom",
    bentoSpan: "wide",
    renderMeta: "298 tris",
  },
  {
    id: "progressive-blur",
    slug: "progressive-blur",
    name: "Progressive Blur",
    description:
      "Adaptive multi-layer crease-free edge blur with iOS/platform resolution and dither noise.",
    kind: "custom",
    bentoSpan: "compact",
  },
];

// Derived search palette entries kept in sync with COMPONENT_CATALOG_ITEMS.
export const COMPONENT_SEARCH_ITEMS: ReadonlyArray<ComponentSearchEntry> =
  COMPONENT_CATALOG_ITEMS.map((item) => ({
    id: item.id,
    label: item.name,
    group: item.kind === "npm" ? "Packages" : "Components",
    href: item.href ?? `/component#${item.slug}`,
  }));

export const ALL_SEARCH_ENTRIES: ReadonlyArray<ComponentSearchEntry> = [
  ...COMPONENT_SEARCH_ITEMS,
  ...ROUTE_SEARCH_ENTRIES,
];

// --- COMPONENT PAGE DATA (END) ---
