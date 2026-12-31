import React, { createContext, useContext, useMemo } from "react";

export interface SafeAreaInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export const DEFAULT_SAFE_AREA_INSETS: SafeAreaInsets = {
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
};

const SafeAreaContext = createContext<SafeAreaInsets>(DEFAULT_SAFE_AREA_INSETS);

export interface SafeAreaProviderProps {
  insets?: Partial<SafeAreaInsets>;
  children: React.ReactNode;
}

/**
 * Shared SafeAreaProvider compatible with both web preview containers
 * and React Native / Expo safe-area inset patterns.
 */
export const SafeAreaProvider: React.FC<SafeAreaProviderProps> = ({
  insets,
  children,
}) => {
  const value = useMemo<SafeAreaInsets>(
    () => ({
      top: Math.max(0, insets?.top ?? DEFAULT_SAFE_AREA_INSETS.top),
      bottom: Math.max(0, insets?.bottom ?? DEFAULT_SAFE_AREA_INSETS.bottom),
      left: Math.max(0, insets?.left ?? DEFAULT_SAFE_AREA_INSETS.left),
      right: Math.max(0, insets?.right ?? DEFAULT_SAFE_AREA_INSETS.right),
    }),
    [insets?.top, insets?.bottom, insets?.left, insets?.right]
  );

  return (
    <SafeAreaContext.Provider value={value}>
      {children}
    </SafeAreaContext.Provider>
  );
};

/**
 * Hook returning current safe-area insets (mirrors react-native-safe-area-context).
 */
export function useSafeAreaInsets(): SafeAreaInsets {
  return useContext(SafeAreaContext);
}

/**
 * Resolves a dimension (number in px or CSS string) combined with an optional safe-area inset.
 */
export function resolveSafeDimension(
  baseSize: number | string,
  safeInset: number,
  cssEnvFallback?: "top" | "bottom" | "left" | "right"
): string {
  const safeOffset = Math.max(0, safeInset);
  if (typeof baseSize === "number") {
    const clampedBase = Math.max(0, baseSize);
    if (safeOffset > 0) {
      return `${clampedBase + safeOffset}px`;
    }
    if (cssEnvFallback) {
      return `calc(${clampedBase}px + env(safe-area-inset-${cssEnvFallback}, 0px))`;
    }
    return `${clampedBase}px`;
  }

  if (safeOffset > 0) {
    return `calc(${baseSize} + ${safeOffset}px)`;
  }
  if (cssEnvFallback) {
    return `calc(${baseSize} + env(safe-area-inset-${cssEnvFallback}, 0px))`;
  }
  return baseSize;
}
