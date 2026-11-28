import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "../../..");

// --- NODE ESM LOADER FOR ENTRY-POINT TESTS ---
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith(".css")) {
      return { shortCircuit: true, url: pathToFileURL(path.join(__dirname, "stub.css")).href };
    }
    if (specifier === "next/font/local") {
      return { shortCircuit: true, url: "virtual:next-font-local" };
    }
    if (specifier === "next/link") {
      return { shortCircuit: true, url: "virtual:next-link" };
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
      return { shortCircuit: true, format: "module", source: "export default {};" };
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
    if (url.endsWith(".ts") || url.endsWith(".tsx")) {
      const source = fs.readFileSync(fileURLToPath(url), "utf-8");
      const transpiled = ts.transpileModule(source, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      });
      return { shortCircuit: true, format: "module", source: transpiled.outputText };
    }
    return nextLoad(url, context);
  },
});
// --- NODE ESM LOADER FOR ENTRY-POINT TESTS (END) ---

const publicApi = await import("../index.ts");
const { SphereShowcase, createSphereEngine, SPHERE_DEFAULT_CONFIG, SSOT_SLIDES } = publicApi;

test("1. Public entry point exposes minimal plug-and-play Next.js surface", () => {
  assert.equal(typeof SphereShowcase, "function", "Must export SphereShowcase");
  assert.equal(typeof createSphereEngine, "function", "Must export createSphereEngine");
  assert.ok(SPHERE_DEFAULT_CONFIG, "Must export SPHERE_DEFAULT_CONFIG");
  assert.ok(Array.isArray(SSOT_SLIDES), "Must export SSOT_SLIDES");

  // Internal math helpers stay encapsulated inside lib/
  const exportedKeys = Object.keys(publicApi).sort();
  assert.deepEqual(exportedKeys, [
    "SPHERE_DEFAULT_CONFIG",
    "SSOT_SLIDES",
    "SphereShowcase",
    "createSphereEngine",
  ]);
});

test("2. SSOT asset bundle, Next.js local font sources, and Draco decoder exist locally", () => {
  const required = [
    "assets/fonts/FKScreamerLegacy-Upright.woff2",
    "assets/fonts/Inter.woff2",
    "public/assets/sphere-showcase/models/headset.glb",
    "public/assets/sphere-showcase/hdr/studio_small_08_1k.hdr",
    "public/draco/gltf/draco_decoder.wasm",
    "public/draco/gltf/draco_wasm_wrapper.js",
    "public/assets/sphere-showcase/slides/slide-01.jpg",
    "public/assets/sphere-showcase/slides/slide-60.jpg",
    "assets/evidence/laboiteaslides-sphere-analysis.json",
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing required SSOT asset: ${rel}`);
  }
  assert.equal(SSOT_SLIDES.length, 60, "SSOT slide catalog must have 60 slides");
  assert.equal(SPHERE_DEFAULT_CONFIG.panelCount, 80, "Sphere panel count must be 80");
  assert.equal(SPHERE_DEFAULT_CONFIG.sphereRadius, 10, "Sphere radius must be 10");
  assert.equal(SPHERE_DEFAULT_CONFIG.trackHeight, "340lvh", "Default track height must be 340lvh");
});

test("3. CSS uses token precedence (user font overrides built-in assets/fonts) with zero raw @font-face", () => {
  const css = fs.readFileSync(path.join(ROOT, "components/SphereShowcase/sphere-showcase.css"), "utf-8");
  assert.equal(css.includes("@font-face"), false, "CSS must not hardcode @font-face /assets/fonts URLs");
  assert.ok(
    css.includes("var(--ss-font-display, var(--ss-default-font-display"),
    "Display font must prioritize user override over built-in local font"
  );
  assert.ok(
    css.includes("var(--ss-font-body, var(--ss-default-font-body"),
    "Body font must prioritize user override over built-in local font"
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
    observe() { }
    disconnect() { }
  };
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    addEventListener() { },
    removeEventListener() { },
  };

  try {
    const handle = createSphereEngine(fakeCanvas, SPHERE_DEFAULT_CONFIG, {
      onWebGLError: (reason) => {
        webglError = reason;
      },
    });
    assert.ok(webglError.length > 0, "Must report WebGL error when context cannot be created");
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
