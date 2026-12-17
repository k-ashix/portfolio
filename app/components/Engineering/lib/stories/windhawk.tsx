import type { CSSProperties } from "react";
import type { CoverSheetSection } from "@/app/components/CoverSheet";
import {
  DEFAULT_WORK_CONTACT_LINKS,
  WINDHAWK_CASE_LINKS,
  WORK_LINKS,
} from "../workLinks";
import {
  StoryBulletList,
  StoryChapter,
  StoryClosingFooter,
  StoryHeader,
  StoryMediaSplitChapter,
  StoryMutedLead,
  StoryParagraph,
  StorySubheading,
  StoryTwoColumnChapter,
} from "./StoryLayout";

const WINDHAWK_RAW_BASE =
  "https://raw.githubusercontent.com/k-ashix/ashix-windhawk-mods/main";

export const WINDHAWK_SECTIONS: readonly CoverSheetSection[] = [
  {
    id: "header",
    kind: "custom",
    body: (
      <StoryHeader
        title="WindHawk Mods"
        subtitle="Windows already does everything. It just makes you do it the long way."
        stats="4 Merged Upstream · 350+ Users (as of Dec 2026) · 2 Pre-Release · 1 In Dev"
        links={WORK_LINKS["windhawk"]}
      />
    ),
  },
  {
    id: "why-i-built",
    kind: "prose",
    body: (
      <StoryChapter heading="Why I Build Them">
        <StoryParagraph>
          {
            "*Windows* already does *everything*. It just makes you do it the *long way*."
          }
        </StoryParagraph>
        <StoryParagraph>
          {
            "Windhawk lets you extend Windows without hacks or architectural risk.\nSo it became my *workshop*."
          }
        </StoryParagraph>
      </StoryChapter>
    ),
  },
  {
    id: "how-i-think",
    kind: "prose",
    body: (
      <StoryChapter heading="How I Think">
        <StorySubheading>Every tool here started the same way:</StorySubheading>
        <StoryBulletList
          items={[
            "Notice: a small *friction* I kept repeating.",
            "Find the *root cause*: not just the annoying *symptom*.",
            "Remove it: with the *smallest* possible interaction.",
            "Add guardrails: so it is *safe* on a real *machine*.",
          ]}
        />
      </StoryChapter>
    ),
  },
  {
    id: "case-auto-clean",
    kind: "prose",
    body: (
      <StoryMediaSplitChapter
        heading="AutoClean"
        status="Merged Upstream · 150+ Users · Trending"
        imageSrc={`${WINDHAWK_RAW_BASE}/Auto_Clean/Auto_Clean.png`}
        imageAlt="AutoClean background cleaner preview"
        links={WINDHAWK_CASE_LINKS["auto-clean"]}
        contextLabel="WindHawk / AutoClean"
      >
        <StoryMutedLead>Maintenance that should not need me.</StoryMutedLead>
        <StoryParagraph>
          {
            "What I noticed: Every day I cleaned *Temp* and the *Recycle Bin* by *hand*."
          }
        </StoryParagraph>
        <p
          className="story-fg m-0 font-normal leading-[1.7]"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "clamp(0.95rem, 0.88rem + 0.25vw, 1.22rem)",
          }}
        >
          Root cause: A repeated chore with a predictable{" "}
          <em className="liquid-text-italic">pattern</em> is a{" "}
          <em className="liquid-text-italic">job</em> for a{" "}
          <em className="liquid-text-italic">system</em>
          <span className="story-tan">,</span> not a Person.
        </p>
        <StorySubheading>
          The fix — a silent *cleaner* in background:
        </StorySubheading>
        <StoryBulletList
          items={[
            "Triggers: login, a timer, a size or file-count limit, a low-disk emergency, or a quick gesture (3x Left-Click for *Temp*, Middle-Click for *Recycle Bin*)",
            "*Event-driven*, so zero *idle* CPU",
            "Background I/O priority",
            "Defers during fullscreen apps and battery mode",
          ]}
        />
        <StoryParagraph>
          {
            "*Guardrails*: Strict %TEMP% allowlist, junction/symlink blocking, file-age grace period, dry-run mode, and protection for *AI-agent* scratch folders."
          }
        </StoryParagraph>
      </StoryMediaSplitChapter>
    ),
  },
  {
    id: "case-enhanced-alt-f4",
    kind: "prose",
    body: (
      <StoryMediaSplitChapter
        heading="Enhanced Alt+F4"
        status="Pre-Release"
        imageAlt="Enhanced Alt+F4 preview"
        links={WINDHAWK_CASE_LINKS["enhanced-alt-f4"]}
        contextLabel="WindHawk / Enhanced Alt+F4"
        align="right"
      >
        <StoryMutedLead>
          Shutting down shouldn&apos;t need a ritual.
        </StoryMutedLead>
        <StoryParagraph>
          {
            'What I noticed: In a *rush*, shutting down meant closing apps *one by one*, answering save prompts, then facing *"shut down anyway?"* because something was *blocking* it.'
          }
        </StoryParagraph>
        <StoryParagraph>
          {
            "Root cause: The real *problem* isn't the Shut Down button. It's that closing many apps is a slow, manual *sequence* that happens before it."
          }
        </StoryParagraph>
        <StorySubheading>The fix — *Hold Alt+F4*:</StorySubheading>
        <StoryBulletList
          items={[
            "The open apps close, then the native Shut Down dialog opens",
            "It *never* shuts down on its *own*",
          ]}
        />
        <StorySubheading>Guardrails:</StorySubheading>
        <StoryBulletList
          items={[
            "Normal *Alt+F4* is *never* swallowed",
            "System-critical apps are *never* touched",
            "Detects *Windows* Update and installers and holds off",
            "Optional unsaved-work *protection*",
          ]}
        />
      </StoryMediaSplitChapter>
    ),
  },
  {
    id: "case-printscreen",
    kind: "prose",
    body: (
      <StoryMediaSplitChapter
        heading="PrintScreen Quick Actions"
        status="Pre-Release"
        imageAlt="PrintScreen Quick Actions preview"
        links={WINDHAWK_CASE_LINKS["printscreen-quick-actions"]}
        contextLabel="WindHawk / PrintScreen Quick Actions"
        align="left"
      >
        <StoryMutedLead>One key instead of three shortcuts.</StoryMutedLead>
        <StoryParagraph>
          {
            "What I noticed: Windows already has shortcuts for text extraction and screen recording. But why memorise Win+Shift+T, Win+Shift+R and Win+Shift+S for one family of tasks?"
          }
        </StoryParagraph>
        <StoryParagraph>
          {"Root cause: The cost isn't the action. It's remembering the key."}
        </StoryParagraph>
        <StorySubheading>
          The fix — everything lives on PrintScreen:
        </StorySubheading>
        <StoryBulletList
          items={[
            "Press once: screenshot",
            "Press twice: Text Extractor",
            "Hold: Screen Recorder",
          ]}
        />
        <StoryParagraph>
          {
            "It only opens the Snipping Tool overlay and never auto-captures.\nWin+PrintScreen and Alt+PrintScreen stay untouched."
          }
        </StoryParagraph>
      </StoryMediaSplitChapter>
    ),
  },
  {
    id: "case-control-volume-knob",
    kind: "prose",
    body: (
      <StoryMediaSplitChapter
        heading="Control Your Volume Knob"
        status="In Development"
        imageAlt="Control Your Volume Knob preview"
        links={WINDHAWK_CASE_LINKS["control-volume-knob"]}
        contextLabel="WindHawk / Control Your Volume Knob"
        align="right"
      >
        <StoryParagraph>
          {"Story write-up coming soon — currently in active development."}
        </StoryParagraph>
      </StoryMediaSplitChapter>
    ),
  },
  {
    id: "case-taskbar-quick-pin",
    kind: "prose",
    body: (
      <StoryMediaSplitChapter
        heading="Taskbar Quick Pin"
        status="Merged Upstream · 50+ Users"
        imageSrc={`${WINDHAWK_RAW_BASE}/Taskbar_Quick_Pin/Taskbar-quick-pin.png`}
        imageAlt="Taskbar Quick Pin dock preview"
        links={WINDHAWK_CASE_LINKS["taskbar-quick-pin"]}
        contextLabel="WindHawk / Taskbar Quick Pin"
        align="left"
      >
        <StoryParagraph>{"Story write-up coming soon."}</StoryParagraph>
      </StoryMediaSplitChapter>
    ),
  },
  {
    id: "case-not-net",
    kind: "prose",
    body:
      (
        /*
         * `!Net.png` has a larger baked-in PNG corner radius and custom framing:
         * keep `fit="natural"` + `MediaFrame`'s `1.06` `--media-sharp-scale`
         * (do not lower the scale or switch to a fixed aspect crop).
         */
        <StoryMediaSplitChapter
          heading="!Net (Not-Net)"
          status="Merged Upstream · 80+ Users"
          imageSrc={`${WINDHAWK_RAW_BASE}/Not_Net/%21Net.png`}
          imageAlt="!Net floating pill and per-app firewall control preview"
          links={WINDHAWK_CASE_LINKS["not-net"]}
          contextLabel="WindHawk / !Net"
          align="right"
        >
          <StoryMutedLead>
            20 minutes blocked. 20 seconds allowed.
          </StoryMutedLead>
          <StoryParagraph>
            {
              "That was my rule for learning to code. It almost worked. A firewall that understands focus."
            }
          </StoryParagraph>
          <StoryParagraph>
            {
              'What I noticed: I was learning JavaScript in VS Code. Ask a beginner question like "print 1 to 10" and AI autocomplete wrote the answer before I had thought. I was in the learning phase, not the assisting phase.'
            }
          </StoryParagraph>
          <StorySubheading>What I tried:</StorySubheading>
          <StoryBulletList
            items={[
              "Attempt 1: go offline. It stopped the AI, but it also killed my live server's console output.",
              "Attempt 2: the 20-20 rule. Block only VS Code for 20 minutes, then allow it for 20 seconds. But I could see console logs only in that short gap. I had to wait and guess.",
            ]}
          />
          <StoryParagraph>
            {
              "Root cause: I didn't need \"VS Code without internet\". I needed no AI while I'm thinking and internet while I'm checking output. That depends on focus, not on a timer."
            }
          </StoryParagraph>
          <StoryParagraph>
            {
              "The fix: Block an app's internet only while it is in the foreground. When I switch away, it reconnects, the live server works, and the console shows output. When I return, the block returns."
            }
          </StoryParagraph>
          <StorySubheading>Built with:</StorySubheading>
          <StoryBulletList
            items={[
              "Floating pill, per-app control, and Blocked + Allowed cycle timers",
              "Three directions: Fully offline, Can't reach internet, Can't be reached",
              "Session-only blocks (Windows Filtering Platform dynamic sessions), so nothing stays stuck after exit, crash, or restart",
              "Core Windows and security processes permanently protected",
            ]}
          />
          <StoryParagraph>
            {'"It also became my tool for testing Edu Babu without internet."'}
          </StoryParagraph>
        </StoryMediaSplitChapter>
      ),
  },
  {
    id: "case-vision",
    kind: "prose",
    body: (
      <StoryMediaSplitChapter
        heading="Vision"
        status="Merged Upstream · 70+ Users"
        imageSrc={`${WINDHAWK_RAW_BASE}/Vision/Vision.png`}
        imageAlt="Vision per-window dim overlay and title-bar controls preview"
        links={WINDHAWK_CASE_LINKS["vision"]}
        contextLabel="WindHawk / Vision"
        /*
         * `Vision.png` has extra dark padding on the left and text near the
         * right edge: `--media-sharp-x: 1.5%` shifts the image right within
         * the 1.06 sharp-corner bleed so all text stays visible and corners
         * remain 0px. Do not remove without visually verifying `Vision.png`.
         */
        mediaStyle={{ "--media-sharp-x": "1.5%" } as CSSProperties}
      >
        <StoryMutedLead>Dim one window, not the whole screen.</StoryMutedLead>
        <StoryParagraph>
          {
            "What I noticed: While coding, my monitor brightness was already at its lowest, but one app was still too harsh."
          }
        </StoryParagraph>
        <StoryParagraph>
          {
            "Root cause: Brightness is a global setting. The problem was local to one window."
          }
        </StoryParagraph>
        <StoryParagraph>
          {
            "The fix: Control any window from its title bar: opacity, always-on-top pin, and a soft dim overlay. The dim never goes fully black, and it's session-based."
          }
        </StoryParagraph>
        <StoryParagraph>
          {
            "Thoughtful details: A capture guard keeps screenshots and recordings clean, with no flicker or bleed-through. Your monitor's hardware brightness stays the source of truth, and Vision never touches DDC/CI, WMI, or gamma ramps."
          }
        </StoryParagraph>
      </StoryMediaSplitChapter>
    ),
  },
  {
    id: "what-i-learned",
    kind: "prose",
    body: (
      <StoryChapter heading="What I Learned">
        <StoryBulletList
          items={[
            "Working like a real team (open source)",
            "How CI/CD pipelines automatically test a submission before any human reviews it",
            "How to raise a clear pull request, and how to handle review feedback",
            "How to ask maintainers good questions",
            "How real software gets built in a team: the codebase has owners and rules, and my change has to fit them",
          ]}
        />
      </StoryChapter>
    ),
  },
  {
    id: "engineering-and-product",
    kind: "prose",
    body: (
      <StoryTwoColumnChapter
        heading="Engineering & Product Thinking"
        left={
          <>
            <StorySubheading>Engineering judgement</StorySubheading>
            <StoryBulletList
              items={[
                "Guard the system. A tool that touches processes, files, or the firewall must protect critical ones and expect failure. Blocks sometimes fail, so every mod fails safe.",
                "Do work only on intent or demand. Avoid polling and unnecessary re-renders. AutoClean waits for real file activity, so idle CPU stays at zero.",
                "Never fight what already exists. First understand why it's there, then improve it, extend it, or replace it. Sometimes the right move is to rebuild the feature entirely.",
              ]}
            />
          </>
        }
        right={
          <>
            <StorySubheading>Product thinking</StorySubheading>
            <StoryBulletList
              items={[
                "Automate the repetitive, keep the meaningful. Let machines handle repetitive work, whether that machine is Windows or an AI.",
                "The language isn't the barrier anymore. Understanding the real need and turning it into a product is the skill.",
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
          "A friction leads to an *open-source* contribution\nwith a lot of learnings."
        }
        ctaHeading="Let's build something *together*."
        contactLinks={DEFAULT_WORK_CONTACT_LINKS}
        closingNote={
          "Using one of these mods, collaborating, or have feedback?\nI'd ❤️ love to hear from *you*."
        }
      />
    ),
  },
];
