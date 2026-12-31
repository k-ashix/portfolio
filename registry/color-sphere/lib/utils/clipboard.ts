/**
 * Copies a hexadecimal color string (#RRGGBB) to the system clipboard,
 * with a fallback for restricted iframe contexts.
 */
export async function copyHexToClipboard(hex: string): Promise<void> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(hex);
      return;
    }
  } catch {
    // Fallback below if clipboard API is restricted in iframe
  }
  try {
    const textArea = document.createElement("textarea");
    textArea.value = hex;
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    textArea.style.pointerEvents = "none";
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand("copy");
    document.body.removeChild(textArea);
  } catch {
    // Ignore fallback errors
  }
}
