import type React from "react";
import { getThemeTokens, type ThemeTokens } from "@/registry/ui-controls";
import { AXOLOTL_PALETTE, type ThemeMode } from "../types/Folder.types";

/**
 * React Native / Web compatible StyleSheet helper.
 */
export const StyleSheet = {
  create<T extends Record<string, React.CSSProperties>>(styles: T): T {
    return styles;
  },
};

export const FOLDER_THEME_TRANSITION =
  "background 380ms cubic-bezier(0.22, 1, 0.36, 1), stroke 380ms cubic-bezier(0.22, 1, 0.36, 1), fill 380ms cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Shared pure frosted-glass backdrop-blur surface style (zero color tint, zero box-shadow).
 * Reused across the folder glass panels and the full-screen frosted blur behind ColorSphere.
 */
export const FOLDER_FROSTED_BLUR_STYLE: React.CSSProperties = {
  backdropFilter: "blur(22px) saturate(165%)",
  WebkitBackdropFilter: "blur(22px) saturate(165%)",
  boxShadow: "none",
  filter: "none",
};

export interface FolderThemeTokens {
  sharedTheme: ThemeTokens;
  backGlassBackground: string;
  backGlassBorder: string;
  backSpecularRim: string;
  frontGlassBackground: string;
  frontGlassStroke: string;
  frontSpecularRim: string;
  zipperIconColor: string;
  zipperCutoutColor: string;
  axolotl: typeof AXOLOTL_PALETTE;
}

/**
 * Parses a #RRGGBB or #RGB hex string into 0..255 RGB integers.
 */
function parseHexToRgb255(hex?: string): [number, number, number] | null {
  if (!hex) return null;
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return [
      parseInt(cleaned[0] + cleaned[0], 16),
      parseInt(cleaned[1] + cleaned[1], 16),
      parseInt(cleaned[2] + cleaned[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return [
      parseInt(cleaned.slice(0, 2), 16),
      parseInt(cleaned.slice(2, 4), 16),
      parseInt(cleaned.slice(4, 6), 16),
    ];
  }
  return null;
}

// Shared Resource Caching: module-scope cache for resolved FolderThemeTokens by (theme, tintColor)
const _folderThemeTokensCache = new Map<string, FolderThemeTokens>();

/**
 * Clean, Translucent Two-Panel Frosted-Glass Folder Tokens synchronized with `src/components/Theme.tsx`.
 * - Harmonizes with the shared Light (`#f7f7f5` / `#f3f0e8`) and Dark (`#171615` / `#242321`) theme tokens.
 * - Supports live ColorSphere hex tinting (`tintColor`) across both frosted-glass folder panels.
 * - Eliminates harsh white on the back panel in light mode using a soft pearl-stone tint.
 * - Provides a clearly visible, unified glass outline across both panels in light & dark mode.
 * - Zero box-shadow or drop-shadow anywhere on the folder panels to prevent color banding.
 * - Uses Shared Resource Caching so untinted and identically-tinted folders share pre-computed token objects.
 */
export function getFolderThemeTokens(
  theme: ThemeMode,
  tintColor?: string
): FolderThemeTokens {
  const cacheKey = `${theme}:${tintColor ? tintColor.trim().toUpperCase() : ""}`;
  const cached = _folderThemeTokensCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const sharedTheme = getThemeTokens(theme);
  const rgb = parseHexToRgb255(tintColor);
  let resolved: FolderThemeTokens;

  if (sharedTheme.isDark) {
    if (rgb) {
      const [r, g, b] = rgb;
      const backTopR = Math.round(r * 0.48 + 32 * 0.52);
      const backTopG = Math.round(g * 0.48 + 31 * 0.52);
      const backTopB = Math.round(b * 0.48 + 29 * 0.52);
      const backBotR = Math.round(r * 0.38 + 22 * 0.62);
      const backBotG = Math.round(g * 0.38 + 21 * 0.62);
      const backBotB = Math.round(b * 0.38 + 20 * 0.62);

      const frontTopR = Math.round(r * 0.56 + 48 * 0.44);
      const frontTopG = Math.round(g * 0.56 + 46 * 0.44);
      const frontTopB = Math.round(b * 0.56 + 44 * 0.44);
      const frontMidR = Math.round(r * 0.48 + 34 * 0.52);
      const frontMidG = Math.round(g * 0.48 + 33 * 0.52);
      const frontMidB = Math.round(b * 0.48 + 31 * 0.52);
      const frontBotR = Math.round(r * 0.4 + 25 * 0.6);
      const frontBotG = Math.round(g * 0.4 + 24 * 0.6);
      const frontBotB = Math.round(b * 0.4 + 23 * 0.6);

      const rimR = Math.round(r * 0.55 + 255 * 0.45);
      const rimG = Math.round(g * 0.55 + 255 * 0.45);
      const rimB = Math.round(b * 0.55 + 255 * 0.45);

      const cutR = Math.round(r * 0.32 + 28 * 0.68);
      const cutG = Math.round(g * 0.32 + 27 * 0.68);
      const cutB = Math.round(b * 0.32 + 25 * 0.68);

      resolved = {
        sharedTheme,
        backGlassBackground: `linear-gradient(180deg, rgba(${backTopR}, ${backTopG}, ${backTopB}, 0.80) 0%, rgba(${backBotR}, ${backBotG}, ${backBotB}, 0.88) 100%)`,
        backGlassBorder: `rgba(${rimR}, ${rimG}, ${rimB}, 0.22)`,
        backSpecularRim: `rgba(${rimR}, ${rimG}, ${rimB}, 0.26)`,
        frontGlassBackground: `linear-gradient(180deg, rgba(${frontTopR}, ${frontTopG}, ${frontTopB}, 0.56) 0%, rgba(${frontMidR}, ${frontMidG}, ${frontMidB}, 0.68) 48%, rgba(${frontBotR}, ${frontBotG}, ${frontBotB}, 0.78) 100%)`,
        frontGlassStroke: `rgba(${rimR}, ${rimG}, ${rimB}, 0.30)`,
        frontSpecularRim: `rgba(${rimR}, ${rimG}, ${rimB}, 0.42)`,
        zipperIconColor: `rgba(${rimR}, ${rimG}, ${rimB}, 0.78)`,
        zipperCutoutColor: `rgba(${cutR}, ${cutG}, ${cutB}, 0.90)`,
        axolotl: AXOLOTL_PALETTE,
      };
    } else {
      resolved = {
        sharedTheme,
        backGlassBackground:
          "linear-gradient(180deg, rgba(40, 39, 36, 0.78) 0%, rgba(29, 28, 26, 0.86) 100%)",
        backGlassBorder: "rgba(255, 255, 255, 0.08)",
        backSpecularRim: "rgba(255, 255, 255, 0.11)",
        frontGlassBackground:
          "linear-gradient(180deg, rgba(54, 52, 49, 0.54) 0%, rgba(39, 37, 35, 0.68) 48%, rgba(30, 29, 27, 0.78) 100%)",
        frontGlassStroke: "rgba(255, 255, 255, 0.14)",
        frontSpecularRim: "rgba(255, 255, 255, 0.24)",
        zipperIconColor: "rgba(231, 229, 228, 0.68)",
        zipperCutoutColor: "rgba(36, 35, 33, 0.88)",
        axolotl: AXOLOTL_PALETTE,
      };
    }
  } else if (rgb) {
    const [r, g, b] = rgb;
    const backTopR = Math.round(r * 0.42 + 242 * 0.58);
    const backTopG = Math.round(g * 0.42 + 240 * 0.58);
    const backTopB = Math.round(b * 0.42 + 235 * 0.58);
    const backBotR = Math.round(r * 0.48 + 232 * 0.52);
    const backBotG = Math.round(g * 0.48 + 230 * 0.52);
    const backBotB = Math.round(b * 0.48 + 224 * 0.52);

    const frontTopR = Math.round(r * 0.38 + 253 * 0.62);
    const frontTopG = Math.round(g * 0.38 + 252 * 0.62);
    const frontTopB = Math.round(b * 0.38 + 249 * 0.62);
    const frontMidR = Math.round(r * 0.46 + 248 * 0.54);
    const frontMidG = Math.round(g * 0.46 + 246 * 0.54);
    const frontMidB = Math.round(b * 0.46 + 241 * 0.54);
    const frontBotR = Math.round(r * 0.52 + 242 * 0.48);
    const frontBotG = Math.round(g * 0.52 + 240 * 0.48);
    const frontBotB = Math.round(b * 0.52 + 234 * 0.48);

    const strokeR = Math.round(r * 0.65 + 45 * 0.35);
    const strokeG = Math.round(g * 0.65 + 43 * 0.35);
    const strokeB = Math.round(b * 0.65 + 40 * 0.35);

    const cutR = Math.round(r * 0.25 + 252 * 0.75);
    const cutG = Math.round(g * 0.25 + 250 * 0.75);
    const cutB = Math.round(b * 0.25 + 247 * 0.75);

    resolved = {
      sharedTheme,
      backGlassBackground: `linear-gradient(180deg, rgba(${backTopR}, ${backTopG}, ${backTopB}, 0.92) 0%, rgba(${backBotR}, ${backBotG}, ${backBotB}, 0.96) 100%)`,
      backGlassBorder: `rgba(${strokeR}, ${strokeG}, ${strokeB}, 0.22)`,
      backSpecularRim: "rgba(255, 255, 255, 0.84)",
      frontGlassBackground: `linear-gradient(180deg, rgba(${frontTopR}, ${frontTopG}, ${frontTopB}, 0.64) 0%, rgba(${frontMidR}, ${frontMidG}, ${frontMidB}, 0.76) 48%, rgba(${frontBotR}, ${frontBotG}, ${frontBotB}, 0.85) 100%)`,
      frontGlassStroke: `rgba(${strokeR}, ${strokeG}, ${strokeB}, 0.26)`,
      frontSpecularRim: "rgba(255, 255, 255, 0.94)",
      zipperIconColor: `rgba(${strokeR}, ${strokeG}, ${strokeB}, 0.58)`,
      zipperCutoutColor: `rgba(${cutR}, ${cutG}, ${cutB}, 0.94)`,
      axolotl: AXOLOTL_PALETTE,
    };
  } else {
    resolved = {
      sharedTheme,
      backGlassBackground:
        "linear-gradient(180deg, rgba(238, 236, 230, 0.92) 0%, rgba(230, 228, 221, 0.96) 100%)",
      backGlassBorder: "rgba(60, 58, 54, 0.12)",
      backSpecularRim: "rgba(255, 255, 255, 0.84)",
      frontGlassBackground:
        "linear-gradient(180deg, rgba(253, 252, 249, 0.62) 0%, rgba(248, 246, 241, 0.75) 48%, rgba(242, 240, 234, 0.85) 100%)",
      frontGlassStroke: "rgba(60, 58, 54, 0.15)",
      frontSpecularRim: "rgba(255, 255, 255, 0.95)",
      zipperIconColor: "#B8B5AD",
      zipperCutoutColor: "rgba(251, 250, 247, 0.94)",
      axolotl: AXOLOTL_PALETTE,
    };
  }

  if (_folderThemeTokensCache.size > 128) {
    _folderThemeTokensCache.clear();
  }
  _folderThemeTokensCache.set(cacheKey, resolved);
  return resolved;
}

export const folderStyles = StyleSheet.create({
  rootButton: {
    position: "relative",
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    background: "transparent",
    border: "none",
    boxShadow: "none",
    filter: "none",
    padding: 0,
    cursor: "pointer",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    outline: "none",
  },
  stageContainer: {
    position: "relative",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    overflow: "visible",
    boxShadow: "none",
    filter: "none",
  },
  backGlassLayer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    boxSizing: "border-box",
    overflow: "hidden",
    boxShadow: "none",
    filter: "none",
  },
  mascotLayer: {
    position: "absolute",
    zIndex: 2,
    pointerEvents: "none",
    boxShadow: "none",
    filter: "none",
  },
  frontPanelLayer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 3,
    pointerEvents: "none",
    overflow: "visible",
    boxShadow: "none",
    filter: "none",
  },
  openingZoneHitButton: {
    position: "absolute",
    zIndex: 4,
    background: "transparent",
    border: "none",
    boxShadow: "none",
    filter: "none",
    padding: 0,
    margin: 0,
    cursor: "pointer",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    outline: "none",
  },
  priorityZoneHitButton: {
    position: "absolute",
    zIndex: 6,
    background: "transparent",
    border: "none",
    boxShadow: "none",
    filter: "none",
    padding: 0,
    margin: 0,
    cursor: "pointer",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    outline: "none",
  },
  renameOverlayContainer: {
    position: "absolute",
    top: "auto",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 8,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "auto",
  },
});
