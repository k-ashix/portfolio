import Image from "next/image";
import drawpenIcon from "@/public/assets/stack-icons/icons/color/drawpen.png";
import excalidrawIcon from "@/public/assets/stack-icons/icons/color/excalidraw.svg";
import snipasteIcon from "@/public/assets/stack-icons/icons/color/snipaste.svg";
import type { CoverSheetSection } from "@/app/components/CoverSheet";
import {
  DEFAULT_WORK_CONTACT_LINKS,
  WINDHAWK_CASE_LINKS,
  WORK_LINKS,
} from "../workLinks";
import {
  StoryBulletList,
  StoryClosingFooter,
  StoryHeader,
  StoryParagraph,
  StorySubheading,
  StoryTwoColumnChapter,
} from "./StoryLayout";
import { StorySectionJump } from "./StorySectionJump";
import { WindhawkStoryFirstChapter } from "./windhawk.layout";

// --- LAYOUT APPROVAL GUARD ---
// Mobile (< md) and tablet (md, 768px-1023px) layouts in WINDHAWK_SECTIONS are
// approved and locked as-is.
//
// Desktop (lg: / xl: / 2xl:) adjustments may refine spacing, alignment, and
// visual organization without altering mobile or tablet rendering.
//
// Rule: Before making ANY change that could affect mobile or tablet layout,
// stop and ask the user clearly in plain English:
// "This will also change the layout on mobile and tablet — are you sure you
// want to proceed?"
// --- LAYOUT APPROVAL GUARD (END) ---

const WINDHAWK_RAW_BASE =
  "https://raw.githubusercontent.com/k-ashix/ashix-windhawk-mods/main";

// Desktop 6/6 vertical axis stays locked across every case (`right -> left`).
const CASE_ALIGN = {
  autoClean: "right",
  enhancedAltF4: "left",
  enhancedSnipping: "right",
  taskbarQuickPin: "left",
  notNet: "right",
  vision: "left",
} as const;

export const WINDHAWK_SECTIONS: readonly CoverSheetSection[] = [
  {
    id: "header",
    kind: "custom",
    body: (
      <StoryHeader
        title="WindHawk Mods"
        subtitle="Windows already does everything. It just makes you do it the long way."
        stats="4 Merged Upstream · 500+ Combined Users (as of Dec 2026) · 1 Pre-Release · 1 Ready to Release"
        links={WORK_LINKS["windhawk"]}
      />
    ),
  },
  {
    id: "why-i-built",
    kind: "prose",
    navLabel: "Philosophy",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Overview"
        heading="Why I Build Them & How I Think"
        left={
          <>
            <StorySubheading>Why I build them</StorySubheading>
            <StoryParagraph>
              {
                "Windhawk lets you extend Windows without modifying system files.\nSo it became my ***workshop***."
              }
            </StoryParagraph>
          </>
        }
        right={
          <>
            <StorySubheading>Every tool started the same way</StorySubheading>
            <ol className="m-0 flex list-none flex-col p-0">
              {[
                {
                  step: "01",
                  label: "Notice:",
                  text: "a small friction I kept repeating.",
                },
                {
                  step: "02",
                  label: "Find the root cause:",
                  text: "not just the annoying symptom.",
                },
                {
                  step: "03",
                  label: "Remove it:",
                  text: "with the smallest possible interaction.",
                },
                {
                  step: "04",
                  label: "Add guardrails:",
                  text: "so it is safe on a real machine.",
                },
              ].map((item, index, list) => (
                <li
                  key={item.step}
                  className={`story-fg flex items-baseline gap-3.5 py-2.5 leading-[1.6] ${
                    index < list.length - 1
                      ? "border-b border-[light-dark(#dcdbd6,#242422)]"
                      : ""
                  }`.trim()}
                  style={{
                    fontFamily: "var(--font-body)",
                    fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="story-accent shrink-0 tabular-nums select-none"
                    style={{
                      fontFamily: "var(--font-tech)",
                      fontSize: "clamp(0.75rem, 0.7rem + 0.14vw, 0.88rem)",
                    }}
                  >
                    {item.step}
                  </span>
                  <span className="min-w-0">
                    <strong className="font-semibold">{item.label}</strong>{" "}
                    {item.text}
                  </span>
                </li>
              ))}
            </ol>
          </>
        }
      />
    ),
  },
  {
    id: "case-auto-clean",
    kind: "prose",
    navLabel: "AutoClean",
    body: (
      <WindhawkStoryFirstChapter
        eyebrow="Case 01"
        heading="AutoClean"
        status="Merged Upstream · 300+ Users · Trending"
        lead="Maintenance that should not need your attention."
        leadVariant="bold"
        align={CASE_ALIGN.autoClean}
        imageSrc={`${WINDHAWK_RAW_BASE}/Auto_Clean/Auto_Clean.png`}
        imageAlt="AutoClean background cleaner preview"
        links={WINDHAWK_CASE_LINKS["auto-clean"]}
        details={{
          left: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-2">
                <StorySubheading>What I noticed</StorySubheading>
                <StoryParagraph>
                  {
                    "Every day I cleaned **Temp** and the **Recycle Bin** by hand."
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-3">
                <StorySubheading>Root cause</StorySubheading>
                <StoryParagraph>
                  {
                    "A repeated chore with a predictable pattern is a job for a **system**, not a person."
                  }
                </StoryParagraph>
              </div>
            </>
          ),
          right: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 lg:col-start-1 lg:col-span-6 lg:row-start-4">
                <StorySubheading>
                  The fix — silent background cleaner
                </StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-1 lg:gap-2.5">
                  <StoryBulletList
                    items={[
                      "Triggers: login, timer, limit & low-disk",
                      "Gestures: **3× Left** Temp · **Middle** Bin",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "***Event-driven*** — zero ***idle*** CPU",
                      "Defers in fullscreen & battery mode",
                    ]}
                  />
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 md:pt-2 lg:col-start-1 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Problem I Faced</StorySubheading>
                <StoryParagraph>
                  {
                    "Adding safe guardrails and deciding which files should never be touched — like active temp files, junctions, symlinks, and AI-agent scratch folders — mattered more than deleting aggressively."
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 md:pt-2 lg:col-start-7 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Guardrails</StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:gap-6 xl:gap-10">
                  <StoryBulletList
                    items={[
                      "Strict **%TEMP%** allowlist & age grace",
                      "Junction & symlink blocking",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "Safe **dry-run** mode before delete",
                      "Protects ***AI-agent*** scratch folders",
                    ]}
                  />
                </div>
              </div>
            </>
          ),
        }}
      />
    ),
  },
  {
    id: "case-enhanced-alt-f4",
    kind: "prose",
    navLabel: "Enhanced Alt+F4",
    body: (
      <WindhawkStoryFirstChapter
        eyebrow="Case 02"
        heading="Enhanced Alt+F4"
        status="Pre-Release"
        lead="Shutting down shouldn't need a ritual."
        leadVariant="bold"
        align={CASE_ALIGN.enhancedAltF4}
        imageAlt="Enhanced Alt+F4 preview"
        links={WINDHAWK_CASE_LINKS["enhanced-alt-f4"]}
        details={{
          left: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-7 lg:col-span-6 lg:row-start-2">
                <StorySubheading>What I noticed</StorySubheading>
                <StoryParagraph>
                  {
                    'In a rush, shutting down meant closing apps **one by one**, answering save prompts, then facing **"shut down anyway?"** because something was blocking it.'
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-7 lg:col-span-6 lg:row-start-3">
                <StorySubheading>Root cause</StorySubheading>
                <StoryParagraph>
                  {
                    "The real problem isn't the **Shut Down** button. It's closing many apps manually before it."
                  }
                </StoryParagraph>
              </div>
            </>
          ),
          right: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 lg:col-start-7 lg:col-span-6 lg:row-start-4">
                <StorySubheading>The fix — ***Hold Alt+F4***</StorySubheading>
                <StoryBulletList
                  items={[
                    "Single ***Alt+F4*** taps stay completely native",
                    "Closes user apps, opens Shut Down dialog box — ***never*** auto-shuts",
                  ]}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Triggers</StorySubheading>
                <StoryBulletList
                  items={[
                    "**Hold Alt+F4** (1500 ms, ON) — release to cancel",
                    "**Multi-Tap Alt+F4** (3 taps, optional)",
                  ]}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-7 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Guardrails</StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:gap-6 xl:gap-10">
                  <StoryBulletList
                    items={[
                      "Respects Windows Update & msiexec installers",
                      "Remote Desktop / VM & capture guards",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "Optional Unsaved Work & Safe Force-Kill",
                      "Core OS, explorer.exe & Antivirus untouched",
                    ]}
                  />
                </div>
              </div>
            </>
          ),
        }}
      />
    ),
  },
  {
    id: "case-printscreen",
    kind: "prose",
    navLabel: "Enhanced Snipping",
    body: (
      <WindhawkStoryFirstChapter
        eyebrow="Case 03"
        heading="Enhanced Snipping"
        status="Ready to Release"
        lead="One key instead of three shortcuts and four extra apps."
        leadVariant="bold"
        align={CASE_ALIGN.enhancedSnipping}
        imageAlt="Enhanced Snipping preview"
        links={WINDHAWK_CASE_LINKS["printscreen-quick-actions"]}
        details={{
          left: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-2">
                <StorySubheading>What I noticed</StorySubheading>
                <StoryParagraph>
                  {
                    "Windows separates screenshots, OCR, and recording across **Win+Shift+S**, **Win+Shift+T**, and **Win+Shift+R** — and still pushes you to external apps to sketch, blur secrets, pin a reference, or pick a color."
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-3">
                <StorySubheading>Root cause</StorySubheading>
                <StoryParagraph>
                  {
                    "The cost isn't the action. It's **memorizing the key** and **breaking flow** to switch apps."
                  }
                </StoryParagraph>
              </div>
            </>
          ),
          right: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 lg:col-start-1 lg:col-span-6 lg:row-start-4">
                <StorySubheading>Key capabilities</StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-1 lg:gap-2.5">
                  <StoryBulletList
                    items={[
                      "***Excalidraw-style*** sketchy shapes & elements",
                      "Arrows, lines, laser, highlighter, text, pen & eraser",
                      "Scroll to control stroke width & opacity",
                      "Annotate with step callouts (1, 2, 3...)",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "Blur sensitive content using **B**",
                      "Record screen with live laser & auto cleanup",
                      "**Ctrl+C** copy · **Ctrl+Shift+C** beautified copy",
                      "Extract text via dark/light WinRT OCR",
                    ]}
                  />
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Problem I Faced</StorySubheading>
                <StoryParagraph>
                  {
                    "Drawing and resizing shapes on top of live screenshots caused heavy lag, making smooth real-time annotation much harder than expected."
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-7 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Launch gestures</StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:gap-6 xl:gap-10">
                  <StoryBulletList
                    items={[
                      "**PrtSc x 1** — Capture & Sketch",
                      "**PrtSc x 2** — Extract Text",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "**Hold PrtSc** — Record Screen",
                      "**C + PrtSc** — Pick Color",
                    ]}
                  />
                </div>
              </div>
            </>
          ),
        }}
        note={
          <div className="flex flex-col gap-2 text-center">
            <StoryParagraph>
              {"All native Windows shortcuts are untouched."}
            </StoryParagraph>
            <p
              className="story-fg m-0 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 font-bold italic leading-[1.5]"
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
              }}
            >
              <span>&ldquo;Inspired by</span>
              <span className="inline-flex items-center gap-1 align-middle">
                <Image
                  src={excalidrawIcon}
                  alt=""
                  width={16}
                  height={16}
                  aria-hidden="true"
                  className="inline-block h-4 w-4 shrink-0 object-contain"
                />
                <span>Excalidraw,</span>
              </span>
              <span className="inline-flex items-center gap-1 align-middle">
                <Image
                  src={drawpenIcon}
                  alt=""
                  width={16}
                  height={16}
                  aria-hidden="true"
                  className="inline-block h-4 w-4 shrink-0 rounded-[3px] object-contain"
                />
                <span>DrawPen,</span>
              </span>
              <span>and</span>
              <span className="inline-flex items-center gap-1 align-middle">
                <Image
                  src={snipasteIcon}
                  alt=""
                  width={16}
                  height={16}
                  aria-hidden="true"
                  className="inline-block h-4 w-4 shrink-0 object-contain"
                />
                <span>Snipaste.&rdquo;</span>
              </span>
            </p>
          </div>
        }
      />
    ),
  },
  {
    id: "case-taskbar-quick-pin",
    kind: "prose",
    navLabel: "Taskbar Quick Pin",
    body: (
      <WindhawkStoryFirstChapter
        eyebrow="Case 04"
        heading="Taskbar Quick Pin"
        status="Merged Upstream · 50+ Users"
        lead="Keep pinned apps and workspaces one click away."
        leadVariant="bold"
        align={CASE_ALIGN.taskbarQuickPin}
        imageSrc={`${WINDHAWK_RAW_BASE}/Taskbar_Quick_Pin/Edge-Pill.png`}
        imageAlt="Edge Pill workspace dock preview"
        secondaryImageSrc={`${WINDHAWK_RAW_BASE}/Taskbar_Quick_Pin/Taskbar-quick-pin.png`}
        secondaryImageAlt="Left Taskbar Quick Pin dock preview"
        links={WINDHAWK_CASE_LINKS["taskbar-quick-pin"]}
        details={{
          left: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-7 lg:col-span-6 lg:row-start-2">
                <StorySubheading>What I noticed</StorySubheading>
                <StoryParagraph>
                  {
                    "Switching between project folders, multi-tab Explorer windows, and daily apps meant hunting through the taskbar or reopening layouts **by hand**."
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-7 lg:col-span-6 lg:row-start-3">
                <StorySubheading>Root cause</StorySubheading>
                <StoryParagraph>
                  {
                    "The centered Windows 11 taskbar leaves the **left side idle** — no lightweight place for quick pins or saved workspace layouts."
                  }
                </StoryParagraph>
              </div>
            </>
          ),
          right: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 lg:col-start-7 lg:col-span-6 lg:row-start-4">
                <StorySubheading>Quick gestures</StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-1 lg:gap-2.5">
                  <StoryBulletList
                    items={[
                      "**Drag / Ctrl+Drag** — Pin active tab or group window",
                      "**Drop onto folder** — Append Explorer tabs to group",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "**Ctrl+Alt+P** or **3× P/U/L** (opt-in) — Pin / Unpin / Lock",
                      "**Drag off / 2×Click** — Unpin · Drag to reorder",
                    ]}
                  />
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 md:pt-2 lg:col-start-1 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Problem I Faced</StorySubheading>
                <StoryParagraph>
                  {
                    "Detecting selected file paths and folders reliably with Ctrl+drag inside Explorer was tricky because Explorer exposes different drag states across tabs and shell surfaces — and reopening them back into the same workspace instead of separate windows was even harder."
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 md:pt-2 lg:col-start-7 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Key capabilities</StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:gap-6 xl:gap-10">
                  <StoryBulletList
                    items={[
                      "Native yellow single folders · 30-color groups never merge",
                      "Frosted drop-up list with reorder & × remove",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "**Edge Pill Arc** — hover preview, right-click to customize",
                      "Widgets-aware edge & opt-in browser URL restore",
                    ]}
                  />
                </div>
              </div>
            </>
          ),
        }}
        note={
          <div className="text-center">
            <StoryParagraph>
              {"Windows 11 (centered taskbar) only."}
            </StoryParagraph>
          </div>
        }
      />
    ),
  },
  {
    id: "case-not-net",
    kind: "prose",
    navLabel: "!Net (Not-Net)",
    body:
      (
        /*
         * `!Net.png` has a larger baked-in PNG corner radius and a pale top strip:
         * keep `fit="natural"` + `position="trim-top"` preset in `MediaFrame`
         * so corners remain 0px and the top border looks crisp.
         */
        <WindhawkStoryFirstChapter
          eyebrow="Case 05"
          heading="!Net (Not-Net)"
          status="Merged Upstream · 75+ Users"
          lead="20 minutes blocked. 20 seconds allowed."
          leadVariant="bold"
          imageSrc={`${WINDHAWK_RAW_BASE}/Not_Net/%21Net.png`}
          imageAlt="!Net floating pill and per-app firewall control preview"
          align={CASE_ALIGN.notNet}
          mediaPosition="trim-top"
          links={WINDHAWK_CASE_LINKS["not-net"]}
          details={{
            left: (
              <>
                <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-2">
                  <StorySubheading>What I noticed</StorySubheading>
                  <StoryParagraph>
                    {
                      "Learning JS in VS Code, **AI autocomplete** solved beginner tasks before I thought through them. I was in the **learning phase**, not the assisting phase."
                    }
                  </StoryParagraph>
                </div>
                <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-3">
                  <StorySubheading>What I tried</StorySubheading>
                  <StoryBulletList
                    items={[
                      "**Go offline** — killed live server console logs",
                      "**20–20 rule** — forced guessing in 20s gaps",
                    ]}
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 md:pt-1 lg:col-start-1 lg:col-span-6 lg:row-start-4 lg:pt-0">
                  <StorySubheading>Shortcuts</StorySubheading>
                  <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-1 lg:gap-2.5">
                    <StoryBulletList
                      items={[
                        "**Ctrl+Alt+Shift+1** — Blocked | Allowed",
                        "**Ctrl+Alt+Shift+M** — Open Dashboard",
                      ]}
                    />
                    <StoryBulletList
                      items={[
                        "**Ctrl+Alt+Shift+R** — Restore all",
                        "**Color-aware pill** — Live monitor status",
                      ]}
                    />
                  </div>
                </div>
              </>
            ),
            right: (
              <>
                <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-1 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                  <StorySubheading>Root cause &amp; the fix</StorySubheading>
                  <StoryParagraph>
                    {
                      "No AI while thinking, internet while checking output — depends on **focus**, not a timer. Block only while focused. Switch away to reconnect; switch back and it blocks again."
                    }
                  </StoryParagraph>
                  <StorySubheading>Problem I Faced</StorySubheading>
                  <StoryParagraph>
                    {
                      "Blocking apps dynamically without interfering with system rules or Wi-Fi/networking services — and staying reliably focus-aware every time you switch windows — took careful rule scoping."
                    }
                  </StoryParagraph>
                </div>
                <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 md:pt-2 lg:col-start-7 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                  <StorySubheading>Key capabilities</StorySubheading>
                  <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:gap-6 xl:gap-10">
                    <StoryBulletList
                      items={[
                        "**WFP dynamic** session-only & auto-removed rules",
                        "3 directions: **Offline**, Outbound, Inbound",
                      ]}
                    />
                    <StoryBulletList
                      items={[
                        "**Cycle Mode** focus-aware Blocked → Allowed timer",
                        "Core OS, Antivirus, Session 0 & VPN guards",
                      ]}
                    />
                  </div>
                </div>
              </>
            ),
          }}
          note={
            <div className="text-center">
              <StoryParagraph>
                {
                  '***"It also became my tool for testing Edu Babu without internet."***'
                }
              </StoryParagraph>
            </div>
          }
        />
      ),
  },
  {
    id: "case-vision",
    kind: "prose",
    navLabel: "Vision",
    body: (
      <WindhawkStoryFirstChapter
        eyebrow="Case 06"
        heading="Vision"
        status="Merged Upstream · 75+ Users"
        lead="Dim one window, not the whole screen."
        leadVariant="bold"
        imageSrc={`${WINDHAWK_RAW_BASE}/Vision/Vision.png`}
        imageAlt="Vision per-window dim overlay and title-bar controls preview"
        align={CASE_ALIGN.vision}
        mediaPosition="center"
        links={WINDHAWK_CASE_LINKS["vision"]}
        details={{
          left: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-7 lg:col-span-6 lg:row-start-2">
                <StorySubheading>What I noticed</StorySubheading>
                <StoryParagraph>
                  {
                    "My monitor brightness was at its lowest, yet **one bright app** still felt harsh during coding."
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 lg:col-start-7 lg:col-span-6 lg:row-start-3">
                <StorySubheading>Root cause</StorySubheading>
                <StoryParagraph>
                  {
                    "Brightness is **global**. The problem was **local** to one window."
                  }
                </StoryParagraph>
              </div>
            </>
          ),
          right: (
            <>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 lg:col-start-7 lg:col-span-6 lg:row-start-4">
                <StorySubheading>Title-bar gestures</StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-1 lg:gap-2.5">
                  <StoryBulletList
                    items={[
                      "**Ctrl + Scroll** — Adjust dim (never 100% black)",
                      "**Ctrl + Double-Click** — Toggle saved dim",
                      "**Alt + Ctrl + Shift + Scroll** — Warm tint",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "**Alt + Shift + Scroll** — Opacity (25–100%)",
                      "**Alt + Shift + Double-Click** — Toggle saved opacity",
                      "**Alt + Shift + Middle-Click** — Pin on top",
                    ]}
                  />
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 md:pt-2 lg:col-start-1 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Problem I Faced</StorySubheading>
                <StoryParagraph>
                  {
                    "The overlay flickered during rapid clicks because uncoordinated redraws conflicted under repeated input, so I nested the dim/filter layer to its parent window and refined rapid-click handling."
                  }
                </StoryParagraph>
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:gap-4 md:col-span-2 md:pt-2 lg:col-start-7 lg:col-span-6 lg:row-start-5 lg:border-t lg:border-[light-dark(#dcdbd6,#242422)] lg:pt-6">
                <StorySubheading>Thoughtful details</StorySubheading>
                <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 md:grid-cols-2 md:gap-8 lg:gap-6 xl:gap-10">
                  <StoryBulletList
                    items={[
                      "Respects hardware brightness (no DDC/CI, WMI, gamma)",
                      "Saved dim & opacity levels per app",
                    ]}
                  />
                  <StoryBulletList
                    items={[
                      "**Capture guard** — clean screenshots, no flicker",
                      "Acrylic toast HUD & zero idle polling",
                    ]}
                  />
                </div>
              </div>
            </>
          ),
        }}
      />
    ),
  },
  {
    id: "what-i-learned",
    kind: "prose",
    navLabel: "What I Learned",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Open Source"
        heading="What I Learned"
        left={
          <>
            <StorySubheading>CI/CD & Code Review</StorySubheading>
            <StoryBulletList
              items={[
                "**Automated gates** — CI/CD tests every submission before any human reviews it.",
                "**Clear pull requests** — scoped diffs, clear intent, and calm handling of review feedback.",
                "**Sharp questions** — how to ask maintainers for context without wasting time.",
              ]}
            />
          </>
        }
        right={
          <>
            <StorySubheading>Team & Ownership</StorySubheading>
            <StoryBulletList
              items={[
                "**Real team workflow** — contributing inside a shared open-source codebase.",
                "**Respecting rules** — every codebase has owners, and my change has to fit them.",
              ]}
            />
          </>
        }
      />
    ),
  },
  {
    id: "engineering-and-product",
    kind: "prose",
    navLabel: "Engineering & Product",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Perspective"
        heading="Engineering & Product Thinking"
        left={
          <>
            <StorySubheading>Engineering judgement</StorySubheading>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              <li
                className="story-fg flex gap-3 leading-[1.64]"
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
                }}
              >
                <span
                  aria-hidden="true"
                  className="story-accent select-none"
                  style={{ fontFamily: "var(--font-tech)" }}
                >
                  -
                </span>
                <span>
                  <strong className="font-semibold">Guard the system.</strong>{" "}
                  Protect critical OS paths and expect failure — every mod{" "}
                  <em className="liquid-text-italic">fails safe</em>.
                </span>
              </li>
              <li
                className="story-fg flex gap-3 leading-[1.64]"
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
                }}
              >
                <span
                  aria-hidden="true"
                  className="story-accent select-none"
                  style={{ fontFamily: "var(--font-tech)" }}
                >
                  -
                </span>
                <span>
                  <strong className="font-semibold">Work on demand.</strong>{" "}
                  Avoid polling and unnecessary re-renders —{" "}
                  <StorySectionJump sectionId="case-auto-clean">
                    AutoClean ↑
                  </StorySectionJump>{" "}
                  waits for real file activity, so idle CPU stays at zero.
                </span>
              </li>
              <li
                className="story-fg flex gap-3 leading-[1.64]"
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
                }}
              >
                <span
                  aria-hidden="true"
                  className="story-accent select-none"
                  style={{ fontFamily: "var(--font-tech)" }}
                >
                  -
                </span>
                <span>
                  <strong className="font-semibold">
                    Never fight what exists.
                  </strong>{" "}
                  Understand why it&apos;s there first, then improve, extend, or
                  replace it — like{" "}
                  <StorySectionJump sectionId="case-vision">
                    Vision ↑
                  </StorySectionJump>{" "}
                  dimming one window instead of hardware brightness.
                </span>
              </li>
            </ul>
          </>
        }
        right={
          <>
            <StorySubheading>Product thinking</StorySubheading>
            <StoryBulletList
              items={[
                "**Automate the repetitive.** Keep the meaningful — whether Windows or an AI handles the chore.",
                "**Need over syntax.** The language isn't the barrier anymore. Understanding the real need and turning it into a ***product*** is the skill.",
              ]}
            />
          </>
        }
      />
    ),
  },
  {
    id: "closing-cta",
    kind: "custom",
    body: (
      <StoryClosingFooter
        projectTitle="WindHawk Mods"
        projectLinks={WORK_LINKS["windhawk"] ?? []}
        summary={
          "A friction leads to an ***open-source*** contribution\nwith a lot of learnings."
        }
        ctaHeading="Let's build something ***together***."
        contactLinks={DEFAULT_WORK_CONTACT_LINKS}
        closingNote={
          "Using one of these mods, collaborating, or have feedback?\nI'd ❤️ love to hear from ***you***."
        }
      />
    ),
  },
];
