import type { MetadataRoute } from "next";
import { isFeatureEnabled } from "@/app/lib/feature-flags";
import { getSiteUrl } from "@/app/lib/site-seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  // TODO: Set NEXT_PUBLIC_SITE_URL once production domain is live so canonical URLs emit here.
  if (!siteUrl) {
    return [];
  }

  const entries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${siteUrl}/about`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  if (isFeatureEnabled("component")) {
    entries.push({
      url: `${siteUrl}/component`,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  if (isFeatureEnabled("journal")) {
    entries.push({
      url: `${siteUrl}/journal`,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return entries;
}
