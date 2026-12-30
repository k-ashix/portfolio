/**
 * Resolve the target base URL consistently across performance/AIO scripts.
 * Order: CLI flag -> PERF_BASE_URL -> BASE_URL -> SITE_URL -> NEXT_PUBLIC_SITE_URL -> PORT -> local fallback.
 * Fails fast in CI when no explicit URL or PORT is provided.
 */
export function resolveBaseUrl(cliValue) {
  const isCi = Boolean(process.env.CI || process.env.GITHUB_ACTIONS);
  const candidates = [
    cliValue,
    process.env.PERF_BASE_URL,
    process.env.BASE_URL,
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.PORT ? `http://127.0.0.1:${process.env.PORT}` : "",
  ];

  const raw = candidates.find(
    (v) => typeof v === "string" && v.trim().length > 0
  );
  if (!raw) {
    if (isCi) {
      throw new Error(
        "Missing target base URL in CI. Pass --base-url/--url or set PERF_BASE_URL, BASE_URL, SITE_URL, NEXT_PUBLIC_SITE_URL, or PORT."
      );
    }
    return "http://localhost:3001";
  }

  let parsed;
  try {
    parsed = new URL(raw.trim());
  } catch {
    throw new Error(`Invalid base URL: "${raw}". Expected an http(s) URL.`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      `Unsupported URL protocol "${parsed.protocol}" in "${raw}". Expected http: or https:.`
    );
  }
  return raw.trim().replace(/\/+$/, "");
}

export function stripOrigin(url) {
  return typeof url === "string" ? url.replace(/^https?:\/\/[^/]+/, "") : "";
}
