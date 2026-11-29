import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FOOTER_DIR = path.resolve(__dirname, "..");

test("1. Package entry boundary exposes only narrow Footer public API", () => {
  const entryPath = path.join(FOOTER_DIR, "index.ts");
  const content = fs.readFileSync(entryPath, "utf-8");
  assert.ok(content.includes("export { FooterCore as Footer }"), "Must export Footer");
  assert.ok(content.includes("FooterProps"), "Must export FooterProps type");
  assert.ok(!content.includes("UiLogo"), "Must not leak internal UiLogo");
  assert.ok(!content.includes("MenuPill"), "Must not leak internal MenuPill");
});

test("2. Placeholder-free default projects and hover-only initial slot state", () => {
  const statePath = path.join(FOOTER_DIR, "lib", "state.ts");
  const content = fs.readFileSync(statePath, "utf-8");
  assert.ok(content.includes('"use client";'), "state.ts must declare use client");
  assert.ok(content.includes("export const DEFAULT_PROJECTS: FooterProject[] = [];"), "Must have empty default projects");
  assert.ok(!content.includes("Focus Skateboards"), "Must not contain placeholder project Focus Skateboards");
  assert.ok(content.includes("useState<number | null>(null)"), "Slot visibility must initialize to null (hover/focus-only)");
});

test("3. Scrubbing transition, focus indicators, and reduced-motion rules", () => {
  const cssPath = path.join(FOOTER_DIR, "lib", "Footer.css");
  const content = fs.readFileSync(cssPath, "utf-8");
  assert.ok(content.includes("--duration-hover: 450ms"), "Hover scrub duration must be 450ms");
  assert.ok(content.includes("--ease-cinematic"), "Must use cinematic easing");
  assert.ok(content.includes(".footer-cells.is-pointer"), "Must support .is-pointer speed shift");
  assert.ok(content.includes(":focus-visible"), "Must define fill-only :focus-visible styles");
  assert.ok(content.includes("prefers-reduced-motion: reduce"), "Must respect prefers-reduced-motion");
  assert.ok(!content.includes("0.01ms"), "Must not use jarring 0.01ms duration override");
});

test("4. Monogram badge renders complete structure without third-party brand labels", () => {
  const logoPath = path.join(FOOTER_DIR, "lib", "ui-logo.tsx");
  const logoContent = fs.readFileSync(logoPath, "utf-8");
  assert.ok(logoContent.includes("ui-logo__ring"), "Must have ring element");
  assert.ok(logoContent.includes("ui-logo__u"), "Must have u element");
  assert.ok(logoContent.includes("ui-logo__dot"), "Must have dot element");
  assert.ok(!logoContent.toLowerCase().includes("unanim"), "Must not contain third-party brand labels");
});

test("5. Minimal clean presentation defaults and keyboard blur cleanup", () => {
  const corePath = path.join(FOOTER_DIR, "lib", "footer-core.tsx");
  const coreContent = fs.readFileSync(corePath, "utf-8");
  assert.ok(coreContent.includes("© Copyright 2025 — 2026  ASHIX"), "Must default copyright to ASHIX");
  assert.ok(coreContent.includes("showProjectTitles = false"), "Must default showProjectTitles to false");
  assert.ok(coreContent.includes("onBlurCapture"), "Must clear slot state on keyboard tab-out");
  assert.ok(!coreContent.toLowerCase().includes("unanim"), "Must not contain third-party brand labels");
});

test("6. Non-repeating random project selection avoids immediate repeats", () => {
  const statePath = path.join(FOOTER_DIR, "lib", "state.ts");
  const content = fs.readFileSync(statePath, "utf-8");
  assert.ok(content.includes("pickRandomProject"), "Must implement random project picker");
  assert.ok(content.includes("lastProjectIdRef"), "Must track last used project to avoid repeating");
  assert.ok(content.includes("projects.filter((p) => p.id !== targetExclude)"), "Must filter out last used project from candidates");
});
