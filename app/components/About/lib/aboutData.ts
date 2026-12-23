export interface ContributionItem {
  id: string;
  label: string;
  href?: string;
  behavior?: "upcoming" | "self";
  revealLabel?: string;
  feedbackLabel?: string;
  image?: {
    src: string;
    alt: string;
  };
}

export interface AboutMedia {
  src: string;
  alt: string;
}

export interface AboutCopy {
  title: string;
  headlineLines: readonly string[];
  subtext: string;
  sinceLines: readonly string[];
  sinceYear: string;
  contributionsLabel: string;
}

export const DEFAULT_ABOUT_COPY: AboutCopy = {
  title: "The Person Behind The Work",
  headlineLines: [
    "Technology is the Starting Point.",
    "Artificial Intelligence Leveraging it.",
    "But, As always People are the Point.",
  ],
  subtext: "I connect ideas \u2192 Engineering, creativity & businesses.",
  sinceLines: ["Building & Contributing", "since mid"],
  sinceYear: "2024.",
  contributionsLabel: "Contributions",
};

export const DEFAULT_CONTRIBUTIONS: readonly ContributionItem[] = [
  { id: "edu-babu", label: "Edu Babu", href: "#edu-babu" },
  { id: "blend-x", label: "Blend X", href: "#blend-x" },
  { id: "be-note", label: "Be Note", href: "#be-note" },
  { id: "open-source", label: "Open-Source", href: "#windhawk" },
  {
    id: "upcoming-1",
    label: "",
    behavior: "upcoming",
    revealLabel: "Soon",
  },
  {
    id: "upcoming-2",
    label: "",
    behavior: "upcoming",
    revealLabel: "Soon",
  },
  {
    id: "upcoming-3",
    label: "",
    behavior: "upcoming",
    revealLabel: "Soon",
  },
  {
    id: "portfolio",
    label: "Portfolio",
    behavior: "self",
    feedbackLabel: "Already here",
  },
];
