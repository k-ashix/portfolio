// @ts-check
// Deep-module enforcement for dependency-cruiser.
//
// Enforces deep-module boundaries across both package roots:
//   - `app/components` (site components powering the Portfolio itself)
//   - `registry`       (publishable showcase components for `/component`)
//
// Each immediate child directory is a flat DEEP MODULE: root files are its
// public entry points, and every subfolder (`lib/`, `tests/`, etc.) is private.

const PACKAGE_ROOTS = ["app/components", "registry"];

function buildPackageRules(root) {
  const internals = `^${root}/[^/]+/[^/]+/`;
  const slug = root.replace(/\//g, "-");

  return [
    {
      name: `entrypoint-boundary-from-app-${slug}`,
      comment: `App/root code may import a ${root} package's entry points (root files), never anything inside its subfolders.`,
      severity: "error",
      from: { pathNot: `^${root}/` },
      to: { path: internals },
    },
    {
      name: `entrypoint-boundary-across-packages-${slug}`,
      comment: `Files inside a ${root} package import each other freely, but reach OTHER packages only through their root entry points.`,
      severity: "error",
      from: { path: `^${root}/([^/]+)/`, pathNot: `^${root}/[^/]+/tests/` },
      to: {
        path: internals,
        pathNot: `^${root}/$1/`,
      },
    },
    {
      name: `tests-through-entrypoints-${slug}`,
      comment: `Tests inside ${root}/<pkg>/tests/ may import entry points and their own tests/ fixtures, never package internals.`,
      severity: "error",
      from: { path: `^${root}/([^/]+)/tests/` },
      to: {
        path: internals,
        pathNot: `^${root}/$1/tests/`,
      },
    },
    {
      name: `tests-folder-is-private-${slug}`,
      comment: `A ${root} package's tests/ folder is reachable only from tests.`,
      severity: "error",
      from: { path: `^${root}/[^/]+/tests/` },
      to: { path: `^${root}/[^/]+/tests/` },
    },
  ];
}

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    ...PACKAGE_ROOTS.flatMap(buildPackageRules),
    {
      name: "no-circular",
      comment: "No dependency cycles across app/ or registry/.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
    },
  },
};
