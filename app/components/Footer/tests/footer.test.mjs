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
  assert.ok(
    content.includes("export { FooterCore as Footer }"),
    "Must export Footer"
  );
  assert.ok(content.includes("FooterProps"), "Must export FooterProps type");
  assert.ok(!content.includes("UiLogo"), "Must not leak internal UiLogo");
  assert.ok(!content.includes("MenuPill"), "Must not leak internal MenuPill");
});

test("2. Placeholder-free default projects and hover-only initial slot state", () => {
  const statePath = path.join(FOOTER_DIR, "lib", "state.ts");
  const content = fs.readFileSync(statePath, "utf-8");
  assert.ok(
    content.includes('"use client";'),
    "state.ts must declare use client"
  );
  assert.ok(
    content.includes("export const DEFAULT_PROJECTS: FooterProject[] = [];"),
    "Must have empty default projects"
  );
  assert.ok(
    !content.includes("Focus Skateboards"),
    "Must not contain placeholder project Focus Skateboards"
  );
  assert.ok(
    content.includes("useState<number | null>(null)"),
    "Slot visibility must initialize to null (hover/focus-only)"
  );
});

test("3. Scrubbing transition, focus indicators, and reduced-motion rules", () => {
  const cssPath = path.join(FOOTER_DIR, "lib", "Footer.css");
  const content = fs.readFileSync(cssPath, "utf-8");
  assert.ok(
    content.includes("--duration-footer-fade: 1000ms"),
    "Auto-rotation dissolve duration must be 1000ms"
  );
  assert.ok(
    content.includes("--duration-hover: 120ms"),
    "Hover scrub duration must be 120ms"
  );
  assert.ok(
    content.includes("--ease-dissolve: cubic-bezier(0.45, 0, 0.55, 1)"),
    "Must use symmetrical sine-like dissolve easing"
  );
  assert.ok(content.includes("--ease-cinematic"), "Must use cinematic easing");
  assert.ok(
    content.includes(".footer-cells.is-pointer"),
    "Must support .is-pointer speed shift"
  );
  assert.ok(
    content.includes(":focus-visible"),
    "Must define fill-only :focus-visible styles"
  );
  assert.ok(
    content.includes("prefers-reduced-motion: reduce"),
    "Must respect prefers-reduced-motion"
  );
  assert.ok(
    !content.includes("0.01ms"),
    "Must not use jarring 0.01ms duration override"
  );
});

test("4. Monogram badge renders complete structure without third-party brand labels", () => {
  const logoPath = path.join(FOOTER_DIR, "lib", "ui-logo.tsx");
  const logoContent = fs.readFileSync(logoPath, "utf-8");
  assert.ok(logoContent.includes("ui-logo__ring"), "Must have ring element");
  assert.ok(logoContent.includes("ui-logo__u"), "Must have u element");
  assert.ok(logoContent.includes("ui-logo__dot"), "Must have dot element");
  assert.ok(
    !logoContent.toLowerCase().includes("unanim"),
    "Must not contain third-party brand labels"
  );
});

test("5. Minimal clean presentation defaults and keyboard blur cleanup", () => {
  const corePath = path.join(FOOTER_DIR, "lib", "footer-core.tsx");
  const coreContent = fs.readFileSync(corePath, "utf-8");
  assert.ok(
    coreContent.includes("© Copyright 2026 — 2027  ASHIX"),
    "Must default copyright to ASHIX"
  );
  assert.ok(
    coreContent.includes("showProjectTitles = false"),
    "Must default showProjectTitles to false"
  );
  assert.ok(
    coreContent.includes("onBlurCapture"),
    "Must clear slot state on keyboard tab-out"
  );
  assert.ok(
    !coreContent.toLowerCase().includes("unanim"),
    "Must not contain third-party brand labels"
  );
});

test("6. Non-repeating random project selection avoids immediate repeats", () => {
  const statePath = path.join(FOOTER_DIR, "lib", "state.ts");
  const content = fs.readFileSync(statePath, "utf-8");
  assert.ok(
    content.includes("pickRandomProject"),
    "Must implement random project picker"
  );
  assert.ok(
    content.includes("lastProjectIdRef"),
    "Must track last used project to avoid repeating"
  );
  assert.ok(
    content.includes("projects.filter((p) => p.id !== targetExclude)"),
    "Must filter out last used project from candidates"
  );
});

test("7. Footer config wires contact, Explore, Connect, and mobile 2s auto-rotation", () => {
  const configPath = path.join(FOOTER_DIR, "lib", "footerConfig.ts");
  const configContent = fs.readFileSync(configPath, "utf-8");
  assert.ok(
    configContent.includes('email: "officialashish8434@gmail.com"'),
    "Must configure real contact email"
  );
  assert.ok(
    configContent.includes('availabilityEmphasis: "open-source"'),
    "Must isolate open-source emphasis word"
  );
  assert.ok(
    configContent.includes('href: "/"'),
    "Explore Home must point to /"
  );
  assert.ok(
    configContent.includes('href: "/#engineering"'),
    "Explore Work must point to /#engineering"
  );
  assert.ok(
    configContent.includes("https://www.linkedin.com/in/ashix/"),
    "Must wire LinkedIn URL"
  );
  assert.ok(
    configContent.includes("https://github.com/k-ashix"),
    "Must wire GitHub URL"
  );

  const statePath = path.join(FOOTER_DIR, "lib", "state.ts");
  const stateContent = fs.readFileSync(statePath, "utf-8");
  assert.ok(
    stateContent.includes("2000"),
    "Mobile single-slot auto-rotation must use 2000ms interval"
  );

  const corePath = path.join(FOOTER_DIR, "lib", "footer-core.tsx");
  const coreContent = fs.readFileSync(corePath, "utf-8");
  assert.ok(
    coreContent.includes("const SHOW_FOOTER_LOGO = false"),
    "UiLogo must be intentionally disabled via flag"
  );
  assert.ok(
    coreContent.includes("useSmoothScroll"),
    "Scroll-to-top and Home must use SmoothScroll"
  );
});

test("8. Slot links support internal routes and home page wires non-SVG raster images", () => {
  const corePath = path.join(FOOTER_DIR, "lib", "footer-core.tsx");
  const coreContent = fs.readFileSync(corePath, "utf-8");
  assert.ok(
    coreContent.includes('project.url.startsWith("/")'),
    "Must detect internal slot routes starting with /"
  );
  assert.ok(
    coreContent.includes("interceptAboutExitClick(e, project.url, router)"),
    "Internal slot links must reuse About exit transition handling"
  );

  const projectsPath = path.resolve(FOOTER_DIR, "../../lib/footer-projects.ts");
  const projectsContent = fs.readFileSync(projectsPath, "utf-8");
  assert.ok(
    projectsContent.includes("export const FOOTER_PROJECTS: FooterProject[]"),
    "Must export FOOTER_PROJECTS config array"
  );
  assert.ok(
    !projectsContent.toLowerCase().includes(".svg"),
    "FOOTER_PROJECTS must exclude SVG icon assets"
  );

  const pagePath = path.resolve(FOOTER_DIR, "../../page.tsx");
  const pageContent = fs.readFileSync(pagePath, "utf-8");
  assert.ok(
    pageContent.includes(
      "<Footer projects={FOOTER_PROJECTS} showProjectTitles />"
    ),
    "Home page must pass FOOTER_PROJECTS and showProjectTitles to Footer"
  );
});

test("9. Responsive slot grid shows 1 on mobile and 4 vertical slots on tablet/desktop with smooth dissolve", () => {
  const coreContent = fs.readFileSync(
    path.join(FOOTER_DIR, "lib", "footer-core.tsx"),
    "utf-8"
  );
  assert.ok(
    coreContent.includes("grid-cols-1") &&
      coreContent.includes("md:grid-cols-4"),
    "Slot grid must use 1 col on mobile and 4 cols on tablet/desktop"
  );
  assert.ok(
    coreContent.includes("key={`slot-${index}`}"),
    "Slot keys must stay stable so opacity transitions never jump or flash on remount"
  );
  assert.ok(
    coreContent.includes("object-cover"),
    "Slot images and videos must use object-cover inside clipped frames"
  );

  const cssContent = fs.readFileSync(
    path.join(FOOTER_DIR, "lib", "Footer.css"),
    "utf-8"
  );
  assert.ok(
    cssContent.includes("@media (max-width: 767px)") &&
      cssContent.includes(".footer-cells__cell:nth-child(n + 2)"),
    "Footer.css must define 1-column mobile breakpoint hiding slots 2 through 4"
  );
  assert.ok(
    cssContent.includes("touch-action: manipulation"),
    "Slot cells must avoid mobile tap delay"
  );
  assert.ok(
    cssContent.includes("var(--duration-footer-fade) var(--ease-dissolve)"),
    "Slot transitions must use smooth pure-opacity dissolve"
  );
});

test("10. Single-active-slot spotlight pre-decodes incoming media and rests 1s on mobile", () => {
  const stateContent = fs.readFileSync(
    path.join(FOOTER_DIR, "lib", "state.ts"),
    "utf-8"
  );
  assert.ok(
    stateContent.includes("if (i !== lastSlotRef.current) candidates.push(i)"),
    "Multi-slot auto-rotation must exclude the last active slot"
  );
  assert.ok(
    stateContent.includes("img.decode()"),
    "Must pre-decode incoming image before fading in to avoid flashing"
  );
  assert.ok(
    stateContent.includes("window.setTimeout(showNextRandom, 2000)"),
    "Single-slot mobile view must fade out 1000ms + rest 1000ms on pure black"
  );
  assert.ok(
    stateContent.includes("visibleIndex: hoveredIndex ?? activeSlot"),
    "Only one slot may be active/visible at a time"
  );
});

test("11. Slot metadata titles are monochrome and visible on desktop only (hidden below 1024px)", () => {
  const cssContent = fs.readFileSync(
    path.join(FOOTER_DIR, "lib", "Footer.css"),
    "utf-8"
  );
  assert.ok(
    cssContent.includes(".footer-cells__cell.is-visible .footer-cells__title"),
    "Title must appear for the active auto-rotating slot as well as hover"
  );
  assert.ok(
    cssContent.includes("@media (max-width: 1023px)") &&
      cssContent.includes(".footer-cells__title") &&
      cssContent.includes("display: none;"),
    "Metadata titles must be hidden on mobile and tablet (<1024px)"
  );
  const navConfig = fs.readFileSync(
    path.resolve(FOOTER_DIR, "../Navbar/lib/navConfig.ts"),
    "utf-8"
  );
  assert.ok(
    navConfig.includes('href: "/#contact"'),
    "Desktop primary CONTACT link must scroll to /#contact"
  );
});
