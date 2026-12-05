import type { StoryActionLink } from "./stories/StoryLayout";

/**
 * SINGLE SOURCE OF TRUTH FOR ALL ENGINEERING WORK & CONTACT LINKS.
 *
 * Add, update, or remove URLs here—never hardcode project or social URLs
 * inside individual story files (`stories/*.tsx`). When a project does not
 * have a link (e.g. no Screenshots URL), omit it from that project's array
 * so no dead placeholder is rendered.
 */

export const AUTHOR_LINKS = {
  email: {
    label: "Email",
    href: "mailto:officialashish8434@gmail.com",
  },
  linkedin: {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/ashix/",
  },
  instagram: {
    label: "Instagram",
    href: "https://www.instagram.com/k.ashix/",
  },
  x: {
    label: "X",
    href: "https://x.com/k_ashix",
  },
} as const satisfies Record<string, StoryActionLink>;

/** Default contact links shown in project story closing footers. */
export const DEFAULT_WORK_CONTACT_LINKS: readonly StoryActionLink[] = [
  AUTHOR_LINKS.email,
  AUTHOR_LINKS.linkedin,
];

/** Per-project external links keyed by `EngineeringProject.id`. */
export const WORK_PROJECT_LINKS: Record<string, readonly StoryActionLink[]> = {
  "edu-babu": [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/edu-babu",
    },
    {
      label: "Download APK",
      href: "https://github.com/k-ashix/edu-babu/tree/main/releases",
    },
  ],
};
