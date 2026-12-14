import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COMPONENTS_DIR = path.resolve(__dirname, "..", "..");

function readComponent(relPath) {
  return fs.readFileSync(path.join(COMPONENTS_DIR, relPath), "utf-8");
}

test("1. WorkLinkIcons stay 1:1 on 24x24 grid with crisp stroke settings", () => {
  const iconsSource = readComponent("Engineering/lib/WorkLinkIcons.tsx");
  assert.ok(
    iconsSource.includes("size = 24"),
    "WorkLinkIcon must default to 24px to match viewBox='0 0 24 24'"
  );
  assert.ok(
    iconsSource.includes('shapeRendering="geometricPrecision"'),
    "WorkLinkIcon SVGs must set shapeRendering='geometricPrecision'"
  );
  assert.ok(
    !iconsSource.includes('strokeLinecap="square"'),
    "WorkLinkIcon must not use square caps on diagonal strokes"
  );
  assert.ok(
    !iconsSource.includes('strokeWidth="1.75"'),
    "WorkLinkIcon must not use fractional 1.75 strokeWidth on 24x24 grid"
  );
  assert.ok(
    !iconsSource.includes("transition-all"),
    "WorkLinkIconRow must transition only opacity/background-color, not transition-all"
  );

  const readMoreSource = readComponent("Engineering/lib/EngineeringReadMore.tsx");
  assert.ok(
    !readMoreSource.includes("iconSize={26}"),
    "EngineeringReadMore must not scale 24x24 icons to 26px inside SheetStack"
  );
  assert.ok(
    readMoreSource.includes("iconSize={24}"),
    "EngineeringReadMore must keep 24px 1:1 icon sizing"
  );
});

test("2. Diagonal arrow icons in PixelButton and Navbar keep round joins and 1:1 sizing", () => {
  const pixelButtonTsx = readComponent("Button/lib/PixelButton.tsx");
  assert.ok(
    pixelButtonTsx.includes('shapeRendering="geometricPrecision"'),
    "PixelButton ArrowGlyph must set shapeRendering='geometricPrecision'"
  );
  assert.ok(
    pixelButtonTsx.includes('strokeLinecap="round"') &&
      pixelButtonTsx.includes('strokeLinejoin="round"'),
    "PixelButton ArrowGlyph must use round caps and joins"
  );

  const pixelButtonCss = readComponent("Button/lib/PixelButton.css");
  assert.ok(
    !pixelButtonCss.includes("width: 1em;\n  height: 1em;"),
    "PixelButton arrow viewport/face must use integer 12px instead of 1em"
  );
  assert.ok(
    pixelButtonCss.includes("width: 12px;") &&
      pixelButtonCss.includes("height: 12px;"),
    "PixelButton arrow viewport/face must match ArrowGlyph's 12x12 viewBox"
  );

  const navIconsTsx = readComponent("Navbar/lib/NavIcons.tsx");
  const arrowSection = navIconsTsx.slice(navIconsTsx.indexOf("export function ArrowIndicator"));
  assert.ok(
    arrowSection.includes('shapeRendering="geometricPrecision"'),
    "Navbar ArrowIndicator must set shapeRendering='geometricPrecision'"
  );
  assert.ok(
    arrowSection.includes('strokeLinecap="round"') &&
      arrowSection.includes('strokeLinejoin="round"'),
    "Navbar ArrowIndicator must use round caps and joins"
  );
});
