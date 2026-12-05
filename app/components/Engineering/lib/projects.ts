export interface EngineeringProjectMedia {
  src: string;
  alt: string;
}

export interface EngineeringProjectCta {
  label: string;
  href?: string;
}

export interface EngineeringProject {
  /** Unique work identifier (used for sheet keys and `WORK_LINKS` lookup). */
  id: string;
  /** Optional story key in `STORY_LOADERS`; defaults to `id` when omitted. */
  storyId?: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  tagline: string;
  highlights: readonly string[];
  cta?: EngineeringProjectCta;
  media?: EngineeringProjectMedia;
  align?: "left" | "right";
}

export const ENGINEERING_PROJECTS: readonly EngineeringProject[] = [
  {
    id: "edu-babu",
    title: "Edu Babu",
    subtitle: "A Study Assistant",
    tagline: "Thinking Locally On-Device",
    highlights: [
      "PDF Export & Mermaid Rendering",
      "Local Data Backup & Security",
      "Smart Memory & Lifecycle",
      "Offload to Laptop / PC",
      "On-Device Inferencing",
    ],
    cta: { label: "Read More" },
  },
];
