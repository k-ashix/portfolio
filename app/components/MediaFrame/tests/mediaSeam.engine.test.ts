import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface ResolveHookContext {
  parentURL?: string;
}

type ResolveHook = (
  specifier: string,
  context: ResolveHookContext,
  nextResolve: (specifier: string, context: ResolveHookContext) => unknown
) => unknown;

const registerHooks = (
  nodeModule as { registerHooks?: (hooks: { resolve: ResolveHook }) => void }
).registerHooks;

registerHooks?.({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !specifier.endsWith(".ts") &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const candidate = path.resolve(parentDir, `${specifier}.ts`);
      if (fs.existsSync(candidate)) {
        return { shortCircuit: true, url: pathToFileURL(candidate).href };
      }
    }
    return nextResolve(specifier, context);
  },
});

const {
  DEFAULT_LOOKAHEAD_COUNT,
  SEAM_SETTLE_EASE,
  computeSeamTimings,
  createInitialMediaSeamState,
  formatCubicBezier,
  isFrameInRevealZone,
  resolveSeamPalette,
  selectLookaheadIndices,
  transitionMediaSeam,
} = (await import(
  new URL("../engine.ts", import.meta.url).href
)) as typeof import("../engine");

test("lifecycle: gates reveal until BOTH viewport entered and media ready", () => {
  let state = createInitialMediaSeamState({ mediaReady: false });
  assert.equal(state.phase, "veiled");

  state = transitionMediaSeam(state, { type: "VIEWPORT_ENTER" });
  assert.equal(state.phase, "veiled");
  assert.equal(state.viewportEntered, true);
  assert.equal(state.mediaReady, false);

  state = transitionMediaSeam(state, { type: "MEDIA_READY" });
  assert.equal(state.phase, "revealing");

  state = transitionMediaSeam(state, { type: "ANIMATION_COMPLETE" });
  assert.equal(state.phase, "revealed");

  assert.equal(
    transitionMediaSeam(state, { type: "VIEWPORT_ENTER" }).phase,
    "revealed"
  );
});

test("lifecycle: cached media ready before scroll waits until viewport enters", () => {
  let state = createInitialMediaSeamState({ mediaReady: true });
  assert.equal(state.phase, "veiled");

  state = transitionMediaSeam(state, { type: "VIEWPORT_ENTER" });
  assert.equal(state.phase, "revealing");
});

test("lifecycle: above-fold and reduced-motion resolve straight to revealed", () => {
  const reduced = createInitialMediaSeamState({
    mediaReady: true,
    reducedMotion: true,
  });
  assert.equal(reduced.phase, "revealed");
  assert.equal(reduced.immediate, true);

  let reloaded = createInitialMediaSeamState({ mediaReady: false });
  reloaded = transitionMediaSeam(reloaded, {
    type: "VIEWPORT_ENTER",
    aboveFold: true,
  });
  assert.equal(reloaded.phase, "veiled");
  assert.equal(reloaded.immediate, true);

  reloaded = transitionMediaSeam(reloaded, { type: "MEDIA_READY" });
  assert.equal(reloaded.phase, "revealed");
});

test("kinematics: matches timing math and asymmetric S-curve easing", () => {
  const timings = computeSeamTimings();
  assert.ok(Math.abs(timings.clipDuration - 0.9 / 0.55) < 1e-6);
  assert.ok(Math.abs(timings.seamFadeDelay - (0.9 * 0.74) / 0.55) < 1e-6);
  assert.ok(Math.abs(timings.seamFadeDuration - 0.35 / 0.55) < 1e-6);
  assert.ok(Math.abs(timings.pullDuration - 1.3 / 0.55) < 1e-6);
  assert.ok(Math.abs(timings.biasDelay - 0.2 / 0.55) < 1e-6);
  assert.ok(Math.abs(timings.biasDuration - 1.1 / 0.55) < 1e-6);
  assert.ok(Math.abs(timings.totalSettleDuration - 1.3 / 0.55) < 1e-6);

  assert.equal(
    formatCubicBezier(SEAM_SETTLE_EASE),
    "cubic-bezier(0.3, 0, 0.15, 1)"
  );
  assert.equal(DEFAULT_LOOKAHEAD_COUNT, 2);
});

test("viewport sync: prevents premature reveal while frame is peeking below fold", () => {
  const vh = 900;
  const h = 680;

  assert.equal(
    isFrameInRevealZone({ top: 750, bottom: 750 + h, height: h }, vh)
      .shouldReveal,
    false
  );
  assert.equal(
    isFrameInRevealZone({ top: 600, bottom: 600 + h, height: h }, vh)
      .shouldReveal,
    false
  );

  const ready = isFrameInRevealZone({ top: 440, bottom: 440 + h, height: h }, vh);
  assert.equal(ready.shouldReveal, true);
  assert.equal(ready.aboveFold, false);
});

test("lookahead: rolling +2 window selects next two indices", () => {
  assert.deepEqual(selectLookaheadIndices(6, 0), [1, 2]);
  assert.deepEqual(selectLookaheadIndices(6, 2), [3, 4]);
  assert.deepEqual(selectLookaheadIndices(6, 4), [5]);
  assert.deepEqual(selectLookaheadIndices(6, 5), []);
});

test("palette: resolves theme-adaptive accent light-dark tokens", () => {
  const accent = resolveSeamPalette();
  assert.equal(accent.edgeColor, "light-dark(#C92A00, #FA3600)");
  assert.ok(accent.glowShadow.includes("light-dark("));
  assert.ok(accent.tailGradient.includes("light-dark("));
});
