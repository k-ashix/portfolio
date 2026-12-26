import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

// --- CACHE & BUILD TARGETS ---
const STATIC_TARGETS = [
  ".next",
  ".next-profiles",
  "out",
  "build",
  path.join("node_modules", ".cache"),
];
// --- CACHE & BUILD TARGETS (END) ---

const tsBuildInfoTargets = fs
  .readdirSync(ROOT, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".tsbuildinfo"))
  .map((entry) => entry.name);

const targets = [...STATIC_TARGETS, ...tsBuildInfoTargets];
const removed = [];

for (const relativeTarget of targets) {
  const fullPath = path.join(ROOT, relativeTarget);
  if (fs.existsSync(fullPath)) {
    fs.rmSync(fullPath, { recursive: true, force: true });
    removed.push(relativeTarget);
  }
}

if (removed.length > 0) {
  console.log(`Cleaned build/cache targets: ${removed.join(", ")}`);
} else {
  console.log("Build/cache already clean.");
}
