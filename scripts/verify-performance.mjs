import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { resolveBaseUrl } from "./resolve-base-url.mjs";

// --- DEFAULTS ---

const MAX_WORKERS = 8;
const PREFERRED_WORKERS = 4;

function resolveIoConcurrency() {
  const isCi = Boolean(process.env.CI || process.env.GITHUB_ACTIONS);
  const cpuCount =
    typeof os.availableParallelism === "function"
      ? os.availableParallelism()
      : os.cpus().length;
  // Auto-fallback to 1 on CI or low-core hosts (e.g., 2–4 vCPU runners).
  if (isCi || cpuCount <= 4) {
    return { concurrency: 1, reason: isCi ? "CI" : `${cpuCount} CPUs` };
  }
  return {
    concurrency: Math.min(MAX_WORKERS, PREFERRED_WORKERS),
    reason: `${cpuCount} CPUs`,
  };
}

const DEFAULT_ROUTES = [
  { url: "/", slug: "home", runs: 3 },
  { url: "/about", slug: "about", runs: 3 },
  { url: "/?work=edu-babu", slug: "work-edubabu", runs: 3 },
  { url: "/#engineering", slug: "hash-engineering", runs: 1 },
  { url: "/#showcase", slug: "hash-showcase", runs: 1 },
  { url: "/#contact", slug: "hash-contact", runs: 1 },
  { url: "/work", slug: "redirect-work", runs: 1 },
  { url: "/showcase", slug: "redirect-showcase", runs: 1 },
  { url: "/contact", slug: "redirect-contact", runs: 1 },
  { url: "/work/edu-babu", slug: "redirect-work-edubabu", runs: 1 },
];

// --- CLI OPTIONS ---

function parseArgs(argv) {
  const io = resolveIoConcurrency();
  const options = {
    baseUrlCli: "",
    outDir: path.join(process.cwd(), ".lighthouse"),
    scorecardPath: path.join(
      process.cwd(),
      ".lighthouse",
      "performance-score.md"
    ),
    label: "Verify",
    note: "Unified Lighthouse + AIO run",
    presets: "desktop,mobile",
    mode: "accurate", // "accurate" runs Lighthouse sequentially (1); "sweep" uses io workers.
    ioConcurrency: io.concurrency,
    ioReason: io.reason,
    concurrency: 1, // CPU-bound Lighthouse defaults to 1 to prevent TBT/LCP jitter.
    concurrencySource: "sequential:accurate",
    runsOverride: null,
    skipAio: false,
    skipLighthouse: false,
    routes: DEFAULT_ROUTES,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--base-url" && next) {
      options.baseUrlCli = next;
      i += 1;
    } else if (arg === "--out" && next) {
      options.outDir = path.resolve(next);
      i += 1;
    } else if (arg === "--scorecard" && next) {
      options.scorecardPath = path.resolve(next);
      i += 1;
    } else if (arg === "--label" && next) {
      options.label = next;
      i += 1;
    } else if (arg === "--note" && next) {
      options.note = next;
      i += 1;
    } else if (arg === "--preset" && next) {
      options.presets = next;
      i += 1;
    } else if (arg === "--mode" && next) {
      if (next === "sweep") {
        options.mode = "sweep";
        options.concurrency = options.ioConcurrency;
        options.concurrencySource = `sweep:${options.ioReason}`;
      }
      i += 1;
    } else if (arg === "--concurrency" && next) {
      const n = Number.parseInt(next, 10) || 1;
      options.concurrency = Math.min(MAX_WORKERS, Math.max(1, n));
      options.concurrencySource = "flag";
      i += 1;
    } else if (arg === "--runs" && next) {
      options.runsOverride = Math.max(1, Number.parseInt(next, 10) || 1);
      i += 1;
    } else if (arg === "--skip-aio") {
      options.skipAio = true;
    } else if (arg === "--skip-lighthouse") {
      options.skipLighthouse = true;
    }
  }
  options.baseUrl = resolveBaseUrl(options.baseUrlCli);
  return options;
}

// --- WORKER POOL (BOUNDED, MAX 8) ---

async function runPool(items, limit, workerFn) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await workerFn(items[current], current);
    }
  }

  const count = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: count }, () => worker()));
  return results;
}

function runNodeScript(scriptPath, args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("close", (code) => {
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}

// --- MAIN ---

const options = parseArgs(process.argv.slice(2));
fs.mkdirSync(options.outDir, { recursive: true });

console.log(
  `[perf:verify] mode=${options.mode} | lh=${options.concurrency}/${MAX_WORKERS} (${options.concurrencySource}) | aio=${options.ioConcurrency}/${MAX_WORKERS} (auto:${options.ioReason})`
);

// 1. AIO / SEO / SSR Check (fast I/O, parallel internally)
if (!options.skipAio) {
  const aioRes = await runNodeScript(
    path.join(process.cwd(), "scripts", "aio-check.mjs"),
    ["--base-url", options.baseUrl, "--scorecard", options.scorecardPath]
  );
  const lines = aioRes.stdout.trim().split(/\r?\n/).filter(Boolean);
  const passCount = lines.filter((l) => l.startsWith("[PASS]")).length;
  const warnCount = lines.filter((l) => l.startsWith("[WARN]")).length;
  const failCount = lines.filter((l) => l.startsWith("[FAIL]")).length;
  console.log(
    `[aio] PASS=${passCount} WARN=${warnCount} FAIL=${failCount} (details -> ${path.relative(process.cwd(), options.scorecardPath)})`
  );
  if (aioRes.code !== 0) {
    console.error(`[aio] exited with code ${aioRes.code}`);
  }
}

// 2. Lighthouse Suite (bounded worker pool, max 8)
if (!options.skipLighthouse) {
  const prefix = options.label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const noteWithConcurrency =
    options.concurrency > 1
      ? `${options.note} [concurrency=${options.concurrency}]`
      : options.note;

  const summaries = await runPool(
    options.routes,
    options.concurrency,
    async (route) => {
      const runs = options.runsOverride ?? route.runs;
      const slug = `${prefix}-${route.slug}`;
      const url = `${options.baseUrl}${route.url}`;
      const args = [
        "--url",
        url,
        "--runs",
        String(runs),
        "--preset",
        options.presets,
        "--out",
        options.outDir,
        "--slug",
        slug,
        "--label",
        options.label,
        "--note",
        noteWithConcurrency,
      ];
      const res = await runNodeScript(
        path.join(process.cwd(), "scripts", "lighthouse-baseline.mjs"),
        args
      );
      const summaryPath = path.join(options.outDir, `summary-${slug}.json`);
      if (fs.existsSync(summaryPath)) {
        const data = JSON.parse(fs.readFileSync(summaryPath, "utf8"));
        for (const s of data) {
          const range =
            s.minPerformance !== s.maxPerformance
              ? `${s.medianPerformance}(${s.minPerformance}-${s.maxPerformance})`
              : `${s.medianPerformance}`;
          console.log(
            `[lh] ${route.url} [${s.preset}] Perf=${range} LCP=${s.medianLcpMs}ms TBT=${s.medianTbtMs}ms CLS=${s.medianCls.toFixed(4)} Bench=${s.medianBenchmarkIndex}${s.hasWarnings ? " WARN" : ""}`
          );
        }
        return { route, ok: res.code === 0, data };
      }
      console.error(`[lh] ${route.url} FAILED (exit ${res.code})`);
      return { route, ok: false, data: [] };
    }
  );

  // Append clean, facts-only markdown rows in deterministic route order
  const rows = [];
  for (const item of summaries) {
    for (const s of item.data) {
      const perfRange =
        s.minPerformance !== s.maxPerformance
          ? `${s.medianPerformance} (${s.minPerformance}-${s.maxPerformance})`
          : `${s.medianPerformance}`;
      const extras = `Final:\`${s.finalUrl}\` Bytes:${s.totalKiB ?? "n/a"}K UnusedJS:${s.unusedJsKiB}K UnusedCSS:${s.unusedCssKiB}K Fonts:${s.fontsSummary} LcpDelay:${s.lcpRenderDelayMs ?? "n/a"}ms${s.hasWarnings ? " WARN" : ""}`;
      rows.push(
        `| ${options.label} | \`${item.route.url}\` | ${s.preset} | ${s.runs} | ${perfRange} | ${s.medianAccessibility} | ${s.medianBestPractices} | ${s.medianSeo} | ${s.medianFcpMs} ms | ${s.medianLcpMs} ms | ${s.medianTbtMs} ms | ${s.medianCls.toFixed(4)} | ${s.medianSiMs} ms | ${s.medianTtfbMs} ms | ${s.medianBenchmarkIndex} | ${extras} — ${noteWithConcurrency} |`
      );
    }
  }

  if (rows.length > 0) {
    const exists = fs.existsSync(options.scorecardPath);
    const header = exists
      ? ""
      : [
          "# Performance Scorecard (Append-Only A/B Log)",
          "",
          "> **HONEST REPORTING RULE:** Never fake, round up, cherry-pick, or hide any run, warning, or sub-100 score. Always append new passes separately.",
          "",
          "| Phase / Change | Route | Preset | Runs | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | SI | TTFB | Bench | Details / Notes |",
          "| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |",
          "",
        ].join("\n");
    fs.mkdirSync(path.dirname(options.scorecardPath), { recursive: true });
    fs.appendFileSync(options.scorecardPath, `${header}${rows.join("\n")}\n`);
  }

  console.log(
    `[done] Scorecard updated -> ${path.relative(process.cwd(), options.scorecardPath)}`
  );
}
