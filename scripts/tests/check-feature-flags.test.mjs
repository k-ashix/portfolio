import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { auditFeatureFlags, SURFACE_FILES } from "../check-feature-flags.mjs";

const BASE_NEXT_CONFIG = `
import manifest from "./app/lib/feature-flags.manifest.json";
// X-Robots-Tag: noindex, nofollow
`;

describe("auditFeatureFlags", () => {
  it("passes when a disabled production flag is gated across all surfaces", () => {
    const manifest = {
      flags: {
        lab: {
          description: "Experimental lab page.",
          development: true,
          production: false,
          routes: ["/lab"],
          routeFiles: ["app/lab/page.tsx"],
          requiredWhenProduction: [
            "route",
            "navbar",
            "footer",
            "sitemap",
            "llmsTxt",
          ],
        },
      },
    };

    const files = {
      [SURFACE_FILES.nextConfig]: BASE_NEXT_CONFIG,
      "app/lab/page.tsx": `
        import { notFound } from "next/navigation";
        import { isFeatureEnabled } from "@/app/lib/feature-flags";
        export default function Page() {
          if (!isFeatureEnabled("lab")) notFound();
          return null;
        }
      `,
      [SURFACE_FILES.navbar]: `const NAV = [{ id: "lab", label: "LAB", href: "/lab", featureFlag: "lab" }];`,
      [SURFACE_FILES.footer]: `const FOOTER = [{ id: "lab", label: "Lab", href: "/lab", featureFlag: "lab" }];`,
      [SURFACE_FILES.componentNav]: `const LINKS = [{ id: "lab", label: "Lab", featureFlag: "lab" }];`,
      [SURFACE_FILES.sitemap]: `if (isFeatureEnabled("lab")) entries.push({ url: "/lab" });`,
      [SURFACE_FILES.llmsTxt]: `...(isFeatureEnabled("lab") ? ["- [Lab](/lab)"] : []),`,
    };

    const result = auditFeatureFlags(manifest, files);
    assert.equal(result.ok, true);
    assert.equal(result.violations.length, 0);
  });

  it("fails when a disabled flag leaks into navbar, footer, route file, or next.config.ts", () => {
    const manifest = {
      flags: {
        lab: {
          description: "Experimental lab page.",
          development: true,
          production: false,
          routes: ["/lab"],
          routeFiles: ["app/lab/page.tsx"],
          requiredWhenProduction: ["route", "navbar", "footer"],
        },
      },
    };

    const files = {
      [SURFACE_FILES.nextConfig]: `export default {};`,
      "app/lab/page.tsx": `export default function Page() { return null; }`,
      [SURFACE_FILES.navbar]: `const NAV = [{ id: "lab", label: "LAB", href: "/lab" }];`,
      [SURFACE_FILES.footer]: `const FOOTER = [{ id: "lab", label: "Lab", href: "/lab" }];`,
      [SURFACE_FILES.sitemap]: `const entries = [{ url: \`\${siteUrl}/lab\` }];`,
    };

    const result = auditFeatureFlags(manifest, files);
    assert.equal(result.ok, false);
    const rules = new Set(result.violations.map((v) => v.rule));
    assert.equal(rules.has("missing-noindex-header-rule"), true);
    assert.equal(rules.has("disabled-flag-ungated-route-file"), true);
    assert.equal(rules.has("disabled-flag-ungated-entry"), true);
    assert.equal(rules.has("disabled-flag-ungated-seo"), true);
  });

  it("fails when a production-enabled flag is missing required surfaces", () => {
    const manifest = {
      flags: {
        notes: {
          description: "Notes page.",
          development: true,
          production: true,
          routes: ["/notes"],
          routeFiles: ["app/notes/page.tsx"],
          requiredWhenProduction: [
            "route",
            "navbar",
            "footer",
            "sitemap",
            "llmsTxt",
          ],
        },
      },
    };

    const files = {
      [SURFACE_FILES.navbar]: `const NAV = [{ id: "home", label: "HOME", href: "/" }];`,
      [SURFACE_FILES.footer]: `const FOOTER = [{ id: "home", label: "Home", href: "/" }];`,
      [SURFACE_FILES.sitemap]: `const entries = [{ url: siteUrl }];`,
      [SURFACE_FILES.llmsTxt]: `const lines = ["# Home"];`,
    };

    const result = auditFeatureFlags(manifest, files);
    assert.equal(result.ok, false);
    assert.equal(result.violations.length, 5);
  });
});
