import type { FooterProject } from "@/app/components/Footer";

/**
 * Slides displayed in the Footer interactive slot strip.
 * Currently sourced solely from `public/assets/sphere-showcase/slides/`.
 * Additional image paths (local `/assets/...` or `https://raw.githubusercontent.com/...`)
 * and custom links may be appended here in the future.
 * Internal `url` values starting with `/` navigate via Next.js Link;
 * external `https://` URLs open in a new tab.
 */
const SHOWCASE_SLIDE_COUNT = 60;

const SHOWCASE_SLIDE_PROJECTS: FooterProject[] = Array.from(
  { length: SHOWCASE_SLIDE_COUNT },
  (_, index) => {
    const num = index + 1;
    return {
      id: `sphere-slide-${num}`,
      name: `Showcase Slide ${num}`,
      url: "/#showcase",
      image: `/assets/sphere-showcase/slides/${num}.webp`,
    };
  }
);

export const FOOTER_PROJECTS: FooterProject[] = [
  ...SHOWCASE_SLIDE_PROJECTS,
  // Future custom image paths can be added below, for example:
  // {
  //   id: "custom-project",
  //   name: "Custom Project",
  //   url: "https://example.com",
  //   image: "https://raw.githubusercontent.com/<owner>/<repo>/<branch>/path/to/image.webp",
  // },
];
