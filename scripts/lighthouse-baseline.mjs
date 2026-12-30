import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// --- CLI OPTIONS ---

function parseArgs(argv) {
  const options = {
    url: "http://localhost:3001/",
    outDir: path.join(process.cwd(), ".lighthouse"),
    runs: 1,
    presets: ["desktop", "mobile"],
    chromePath: "",
    headless: true,
    minPerf: null,
    maxLcpMs: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--url" && next) {
      options.url = next;
      i += 1;
    } else if (arg === "--out" && next) {
      options.outDir = path.resolve(next);
      i += 1;
    } else if (arg === "--runs" && next) {
      options.runs = Math.max(1, Number.parseInt(next, 10) || 1);
      i += 1;
    } else if (arg === "--preset" && next) {
      options.presets = next
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      i += 1;
    } else if (arg === "--chrome-path" && next) {
      options.chromePath = next;
      i += 1;
    } else if (arg === "--visible") {
      options.headless = false;
    } else if (arg === "--min-perf" && next) {
      options.minPerf = Number.parseFloat(next);
      i += 1;
    } else if (arg === "--max-lcp" && next) {
      options.maxLcpMs = Number.parseFloat(next);
      i += 1;
    }
  }

  return options;
}

// --- CLI OPTIONS (END) ---

// --- LIGHTHOUSE RUNNER ---

function runLighthouse(options, preset, runIndex) {
  const suffix = options.runs > 1 ? `-run${runIndex}` : "";
  const outPath = path.join(options.outDir, `${preset}${suffix}.json`);

  const chromeFlags = [
    ...(options.headless ? ["--headless=new", "--disable-gpu-sandbox"] : []),
    "--disable-extensions",
    "--no-first-run",
    "--no-default-browser-check",
  ].join(" ");

  const args = [
    "--yes",
    "lighthouse",
    options.url,
    "--output=json",
    `--output-path=${outPath}`,
    "--only-categories=performance,accessibility,best-practices,seo",
    "--quiet",
    `--chrome-flags=${chromeFlags}`,
  ];

  if (preset === "desktop") {
    args.push("--preset=desktop");
  }

  const env = { ...process.env };
  if (options.chromePath) {
    env.CHROME_PATH = options.chromePath;
  }

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const result =
      process.platform === "win32"
        ? spawnSync(
            process.env.ComSpec || "cmd.exe",
            [
              "/d",
              "/s",
              "/c",
              ["npx", ...args]
                .map((arg) => (/\s/.test(arg) ? `"${arg}"` : arg))
                .join(" "),
            ],
            {
              stdio: "inherit",
              windowsVerbatimArguments: true,
              env,
            }
          )
        : spawnSync("npx", args, {
            stdio: "inherit",
            env,
          });

    if (fs.existsSync(outPath)) {
      const report = JSON.parse(fs.readFileSync(outPath, "utf8"));
      if (
        report.runtimeError?.code === "NO_NAVSTART" &&
        attempt < maxAttempts
      ) {
        console.warn(
          `Transient NO_NAVSTART for preset=${preset} run=${runIndex} (attempt ${attempt}/${maxAttempts}), retrying...`
        );
        continue;
      }
      if (result.status !== 0 && !report.categories?.performance?.score) {
        throw new Error(
          `Lighthouse failed for preset=${preset} run=${runIndex}: ${report.runtimeError?.message ?? `exit ${result.status}`}`
        );
      }
      return { outPath, report };
    }

    if (attempt === maxAttempts) {
      throw new Error(
        `Lighthouse failed for preset=${preset} run=${runIndex} (exit ${result.status ?? "unknown"})`
      );
    }
  }
}

// --- LIGHTHOUSE RUNNER (END) ---

// --- REPORT SUMMARIZER ---

function scorePct(category) {
  return category?.score != null ? Math.round(category.score * 100) : null;
}

function fmtMs(value) {
  return typeof value === "number" ? `${Math.round(value)} ms` : "n/a";
}

function fmtKb(bytes) {
  return typeof bytes === "number" ? `${(bytes / 1024).toFixed(1)} KiB` : "n/a";
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function summarizeReport(preset, report) {
  const audits = report.audits ?? {};
  const cats = report.categories ?? {};

  const scores = {
    performance: scorePct(cats.performance),
    accessibility: scorePct(cats.accessibility),
    bestPractices: scorePct(cats["best-practices"]),
    seo: scorePct(cats.seo),
  };

  const metrics = {
    fcpMs: audits["first-contentful-paint"]?.numericValue ?? null,
    lcpMs: audits["largest-contentful-paint"]?.numericValue ?? null,
    tbtMs: audits["total-blocking-time"]?.numericValue ?? null,
    cls: audits["cumulative-layout-shift"]?.numericValue ?? null,
    siMs: audits["speed-index"]?.numericValue ?? null,
    ttfbMs: audits["server-response-time"]?.numericValue ?? null,
  };

  const lcpElement =
    audits["lcp-lazy-loaded"]?.details?.items?.[0]?.node?.selector ??
    audits["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]
      ?.node?.selector ??
    audits["lcp-breakdown-insight"]?.details?.items?.find?.(
      (item) => item?.type === "node"
    )?.selector ??
    null;

  const lcpSubparts =
    audits["lcp-breakdown-insight"]?.details?.items?.find?.(
      (item) => item?.type === "table"
    )?.items ??
    audits["largest-contentful-paint-element"]?.details?.items?.[1]?.items ??
    [];

  const networkItems = audits["network-requests"]?.details?.items ?? [];
  const fonts = networkItems
    .filter((req) => req.resourceType === "Font")
    .map((req) => ({
      url: path.basename(req.url.split("?")[0]),
      transferSize: req.transferSize ?? 0,
      durationMs: Math.round(
        (req.networkEndTime ?? 0) - (req.networkRequestTime ?? 0)
      ),
    }));
  const images = networkItems
    .filter((req) => req.resourceType === "Image")
    .map((req) => ({
      url: req.url.replace(/^http:\/\/[^/]+/, ""),
      transferSize: req.transferSize ?? 0,
      mimeType: req.mimeType ?? "",
      durationMs: Math.round(
        (req.networkEndTime ?? 0) - (req.networkRequestTime ?? 0)
      ),
    }));

  const failingPerfAudits = (cats.performance?.auditRefs ?? [])
    .map((ref) => ({
      id: ref.id,
      weight: ref.weight ?? 0,
      audit: audits[ref.id],
    }))
    .filter(
      (entry) =>
        entry.audit && entry.audit.score !== null && entry.audit.score < 0.9
    )
    .sort(
      (a, b) =>
        b.weight - a.weight || (a.audit.score ?? 1) - (b.audit.score ?? 1)
    )
    .map(({ id, weight, audit }) => ({
      id,
      title: audit.title,
      score: Math.round((audit.score ?? 0) * 100),
      weight,
      displayValue: audit.displayValue ?? "",
    }));

  const renderBlocking =
    audits["render-blocking-insight"]?.details?.items ??
    audits["render-blocking-resources"]?.details?.items ??
    [];

  const unusedJs =
    audits["unused-javascript"]?.details?.items?.slice(0, 6).map((item) => ({
      url: item.url.replace(/^http:\/\/[^/]+/, ""),
      totalBytes: item.totalBytes ?? 0,
      wastedBytes: item.wastedBytes ?? 0,
    })) ?? [];

  const forcedReflows = audits["forced-reflow-insight"]?.details?.items ?? [];
  const clsCulprits = audits["cls-culprits-insight"]?.details?.items ?? [];
  const bfcache = audits["bf-cache"]?.details?.items ?? [];

  return {
    preset,
    scores,
    metrics,
    lcpElement,
    lcpSubparts,
    fonts,
    images,
    failingPerfAudits,
    renderBlocking,
    unusedJs,
    forcedReflows,
    clsCulprits,
    bfcache,
    warnings: report.runWarnings ?? [],
  };
}

function printSummary(summary) {
  console.log(`\n=== ${summary.preset.toUpperCase()} ===`);
  console.log(
    `Scores: Perf ${summary.scores.performance} | A11y ${summary.scores.accessibility} | BP ${summary.scores.bestPractices} | SEO ${summary.scores.seo}`
  );
  console.log(
    `Metrics: FCP ${fmtMs(summary.metrics.fcpMs)} | LCP ${fmtMs(summary.metrics.lcpMs)} | TBT ${fmtMs(summary.metrics.tbtMs)} | CLS ${summary.metrics.cls?.toFixed(4) ?? "n/a"} | SI ${fmtMs(summary.metrics.siMs)} | TTFB ${fmtMs(summary.metrics.ttfbMs)}`
  );
  if (summary.lcpElement) {
    console.log(`LCP Element: ${summary.lcpElement}`);
  }
  if (summary.lcpSubparts.length > 0) {
    console.log("LCP Subparts:");
    for (const part of summary.lcpSubparts) {
      const label = part.label ?? part.subpart ?? part.phase ?? "part";
      const dur = part.duration ?? part.timing;
      console.log(
        `  - ${label}: ${typeof dur === "number" ? fmtMs(dur) : dur}`
      );
    }
  }
  console.log(
    `Fonts (${summary.fonts.length}, total ${fmtKb(summary.fonts.reduce((s, f) => s + f.transferSize, 0))}):`
  );
  for (const font of summary.fonts) {
    console.log(
      `  - ${font.url} (${fmtKb(font.transferSize)}, ${font.durationMs} ms)`
    );
  }
  console.log(
    `Images (${summary.images.length}, total ${fmtKb(summary.images.reduce((s, img) => s + img.transferSize, 0))}):`
  );
  for (const img of summary.images) {
    console.log(
      `  - ${img.url} [${img.mimeType}] (${fmtKb(img.transferSize)}, ${img.durationMs} ms)`
    );
  }
  if (summary.failingPerfAudits.length > 0) {
    console.log("Failing/sub-90 Perf Audits:");
    for (const audit of summary.failingPerfAudits) {
      console.log(
        `  - ${audit.id} (${audit.score}, w=${audit.weight}): ${audit.title}${audit.displayValue ? ` — ${audit.displayValue}` : ""}`
      );
    }
  }
  if (summary.warnings.length > 0) {
    console.log("Run Warnings:", summary.warnings.join(" | "));
  }
}

// --- REPORT SUMMARIZER (END) ---

// --- MAIN ---

const options = parseArgs(process.argv.slice(2));
fs.mkdirSync(options.outDir, { recursive: true });

const allSummaries = [];
let failedBudget = false;

for (const preset of options.presets) {
  const runs = [];
  for (let i = 1; i <= options.runs; i += 1) {
    console.log(
      `Running Lighthouse (${preset}, run ${i}/${options.runs}) -> ${options.url}`
    );
    const { outPath, report } = runLighthouse(options, preset, i);
    const summary = summarizeReport(preset, report);
    runs.push({ outPath, summary });
    printSummary(summary);
  }

  const medianPerf = median(runs.map((r) => r.summary.scores.performance ?? 0));
  const medianLcp = median(runs.map((r) => r.summary.metrics.lcpMs ?? 0));
  allSummaries.push({
    preset,
    runs: runs.length,
    medianPerformance: medianPerf,
    medianLcpMs: Math.round(medianLcp),
    reportPaths: runs.map((r) => r.outPath),
    representative: runs[Math.floor(runs.length / 2)].summary,
  });

  if (options.minPerf !== null && medianPerf < options.minPerf) {
    console.error(
      `Budget failed [${preset}]: Perf ${medianPerf} < ${options.minPerf}`
    );
    failedBudget = true;
  }
  if (options.maxLcpMs !== null && medianLcp > options.maxLcpMs) {
    console.error(
      `Budget failed [${preset}]: LCP ${Math.round(medianLcp)} ms > ${options.maxLcpMs} ms`
    );
    failedBudget = true;
  }
}

const summaryPath = path.join(options.outDir, "summary.json");
fs.writeFileSync(summaryPath, JSON.stringify(allSummaries, null, 2));
console.log(`\nSaved summary to ${summaryPath}`);

if (failedBudget) {
  process.exit(1);
}

// --- MAIN (END) ---
