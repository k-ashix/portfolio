/**
 * Full-bleed paper-grain overlay.
 *
 * The `.paper-texture` class is defined in globals.css and applies
 * a repeating bitmap grain tile in Light Shade at `--theme-texture-opacity`.
 */
export function PaperTexture() {
  return (
    <div
      className="paper-texture pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    />
  );
}
