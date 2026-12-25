/**
 * Shared motion constants.
 *
 * The TS tuple is consumed by motion/react's `animate()` and `transition`.
 * The CSS custom property `--ease-calm` (defined in globals.css) uses the
 * same values so CSS transitions stay in sync.
 *
 * Change the feel in this one place.
 */
export const CALM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const S_CURVE_EASE: [number, number, number, number] = [
  0.65, 0, 0.35, 1,
];
