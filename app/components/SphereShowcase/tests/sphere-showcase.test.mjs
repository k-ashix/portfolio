import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "../../../..");

// --- NODE ESM LOADER FOR ENTRY-POINT TESTS ---
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith(".css")) {
      return {
        shortCircuit: true,
        url: pathToFileURL(path.join(__dirname, "stub.css")).href,
      };
    }
    if (specifier === "next/font/local") {
      return { shortCircuit: true, url: "virtual:next-font-local" };
    }
    if (specifier === "next/link") {
      return { shortCircuit: true, url: "virtual:next-link" };
    }
    if (specifier === "next/image") {
      return { shortCircuit: true, url: "virtual:next-image" };
    }
    if (specifier.startsWith("@/")) {
      const targetBase = path.join(ROOT, specifier.slice(2));
      for (const candidate of [
        targetBase,
        `${targetBase}.ts`,
        `${targetBase}.tsx`,
        path.join(targetBase, "index.ts"),
        path.join(targetBase, "index.tsx"),
      ]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { shortCircuit: true, url: pathToFileURL(candidate).href };
        }
      }
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      for (const ext of [".ts", ".tsx"]) {
        const candidate = path.resolve(parentDir, `${specifier}${ext}`);
        if (fs.existsSync(candidate)) {
          return { shortCircuit: true, url: pathToFileURL(candidate).href };
        }
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith("stub.css")) {
      return {
        shortCircuit: true,
        format: "module",
        source: "export default {};",
      };
    }
    if (url === "virtual:next-font-local") {
      return {
        shortCircuit: true,
        format: "module",
        source: `export default function localFont(opts) { return { className: "mock-font", style: { fontFamily: "mock" }, variable: opts?.variable ?? "--mock-font" }; }`,
      };
    }
    if (url === "virtual:next-link") {
      return {
        shortCircuit: true,
        format: "module",
        source: `export default function Link(props) { return props; }`,
      };
    }
    if (url === "virtual:next-image") {
      return {
        shortCircuit: true,
        format: "module",
        source: `export default function Image(props) { return props; }`,
      };
    }
    if (url.endsWith(".ts") || url.endsWith(".tsx")) {
      const source = fs.readFileSync(fileURLToPath(url), "utf-8");
      const transpiled = ts.transpileModule(source, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      });
      return {
        shortCircuit: true,
        format: "module",
        source: transpiled.outputText,
      };
    }
    return nextLoad(url, context);
  },
});
// --- NODE ESM LOADER FOR ENTRY-POINT TESTS (END) ---

const publicApi = await import("../index.ts");
const {
  SphereShowcase,
  createSphereEngine,
  SPHERE_DEFAULT_CONFIG,
  SSOT_SLIDES,
} = publicApi;

test("1. Public entry point exposes minimal plug-and-play Next.js surface", () => {
  assert.equal(typeof SphereShowcase, "function", "Must export SphereShowcase");
  assert.equal(
    typeof createSphereEngine,
    "function",
    "Must export createSphereEngine"
  );
  assert.ok(SPHERE_DEFAULT_CONFIG, "Must export SPHERE_DEFAULT_CONFIG");
  assert.ok(Array.isArray(SSOT_SLIDES), "Must export SSOT_SLIDES");

  // Internal math helpers stay encapsulated inside lib/
  const exportedKeys = Object.keys(publicApi).sort();
  assert.deepEqual(exportedKeys, [
    "SPHERE_DEFAULT_CONFIG",
    "SSOT_SLIDES",
    "SphareShowcaseCard",
    "SphareShowcaseStage",
    "SphereShowcase",
    "createSphereEngine",
  ]);
});

test("2. SphereShowcase 3D assets, Draco decoder, and numbered slides exist locally", () => {
  const required = [
    "public/assets/sphere-showcase/models/headset.glb",
    "public/assets/sphere-showcase/hdr/studio_small_08_1k.hdr",
    "public/assets/sphere-showcase/draco/draco_decoder.wasm",
    "public/assets/sphere-showcase/draco/draco_wasm_wrapper.js",
    "public/assets/sphere-showcase/slides/1.webp",
    "public/assets/sphere-showcase/slides/60.webp",
  ];
  for (const rel of required) {
    assert.ok(
      fs.existsSync(path.join(ROOT, rel)),
      `Missing required asset: ${rel}`
    );
  }
  assert.equal(SSOT_SLIDES.length, 60, "Slide catalog must have 60 slides");
  assert.equal(
    SPHERE_DEFAULT_CONFIG.panelCount,
    80,
    "Sphere panel count must be 80"
  );
  assert.equal(
    SPHERE_DEFAULT_CONFIG.sphereRadius,
    10,
    "Sphere radius must be 10"
  );
  assert.equal(
    SPHERE_DEFAULT_CONFIG.trackHeight,
    "560svh",
    "Default track height must be 560svh"
  );
  assert.deepEqual(
    SPHERE_DEFAULT_CONFIG.copy.introWords,
    ["Innovations.", "Thinking.", "Creations."],
    "Intro cycling words must match domain copy"
  );
});

test("3. CSS uses portfolio font tokens (--font-display, --font-editorial, --font-body) with zero raw @font-face", () => {
  const css = fs.readFileSync(
    path.join(ROOT, "app/components/SphereShowcase/sphere-showcase.css"),
    "utf-8"
  );
  const normalizedCss = css.replace(/\(\s+/g, "(").replace(/\s+/g, " ");
  assert.equal(
    css.includes("@font-face"),
    false,
    "CSS must not hardcode @font-face rules"
  );
  assert.ok(
    normalizedCss.includes("var(--ss-font-display, var(--font-display"),
    "Display font must prioritize user override over portfolio --font-display"
  );
  assert.ok(
    normalizedCss.includes("var(--ss-font-editorial, var(--font-editorial"),
    "Editorial font must prioritize user override over portfolio --font-editorial"
  );
  assert.ok(
    normalizedCss.includes("var(--ss-font-body, var(--font-body"),
    "Body font must prioritize user override over portfolio --font-body"
  );
});

test("4. createSphereEngine degrades cleanly without throwing when WebGL/DOM are unavailable", () => {
  const fakeRect = { top: 0, bottom: 800, width: 1280, height: 800 };
  const fakeEl = {
    clientWidth: 1280,
    clientHeight: 800,
    getBoundingClientRect: () => fakeRect,
  };
  const fakeCanvas = {
    parentElement: fakeEl,
    closest: () => fakeEl,
    getContext: () => null,
    getBoundingClientRect: () => fakeRect,
  };

  let webglError = "";
  const prevIO = globalThis.IntersectionObserver;
  const prevWindow = globalThis.window;
  globalThis.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  };
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    addEventListener() {},
    removeEventListener() {},
  };

  try {
    const handle = createSphereEngine(fakeCanvas, SPHERE_DEFAULT_CONFIG, {
      onWebGLError: (reason) => {
        webglError = reason;
      },
    });
    assert.ok(
      webglError.length > 0,
      "Must report WebGL error when context cannot be created"
    );
    handle.setProgress(0.5);
    handle.setReducedMotion(true);
    handle.updateSlides(SSOT_SLIDES);
    handle.updateConfig({ idleSpinSpeed: -0.04, rgbShiftSphereAmount: 0 });
    handle.resize();
    handle.destroy();
  } finally {
    globalThis.IntersectionObserver = prevIO;
    globalThis.window = prevWindow;
  }
});

test("5. Sphere panel click window maps exactly to scroll 58%-67% with clicks blocked outside", () => {
  const mathSource = fs.readFileSync(
    path.join(ROOT, "app/components/SphereShowcase/lib/sphere-math.ts"),
    "utf-8"
  );
  assert.ok(
    mathSource.includes("export const CUTSCENE_FORWARD_TARGET = 0.58;"),
    "CUTSCENE_FORWARD_TARGET must be 0.58"
  );
  assert.ok(
    mathSource.includes(
      "export const SPHERE_CLICK_SCROLL_START = CUTSCENE_FORWARD_TARGET;"
    ),
    "SPHERE_CLICK_SCROLL_START must derive from CUTSCENE_FORWARD_TARGET"
  );
  assert.ok(
    mathSource.includes("export const SPHERE_CLICK_SCROLL_END = 0.67;"),
    "SPHERE_CLICK_SCROLL_END must be 0.67"
  );
  assert.ok(
    mathSource.includes(
      "export const SPHERE_CLICK_ENGINE_START = mapScrollToEngineProgress("
    ) &&
      mathSource.includes(
        "export const SPHERE_CLICK_ENGINE_END = mapScrollToEngineProgress("
      ),
    "Engine raycast bounds must derive from mapScrollToEngineProgress"
  );

  const engineSource = fs.readFileSync(
    path.join(ROOT, "app/components/SphereShowcase/lib/sphere-engine.ts"),
    "utf-8"
  );
  assert.ok(
    engineSource.includes("currentProgress < SPHERE_CLICK_ENGINE_START") &&
      engineSource.includes("currentProgress > SPHERE_CLICK_ENGINE_END"),
    "sphere-engine.ts must gate raycasting with shared click bounds"
  );
  assert.ok(
    !engineSource.includes("currentProgress < 0.435") &&
      !engineSource.includes("currentProgress > 0.51"),
    "sphere-engine.ts must not retain stale hardcoded click bounds"
  );
});
