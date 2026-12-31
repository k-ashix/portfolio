import type { NextConfig } from "next";
import featureFlagsManifest from "./app/lib/feature-flags.manifest.json";

function getDisabledProductionRouteHeaders() {
  if (process.env.NODE_ENV !== "production") {
    return [];
  }

  const headers: Array<{
    source: string;
    headers: Array<{ key: string; value: string }>;
  }> = [];

  for (const config of Object.values(featureFlagsManifest.flags)) {
    if (config.production || !("routes" in config) || !config.routes) continue;
    for (const route of config.routes) {
      headers.push({
        source: route,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      });
      headers.push({
        source: `${route}/:path*`,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      });
    }
  }

  return headers;
}

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "raw.githubusercontent.com",
      },
    ],
  },
  experimental: {
    agentFeedback: true,
    inlineCss: false,
    optimizePackageImports: ["lucide-react"],
    globalNotFound: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      ...getDisabledProductionRouteHeaders(),
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        condition: {
          not: { path: "*.module.css" },
        },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
