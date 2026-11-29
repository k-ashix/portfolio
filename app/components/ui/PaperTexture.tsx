/**
 * Full-bleed paper-grain overlay.
 *
 * The `.paper-texture` class is defined in globals.css and applies
 * a repeating SVG noise pattern at the current `--theme-texture-opacity`.
 */
export function PaperTexture() {
  return (
    <div
      className="paper-texture pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    />
  );
}
