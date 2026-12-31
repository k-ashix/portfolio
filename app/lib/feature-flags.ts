import manifest from "./feature-flags.manifest.json";

export type FeatureFlagSurface =
  "route" | "navbar" | "footer" | "sitemap" | "llmsTxt";

export interface FeatureFlagConfig {
  readonly description: string;
  readonly development: boolean;
  readonly production: boolean;
  readonly routes?: readonly string[];
  readonly routeFiles?: readonly string[];
  readonly requiredWhenProduction?: readonly FeatureFlagSurface[];
}

export type FeatureFlagId = keyof typeof manifest.flags;

export const FEATURE_FLAGS = manifest.flags as Readonly<
  Record<FeatureFlagId, FeatureFlagConfig>
>;

export const FEATURE_FLAG_IDS = Object.keys(
  FEATURE_FLAGS
) as ReadonlyArray<FeatureFlagId>;

function parseBooleanOverride(raw: string | undefined): boolean | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return undefined;
}

function getEnvOverride(flag: FeatureFlagId): boolean | undefined {
  // Explicit per-flag lookup keeps Next.js client env inlining predictable.
  switch (flag) {
    case "component":
      return parseBooleanOverride(process.env.NEXT_PUBLIC_FEATURE_COMPONENT);
    case "journal":
      return parseBooleanOverride(process.env.NEXT_PUBLIC_FEATURE_JOURNAL);
    default: {
      const envKey = `NEXT_PUBLIC_FEATURE_${String(flag)
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "_")}`;
      return parseBooleanOverride(process.env[envKey]);
    }
  }
}

/**
 * Returns whether a feature flag is enabled for the active environment.
 *
 * - Production builds (`NODE_ENV === "production"`) strictly read `manifest.flags[flag].production`.
 * - Non-production builds read `manifest.flags[flag].development` and accept an optional
 *   `NEXT_PUBLIC_FEATURE_<FLAG>=true|false` override for quick local previews.
 */
export function isFeatureEnabled(flag: FeatureFlagId): boolean {
  const config = FEATURE_FLAGS[flag];
  if (!config) return false;

  if (process.env.NODE_ENV === "production") {
    return config.production;
  }

  const override = getEnvOverride(flag);
  return override !== undefined ? override : config.development;
}

/**
 * Returns routes that are disabled in production builds, used for build-time
 * `X-Robots-Tag: noindex, nofollow` headers in `next.config.ts`.
 */
export function getDisabledProductionRoutes(): string[] {
  const routes: string[] = [];
  for (const flag of FEATURE_FLAG_IDS) {
    const config = FEATURE_FLAGS[flag];
    if (!config.production && config.routes) {
      routes.push(...config.routes);
    }
  }
  return routes;
}
