import type React from "react";

export const AxolotlStyleSheet = {
  create<T extends Record<string, React.CSSProperties>>(styles: T): T {
    return styles;
  },
};

export const axolotlStyles = AxolotlStyleSheet.create({
  canvasContainer: {
    position: "relative",
    display: "inline-block",
    boxShadow: "none",
    filter: "none",
    pointerEvents: "none",
    userSelect: "none",
  },
  mountViewport: {
    width: "100%",
    height: "100%",
    display: "block",
  },
  mascotSlotLayer: {
    position: "absolute",
    zIndex: 2,
    pointerEvents: "none",
    boxShadow: "none",
    filter: "none",
  },
});

export default axolotlStyles;
