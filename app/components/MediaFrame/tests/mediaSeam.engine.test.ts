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

const { REVEAL_MOTION, clampProgress, getRevealPose, getRevealTransform } =
  (await import(
    new URL("../engine.ts", import.meta.url).href
  )) as typeof import("../engine");

test("constants: match measured unfold range, scale, and tilt", () => {
  assert.equal(REVEAL_MOTION.range, 420);
  assert.equal(REVEAL_MOTION.fromScale, 0.8);
  assert.equal(REVEAL_MOTION.toScale, 1);
  assert.equal(REVEAL_MOTION.fromTiltDeg, 40);
  assert.equal(REVEAL_MOTION.toTiltDeg, 0);
});

test("clampProgress: clamps outside [0, 1] and guards non-finite input", () => {
  assert.equal(clampProgress(-0.5), 0);
  assert.equal(clampProgress(0), 0);
  assert.equal(clampProgress(0.42), 0.42);
  assert.equal(clampProgress(1), 1);
  assert.equal(clampProgress(2.5), 1);
  assert.equal(clampProgress(Number.NaN), 0);
  assert.equal(clampProgress(Number.POSITIVE_INFINITY), 0);
});

test("getRevealPose: unfolds linearly from entry edge to flat across range", () => {
  const start = getRevealPose(900, 900);
  assert.equal(start.progress, 0);
  assert.equal(start.scale, 0.8);
  assert.equal(start.tilt, 40);

  const below = getRevealPose(1100, 900);
  assert.equal(below.progress, 0);
  assert.equal(below.scale, 0.8);
  assert.equal(below.tilt, 40);

  const mid = getRevealPose(900 - 210, 900);
  assert.ok(Math.abs(mid.progress - 0.5) < 1e-9);
  assert.ok(Math.abs(mid.scale - 0.9) < 1e-9);
  assert.ok(Math.abs(mid.tilt - 20) < 1e-9);

  const settled = getRevealPose(900 - 420, 900);
  assert.equal(settled.progress, 1);
  assert.equal(settled.scale, 1);
  assert.equal(settled.tilt, 0);

  const past = getRevealPose(0, 900);
  assert.equal(past.progress, 1);
  assert.equal(past.scale, 1);
  assert.equal(past.tilt, 0);
});

test("getRevealPose: falls back to default range when travel is invalid", () => {
  assert.deepEqual(getRevealPose(690, 900, 0), getRevealPose(690, 900, 420));
  assert.deepEqual(getRevealPose(690, 900, -10), getRevealPose(690, 900, 420));
  assert.deepEqual(
    getRevealPose(690, 900, Number.NaN),
    getRevealPose(690, 900, 420)
  );
});

test("getRevealTransform: serializes exact CSS transform format", () => {
  assert.equal(
    getRevealTransform({ progress: 0, scale: 0.8, tilt: 40 }),
    "scale(0.8000) rotateX(40.000deg)"
  );
  assert.equal(
    getRevealTransform({ progress: 1, scale: 1, tilt: 0 }),
    "scale(1.0000) rotateX(0.000deg)"
  );
});
