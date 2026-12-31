import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { m } from "motion/react";
import type { ThemeMode } from "@/registry/ui-controls";
import { folderStyles } from "../styles/Folder.styles";

export const MAX_FOLDER_NAME_LENGTH = 15;

const NAME_MOTION_TRANSITION = {
  duration: 0.2,
  ease: [0.4, 0, 0.2, 1] as [number, number, number, number],
};

export interface FolderRenameCommitResult {
  /** The resolved folder name after validation (preserves previous valid name if draft is empty/whitespace) */
  nextName: string;
  /** True when the draft input contained at least one non-whitespace character */
  isValid: boolean;
  /** True when nextName differs from currentValidName */
  didChange: boolean;
}

/**
 * Splits a string into user-perceived Unicode grapheme clusters so multi-byte emojis
 * (surrogate pairs, ZWJ sequences, variation selectors) are never split or corrupted.
 */
export function splitGraphemes(input: string): string[] {
  if (!input) return [];
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: "grapheme",
    });
    return Array.from(segmenter.segment(input), (s) => s.segment);
  }
  return Array.from(input);
}

/**
 * Clamps a string to at most `maxGraphemes` user-perceived characters without corrupting emojis.
 */
export function clampFolderNameGraphemes(
  input: string,
  maxGraphemes: number = MAX_FOLDER_NAME_LENGTH
): string {
  const graphemes = splitGraphemes(input);
  if (graphemes.length <= maxGraphemes) {
    return input;
  }
  return graphemes.slice(0, maxGraphemes).join("");
}

/**
 * Normalizes live draft input while the user is typing:
 * - Strips leading whitespace.
 * - Collapses 2 or more consecutive spaces into a single space (while allowing a single trailing space so the user can type multi-word names like "Project 1").
 * - Enforces the 15-grapheme maximum length without splitting or corrupting emojis.
 */
export function normalizeDraftFolderName(
  input: string,
  maxGraphemes: number = MAX_FOLDER_NAME_LENGTH
): string {
  if (!input) return "";
  const collapsed = input
    .replace(/[\r\n\t]+/g, " ")
    .replace(/^\s+/, "")
    .replace(/ {2,}/g, " ");
  return clampFolderNameGraphemes(collapsed, maxGraphemes);
}

/**
 * Normalizes a committed folder name string:
 * - Collapses two or more consecutive spaces/whitespace characters into a single space ("Project  1" -> "Project 1").
 * - Trims leading and trailing whitespace ("  Name  " -> "Name").
 * - Enforces the 15-character (grapheme) maximum length without corrupting emojis ("🥹Name", "😔😔🤣🥹Name").
 */
export function sanitizeFolderName(
  input: string,
  maxGraphemes: number = MAX_FOLDER_NAME_LENGTH
): string {
  if (!input) return "";
  const normalized = input.replace(/\s+/g, " ").trim();
  return clampFolderNameGraphemes(normalized, maxGraphemes).trim();
}

/**
 * Pure validation & commit resolver for folder renaming:
 * - Empty or whitespace-only input must NEVER create an invalid name; it preserves `currentValidName`.
 * - Non-empty input is normalized, trimmed, clamped to 15 graphemes, and committed.
 */
export function resolveFolderRenameCommit(
  draftInput: string,
  currentValidName: string
): FolderRenameCommitResult {
  const trimmedDraft = sanitizeFolderName(draftInput);
  const safeCurrent = sanitizeFolderName(currentValidName);

  if (trimmedDraft.length === 0) {
    return {
      nextName: safeCurrent,
      isValid: false,
      didChange: false,
    };
  }

  return {
    nextName: trimmedDraft,
    isValid: true,
    didChange: trimmedDraft !== safeCurrent,
  };
}

export interface UseFolderRenameOptions {
  controlledName?: string;
  defaultName?: string;
  onNameChange?: (nextName: string) => void;
  onRenameStart?: (currentName: string) => void;
}

export interface UseFolderRenameReturn {
  effectiveFolderName: string;
  isRenaming: boolean;
  draftName: string;
  renameOpenCount: number;
  setDraftName: (value: string) => void;
  startRenaming: () => number;
  commitRename: () => FolderRenameCommitResult;
  cancelRename: () => void;
}

/**
 * Reusable hook encapsulating folder rename state, validation, and outside-tap auto-save behavior.
 */
export function useFolderRename({
  controlledName,
  defaultName = "",
  onNameChange,
  onRenameStart,
}: UseFolderRenameOptions = {}): UseFolderRenameReturn {
  const [internalName, setInternalName] = useState<string>(() =>
    sanitizeFolderName(defaultName)
  );
  const [isRenaming, setIsRenaming] = useState<boolean>(false);
  const [draftName, setDraftNameState] = useState<string>(() =>
    sanitizeFolderName(defaultName)
  );
  const [renameOpenCount, setRenameOpenCount] = useState<number>(0);

  const effectiveFolderName =
    controlledName !== undefined
      ? sanitizeFolderName(controlledName)
      : internalName;

  const draftRef = useRef<string>(draftName);
  draftRef.current = draftName;

  const effectiveNameRef = useRef<string>(effectiveFolderName);
  effectiveNameRef.current = effectiveFolderName;

  const setDraftName = useCallback((value: string) => {
    const normalized = normalizeDraftFolderName(value);
    draftRef.current = normalized;
    setDraftNameState(normalized);
  }, []);

  const startRenaming = useCallback((): number => {
    const nextCount = renameOpenCount + 1;
    setRenameOpenCount(nextCount);
    const currentClean = effectiveNameRef.current;
    draftRef.current = currentClean;
    setDraftNameState(currentClean);
    setIsRenaming(true);
    onRenameStart?.(currentClean);
    return nextCount;
  }, [renameOpenCount, onRenameStart]);

  const commitRename = useCallback((): FolderRenameCommitResult => {
    const result = resolveFolderRenameCommit(
      draftRef.current,
      effectiveNameRef.current
    );
    if (result.isValid) {
      if (controlledName === undefined) {
        setInternalName(result.nextName);
      }
      onNameChange?.(result.nextName);
    }
    draftRef.current = result.nextName;
    setDraftNameState(result.nextName);
    setIsRenaming(false);
    return result;
  }, [controlledName, onNameChange]);

  const cancelRename = useCallback(() => {
    draftRef.current = effectiveNameRef.current;
    setDraftNameState(effectiveNameRef.current);
    setIsRenaming(false);
  }, []);

  return {
    effectiveFolderName,
    isRenaming,
    draftName,
    renameOpenCount,
    setDraftName,
    startRenaming,
    commitRename,
    cancelRename,
  };
}

export interface FolderRenameProps {
  /** Whether the rename input interface is currently open */
  isRenaming: boolean;
  /** Saved/committed folder name to display as clean text when not renaming */
  folderName?: string;
  /** Current draft text inside the rename input */
  draftName: string;
  /** Current theme mode ('light' | 'dark') */
  theme: ThemeMode;
  /** Height of the 25% naming zone so the text sits cleanly centered inside it */
  zoneHeight?: number;
  /** Scoped layoutId prefix for Framer Motion synchronization */
  layoutScopeId?: string;
  /** Placeholder shown when creating or editing a folder name */
  placeholder?: string;
  /** Updates the draft text as the user types */
  onDraftChange: (nextDraft: string) => void;
  /** Commits and validates the entered name (triggered on Enter or outside tap) */
  onCommit: () => void;
  /** Cancels editing and restores the previous valid name (triggered on Escape) */
  onCancel: () => void;
}

/**
 * Reusable Folder Rename Component (`FolderRename`).
 * - Uses Framer Motion `layoutId`, `animate`, and `transition` props with stable keys and `initial={false}`
 *   strictly clipped inside the lower 25% Naming zone so the folder name never flashes above the folder.
 * - Synchronously blurs the active `<input>` before committing so mobile browsers immediately dismiss
 *   native input overlays when the virtual keyboard closes.
 */
export const FolderRename: React.FC<FolderRenameProps> = ({
  isRenaming,
  folderName = "",
  draftName,
  theme,
  zoneHeight = 54,
  layoutScopeId = "folder",
  placeholder = "Folder name...",
  onDraftChange,
  onCommit,
  onCancel,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const committedGuardRef = useRef<boolean>(false);

  useEffect(() => {
    if (isRenaming) {
      committedGuardRef.current = false;
      window.requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.select();
      });
    }
  }, [isRenaming]);

  const cleanSavedName = sanitizeFolderName(folderName);
  const textColor =
    theme === "dark" ? "rgba(245, 245, 244, 0.94)" : "rgba(44, 42, 38, 0.92)";
  const fontSizePx = zoneHeight < 42 ? 12 : 14;

  const triggerCleanCommit = useCallback(() => {
    if (committedGuardRef.current) return;
    committedGuardRef.current = true;
    if (inputRef.current) {
      inputRef.current.blur();
    }
    onCommit();
  }, [onCommit]);

  const triggerCleanCancel = useCallback(() => {
    if (committedGuardRef.current) return;
    committedGuardRef.current = true;
    if (inputRef.current) {
      inputRef.current.blur();
    }
    onCancel();
  }, [onCancel]);

  // When not actively renaming, render ONLY the clean saved text inside the clipped bottom 25% slot
  if (!isRenaming) {
    if (!cleanSavedName) return null;

    return (
      <m.div
        key={`${layoutScopeId}-name-display`}
        layoutId={`${layoutScopeId}-folder-name-slot`}
        data-testid="folder-name-display"
        initial={false}
        animate={{ opacity: 1 }}
        transition={NAME_MOTION_TRANSITION}
        style={{
          ...folderStyles.renameOverlayContainer,
          bottom: 0,
          height: zoneHeight,
          zIndex: 5,
          overflow: "hidden",
          pointerEvents: "none",
          background: "transparent",
          border: "none",
          outline: "none",
          boxShadow: "none",
        }}
      >
        <m.span
          key={`${layoutScopeId}-name-text-${cleanSavedName}`}
          data-testid="folder-name-label"
          initial={false}
          animate={{ color: textColor, opacity: 1 }}
          transition={NAME_MOTION_TRANSITION}
          style={{
            display: "block",
            maxWidth: "100%",
            padding: "0 8px",
            color: textColor,
            fontSize: `${fontSizePx}px`,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            lineHeight: 1.2,
            textAlign: "center",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            background: "transparent",
            border: "none",
            outline: "none",
            boxShadow: "none",
            textShadow: "none",
            userSelect: "none",
          }}
        >
          {cleanSavedName}
        </m.span>
      </m.div>
    );
  }

  const handleOutsideInteraction = (
    e: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    triggerCleanCommit();
  };

  const outsideShield = (
    <div
      data-testid="folder-rename-outside-backdrop"
      aria-hidden="true"
      onPointerDown={handleOutsideInteraction}
      onClick={handleOutsideInteraction}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 35,
        background: "transparent",
        cursor: "default",
      }}
    />
  );

  return (
    <>
      {typeof document !== "undefined"
        ? createPortal(outsideShield, document.body)
        : outsideShield}

      <m.form
        key={`${layoutScopeId}-name-editor`}
        layoutId={`${layoutScopeId}-folder-name-slot`}
        data-testid="folder-rename-interface"
        initial={false}
        animate={{ opacity: 1 }}
        transition={NAME_MOTION_TRANSITION}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          triggerCleanCommit();
        }}
        style={{
          ...folderStyles.renameOverlayContainer,
          bottom: 0,
          height: zoneHeight,
          zIndex: 40,
          overflow: "hidden",
          background: "transparent",
          border: "none",
          outline: "none",
          boxShadow: "none",
        }}
      >
        <input
          ref={inputRef}
          type="text"
          data-testid="folder-rename-input"
          value={draftName}
          placeholder={placeholder}
          aria-label="Folder name"
          autoComplete="off"
          spellCheck={false}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => onDraftChange(e.target.value)}
          onBlur={() => {
            triggerCleanCommit();
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Escape") {
              e.preventDefault();
              triggerCleanCancel();
            } else if (e.key === "Enter") {
              e.preventDefault();
              triggerCleanCommit();
            }
          }}
          className={`w-full max-w-[220px] px-2 font-semibold text-center ${
            theme === "dark"
              ? "text-stone-100 placeholder:text-stone-400/60 caret-rose-300"
              : "text-[#2c2a26] placeholder:text-stone-500/60 caret-rose-500"
          }`}
          style={{
            fontSize: `${fontSizePx}px`,
            background: "transparent",
            border: "none",
            outline: "none",
            boxShadow: "none",
            WebkitAppearance: "none",
            MozAppearance: "none",
            appearance: "none",
          }}
        />
      </m.form>
    </>
  );
};

export default FolderRename;
