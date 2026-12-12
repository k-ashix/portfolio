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
  {
    id: "blend-x",
    title: "Blend X",
    subtitle: "A Studio Management System",
    tagline: "Server-Side Studio Operations",
    highlights: [
      "PostgreSQL & Google Workspace for Data",
      "MFA, RBAC, Non-destructive Management",
      "Ledger, Orders, Spams & Telegram Bot",
      "Sessions, Diagnostics & Rollbacks",
      "Teams & Access Controls",
    ],
    cta: { label: "Read More" },
    align: "right",
  },
  {
    id: "be-note",
    eyebrow: "currently working on",
    title: "Be Note",
    subtitle: "An On-Device",
    tagline: "Voice Only Notes",
    highlights: [
      "Even in Various Languages of INDIA",
      "Transcribe Your Thoughts Before Wiping Out",
      "Any Time Any Where Without Internet",
      "One Click Access for Voice Models",
      "Beautiful & Interactive UI/UX",
      "Be Notes Always",
    ],
    cta: { label: "Read More" },
    align: "left",
  },
  {
    id: "windhawk",
    eyebrow: "Open-Source Contribution",
    title: "WindHawk",
    subtitle: "An open-source marketplace",
    tagline: "Customization for Windows",
    highlights: [
      "Auto Clean - Clean Automatically",
      "Enhanced Alt+F4 & PrintScreen",
      "Control Your Volume Knob",
      "Taskbar Quick Pin",
      "!Net (Not Net)",
      "Vision",
    ],
    cta: { label: "Read More" },
    align: "right",
  },
];
