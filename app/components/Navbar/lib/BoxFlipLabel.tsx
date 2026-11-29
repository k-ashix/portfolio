/**
 * Micro-animation: a vertical label that "flips" to reveal a duplicate
 * on hover / focus / aria-expanded. The parent `.navbar-cell-btn` state
 * drives the CSS transform on `.navbar-box-track`.
 *
 * See Navbar.css for the animation rules.
 */
export function BoxFlipLabel({ label }: { label: string }) {
  return (
    <span className="navbar-box-flip">
      <span className="navbar-box-track">
        <span className="navbar-box-face">{label}</span>
        <span className="navbar-box-face" aria-hidden="true">
          {label}
        </span>
      </span>
    </span>
  );
}
