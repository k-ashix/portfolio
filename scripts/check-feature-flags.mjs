#!/usr/bin/env node
/**
 * Deep module enforcing the repository's bidirectional feature-flag contract.
 *
 * Interface:
 *   - `auditFeatureFlags(manifest, files)` -> `{ ok, violations }` (pure, testable)
 *   - CLI entrypoint (`node scripts/check-feature-flags.mjs`) -> exits 0/1
 *
 * Rules:
 *   - When `production: false`:
 *       1. Existing `routeFiles` must check `isFeatureEnabled("<id>")` and call `notFound()`.
 *       2. `next.config.ts` must read `feature-flags.manifest.json` and emit `X-Robots-Tag`.
 *       3. Every route/id entry in Navbar, Footer, ComponentPage nav, sitemap, and llms.txt
 *          must be gated by `featureFlag: "<id>"` or `isFeatureEnabled("<id>")`.
 *   - When `production: true`:
 *       Every surface declared in `requiredWhenProduction` (`route`, `navbar`, `footer`,
 *       `sitemap`, `llmsTxt`) must exist and include the flag.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const MANIFEST_PATH = "app/lib/feature-flags.manifest.json";

export const SURFACE_FILES = {
  navbar: "app/components/Navbar/lib/navConfig.ts",
  footer: "app/components/Footer/lib/footerConfig.ts",
  componentNav: "app/components/ComponentPage/lib/componentData.ts",
  sitemap: "app/sitemap.ts",
  llmsTxt: "app/llms.txt/route.ts",
  nextConfig: "next.config.ts",
};

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findEnclosingObjectBlock(source, index) {
  let start = index;
  while (start >= 0 && source[start] !== "{") {
    start -= 1;
  }
  if (start < 0) return null;

  let depth = 0;
  for (let i = start; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        return source.slice(start, i + 1);
      }
    }
  }
  return null;
}

function hasFeatureGateInFile(source, flagId) {
  const escapedId = escapeRegExp(flagId);
  return new RegExp(
    `isFeatureEnabled\\(\\s*["'\`]${escapedId}["'\`]\\s*\\)`
  ).test(source);
}

function hasFlagPropertyInBlock(block, flagId) {
  if (!block) return false;
  const escapedId = escapeRegExp(flagId);
  return new RegExp(`featureFlag\\s*:\\s*["'\`]${escapedId}["'\`]`).test(block);
}

function checkDisabledConfigEntries(
  filePath,
  content,
  flagId,
  routes,
  violations
) {
  const escapedId = escapeRegExp(flagId);
  const idPattern = new RegExp(`\\bid\\s*:\\s*["'\`]${escapedId}["'\`]`, "g");
  let match;

  while ((match = idPattern.exec(content)) !== null) {
    const block = findEnclosingObjectBlock(content, match.index);
    if (!hasFlagPropertyInBlock(block, flagId)) {
      violations.push({
        flag: flagId,
        file: filePath,
        line: lineNumberAt(content, match.index),
        rule: "disabled-flag-ungated-entry",
        message: `Entry id "${flagId}" is missing \`featureFlag: "${flagId}"\`.`,
      });
    }
  }

  for (const route of routes) {
    const routePattern = new RegExp(
      `href\\s*:\\s*["'\`]${escapeRegExp(route)}(?:[/"'\`?#])`,
      "g"
    );
    while ((match = routePattern.exec(content)) !== null) {
      const block = findEnclosingObjectBlock(content, match.index);
      if (!hasFlagPropertyInBlock(block, flagId)) {
        violations.push({
          flag: flagId,
          file: filePath,
          line: lineNumberAt(content, match.index),
          rule: "disabled-flag-ungated-route-link",
          message: `Route link "${route}" is missing \`featureFlag: "${flagId}"\`.`,
        });
      }
    }
  }
}

function checkDisabledSeoFile(filePath, content, flagId, routes, violations) {
  if (!content) return;
  for (const route of routes) {
    const routePattern = new RegExp(
      `["'\`\\)]\\s*${escapeRegExp(route)}(?:[/"'\`?#\\)\\s:]|$)|\\$\\{[^}]+\\}${escapeRegExp(route)}(?:[/"'\`?#\\)\\s:]|$)`,
      "g"
    );
    const match = routePattern.exec(content);
    if (match && !hasFeatureGateInFile(content, flagId)) {
      violations.push({
        flag: flagId,
        file: filePath,
        line: lineNumberAt(content, match.index),
        rule: "disabled-flag-ungated-seo",
        message: `Route "${route}" appears in ${filePath} without \`isFeatureEnabled("${flagId}")\`.`,
      });
    }
  }
}

function checkRequiredSurface(surface, flagId, config, files, violations) {
  const routes = config.routes ?? [];
  const routeFiles = config.routeFiles ?? [];
  const escapedId = escapeRegExp(flagId);

  if (surface === "route") {
    const exists = routeFiles.some((file) => typeof files[file] === "string");
    if (!exists) {
      violations.push({
        flag: flagId,
        file: routeFiles[0] ?? MANIFEST_PATH,
        line: 1,
        rule: "production-flag-missing-route",
        message: `Flag "${flagId}" is enabled for production, but none of its routeFiles exist (${routeFiles.join(", ")}).`,
      });
    }
    return;
  }

  const filePath = SURFACE_FILES[surface];
  const content = files[filePath];
  if (!filePath || typeof content !== "string") {
    violations.push({
      flag: flagId,
      file: filePath ?? MANIFEST_PATH,
      line: 1,
      rule: "production-flag-missing-surface",
      message: `Required surface "${surface}" (${filePath}) could not be read for flag "${flagId}".`,
    });
    return;
  }

  if (surface === "navbar" || surface === "footer") {
    const hasId = new RegExp(`\\bid\\s*:\\s*["'\`]${escapedId}["'\`]`).test(
      content
    );
    const hasRoute = routes.some((route) => content.includes(route));
    if (!hasId && !hasRoute) {
      violations.push({
        flag: flagId,
        file: filePath,
        line: 1,
        rule: "production-flag-missing-ui-link",
        message: `Flag "${flagId}" is enabled for production, but "${surface}" (${filePath}) does not include it.`,
      });
    }
    return;
  }

  if (surface === "sitemap" || surface === "llmsTxt") {
    const hasRoute =
      routes.length === 0 || routes.some((route) => content.includes(route));
    if (!hasRoute) {
      violations.push({
        flag: flagId,
        file: filePath,
        line: 1,
        rule: "production-flag-missing-seo",
        message: `Flag "${flagId}" is enabled for production, but "${surface}" (${filePath}) does not include its route (${routes.join(", ")}).`,
      });
    }
  }
}

export function auditFeatureFlags(manifest, files) {
  const violations = [];
  const flags = manifest?.flags ?? {};
  const flagEntries = Object.entries(flags);

  if (flagEntries.length === 0) {
    return { ok: true, violations };
  }

  const hasDisabledRouteFlag = flagEntries.some(
    ([, config]) => !config.production && (config.routes?.length ?? 0) > 0
  );

  if (hasDisabledRouteFlag) {
    const nextConfig = files[SURFACE_FILES.nextConfig] ?? "";
    const readsManifest = nextConfig.includes("feature-flags.manifest.json");
    const emitsNoIndex =
      /X-Robots-Tag/.test(nextConfig) && /noindex/.test(nextConfig);
    if (!readsManifest || !emitsNoIndex) {
      violations.push({
        flag: "*",
        file: SURFACE_FILES.nextConfig,
        line: 1,
        rule: "missing-noindex-header-rule",
        message:
          "next.config.ts must read feature-flags.manifest.json and emit `X-Robots-Tag: noindex` for disabled production routes.",
      });
    }
  }

  for (const [flagId, config] of flagEntries) {
    const routes = config.routes ?? [];
    const routeFiles = config.routeFiles ?? [];

    if (!config.production) {
      for (const routeFile of routeFiles) {
        const content = files[routeFile];
        if (typeof content !== "string") continue;

        const hasGate = hasFeatureGateInFile(content, flagId);
        const hasNotFound = /\bnotFound\s*\(\s*\)/.test(content);
        if (!hasGate || !hasNotFound) {
          violations.push({
            flag: flagId,
            file: routeFile,
            line: 1,
            rule: "disabled-flag-ungated-route-file",
            message: `Route file "${routeFile}" for disabled flag "${flagId}" must guard with \`if (!isFeatureEnabled("${flagId}")) notFound()\`.`,
          });
        }
      }

      for (const configKey of ["navbar", "footer", "componentNav"]) {
        const filePath = SURFACE_FILES[configKey];
        const content = files[filePath];
        if (typeof content === "string") {
          checkDisabledConfigEntries(
            filePath,
            content,
            flagId,
            routes,
            violations
          );
        }
      }

      for (const seoKey of ["sitemap", "llmsTxt"]) {
        const filePath = SURFACE_FILES[seoKey];
        checkDisabledSeoFile(
          filePath,
          files[filePath],
          flagId,
          routes,
          violations
        );
      }
    } else {
      for (const surface of config.requiredWhenProduction ?? []) {
        checkRequiredSurface(surface, flagId, config, files, violations);
      }
    }
  }

  return { ok: violations.length === 0, violations };
}

function loadRepoContext(rootDir) {
  const manifestPath = join(rootDir, MANIFEST_PATH);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const paths = new Set(Object.values(SURFACE_FILES));

  for (const config of Object.values(manifest.flags ?? {})) {
    for (const routeFile of config.routeFiles ?? []) {
      paths.add(routeFile);
    }
  }

  const files = {};
  for (const relPath of paths) {
    const absPath = join(rootDir, relPath);
    if (existsSync(absPath)) {
      files[relPath] = readFileSync(absPath, "utf8");
    }
  }

  return { manifest, files };
}

function main() {
  const rootDir = process.cwd();
  const { manifest, files } = loadRepoContext(rootDir);
  const result = auditFeatureFlags(manifest, files);

  if (result.ok) {
    const count = Object.keys(manifest.flags ?? {}).length;
    console.log(`feature-flags check passed (${count} flags validated).`);
    process.exit(0);
  }

  console.error(
    `feature-flags check failed with ${result.violations.length} violation(s):`
  );
  for (const violation of result.violations) {
    console.error(
      `  - [${violation.rule}] ${violation.file}:${violation.line} (${violation.flag}): ${violation.message}`
    );
  }
  process.exit(1);
}

const isEntrypoint =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isEntrypoint) {
  main();
}
