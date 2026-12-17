export const NAVBAR_SUPPRESS_ATTR = "data-navbar-suppress";

/**
 * Adds or removes a named suppression token on `document.documentElement`'s
 * `data-navbar-suppress` attribute so overlapping sections (`stack`, `sphere`,
 * `cover-sheet`) compose cleanly without overwriting each other.
 */
export function setNavbarSuppressToken(token: string, active: boolean): void {
  if (typeof document === "undefined") return;
  const rootEl = document.documentElement;
  const current = new Set(
    (rootEl.getAttribute(NAVBAR_SUPPRESS_ATTR) ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && s !== "true")
  );
  if (active) {
    current.add(token);
  } else {
    current.delete(token);
  }
  if (current.size > 0) {
    rootEl.setAttribute(NAVBAR_SUPPRESS_ATTR, Array.from(current).join(","));
  } else {
    rootEl.removeAttribute(NAVBAR_SUPPRESS_ATTR);
  }
}
