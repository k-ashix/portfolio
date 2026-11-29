"use client";

import { motion, useReducedMotion } from "motion/react";
import { usePostFooterReveal } from "./usePostFooterReveal";
import { PostFooterWordmark } from "./PostFooterWordmark";
import "./PostFooter.css";

// --- PUBLIC TYPES ---

export interface PostFooterProps {
  label?: string;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

const CORNER_POSITIONS = [
  "footer-blueprint-plus-tl",
  "footer-blueprint-plus-tr",
  "footer-blueprint-plus-bl",
  "footer-blueprint-plus-br",
] as const;

export function PostFooter({ label = "ASHIX", className }: PostFooterProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const {
    shellRef,
    stageRef,
    height,
    contentOpacity,
    isVisible,
    interactionHandlers,
  } = usePostFooterReveal(reducedMotion);

  return (
    <motion.aside
      ref={shellRef}
      aria-label="Post footer"
      data-visible={isVisible ? "true" : "false"}
      inert={!isVisible || undefined}
      style={{ height }}
      {...interactionHandlers}
      className={`post-footer-shell relative w-full overflow-hidden [overflow-anchor:none] ${className ?? ""}`}
    >
      <div
        ref={stageRef}
        className="footer-blueprint-shell relative isolate w-full overflow-hidden"
      >
        <motion.div style={{ opacity: contentOpacity }} className="w-full">
          {/* Outer Edge Decorator: Corner Crosshairs */}
          <div className="footer-blueprint-border" aria-hidden="true">
            <div className="footer-blueprint-border-inner">
              {CORNER_POSITIONS.map((posClass) => (
                <div
                  key={posClass}
                  className={`footer-blueprint-plus ${posClass}`}
                >
                  <svg
                    width="100%"
                    viewBox="0 0 12 12"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M5.995 0V12" stroke="currentColor" />
                    <path d="M12 5.995H0" stroke="currentColor" />
                  </svg>
                </div>
              ))}
            </div>
          </div>

          <PostFooterWordmark label={label} isActive={isVisible} />
        </motion.div>
      </div>
    </motion.aside>
  );
}
