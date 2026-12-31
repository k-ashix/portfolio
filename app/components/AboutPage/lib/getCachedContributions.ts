import { cacheLife } from "next/cache";

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ContributionsData {
  days: ContributionDay[];
  totalCount: number;
}

interface ContributionsPayload {
  total?: Record<string, number>;
  contributions?: ContributionDay[];
}

/**
 * Fetches and caches the last year of GitHub contributions for `username`
 * using Next.js `use cache` (`cacheComponents: true`).
 * Returns `null` on network/API failure so pages never crash offline.
 */
export async function getCachedContributions(
  username: string
): Promise<ContributionsData | null> {
  "use cache";
  cacheLife("hours");

  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`
    );
    if (!res.ok) return null;

    const json = (await res.json()) as ContributionsPayload;
    if (!Array.isArray(json.contributions) || json.contributions.length === 0) {
      return null;
    }

    const totalCount =
      typeof json.total?.lastYear === "number"
        ? json.total.lastYear
        : json.contributions.reduce((sum, day) => sum + day.count, 0);

    return {
      days: json.contributions,
      totalCount,
    };
  } catch {
    return null;
  }
}
