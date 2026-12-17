"use client";

import {
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
} from "react";
import type {
  HoverFieldController,
  HoverFieldOptions,
} from "./hover-field/config";
import { mountHoverField } from "./hover-field/hover-field";

export type {
  BottomEdge,
  DotsOptions,
  GridEdge,
  HoverFieldOptions,
} from "./hover-field/config";

export interface HoverFieldProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "aria-hidden"> {
  /** Field settings. Omitted values use the theme-aware defaults. */
  options?: HoverFieldOptions;
}

const BASE_STYLE: CSSProperties = {
  position: "absolute",
  inset: 0,
  overflow: "hidden",
  pointerEvents: "none",
  contain: "layout paint",
};

/**
 * Decorative cursor-reactive hairline and dot field. Fills its nearest
 * positioned ancestor and ignores pointer input.
 */
export function HoverField({
  options,
  className,
  style,
  ...rest
}: HoverFieldProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<HoverFieldController | null>(null);
  const initialOptionsRef = useRef(options);
  const isFirstOptionsSyncRef = useRef(true);

  useEffect(() => {
    const element = elementRef.current;
    if (element === null) return;

    const controller = mountHoverField(element, initialOptionsRef.current);
    controllerRef.current = controller;

    return () => {
      controllerRef.current = null;
      controller.destroy();
    };
  }, []);

  useEffect(() => {
    if (isFirstOptionsSyncRef.current) {
      isFirstOptionsSyncRef.current = false;
      return;
    }
    controllerRef.current?.update(options);
  }, [options]);

  const mergedStyle = useMemo<CSSProperties>(
    () => (style ? { ...BASE_STYLE, ...style, pointerEvents: "none" } : BASE_STYLE),
    [style]
  );

  return (
    <div
      ref={elementRef}
      aria-hidden="true"
      className={className}
      style={mergedStyle}
      {...rest}
    />
  );
}
