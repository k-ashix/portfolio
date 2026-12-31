"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { DraftingRail } from "@/app/components/DraftingFrame";
import { Tooltip } from "@/app/components/Tooltip";
import { PACKAGE_MANAGERS, type PackageManagerId } from "./componentData";

const COPIED_RESET_MS = 1800;

function PackageManagerIcon({ id }: { id: PackageManagerId }) {
  switch (id) {
    case "pnpm":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M0 0v7.5h7.5V0zm8.25 0v7.5h7.498V0zm8.25 0v7.5H24V0zM8.25 8.25v7.5h7.498v-7.5zm8.25 0v7.5H24v-7.5zM0 16.5V24h7.5v-7.5zm8.25 0V24h7.498v-7.5zm8.25 0V24H24v-7.5z" />
        </svg>
      );
    case "yarn":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 0C5.375 0 0 5.375 0 12s5.375 12 12 12 12-5.375 12-12S18.625 0 12 0zm.768 4.105c.183 0 .363.053.525.157.125.083.287.185.755 1.154.31-.088.468-.042.551-.019.204.056.36.19.454.375.605 1.176.578 2.411-.046 3.595-.038.075-.08.151-.125.228.082.067.157.14.222.218.219.261.345.573.368.926.156-.029.317-.046.484-.046.342 0 .683.076.993.226.47.227.798.613.949 1.116.059.198.088.404.088.612 0 .068-.004.136-.011.203.225.276.347.624.347.988 0 .257-.061.505-.178.732-.222.43-.624.737-1.102.838a2.28 2.28 0 0 1-.472.05c-.382 0-.756-.093-1.087-.267a4.69 4.69 0 0 1-1.366-.979c-.214-.216-.403-.444-.568-.68a2.968 2.968 0 0 1-.71.404 4.14 4.14 0 0 1-1.466.265c-.069 0-.138-.002-.207-.006-.378.474-.828.91-1.352 1.298-.118.087-.24.17-.364.25.002.075.003.151.003.227 0 1.077-.322 2.09-.93 2.931-.123.17-.256.332-.4.484-.023.025-.048.049-.073.073-.253.237-.585.367-.933.367-.311 0-.609-.105-.849-.3a1.349 1.349 0 0 1-.455-.703c-.051-.186-.058-.38-.022-.568-.22.027-.443.04-.668.04-.854 0-1.67-.199-2.426-.593-.374-.195-.617-.569-.649-1.001-.032-.432.15-.846.489-1.107.09-.07.186-.135.286-.195-.181-.426-.274-.894-.274-1.383 0-.897.319-1.727.901-2.382a3.38 3.38 0 0 1-.165-.377c-.219-.626-.244-1.294-.074-1.933.17-.64.525-1.213 1.028-1.656a3.413 3.413 0 0 1 1.491-.746c.309-.616.762-1.158 1.321-1.576.271-.203.562-.376.867-.515a1.55 1.55 0 0 1 .486-.786c.295-.267.68-.414 1.084-.414.234 0 .465.05.676.147.065-.181.16-.35.286-.498.27-.319.662-.503 1.08-.503z" />
        </svg>
      );
    case "npm":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z" />
        </svg>
      );
    case "bun":
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 22.596c6.628 0 12-4.338 12-9.688 0-3.318-2.057-6.248-5.219-7.986-1.286-.715-2.297-1.357-3.139-1.89C14.058 2.025 13.08 1.404 12 1.404c-1.097 0-2.334.785-3.966 1.821a49.92 49.92 0 0 1-2.816 1.697C2.057 6.66 0 9.59 0 12.908c0 5.35 5.372 9.687 12 9.687v.001ZM10.599 4.715c.334-.759.503-1.58.498-2.409 0-.145.202-.187.23-.028.659 2.758-.536 4.756-.95 5.367-.084.124-.263.04-.216-.102.275-.84.42-1.812.438-2.828Zm2.827 2.867c.316-.672.523-1.466.548-2.43.005-.158.23-.197.269-.044.573 2.278-.245 4.006-.705 4.65-.097.136-.306.038-.236-.112.043-.094.086-.191.124-.289v-1.775Zm-6.645-.487c-.082.138-.282.067-.256-.092.226-1.367.878-2.661 1.86-3.719.106-.114.287.018.215.156-.563 1.076-1.158 2.416-1.819 3.655Zm-1.087 7.118a1.918 1.918 0 0 1-1.918-1.918c0-1.06.859-1.918 1.918-1.918s1.918.858 1.918 1.918a1.918 1.918 0 0 1-1.918 1.918Zm12.612 0a1.918 1.918 0 0 1-1.918-1.918c0-1.06.859-1.918 1.918-1.918s1.918.858 1.918 1.918a1.918 1.918 0 0 1-1.918 1.918Zm-3.19 2.387c-.812 1.101-1.923 1.662-3.116 1.662-1.194 0-2.304-.561-3.116-1.662-.202-.274.181-.598.419-.354.737.756 1.661 1.147 2.697 1.147 1.035 0 1.96-.391 2.697-1.147.238-.244.621.08.419.354Z" />
        </svg>
      );
  }
}

export interface ComponentInstallBarProps {
  /** Active component slug rendered bold after the muted registry prefix. */
  selectedSlug?: string;
}

/**
 * Package-manager switcher (`pnpm`, `yarn`, `npm`, `bun`) and copyable shadcn
 * CLI install command bar aligned to the full-bleed drafting hairlines.
 */
export function ComponentInstallBar({
  selectedSlug,
}: ComponentInstallBarProps = {}) {
  const [activeId, setActiveId] = useState<PackageManagerId>("pnpm");
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  const activeOption =
    PACKAGE_MANAGERS.find((item) => item.id === activeId) ??
    PACKAGE_MANAGERS[0];
  const fullCommand = `${activeOption.commandPrefix}${selectedSlug ?? ""}`;

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(fullCommand);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = fullCommand;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopied(true);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      resetTimerRef.current = null;
    }, COPIED_RESET_MS);
  }, [fullCommand]);

  return (
    <div aria-label="Install command">
      <div className="component-rule-row">
        <DraftingRail>
          <div className="component-install-header">
            <div className="component-install-left">
              <span className="component-install-brand" aria-hidden="true">
                <PackageManagerIcon id={activeId} />
              </span>

              <div
                role="tablist"
                aria-label="Package manager"
                className="component-install-tablist"
              >
                {PACKAGE_MANAGERS.map((manager) => {
                  const isActive = manager.id === activeId;
                  return (
                    <button
                      key={manager.id}
                      id={`pm-tab-${manager.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="pm-command-panel"
                      onClick={() => setActiveId(manager.id)}
                      className="component-install-tab"
                    >
                      {manager.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Tooltip
              label={copied ? "Copied" : "Copy"}
              placement="top"
              align="end"
            >
              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? "Command copied" : "Copy install command"}
                className="component-copy-btn"
              >
                {copied ? (
                  <CheckIcon
                    className="h-3.5 w-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ) : (
                  <CopyIcon
                    className="h-3.5 w-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
              </button>
            </Tooltip>
          </div>
        </DraftingRail>
      </div>

      <div className="component-rule-row">
        <DraftingRail>
          <div
            id="pm-command-panel"
            role="tabpanel"
            aria-labelledby={`pm-tab-${activeOption.id}`}
            className="component-install-command-row"
          >
            <p className="component-install-command">
              <code>
                <span className="component-command-prefix">Not Ready Yet</span>
                {/* Future shadcn CLI command once registry is published:
                <span className="component-command-prefix">
                  {activeOption.commandPrefix}
                </span>
                {selectedSlug ? (
                  <strong className="component-command-slug">
                    {selectedSlug}
                  </strong>
                ) : null}
                */}
              </code>
            </p>
          </div>
        </DraftingRail>
      </div>
    </div>
  );
}
