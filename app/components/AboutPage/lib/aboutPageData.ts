import { SITE_PROJECTS } from "@/app/lib/site-seo";

// --- ABOUT PAGE TYPES ---

export interface AboutPrinciple {
  index: string;
  title: string;
  description: string;
}

export interface AboutEducationDetail {
  text: string;
  subItems?: readonly string[];
}

export interface AboutEducationEntry {
  id: string;
  institution: string;
  period: string;
  degree: string;
  field?: string;
  details?: readonly AboutEducationDetail[];
  tags?: readonly string[];
}

export interface AboutExperienceEntry {
  id: string;
  period: string;
  title: string;
  organization: string;
  summary: string;
}

export interface AboutInlineLink {
  label: string;
  href: string;
}

export interface AboutProjectEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  highlights?: readonly string[];
  inlineLinks?: readonly AboutInlineLink[];
  languages: readonly string[];
  caseStudyHref?: string;
  liveUrl?: string;
  codeRepository?: string;
  downloadUrl?: string;
}

export interface AboutPageData {
  principlesHeading: string;
  principles: readonly AboutPrinciple[];
  projects: readonly AboutProjectEntry[];
  experienceHeading: string;
  experience: readonly AboutExperienceEntry[];
  educationHeading: string;
  education: readonly AboutEducationEntry[];
}

// --- ABOUT PAGE TYPES (END) ---

// --- ABOUT PAGE DATA ---

const PROJECT_ID_MAP: Record<string, string> = {
  "Edu Babu": "edu-babu",
  "Blend X": "blend-x",
  "Be Note": "be-note",
  "Windhawk Mods": "windhawk",
};

const PROJECT_HIGHLIGHTS_MAP: Record<string, readonly string[]> = {
  "edu-babu": [
    "Offline-first architecture designed for low-connectivity rural learners",
    "Multi-language support with textbook audio narration",
    "Built from scratch with React Native and TypeScript",
  ],
  "blend-x": [
    "Server-side studio operations with PostgreSQL (Supabase) and Google Workspace",
    "MFA, RBAC, ledger, and order workflows in one platform",
    "Telegram bot automation with Cloudflare bot protection and DNS",
  ],
  "be-note": [
    "On-device, offline-capable voice-only note transcription",
    "Supports multiple Indian languages",
  ],
  windhawk: [
    "Event-driven C++ mods: AutoClean, !Net, Vision, and Left Taskbar Quick Pin Dock",
    "4 mods merged upstream with 500+ users",
  ],
};

const PROJECT_INLINE_LINKS_MAP: Record<string, readonly AboutInlineLink[]> = {
  windhawk: [
    {
      label: "AutoClean",
      href: "https://windhawk.net/mods/autoclean",
    },
    {
      label: "!Net",
      href: "https://windhawk.net/mods/not-net",
    },
    {
      label: "Vision",
      href: "https://windhawk.net/mods/vision",
    },
    {
      label: "Left Taskbar Quick Pin Dock",
      href: "https://windhawk.net/mods/taskbar-quick-pin",
    },
  ],
};

export const ABOUT_PAGE_DATA: AboutPageData = {
  principlesHeading: "How I Work",
  // TODO: Placeholder copy — replace with final working principles once finalized.
  principles: [
    {
      index: "01",
      title: "Start with the person and constraint",
      description:
        "Before picking tools or motion, understand who is using the software, what device or network they have, and what actually needs to feel simple.",
    },
    {
      index: "02",
      title: "Use AI as leverage, not a shortcut",
      description:
        "Pair AI-assisted workflows with strong engineering judgment, clean module boundaries, accessibility checks, and direct verification.",
    },
    {
      index: "03",
      title: "Keep the surface quiet",
      description:
        "Favor readable copy, honest structure, and purposeful interaction over decoration that slows people down.",
    },
  ],
  projects: [
    ...SITE_PROJECTS.map((project) => {
      const id = PROJECT_ID_MAP[project.name] ?? project.name.toLowerCase();
      const highlights = PROJECT_HIGHLIGHTS_MAP[id];
      if (id === "blend-x") {
        return {
          id,
          name: project.name,
          category: project.category,
          description: project.description,
          highlights,
          languages: [
            ...project.programmingLanguage.filter(
              (lang) => lang !== "PostgreSQL"
            ),
            "Supabase (SQL)",
            "Vercel",
            "Cloudflare (Bot Protection & DNS)",
            "Google Drive (Large Data)",
            "Playwright",
          ],
          liveUrl: "https://blendx.vercel.app/",
          codeRepository: project.codeRepository,
          downloadUrl: project.downloadUrl,
        };
      }
      return {
        id,
        name: project.name,
        category: project.category,
        description: project.description,
        highlights,
        inlineLinks: PROJECT_INLINE_LINKS_MAP[id],
        languages: project.programmingLanguage,
        codeRepository: project.codeRepository,
        downloadUrl: project.downloadUrl,
      };
    }),
    {
      id: "portfolio",
      name: "Portfolio",
      category: "11.2026 – ∞",
      description:
        "Interactive personal portfolio built with Next.js, React 19, TypeScript, Tailwind CSS, GSAP, Lenis, and Three.js / WebGL.",
      highlights: [
        "Built with Next.js, React 19, TypeScript, and Tailwind CSS",
        "Interactive motion and 3D visuals with GSAP, Lenis, and Three.js / WebGL",
      ],
      languages: ["Next.js", "TypeScript", "Three.js", "GSAP"],
      // TODO: Add production URL once live (do not use localhost origin or `/` route).
    },
  ],
  experienceHeading: "Experience",
  experience: [
    {
      id: "independent-engineering",
      period: "2024 — Present",
      title: "Independent Design & Engineering",
      organization: "Self-directed & Open-Source",
      summary:
        "Designing, building, and shipping Edu Babu, Blend X, Be Note, this portfolio, and upstream Windhawk C++ mods.",
    },
  ],
  educationHeading: "Education",
  education: [
    {
      id: "jut-bachelor",
      institution: "Jharkhand University of Technology",
      period: "06.2024 – 06.2027",
      degree: "Bachelor's degree",
      field: "Computer Science Engineering",
      details: [
        {
          text: "Currently pursuing a Bachelor's degree in Computer Science Engineering.",
        },
        {
          text: "Applied visual graphics fundamentals directly into UI/UX design and interactive frontend engineering.",
        },
        {
          text: "Built Edu Babu from scratch — an offline-first education assistant designed for low-connectivity learners.",
        },
        {
          text: "Practicing modern web development guidelines, agentic coding workflows, and AI-assisted engineering.",
        },
      ],
      tags: [
        "Cloud Computing",
        "AI & ML",
        "Cybersecurity",
        "Cryptography",
        "Open Source",
        "Python (Basics)",
      ],
    },
    {
      id: "jut-diploma",
      institution: "Jharkhand University of Technology",
      period: "06.2021 – 06.2024",
      degree: "Diploma",
      field: "Computer Engineering",
      details: [
        { text: "Final-year project: built an IoT-based surveillance system." },
        {
          text: "Explored Web3 fundamentals including smart contracts and on-chain activity.",
        },
        {
          text: "Studied visual communication and motion principles — typography, animation, layout, and color theory.",
        },
        {
          text: "Mentored two beginners from scratch:",
          subItems: [
            "Computing fundamentals and design thinking",
            "Photoshop and Premiere Pro workflows",
            "Camera framing, cinematography, and storytelling",
          ],
        },
      ],
      tags: [
        "Algorithms",
        "C++",
        "OOP",
        "DBMS",
        "OS Fundamentals",
        "Networking",
        "Computer Graphics",
        "Figma",
        "Blender / 3D",
        "Photoshop",
        "Animation",
      ],
    },
    {
      id: "secondary-education",
      institution: "Secondary School",
      period: "06.2020 – 06.2021",
      degree: "Class X",
      details: [
        {
          text: "Built lasting friendships while leading and supporting the entire class.",
        },
        {
          text: "Built a drag-and-drop website using Weebly to share notes and study materials — learning alignment, layout basics, and the early spark of building for others.",
        },
      ],
      tags: ["Weebly", "Layout Basics", "Study Resources"],
    },
  ],
};

// --- ABOUT PAGE DATA (END) ---
