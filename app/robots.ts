import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/app/lib/site-seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: [
          "*",
          "GPTBot",
          "OAI-SearchBot",
          "ClaudeBot",
          "PerplexityBot",
          "Google-Extended",
        ],
        allow: "/",
      },
    ],
    // TODO: Set NEXT_PUBLIC_SITE_URL once production domain is live so Sitemap resolves automatically.
    ...(siteUrl ? { sitemap: `${siteUrl}/sitemap.xml` } : {}),
  };
}
