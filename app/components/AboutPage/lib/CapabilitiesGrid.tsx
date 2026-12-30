"use client";

import Image, { type StaticImageData } from "next/image";

import html5Icon from "@/public/assets/stack-icons/icons/color/html5.svg";
import css3Icon from "@/public/assets/stack-icons/icons/color/css3.svg";
import mdnIcon from "@/public/assets/stack-icons/icons/color/mdn.svg";
import javascriptIcon from "@/public/assets/stack-icons/icons/color/javascript.svg";
import typescriptIcon from "@/public/assets/stack-icons/icons/color/typescript.svg";
import pythonIcon from "@/public/assets/stack-icons/icons/color/python.svg";
import reactIcon from "@/public/assets/stack-icons/icons/color/react.svg";
import nextjsIcon from "@/public/assets/stack-icons/icons/color/nextjs.svg";
import tailwindcssIcon from "@/public/assets/stack-icons/icons/color/tailwindcss.svg";
import postgresqlIcon from "@/public/assets/stack-icons/icons/color/postgresql.svg";
import windowsIcon from "@/public/assets/stack-icons/icons/color/windows.svg";
import gitIcon from "@/public/assets/stack-icons/icons/color/git.svg";
import claudeIcon from "@/public/assets/stack-icons/icons/color/claude.svg";
import geminiIcon from "@/public/assets/stack-icons/icons/color/gemini.svg";
import openaiIcon from "@/public/assets/stack-icons/icons/color/openai.svg";
import cursorIcon from "@/public/assets/stack-icons/icons/color/cursor.svg";
import vscodeIcon from "@/public/assets/stack-icons/icons/color/vscode.svg";
import copilotIcon from "@/public/assets/stack-icons/icons/color/github-copilot.svg";
import gsapIcon from "@/public/assets/stack-icons/icons/color/gsap.svg";
import motionIcon from "@/public/assets/stack-icons/icons/color/motion.svg";
import threejsIcon from "@/public/assets/stack-icons/icons/color/threejs.svg";
import lucideIcon from "@/public/assets/stack-icons/icons/color/lucide.svg";
import playwrightIcon from "@/public/assets/stack-icons/icons/color/playwright.svg";
import lighthouseIcon from "@/public/assets/stack-icons/icons/color/lighthouse.svg";
import eslintIcon from "@/public/assets/stack-icons/icons/color/eslint.svg";
import prettierIcon from "@/public/assets/stack-icons/icons/color/prettier.svg";

// --- STACK ROW DATA ---

type StackChipItem =
  | {
      name: string;
      kind: "image";
      icon: StaticImageData;
      invertOnDark?: boolean;
      muted?: boolean;
    }
  | { name: string; kind: "cpp"; muted?: boolean }
  | { name: string; kind: "text"; muted?: boolean };

interface StackRow {
  id: string;
  index: string;
  label: string;
  items: readonly StackChipItem[];
}

const STACK_ROWS: readonly StackRow[] = [
  {
    id: "languages",
    index: "01",
    label: "Languages",
    items: [
      { name: "TypeScript", kind: "image", icon: typescriptIcon },
      { name: "JavaScript", kind: "image", icon: javascriptIcon },
      { name: "Python", kind: "image", icon: pythonIcon, muted: true },
    ],
  },
  {
    id: "frontend-core-web",
    index: "02",
    label: "Frontend",
    items: [
      { name: "HTML5", kind: "image", icon: html5Icon },
      { name: "CSS3", kind: "image", icon: css3Icon },
      { name: "DOM / MDN", kind: "image", icon: mdnIcon, invertOnDark: true },
      { name: "React 19", kind: "image", icon: reactIcon },
      { name: "Next.js", kind: "image", icon: nextjsIcon, invertOnDark: true },
      { name: "Tailwind CSS", kind: "image", icon: tailwindcssIcon },
      { name: "React Native", kind: "image", icon: reactIcon },
    ],
  },
  {
    id: "databases-systems",
    index: "03",
    label: "DB & Systems",
    items: [
      { name: "PostgreSQL", kind: "image", icon: postgresqlIcon },
      { name: "C++", kind: "cpp" },
      { name: "Windows API", kind: "image", icon: windowsIcon },
    ],
  },
  {
    id: "motion-interactive",
    index: "04",
    label: "Motion & 3D",
    items: [
      { name: "GSAP & ScrollTrigger", kind: "image", icon: gsapIcon },
      { name: "Lenis", kind: "text" },
      {
        name: "motion/react",
        kind: "image",
        icon: motionIcon,
        invertOnDark: true,
      },
      {
        name: "Three.js & WebGL",
        kind: "image",
        icon: threejsIcon,
        invertOnDark: true,
      },
      { name: "lucide-react", kind: "image", icon: lucideIcon },
    ],
  },
  {
    id: "ui-ux-skills",
    index: "05",
    label: "UI / UX Design",
    items: [
      { name: "Minimal, Clean, Modern-First", kind: "text" },
      { name: "Psychology of Design", kind: "text" },
      { name: "Pure UI / UX", kind: "text" },
      { name: "Responsive Typography", kind: "text" },
    ],
  },
  {
    id: "ai-models-ides",
    index: "06",
    label: "AI & IDEs",
    items: [
      { name: "Claude", kind: "image", icon: claudeIcon },
      { name: "Gemini", kind: "image", icon: geminiIcon },
      { name: "ChatGPT", kind: "image", icon: openaiIcon, invertOnDark: true },
      { name: "Cursor", kind: "image", icon: cursorIcon, invertOnDark: true },
      { name: "VS Code", kind: "image", icon: vscodeIcon },
      {
        name: "Copilot",
        kind: "image",
        icon: copilotIcon,
        invertOnDark: true,
      },
      { name: "Git", kind: "image", icon: gitIcon },
    ],
  },
  {
    id: "a11y-verification",
    index: "07",
    label: "A11y & Testing",
    items: [
      { name: "Accessibility (a11y)", kind: "text" },
      { name: "Color Contrast (WCAG AA)", kind: "text" },
      { name: "Playwright", kind: "image", icon: playwrightIcon },
      { name: "Lighthouse", kind: "image", icon: lighthouseIcon },
      { name: "Core Web Vitals", kind: "text" },
    ],
  },
  {
    id: "system-design-workflow",
    index: "08",
    label: "System & Tooling",
    items: [
      { name: "Frontend System Design", kind: "text" },
      { name: "AI-Assisted Engineering", kind: "text" },
      { name: "Rapid Prototyping", kind: "text" },
      { name: "ESLint", kind: "image", icon: eslintIcon },
      { name: "Prettier", kind: "image", icon: prettierIcon },
      { name: "dependency-cruiser", kind: "text" },
      { name: "Husky & lint-staged", kind: "text" },
    ],
  },
];

// --- STACK ROW DATA (END) ---

function CppChipIcon() {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="about-stack-icon block h-3.5 w-3.5 shrink-0"
    >
      <path d="M12 2 20.66 7v10L12 22 3.34 17V7L12 2Z" fill="#00599C" />
      <path
        d="M12 15.6a3.6 3.6 0 1 1 2.95-5.67l-1.56.9a1.8 1.8 0 1 0 0 2.34l1.56.9A3.59 3.59 0 0 1 12 15.6Z"
        fill="#FFFFFF"
      />
      <path
        d="M16.5 11v2m-1-1h2m2.2-1v2m-1-1h2"
        stroke="#FFFFFF"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Numbered horizontal Stack matrix matching the /about blueprint column.
 * Brand/tech entries render icon + label chips; pure skills render clean text chips.
 */
export function CapabilitiesGrid() {
  return (
    <div className="flex flex-col">
      {STACK_ROWS.map((row) => (
        <div
          key={row.id}
          className="about-row-divider grid grid-cols-1 sm:grid-cols-[11rem_minmax(0,1fr)]"
        >
          <div
            className="flex items-baseline gap-2.5 px-4 pt-3.5 pb-1 sm:border-r sm:border-dashed sm:px-5 sm:py-3.5 sm:pt-4"
            style={{ borderColor: "var(--about-line-strong)" }}
          >
            <span className="about-stack-index">{row.index}</span>
            <h3 className="about-stack-label m-0">{row.label}</h3>
          </div>

          <ul
            aria-label={row.label}
            className="m-0 flex list-none flex-wrap gap-1.5 px-4 pt-1 pb-3.5 sm:px-5 sm:py-3.5"
          >
            {row.items.map((item) => (
              <li
                key={item.name}
                className={`about-chip ${
                  item.kind === "text" ? "about-chip-muted" : ""
                } ${item.muted ? "about-chip-dim" : ""}`}
              >
                {item.kind === "image" ? (
                  <Image
                    src={item.icon}
                    alt=""
                    width={14}
                    height={14}
                    loading="lazy"
                    draggable={false}
                    className={`about-stack-icon block h-3.5 w-3.5 shrink-0 select-none ${
                      item.invertOnDark ? "about-cap-mono-invert" : ""
                    }`}
                  />
                ) : item.kind === "cpp" ? (
                  <CppChipIcon />
                ) : null}
                <span>{item.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
