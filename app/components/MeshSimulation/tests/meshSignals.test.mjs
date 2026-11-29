import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MESH_DIR = path.resolve(__dirname, "..");

test("1. Deep module entry exposes narrow public MeshSimulation API", () => {
  const entry = fs.readFileSync(path.join(MESH_DIR, "index.ts"), "utf-8");
  assert.ok(entry.includes("MeshSimulation"), "Must export MeshSimulation");
  assert.ok(
    entry.includes("MeshSimulationProps"),
    "Must export MeshSimulationProps"
  );
  assert.ok(entry.includes("MeshSignalId"), "Must export MeshSignalId");
  assert.ok(
    !entry.includes("createMeshEngine"),
    "Must not leak internal Three.js engine"
  );
  assert.ok(
    !entry.includes("SIGNAL_SPECS"),
    "Must not leak internal signal specs"
  );
});

test("2. MeshSimulation renders all 3 signals using Three.js on transparent 3:2 stage", () => {
  const signalsSrc = fs.readFileSync(
    path.join(MESH_DIR, "lib", "meshSignals.ts"),
    "utf-8"
  );
  const engineSrc = fs.readFileSync(
    path.join(MESH_DIR, "lib", "meshEngine.ts"),
    "utf-8"
  );
  const componentSrc = fs.readFileSync(
    path.join(MESH_DIR, "lib", "MeshSimulation.tsx"),
    "utf-8"
  );
  const cssSrc = fs.readFileSync(
    path.join(MESH_DIR, "lib", "MeshSimulation.css"),
    "utf-8"
  );

  assert.ok(signalsSrc.includes('"structure"'), "Must define structure signal");
  assert.ok(signalsSrc.includes('"ripples"'), "Must define ripples signal");
  assert.ok(
    signalsSrc.includes('"constellation"'),
    "Must define constellation signal"
  );
  assert.ok(
    signalsSrc.includes("SIGNAL_SPECS"),
    "Must dispatch signals via SIGNAL_SPECS table"
  );
  assert.ok(
    engineSrc.includes('from "three"'),
    "Must use Three.js WebGL engine"
  );
  assert.ok(
    engineSrc.includes("THREE.Points"),
    "Must render particle cloud via THREE.Points"
  );
  assert.ok(
    engineSrc.includes("setClearColor(0x000000, 0)"),
    "Must clear WebGL background transparently"
  );
  assert.ok(
    componentSrc.includes("setIsReducedMotion(e.matches)"),
    "Must react to dynamic reduced-motion changes"
  );
  assert.ok(cssSrc.includes("aspect-ratio: 3 / 2"), "Must use 3:2 stage ratio");
  assert.ok(
    cssSrc.includes("background: transparent"),
    "Must keep background transparent"
  );
  assert.ok(!cssSrc.includes("mesh-options"), "Must not render button chrome");
});
