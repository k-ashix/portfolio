import { ABOUT_PAGE_DATA } from "@/app/components/AboutPage";
import { ENGINEERING_PROJECTS } from "@/app/components/Engineering";
import { isFeatureEnabled } from "@/app/lib/feature-flags";
import { SITE_SEO, getSiteUrl } from "@/app/lib/site-seo";

export async function GET() {
  const siteUrl = getSiteUrl();
  // TODO: Once NEXT_PUBLIC_SITE_URL is configured, canonical links prepend automatically.
  const basePrefix = siteUrl ?? "";

  const lines = [
    `# ${SITE_SEO.name}`,
    "",
    `> ${SITE_SEO.description}`,
    "",
    "## Routes",
    "",
    `- [Home](${basePrefix}/): Interactive portfolio introducing Ashish Kumar with Light/Dark Shade switcher, About, Engineering case studies, and 3D SphereShowcase.`,
    `- [About](${basePrefix}/about): Resume and background covering stack, education, experience, projects, and colophon.`,
    `- [Work](${basePrefix}/work): Selected engineering case studies and deep-dive architecture stories.`,
    ...ENGINEERING_PROJECTS.map(
      (project) =>
        `  - [${project.title}](${basePrefix}/work/${project.id}): ${project.subtitle}`
    ),
    `- [Showcase](${basePrefix}/showcase): Scroll-driven interactive 3D showcase.`,
    ...(isFeatureEnabled("component")
      ? [
          `- [Component](${basePrefix}/component): Interactive UI and 3D component showcase.`,
        ]
      : []),
    ...(isFeatureEnabled("journal")
      ? [`- [Journal](${basePrefix}/journal): Writing and engineering notes.`]
      : []),
    `- [Contact](${basePrefix}/contact): Direct contact details and availability.`,
    `- [llms.txt](${basePrefix}/llms.txt): Machine-readable index for AI agents.`,
    `- [sitemap.xml](${basePrefix}/sitemap.xml): XML sitemap (populated once NEXT_PUBLIC_SITE_URL is set).`,
    "",
    "## Projects",
    "",
    ...ABOUT_PAGE_DATA.projects.flatMap((project) => {
      const links = [
        project.liveUrl ? `[Live](${project.liveUrl})` : null,
        project.codeRepository ? `[GitHub](${project.codeRepository})` : null,
        project.downloadUrl ? `[Release](${project.downloadUrl})` : null,
      ].filter((value): value is string => value !== null);
      const linkSuffix = links.length > 0 ? ` — ${links.join(" | ")}` : "";
      const stackSuffix =
        project.languages.length > 0
          ? ` (Stack: ${project.languages.join(", ")})`
          : "";

      return [
        `- **${project.name}** (${project.category}): ${project.description}${stackSuffix}${linkSuffix}`,
        ...(project.highlights ?? []).map((item) => `  - ${item}`),
      ];
    }),
    "",
    "## Experience",
    "",
    ...ABOUT_PAGE_DATA.experience.map(
      (entry) =>
        `- **${entry.title}** (${entry.period}, ${entry.organization}): ${entry.summary}`
    ),
    "",
    "## Education",
    "",
    ...ABOUT_PAGE_DATA.education.map((entry) => {
      const field = entry.field ? `, ${entry.field}` : "";
      return `- **${entry.institution}** (${entry.period}): ${entry.degree}${field}`;
    }),
    "",
    "## Profiles",
    "",
    "- [GitHub](https://github.com/k-ashix)",
    "- [LinkedIn](https://www.linkedin.com/in/ashix/)",
    "- [X](https://x.com/k_ashix)",
    "- [Instagram](https://www.instagram.com/k.ashix/)",
    `- Email: ${SITE_SEO.email}`,
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
