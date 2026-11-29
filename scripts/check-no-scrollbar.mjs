#!/usr/bin/env node
/**
 * Deep module enforcing the repository's "never show a scrollbar" policy.
 *
 * Interface:
 *   - `auditNoScrollbarPolicy(files)` -> `{ ok, violations }` (pure, testable)
 *   - CLI entrypoint (`node scripts/check-no-scrollbar.mjs`) -> exits 0/1
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED_EXTENSIONS = new Set([".css", ".ts", ".tsx"]);
const ROOT_CSS_PATH = "app/globals.css";

function stripCssComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, (match) =>
    match.replace(/[^\n]/g, " ")
  );
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function extractCssBlocks(css) {
  const blocks = [];
  const stack = [];
  let selectorStart = 0;

  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    if (ch === "{") {
      if (stack.length === 0) {
        stack.push({
          selector: css.slice(selectorStart, i).trim(),
          bodyStart: i + 1,
          headerIndex: selectorStart,
        });
      } else {
        stack.push({ nested: true });
      }
    } else if (ch === "}") {
      const top = stack.pop();
      if (top && !top.nested && stack.length === 0) {
        blocks.push({
          selector: top.selector,
          body: css.slice(top.bodyStart, i),
          line: lineNumberAt(css, top.headerIndex),
        });
        selectorStart = i + 1;
      }
    } else if (ch === ";" && stack.length === 0) {
      selectorStart = i + 1;
    }
  }

  return blocks;
}

function checkGlobalsCss(file) {
  const violations = [];
  const clean = stripCssComments(file.content);
  const blocks = extractCssBlocks(clean);

  const hasWebkitHidden = blocks.some(
    (b) =>
      b.selector.includes("::-webkit-scrollbar") &&
      /display\s*:\s*none/i.test(b.body)
  );

  if (!hasWebkitHidden) {
    violations.push({
      file: file.path,
      line: 1,
      rule: "root-webkit-scrollbar-hidden",
      message:
        "app/globals.css must define `::-webkit-scrollbar { display: none; }`.",
    });
  }

  const rootScrollBlocks = blocks.filter((b) =>
    /(?:^|,)\s*(?:html|body)\s*(?:,|$)/i.test(b.selector)
  );
  const hasScrollbarWidthNone = rootScrollBlocks.some((b) =>
    /scrollbar-width\s*:\s*none/i.test(b.body)
  );

  if (!hasScrollbarWidthNone) {
    violations.push({
      file: file.path,
      line: rootScrollBlocks[0]?.line ?? 1,
      rule: "root-scrollbar-width-none",
      message:
        "app/globals.css must set `scrollbar-width: none;` on `html, body` (required for Safari 18.2+ WebKit & modern Chromium/Firefox).",
    });
  }

  return violations;
}

function checkCssFile(file) {
  const violations = [];
  const clean = stripCssComments(file.content);
  const blocks = extractCssBlocks(clean);

  for (const block of blocks) {
    if (/scrollbar-width\s*:\s*(?:auto|thin)/i.test(block.body)) {
      violations.push({
        file: file.path,
        line: block.line,
        rule: "no-visible-scrollbar-css",
        message: `Selector \`${block.selector}\` sets \`scrollbar-width: auto|thin\`; must remain \`none\`.`,
      });
    }

    if (
      /scrollbar-color\s*:/i.test(block.body) &&
      !/scrollbar-color\s*:\s*transparent\s+transparent/i.test(block.body)
    ) {
      violations.push({
        file: file.path,
        line: block.line,
        rule: "no-visible-scrollbar-css",
        message: `Selector \`${block.selector}\` sets a visible \`scrollbar-color\`.`,
      });
    }

    if (
      /overflow(?:-[xy])?\s*:\s*(?:auto|scroll)/i.test(block.body) &&
      !/scrollbar-width\s*:\s*none/i.test(block.body)
    ) {
      violations.push({
        file: file.path,
        line: block.line,
        rule: "scrollable-container-must-hide-scrollbar",
        message: `Selector \`${block.selector}\` enables \`overflow: auto|scroll\` without \`scrollbar-width: none\`.`,
      });
    }
  }

  return violations;
}

function checkCodeFile(file) {
  const violations = [];
  const lines = file.content.split(/\r?\n/);

  const forbiddenUtilities = /\b(?:scrollbar-thin|scrollbar-auto)\b/;
  const scrollableUtility = /\boverflow(?:-[xy])?-(?:auto|scroll)\b/;
  const hideUtility = /\bscrollbar-none\b|\[scrollbar-width:none\]/;

  lines.forEach((lineText, idx) => {
    const line = idx + 1;

    if (forbiddenUtilities.test(lineText)) {
      violations.push({
        file: file.path,
        line,
        rule: "no-visible-scrollbar-utility",
        message:
          "Forbidden Tailwind scrollbar utility (`scrollbar-thin` / `scrollbar-auto`).",
      });
    }

    if (scrollableUtility.test(lineText) && !hideUtility.test(lineText)) {
      violations.push({
        file: file.path,
        line,
        rule: "scrollable-utility-must-hide-scrollbar",
        message:
          "Scrollable Tailwind utility (`overflow-*-auto|scroll`) must be paired with `scrollbar-none` or `[scrollbar-width:none]`.",
      });
    }
  });

  return violations;
}

/**
 * Audits all supplied files against the repository's no-scrollbar policy.
 * @param {Array<{ path: string; content: string }>} files
 * @returns {{ ok: boolean; violations: Array<{ file: string; line: number; rule: string; message: string }> }}
 */
export function auditNoScrollbarPolicy(files) {
  const violations = [];

  const globals = files.find((f) => f.path === ROOT_CSS_PATH);
  if (!globals) {
    violations.push({
      file: ROOT_CSS_PATH,
      line: 1,
      rule: "root-css-missing",
      message: `Expected \`${ROOT_CSS_PATH}\` to exist.`,
    });
  } else {
    violations.push(...checkGlobalsCss(globals));
  }

  for (const file of files) {
    if (file.path.endsWith(".css")) {
      violations.push(...checkCssFile(file));
    } else if (file.path.endsWith(".ts") || file.path.endsWith(".tsx")) {
      violations.push(...checkCodeFile(file));
    }
  }

  return { ok: violations.length === 0, violations };
}

function collectFiles(dir, rootDir) {
  const collected = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      collected.push(...collectFiles(fullPath, rootDir));
    } else if (entry.isFile()) {
      const dot = entry.name.lastIndexOf(".");
      const ext = dot >= 0 ? entry.name.slice(dot) : "";
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      collected.push({
        path: relative(rootDir, fullPath).replace(/\\/g, "/"),
        content: readFileSync(fullPath, "utf8"),
      });
    }
  }
  return collected;
}

const isMain =
  process.argv[1] &&
  fileURLToPath(import.meta.url).toLowerCase() ===
    process.argv[1].toLowerCase();

if (isMain) {
  const rootDir = process.cwd();
  const appDir = join(rootDir, "app");
  const files = collectFiles(appDir, rootDir);
  const result = auditNoScrollbarPolicy(files);

  if (result.ok) {
    console.log(`lint:scrollbar passed (${files.length} files checked).`);
    process.exit(0);
  }

  console.error(
    `lint:scrollbar failed with ${result.violations.length} violation(s):`
  );
  for (const v of result.violations) {
    console.error(`  - ${v.file}:${v.line} [${v.rule}] ${v.message}`);
  }
  process.exit(1);
}
