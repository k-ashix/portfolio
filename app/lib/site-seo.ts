// --- SITE SEO & AIO CONFIG ---

/**
 * TODO: Set `NEXT_PUBLIC_SITE_URL` (e.g. `https://yourdomain.com`) once the
 * production domain is live. Leaving it unset avoids hardcoding a placeholder
 * domain while keeping metadataBase, canonicals, sitemap, and JSON-LD ready.
 */
export function getSiteUrl(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return undefined;
  return raw.replace(/\/+$/, "");
}

export interface SiteProject {
  name: string;
  category: string;
  description: string;
  codeRepository?: string;
  downloadUrl?: string;
  programmingLanguage: readonly string[];
}

export const SITE_PROJECTS: readonly SiteProject[] = [
  {
    name: "Edu Babu",
    category: "Mobile Education Application",
    description:
      "Offline-first rural Indian education platform with multi-language support, textbook audio narration, and low-connectivity resilience.",
    codeRepository: "https://github.com/k-ashix/edu-babu",
    downloadUrl: "https://github.com/k-ashix/edu-babu/tree/main/releases",
    programmingLanguage: ["React Native", "TypeScript"],
  },
  {
    name: "Blend X",
    category: "Studio Management System",
    description:
      "Server-side studio operations platform with PostgreSQL, Google Workspace integration, MFA, RBAC, ledger, orders, and Telegram bot automation.",
    programmingLanguage: ["TypeScript", "PostgreSQL"],
  },
  {
    name: "Be Note",
    category: "Voice Notes Application",
    description:
      "On-device, offline-capable voice-only note transcription supporting multiple Indian languages.",
    programmingLanguage: ["TypeScript"],
  },
  {
    name: "Windhawk Mods",
    category: "Windows Desktop Customization",
    description:
      "Event-driven C++ Windows system mods (AutoClean, !Net, Vision, and Left Taskbar Quick Pin Dock) with 4 mods merged upstream and 500+ users.",
    codeRepository: "https://github.com/k-ashix/ashix-windhawk-mods",
    downloadUrl: "https://windhawk.net/mods",
    programmingLanguage: ["C++", "Windows API"],
  },
];

export const SITE_SEO = {
  brand: "ASHISH",
  name: "ASHISH",
  shortTitle: "ASHISH | FDD | FDE",
  fullTitle: "ASHISH — AI-Assisted Design & Engineering (FDD | FDE)",
  description:
    "Portfolio of ASHISH — AI-Assisted Design & Engineering, Frontend Design & Development (FDD), and Forward-Deployed Engineering (FDE). Building Edu Babu, Windhawk Mods, and interactive WebGL & React systems.",
  email: "officialashish8434@gmail.com",
  availability:
    "Open to internships, engineering roles, and open-source collaboration.",
  keywords: [
    "ASHISH",
    "AI-Assisted Design",
    "AI-Assisted Engineering",
    "AI-Assisted Design and Engineering",
    "Frontend Design and Development",
    "FDD",
    "Forward-Deployed Engineer",
    "FDE",
    "Design Engineer",
    "Next.js",
    "React",
    "TypeScript",
    "WebGL",
    "Three.js",
    "GSAP",
    "Edu Babu",
    "Blend X",
    "Be Note",
    "Windhawk Mods",
  ],
  sameAs: [
    "https://github.com/k-ashix",
    "https://www.linkedin.com/in/ashix/",
    "https://x.com/k_ashix",
    "https://www.instagram.com/k.ashix/",
  ],
  projects: SITE_PROJECTS,
} as const;

export function buildStructuredData() {
  const siteUrl = getSiteUrl();
  const personId = siteUrl ? `${siteUrl}/#person` : "#person";
  const websiteId = siteUrl ? `${siteUrl}/#website` : "#website";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_SEO.brand,
        description: SITE_SEO.description,
        inLanguage: "en",
        ...(siteUrl ? { url: siteUrl } : {}),
        publisher: { "@id": personId },
      },
      {
        "@type": "ProfilePage",
        "@id": siteUrl ? `${siteUrl}/#profile-page` : "#profile-page",
        name: SITE_SEO.fullTitle,
        description: SITE_SEO.description,
        inLanguage: "en",
        ...(siteUrl ? { url: siteUrl } : {}),
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: SITE_SEO.name,
        jobTitle: "AI-Assisted Design & Engineering (FDD | FDE)",
        description:
          "Software & Design Engineer connecting ideas, AI-assisted engineering, creativity, and product execution since mid-2024.",
        email: `mailto:${SITE_SEO.email}`,
        ...(siteUrl ? { url: siteUrl } : {}),
        sameAs: [...SITE_SEO.sameAs],
        knowsAbout: [
          "AI-Assisted Design",
          "AI-Assisted Engineering",
          "Frontend Design & Development (FDD)",
          "Forward-Deployed Engineering (FDE)",
          "Next.js",
          "React",
          "TypeScript",
          "Three.js & WebGL",
          "GSAP Motion Choreography",
          "Windows C++ System Mods",
        ],
      },
      ...SITE_SEO.projects.map((project, index) => ({
        "@type": "SoftwareSourceCode",
        "@id": siteUrl
          ? `${siteUrl}/#project-${index + 1}`
          : `#project-${index + 1}`,
        name: project.name,
        description: project.description,
        applicationCategory: project.category,
        ...(project.codeRepository
          ? { codeRepository: project.codeRepository }
          : {}),
        ...(project.downloadUrl ? { url: project.downloadUrl } : {}),
        programmingLanguage: [...project.programmingLanguage],
        author: { "@id": personId },
      })),
    ],
  };
}

// --- SITE SEO & AIO CONFIG (END) ---
