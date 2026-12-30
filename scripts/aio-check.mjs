import fs from "node:fs";
import path from "node:path";
import { resolveBaseUrl } from "./resolve-base-url.mjs";

// --- CLI OPTIONS ---

function parseArgs(argv) {
  const options = {
    baseUrlCli: "",
    scorecardPath: "",
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--base-url" && next) {
      options.baseUrlCli = next;
      i += 1;
    } else if (arg === "--scorecard" && next) {
      options.scorecardPath = path.resolve(next);
      i += 1;
    }
  }
  options.baseUrl = resolveBaseUrl(options.baseUrlCli);
  return options;
}

// --- CHECK HELPERS ---

async function fetchText(url, redirect = "follow") {
  const res = await fetch(url, { redirect });
  const body = await res.text();
  return { res, body };
}

function extractTag(html, regex) {
  const m = html.match(regex);
  return m ? m[1].trim() : null;
}

function extractJsonLd(html) {
  const blocks = [];
  const re =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    try {
      blocks.push(JSON.parse(m[1]));
    } catch (err) {
      blocks.push({ __parseError: String(err) });
    }
  }
  return blocks;
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// --- MAIN ---

const options = parseArgs(process.argv.slice(2));
const results = [];

function record(check, target, status, detail) {
  results.push({ check, target, status, detail });
  console.log(`[${status}] ${check} (${target}): ${detail}`);
}

// 1. robots.txt & AI crawler allowances
try {
  const { res, body } = await fetchText(`${options.baseUrl}/robots.txt`);
  const bots = [
    "GPTBot",
    "OAI-SearchBot",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
  ];
  const missing = bots.filter((b) => !body.includes(b));
  const allowsRoot = /Allow:\s*\/\s*$/im.test(body);
  if (res.status === 200 && missing.length === 0 && allowsRoot) {
    record(
      "robots.txt",
      "/robots.txt",
      "PASS",
      `HTTP 200, allows ${bots.join(", ")}`
    );
  } else {
    record(
      "robots.txt",
      "/robots.txt",
      res.status === 200 ? "WARN" : "FAIL",
      `HTTP ${res.status}, missing=[${missing.join(", ")}], allowsRoot=${allowsRoot}`
    );
  }
} catch (err) {
  record("robots.txt", "/robots.txt", "FAIL", String(err));
}

// 2. llms.txt
try {
  const { res, body } = await fetchText(`${options.baseUrl}/llms.txt`);
  const ct = res.headers.get("content-type") || "";
  const hasSections =
    body.includes("## Routes") &&
    body.includes("## Projects") &&
    body.includes("## Experience");
  if (
    res.status === 200 &&
    ct.includes("text/plain") &&
    hasSections &&
    body.length > 200
  ) {
    record(
      "llms.txt",
      "/llms.txt",
      "PASS",
      `HTTP 200, ${ct}, ${body.length} chars, core sections present`
    );
  } else {
    record(
      "llms.txt",
      "/llms.txt",
      res.status === 200 ? "WARN" : "FAIL",
      `HTTP ${res.status}, ct=${ct}, len=${body.length}, hasSections=${hasSections}`
    );
  }
} catch (err) {
  record("llms.txt", "/llms.txt", "FAIL", String(err));
}

// 3. sitemap.xml
try {
  const { res, body } = await fetchText(`${options.baseUrl}/sitemap.xml`);
  const locs = [...body.matchAll(/<loc>(.*?)<\/loc>/gi)].map((m) =>
    m[1].trim()
  );
  const redirectHits = locs.filter((u) =>
    /\/(work|showcase|contact)(\/|$)/i.test(u)
  );
  if (res.status !== 200) {
    record("sitemap.xml", "/sitemap.xml", "FAIL", `HTTP ${res.status}`);
  } else if (locs.length === 0) {
    record(
      "sitemap.xml",
      "/sitemap.xml",
      "WARN",
      "HTTP 200, valid XML, 0 <loc> entries (NEXT_PUBLIC_SITE_URL unset)"
    );
  } else if (redirectHits.length > 0) {
    record(
      "sitemap.xml",
      "/sitemap.xml",
      "FAIL",
      `Contains redirect URLs: ${redirectHits.join(", ")}`
    );
  } else {
    record(
      "sitemap.xml",
      "/sitemap.xml",
      "PASS",
      `HTTP 200, ${locs.length} canonical URLs, 0 redirects`
    );
  }
} catch (err) {
  record("sitemap.xml", "/sitemap.xml", "FAIL", String(err));
}

// 4. Canonical HTML pages: metadata, duplicate brand, JSON-LD, no-JS SSR text
for (const route of ["/", "/about"]) {
  try {
    const { res, body } = await fetchText(`${options.baseUrl}${route}`);
    const title = extractTag(body, /<title[^>]*>([\s\S]*?)<\/title>/i);
    const desc =
      extractTag(
        body,
        /<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i
      ) ||
      extractTag(
        body,
        /<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i
      );
    const hasOg = /property=["']og:title["']/i.test(body);
    const hasTwitter = /name=["']twitter:card["']/i.test(body);
    const hasCanonical = /rel=["']canonical["']/i.test(body);
    const dupBrand = title ? /ASHISH.*ASHISH/i.test(title) : false;
    const jsonLd = extractJsonLd(body);
    const validSchema = jsonLd.some(
      (b) => b["@context"] === "https://schema.org"
    );
    const parseErrors = jsonLd.filter((b) => b.__parseError).length;
    const plainTextLen = stripTags(body).length;

    record(
      "SSR Metadata",
      route,
      res.status === 200 && title && desc && !dupBrand ? "PASS" : "FAIL",
      `HTTP ${res.status}, title="${title}", dupBrand=${dupBrand}, desc=${desc ? `${desc.length}c` : "missing"}, og=${hasOg}, twitter=${hasTwitter}, canonical=${hasCanonical}`
    );

    if (route === "/") {
      record(
        "JSON-LD",
        route,
        validSchema && parseErrors === 0 ? "PASS" : "FAIL",
        `blocks=${jsonLd.length}, schema.org=${validSchema}, parseErrors=${parseErrors}`
      );
    } else {
      record(
        "JSON-LD",
        route,
        validSchema && parseErrors === 0 ? "PASS" : "WARN",
        validSchema
          ? `blocks=${jsonLd.length}, schema.org=${validSchema}`
          : "No route-specific JSON-LD block on /about"
      );
    }

    record(
      "No-JS Readability",
      route,
      plainTextLen >= 300 ? "PASS" : "WARN",
      `${plainTextLen} chars of raw SSR text visible without JavaScript`
    );
  } catch (err) {
    record("SSR Check", route, "FAIL", String(err));
  }
}

// 5. Redirect routes (manual inspection, no false 200 claims)
for (const route of ["/work", "/showcase", "/contact", "/work/edu-babu"]) {
  try {
    const res = await fetch(`${options.baseUrl}${route}`, {
      redirect: "manual",
    });
    const location = res.headers.get("location") || "";
    const isRedirect =
      res.status >= 300 && res.status < 400 && location.length > 0;
    record(
      "Redirect",
      route,
      isRedirect ? "PASS" : "WARN",
      `HTTP ${res.status} -> ${location || "(none)"}`
    );
  } catch (err) {
    record("Redirect", route, "FAIL", String(err));
  }
}

// Optional append to scorecard markdown
if (options.scorecardPath) {
  const lines = [
    "",
    "## AIO / SEO / SSR Readability Check (Non-Lighthouse Deterministic Audit)",
    "",
    "| Check | Target | Status | Details |",
    "| :--- | :--- | :---: | :--- |",
    ...results.map(
      (r) =>
        `| ${r.check} | \`${r.target}\` | ${r.status} | ${r.detail.replaceAll("|", "\\|")} |`
    ),
    "",
  ];
  fs.mkdirSync(path.dirname(options.scorecardPath), { recursive: true });
  fs.appendFileSync(options.scorecardPath, lines.join("\n"));
  console.log(`\nAppended AIO check table to ${options.scorecardPath}`);
}
