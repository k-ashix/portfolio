import { SITE_SEO, getSiteUrl } from "@/app/lib/site-seo";

export async function GET() {
  const siteUrl = getSiteUrl();
  // TODO: Once NEXT_PUBLIC_SITE_URL is configured, canonical links will prepend automatically.
  const basePrefix = siteUrl ?? "";

  const lines = [
    `# ${SITE_SEO.name}`,
    "",
    `> ${SITE_SEO.description}`,
    "",
    "## Overview",
    `- Role: AI-Assisted Design & Engineering — Frontend Design & Development (FDD) and Forward-Deployed Engineering (FDE)`,
    `- Focus: Connecting ideas, artificial intelligence, engineering, creativity, and business outcomes (building & contributing since mid-2024)`,
    `- Availability: ${SITE_SEO.availability}`,
    `- Contact: ${SITE_SEO.email}`,
    ...(siteUrl ? [`- Website: ${siteUrl}`] : []),
    "",
    "## Sections",
    `- Hero (${basePrefix}/): Interactive 3-layer display introduction with Light/Dark Shade switcher`,
    `- About (${basePrefix}/#about): Philosophy, WebGL particle simulation (MeshSimulation), and contributions`,
    `- Engineering (${basePrefix}/#engineering): Full-viewport SheetStack case studies and deep-dive architecture stories`,
    `- Showcase (${basePrefix}/): Scroll-driven 3D headset-to-sphere interactive showcase`,
    "",
    "## Featured Engineering Work",
    ...SITE_SEO.projects.map((project) => {
      const links = [
        project.codeRepository ? `[GitHub](${project.codeRepository})` : null,
        project.downloadUrl ? `[Release](${project.downloadUrl})` : null,
      ].filter((value): value is string => value !== null);
      const suffix = links.length > 0 ? ` ${links.join(" | ")}` : "";
      return `- **${project.name}** (${project.category}): ${project.description}${suffix}`;
    }),
    "",
    "## Profiles",
    `- GitHub: https://github.com/k-ashix`,
    `- LinkedIn: https://www.linkedin.com/in/ashix/`,
    `- X: https://x.com/k_ashix`,
    `- Instagram: https://www.instagram.com/k.ashix/`,
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
