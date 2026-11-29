export interface ContributionItem {
  id: string;
  label: string;
  href?: string;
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
  { id: "project-1", label: "Project_1" },
  { id: "project-2", label: "Project_2" },
  { id: "project-3", label: "Project_3" },
  { id: "project-4", label: "Project_4" },
  { id: "project-5", label: "Project_5" },
  { id: "project-6", label: "Project_6" },
  { id: "project-7", label: "Project_7" },
  { id: "project-8", label: "Project_8" },
];
