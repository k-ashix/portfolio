import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { resolveBaseUrl, stripOrigin } from "./resolve-base-url.mjs";

// --- CLI OPTIONS ---

function parseArgs(argv) {
  const options = {
    url: "",
    outDir: path.join(process.cwd(), ".lighthouse"),
    runs: 1,
    presets: ["desktop", "mobile"],
    chromePath: "",
    headless: true,
    minPerf: null,
    maxLcpMs: null,
    label: "",
    note: "",
    scorecardPath: "",
    reportSuffix: "",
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
    } else if (arg === "--label" && next) {
      options.label = next;
      i += 1;
    } else if (arg === "--note" && next) {
      options.note = next;
      i += 1;
    } else if (arg === "--scorecard" && next) {
      options.scorecardPath = path.resolve(next);
      i += 1;
    } else if (arg === "--slug" && next) {
      options.reportSuffix = next.replace(/[^a-zA-Z0-9_-]/g, "-");
      i += 1;
    }
  }

  if (!options.url) {
    options.url = `${resolveBaseUrl("")}/`;
  } else {
    options.url = resolveBaseUrl(options.url);
  }
  return options;
}

// --- CLI OPTIONS (END) ---

// --- LIGHTHOUSE RUNNER ---

function runLighthouse(options, preset, runIndex) {
  const prefix = options.reportSuffix ? `${options.reportSuffix}-` : "";
  const suffix = options.runs > 1 ? `-run${runIndex}` : "";
  const outPath = path.join(options.outDir, `${prefix}${preset}${suffix}.json`);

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
      url: stripOrigin(req.url),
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
      url: stripOrigin(item.url),
      totalBytes: item.totalBytes ?? 0,
      wastedBytes: item.wastedBytes ?? 0,
    })) ?? [];

  const totalByteWeight = audits["total-byte-weight"]?.numericValue ?? null;
  const unusedJsKiB = Math.round(
    (audits["unused-javascript"]?.details?.items ?? []).reduce(
      (sum, item) => sum + (item.wastedBytes ?? 0),
      0
    ) / 1024
  );
  const unusedCssKiB = Math.round(
    (audits["unused-css-rules"]?.details?.items ?? []).reduce(
      (sum, item) => sum + (item.wastedBytes ?? 0),
      0
    ) / 1024
  );
  const fontCount = fonts.length;
  const fontKiB = Math.round(
    fonts.reduce((sum, f) => sum + (f.transferSize ?? 0), 0) / 1024
  );
  const lcpDelayItem = lcpSubparts.find((part) =>
    /render delay/i.test(part.label ?? part.subpart ?? "")
  );
  const lcpRenderDelayMs =
    typeof lcpDelayItem?.duration === "number"
      ? Math.round(lcpDelayItem.duration)
      : null;
  const finalUrl = stripOrigin(
    report.finalDisplayedUrl ?? report.finalUrl ?? ""
  );

  const forcedReflows = audits["forced-reflow-insight"]?.details?.items ?? [];
  const clsCulprits = audits["cls-culprits-insight"]?.details?.items ?? [];
  const bfcache = audits["bf-cache"]?.details?.items ?? [];

  const failingCategoryAudits = (categoryKey) =>
    (cats[categoryKey]?.auditRefs ?? [])
      .map((ref) => ({
        id: ref.id,
        weight: ref.weight ?? 0,
        audit: audits[ref.id],
      }))
      .filter(
        (entry) =>
          entry.audit &&
          entry.audit.score !== null &&
          entry.audit.score < 1 &&
          entry.audit.scoreDisplayMode !== "notApplicable" &&
          entry.audit.scoreDisplayMode !== "informative" &&
          entry.audit.scoreDisplayMode !== "manual"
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

  const failingA11yAudits = failingCategoryAudits("accessibility");
  const failingBpAudits = failingCategoryAudits("best-practices");
  const failingSeoAudits = failingCategoryAudits("seo");

  return {
    preset,
    finalUrl: finalUrl || "/",
    benchmarkIndex: report.environment?.benchmarkIndex ?? null,
    totalByteWeight,
    unusedJsKiB,
    unusedCssKiB,
    fontCount,
    fontKiB,
    lcpRenderDelayMs,
    scores,
    metrics,
    lcpElement,
    lcpSubparts,
    fonts,
    images,
    failingPerfAudits,
    failingA11yAudits,
    failingBpAudits,
    failingSeoAudits,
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
    `Metrics: FCP ${fmtMs(summary.metrics.fcpMs)} | LCP ${fmtMs(summary.metrics.lcpMs)} | TBT ${fmtMs(summary.metrics.tbtMs)} | CLS ${summary.metrics.cls?.toFixed(4) ?? "n/a"} | SI ${fmtMs(summary.metrics.siMs)} | TTFB ${fmtMs(summary.metrics.ttfbMs)} | Bench ${summary.benchmarkIndex != null ? Math.round(summary.benchmarkIndex) : "n/a"}`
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
  for (const [label, list] of [
    ["A11y", summary.failingA11yAudits],
    ["BP", summary.failingBpAudits],
    ["SEO", summary.failingSeoAudits],
  ]) {
    if (list && list.length > 0) {
      console.log(`Failing ${label} Audits:`);
      for (const audit of list) {
        console.log(
          `  - ${audit.id} (${audit.score}, w=${audit.weight}): ${audit.title}${audit.displayValue ? ` — ${audit.displayValue}` : ""}`
        );
      }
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
  const medianA11y = median(
    runs.map((r) => r.summary.scores.accessibility ?? 0)
  );
  const medianBp = median(runs.map((r) => r.summary.scores.bestPractices ?? 0));
  const medianSeo = median(runs.map((r) => r.summary.scores.seo ?? 0));
  const medianFcp = median(runs.map((r) => r.summary.metrics.fcpMs ?? 0));
  const medianLcp = median(runs.map((r) => r.summary.metrics.lcpMs ?? 0));
  const medianTbt = median(runs.map((r) => r.summary.metrics.tbtMs ?? 0));
  const medianCls = median(runs.map((r) => r.summary.metrics.cls ?? 0));
  const medianSi = median(runs.map((r) => r.summary.metrics.siMs ?? 0));
  const medianTtfb = median(runs.map((r) => r.summary.metrics.ttfbMs ?? 0));
  const medianBench = median(runs.map((r) => r.summary.benchmarkIndex ?? 0));
  const rep = runs[Math.floor(runs.length / 2)].summary;
  allSummaries.push({
    url: options.url,
    finalUrl: rep.finalUrl,
    label: options.label || options.reportSuffix || options.url,
    preset,
    runs: runs.length,
    medianPerformance: medianPerf,
    minPerformance: Math.min(
      ...runs.map((r) => r.summary.scores.performance ?? 0)
    ),
    maxPerformance: Math.max(
      ...runs.map((r) => r.summary.scores.performance ?? 0)
    ),
    medianAccessibility: medianA11y,
    medianBestPractices: medianBp,
    medianSeo: medianSeo,
    medianFcpMs: Math.round(medianFcp),
    medianLcpMs: Math.round(medianLcp),
    medianTbtMs: Math.round(medianTbt),
    medianCls: Number(medianCls.toFixed(4)),
    medianSiMs: Math.round(medianSi),
    medianTtfbMs: Math.round(medianTtfb),
    totalKiB:
      typeof rep.totalByteWeight === "number"
        ? Math.round(rep.totalByteWeight / 1024)
        : null,
    unusedJsKiB: rep.unusedJsKiB,
    unusedCssKiB: rep.unusedCssKiB,
    fontsSummary: `${rep.fontCount}/${rep.fontKiB}K`,
    lcpRenderDelayMs: rep.lcpRenderDelayMs,
    hasWarnings: runs.some((r) => (r.summary.warnings?.length ?? 0) > 0),
    medianBenchmarkIndex: Math.round(medianBench),
    reportPaths: runs.map((r) => r.outPath),
    representative: rep,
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

const summaryName = options.reportSuffix
  ? `summary-${options.reportSuffix}.json`
  : "summary.json";
const summaryPath = path.join(options.outDir, summaryName);
fs.writeFileSync(summaryPath, JSON.stringify(allSummaries, null, 2));
console.log(`\nSaved summary to ${summaryPath}`);

if (options.scorecardPath) {
  const exists = fs.existsSync(options.scorecardPath);
  const lines = [];
  if (!exists) {
    lines.push(
      "# Performance Scorecard (Append-Only A/B Log)",
      "",
      "| Phase / Change | Route | Preset | Runs | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | SI | TTFB | Bench | Why / Notes |",
      "| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |"
    );
  }
  const routeLabel = stripOrigin(options.url) || "/";
  const phaseLabel = options.label || "Run";
  const noteText = (options.note || "-").replaceAll("|", "\\|");
  for (const s of allSummaries) {
    const perfRange =
      s.minPerformance !== s.maxPerformance
        ? `${s.medianPerformance} (${s.minPerformance}-${s.maxPerformance})`
        : `${s.medianPerformance}`;
    const extras = `Final:\`${s.finalUrl}\` Bytes:${s.totalKiB ?? "n/a"}K UnusedJS:${s.unusedJsKiB}K UnusedCSS:${s.unusedCssKiB}K Fonts:${s.fontsSummary} LcpDelay:${s.lcpRenderDelayMs ?? "n/a"}ms${s.hasWarnings ? " WARN" : ""}`;
    lines.push(
      `| ${phaseLabel} | \`${routeLabel}\` | ${s.preset} | ${s.runs} | ${perfRange} | ${s.medianAccessibility} | ${s.medianBestPractices} | ${s.medianSeo} | ${s.medianFcpMs} ms | ${s.medianLcpMs} ms | ${s.medianTbtMs} ms | ${s.medianCls.toFixed(4)} | ${s.medianSiMs} ms | ${s.medianTtfbMs} ms | ${s.medianBenchmarkIndex} | ${extras} — ${noteText} |`
    );
  }
  fs.mkdirSync(path.dirname(options.scorecardPath), { recursive: true });
  fs.appendFileSync(options.scorecardPath, `${lines.join("\n")}\n`);
  console.log(`Appended scorecard rows to ${options.scorecardPath}`);
}

if (failedBudget) {
  process.exit(1);
}

// --- MAIN (END) ---
