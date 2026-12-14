/**
 * Decorative SVG icons used exclusively by the Navbar module.
 *
 * MenuToggleIcon  — hamburger ↔ single-line toggle
 * CornerIndicator — small 7×7 "⌐" corner for dropdown triggers
 * ArrowIndicator  — right-pointing arrow for accent (CTA) cells
 */

export function MenuToggleIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      width="16"
      height="12"
      viewBox="0 0 16 12"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {isOpen ? (
        <line
          x1="1"
          y1="6"
          x2="15"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="square"
        />
      ) : (
        <>
          <line
            x1="1"
            y1="2"
            x2="15"
            y2="2"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="square"
          />
          <line
            x1="1"
            y1="6"
            x2="15"
            y2="6"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="square"
          />
          <line
            x1="1"
            y1="10"
            x2="15"
            y2="10"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="square"
          />
        </>
      )}
    </svg>
  );
}

export function CornerIndicator({ className = "" }: { className?: string }) {
  return (
    <svg
      width="7"
      height="7"
      viewBox="0 0 7 7"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.5 0V6.5H0" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/**
 * Keep 1:1 with `viewBox="0 0 13 10"` and use round caps/joins +
 * geometricPrecision so diagonal arrow strokes stay crisp during hover nudges.
 */
export function ArrowIndicator({ className = "" }: { className?: string }) {
  return (
    <svg
      width="13"
      height="10"
      viewBox="0 0 13 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      <path d="M1 5h10" />
      <path d="m7.5 1.5 3.5 3.5-3.5 3.5" />
    </svg>
  );
}
