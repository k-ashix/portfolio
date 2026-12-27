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

/** Per-work external links keyed by `workId` (`EngineeringProject.id`). */
export const WORK_LINKS: Record<string, readonly StoryActionLink[]> = {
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
  "blend-x": [
    {
      label: "Live in Production",
      href: "https://blendx.vercel.app/",
    },
  ],
  windhawk: [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/ashix-windhawk-mods",
    },
    {
      label: "Download",
      href: "https://windhawk.net/mods",
    },
  ],
};

/** Per-case external links for the WindHawk CoverSheet story. */
export const WINDHAWK_CASE_LINKS: Record<string, readonly StoryActionLink[]> = {
  "auto-clean": [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/ashix-windhawk-mods/tree/main/Auto_Clean",
    },
    {
      label: "Windhawk",
      href: "https://windhawk.net/mods/autoclean",
    },
  ],
  "enhanced-alt-f4": [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/ashix-windhawk-mods/tree/main/Enhanced%20Alt%2Bf4",
    },
    {
      label: "Windhawk",
    },
  ],
  "printscreen-quick-actions": [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/ashix-windhawk-mods/tree/main/Enhanced%20Snipping",
    },
    {
      label: "Windhawk",
    },
  ],
  "control-volume-knob": [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/ashix-windhawk-mods/tree/main/Control%20Volume%20Knob",
    },
    {
      label: "Windhawk",
    },
  ],
  "taskbar-quick-pin": [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/ashix-windhawk-mods/tree/main/Taskbar_Quick_Pin",
    },
    {
      label: "Windhawk",
      href: "https://windhawk.net/mods/taskbar-quick-pin",
    },
  ],
  "not-net": [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/ashix-windhawk-mods/tree/main/Not_Net",
    },
    {
      label: "Windhawk",
      href: "https://windhawk.net/mods/not-net",
    },
  ],
  vision: [
    {
      label: "GitHub",
      href: "https://github.com/k-ashix/ashix-windhawk-mods/tree/main/Vision",
    },
    {
      label: "Windhawk",
      href: "https://windhawk.net/mods/vision",
    },
  ],
};
