import { useCallback, useEffect, useRef, useState } from "react";
import { ClosingAnimationConfig, ClosingAnimationFrame } from "../types";
import { ClosingAnimationController } from "./closingAnimation";

export function useClosingAnimation(config?: ClosingAnimationConfig) {
  const controllerRef = useRef<ClosingAnimationController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new ClosingAnimationController(config);
  }

  const [frame, setFrame] = useState<ClosingAnimationFrame>(() =>
    controllerRef.current!.getState()
  );

  useEffect(() => {
    controllerRef.current?.setConfig(config ?? {});
  }, [config?.holdDelayMs, config?.durationMs]);

  useEffect(() => {
    return () => {
      controllerRef.current?.dispose();
    };
  }, []);

  const resetClosing = useCallback(() => {
    if (!controllerRef.current) return;
    setFrame(controllerRef.current.reset());
  }, []);

  const scheduleCloseAfterSelection = useCallback(
    (onComplete: () => void, overrideDelayMs?: number) => {
      controllerRef.current?.scheduleAfterSelection(
        (nextFrame) => setFrame(nextFrame),
        onComplete,
        overrideDelayMs
      );
    },
    []
  );

  const closeImmediately = useCallback((onComplete: () => void) => {
    controllerRef.current?.triggerImmediateClose(
      (nextFrame) => setFrame(nextFrame),
      onComplete
    );
  }, []);

  const cancelClosing = useCallback(() => {
    controllerRef.current?.cancel();
  }, []);

  return {
    closingFrame: frame,
    isClosingOrHolding: frame.phase === "holding" || frame.phase === "closing",
    resetClosing,
    scheduleCloseAfterSelection,
    closeImmediately,
    cancelClosing,
  };
}
