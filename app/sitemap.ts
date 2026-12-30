import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/app/lib/site-seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  // TODO: Set NEXT_PUBLIC_SITE_URL once production domain is live so canonical URLs emit here.
  if (!siteUrl) {
    return [];
  }

  return [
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
}
