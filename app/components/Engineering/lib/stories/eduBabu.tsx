import { Fragment } from "react";
import type { CoverSheetSection } from "@/app/components/CoverSheet";
import { LiquidText } from "@/app/components/LiquidText";
import { MediaFrame } from "@/app/components/MediaFrame";
import { DEFAULT_WORK_CONTACT_LINKS, WORK_PROJECT_LINKS } from "../workLinks";
import { StoryClickReveal } from "./StoryClickReveal";
import {
  STORY_CONTAINER_CLASS,
  StoryBulletList,
  StoryChapter,
  StoryClosingFooter,
  StoryHeader,
  StoryParagraph,
  StorySubheading,
} from "./StoryLayout";

function LiquidWords({ text }: { text: string }) {
  const tokens = text.split(/(\*[^*]+\*)/g);
  const words: { word: string; italic: boolean }[] = [];

  for (const token of tokens) {
    if (!token) continue;
    const isItalic =
      token.length >= 3 && token.startsWith("*") && token.endsWith("*");
    const content = isItalic ? token.slice(1, -1) : token;
    for (const part of content.split(/\s+/).filter(Boolean)) {
      words.push({ word: part, italic: isItalic });
    }
  }

  return (
    <>
      {words.map((item, index) => (
        <Fragment key={`${item.word}-${index}`}>
          <span data-liquid-part="" className="inline-block">
            {item.italic ? (
              <em className="liquid-text-italic">{item.word}</em>
            ) : (
              item.word
            )}
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

// Drop the real Edu Babu architecture diagram path/URL here when ready.
// When undefined/empty, "How It's Built" automatically adapts to the standard
// single-column chapter layout with zero dead space (dev-only console.warn).
const ARCHITECTURE_DIAGRAM_SRC: string | undefined = undefined;

function HowItsBuiltSection() {
  const hasDiagram = Boolean(ARCHITECTURE_DIAGRAM_SRC?.trim());
  if (!hasDiagram && process.env.NODE_ENV === "development") {
    console.warn(
      '[CoverSheet:Edu Babu] Architecture diagram src is not set; rendering "How It\'s Built" in single-column StoryChapter layout.'
    );
  }

  const pipelineContent = (
    <>
      <StorySubheading>Why SQLite (Drift)?</StorySubheading>
      <StoryParagraph singleLine>
        Edu Babu runs on Android with no internet and gives reliable reads and
        writes.
      </StoryParagraph>

      <StorySubheading>
        One prompt pipeline for all three modes:
      </StorySubheading>
      <StoryBulletList
        items={[
          "Analyse: detect the intent (26 types)",
          "Strategy: pick the right approach for it",
          "Assemble: combine role, safety, math, code and reasoning modules",
          "Compress: fit the model's context limit",
          "Validate: check before sending",
        ]}
      />
    </>
  );

  if (!hasDiagram) {
    return (
      <StoryChapter heading="How It's Built">{pipelineContent}</StoryChapter>
    );
  }

  return (
    <div className={`${STORY_CONTAINER_CLASS} py-10 sm:py-12 md:py-16`}>
      <div
        className="grid grid-cols-1 items-center gap-8 border-t pt-8 sm:gap-10 sm:pt-10 md:gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 lg:pt-12 xl:gap-16"
        style={{
          borderColor:
            "light-dark(rgba(0, 0, 0, 0.14), rgba(246, 245, 240, 0.14))",
        }}
      >
        <div className="flex max-w-[68ch] flex-col gap-5 sm:gap-6 lg:order-1">
          <LiquidText
            as="h2"
            variant="headline"
            reveal="line"
            tone="neutral"
            engine="auto"
            scrollRange={{ start: 0.88, end: 0.45 }}
            text="How It's Built"
            className="story-accent m-0 font-bold tracking-[-0.02em] leading-[1.08]"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.35rem, 1.05rem + 1.05vw, 2.35rem)",
            }}
          />
          {pipelineContent}
        </div>

        <div className="lg:order-2">
          {/* Images inside CoverSheet stories render borderless (no surrounding outline/line). */}
          <MediaFrame
            src={ARCHITECTURE_DIAGRAM_SRC}
            alt="Edu Babu architecture diagram"
            aspectClassName="aspect-[4/3]"
            sizes="(min-width: 1024px) 44vw, 90vw"
            className="story-media-frameless"
          />
        </div>
      </div>
    </div>
  );
}

export const EDU_BABU_SECTIONS: readonly CoverSheetSection[] = [
  {
    id: "header",
    kind: "custom",
    body: (
      <StoryHeader
        title="Edu Babu"
        subtitle="Your Study Companion. Even without Internet"
        stats="1,862 Tests Passing · Zero Tracking · 3 Compute Modes"
        links={WORK_PROJECT_LINKS["edu-babu"]}
      />
    ),
  },
  {
    id: "why-i-built",
    kind: "prose",
    body: (
      <StoryChapter heading="Why I Build Edu Babu">
        <StoryParagraph>
          {
            "I went looking on the *Play Store* for an app that could run *AI* offline, built for studying.\nI found plenty of offline chat apps, but almost nothing made for academics."
          }
        </StoryParagraph>
        <StoryParagraph>
          {
            "*Online AI is already great.*\nThe gap is the moments when you have *no internet*.\nRecharging a SIM on time is not always possible, hotspots aren't there *24/7*, and travel kills the signal. In my college, the network doesn't even reach the classrooms.\nTo look up one word, I had to walk out of class."
          }
        </StoryParagraph>
        <StoryParagraph>
          {
            "And even with internet, why send a quick definition to a server?\nA phone can answer that. The cloud should handle the hard, logical work.\nSo I asked: what if the *AI* lived *on the phone* itself?"
          }
        </StoryParagraph>
      </StoryChapter>
    ),
  },
  {
    id: "the-real-gap",
    kind: "prose",
    body: (
      <StoryChapter heading="The Real Gap">
        <StoryParagraph>
          {
            "The offline apps I tried had access to *powerful models*, but the experience felt jittery, buggy and unfinished, like a first to-do app.\nOffline models earn *no revenue*, so polish rarely gets priority.\nIt's like fitting an *aircraft engine* on an *electric bicycle*."
          }
        </StoryParagraph>
        <StoryParagraph>
          {
            "No *6 GB* phone will run a *frontier* model, and I'm not pretending it will.\nWhat I can fix is the experience: a modern UI, less friction, and real features, so using it feels like any top *AI* app.\nJust like switching between Mac and Windows, your *muscle memory* should still work."
          }
        </StoryParagraph>
      </StoryChapter>
    ),
  },
  {
    id: "what-it-does",
    kind: "prose",
    body: (
      <StoryChapter heading="What It Does">
        <StorySubheading>
          One app, three ways to think. Switch anytime:
        </StorySubheading>
        <StoryBulletList
          items={[
            "On-Device: a local model via llama.cpp, fully offline",
            "Paired PC: *offload* heavier models to laptop / PC over LAN",
            "Cloud: free providers like Groq for instant and complex questions",
          ]}
        />

        <StorySubheading>Also:</StorySubheading>
        <StoryBulletList
          items={[
            "Study-focused, academic answers instead of generic chat",
            "Export chats to PDF or text, in light and dark themes",
            "LaTeX math and Mermaid diagrams in chat (beta: handles most, not all)",
            "Chats, notes and history in an encrypted local database, available anywhere without internet",
            "Language depends on the model. English is smooth. Hindi works on an 8B (~4 GB) model, but slower.",
          ]}
        />
      </StoryChapter>
    ),
  },
  {
    id: "built-frictionless",
    kind: "prose",
    body: (
      <StoryChapter heading="Built to be frictionless">
        <StoryBulletList
          items={[
            "Auto-*offload* / auto-*reload*: the model unloads when you leave the app, and the last-used model loads when you return or send a message",
            "*Idle* timeout: a time you set, after which an unused model unloads",
            "Community models: browse and download from Hugging Face inside the app",
            "Custom models: import your own GGUF files",
            "Offline benchmark: test models on your device and see which runs best",
            "Privacy controls: one-click erase of all app data, saved AI keys, or temporary cache",
          ]}
        />
      </StoryChapter>
    ),
  },
  {
    id: "architecture-diagram",
    kind: "custom",
    body: <HowItsBuiltSection />,
  },
  {
    id: "challenges",
    kind: "prose",
    body: (
      <div className={`${STORY_CONTAINER_CLASS} py-10 sm:py-12 md:py-16`}>
        <div
          className="flex flex-col gap-6 border-t pt-8 sm:gap-8 sm:pt-10 lg:pt-12"
          style={{
            borderColor:
              "light-dark(rgba(0, 0, 0, 0.14), rgba(246, 245, 240, 0.14))",
          }}
        >
          <LiquidText
            as="h2"
            variant="headline"
            reveal="line"
            tone="neutral"
            engine="auto"
            scrollRange={{ start: 0.88, end: 0.45 }}
            text="Challenges & Limitations"
            className="story-accent m-0 font-bold tracking-[-0.02em] leading-[1.08]"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.35rem, 1.05rem + 1.05vw, 2.35rem)",
            }}
          />

          <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-2 lg:gap-12 xl:gap-16">
            <div className="flex max-w-[68ch] flex-col gap-4 sm:gap-5">
              <StorySubheading>What was hard:</StorySubheading>
              <StoryBulletList
                items={[
                  "Running a GGUF model through C++ FFI without *freezing* the UI",
                  "Managing model *memory* across background, foreground and idle states",
                  "Rendering LaTeX and Mermaid fully on Android (the hardest of all)",
                  "Auto-discovery and auto-connect for the paired PC using mDNS",
                  "64-bit only, by design: native C++ libraries are built for arm64-v8a. A 32-bit or split APK would install but couldn't run models, so I ship one *universal 64-bit APK.*",
                ]}
              />
            </div>

            <div className="flex max-w-[68ch] flex-col gap-4 sm:gap-5">
              <StorySubheading>
                What isn&apos;t done yet (honest):
              </StorySubheading>
              <StoryBulletList
                items={[
                  "Some community and custom models fail to load because their architecture isn't supported by the bundled llama.cpp",
                  "Mermaid sometimes *fails* to render",
                  "Heavier models may not run even on capable-looking devices; the hardware ceiling decides",
                  "First token is *slow* in on-device mode. I'm working on it.",
                  "Smart History entries don't open their chat yet. Learning Studio flips and integrations are pending. Minor diagnostics bugs.",
                  "No voice input yet. No image attach or Vision/OCR, so images can't go to the cloud either.",
                  "Android, 64-bit ARM only. About 4 GB free RAM recommended.",
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "what-i-learned",
    kind: "prose",
    body: (
      <StoryChapter heading="What I Learned">
        <StoryBulletList
          items={[
            "Vibe-coded vs AI-assisted: a solo dev (fresher) can't maintain a large app by *prompting blindly*. AI helps most when I understand the architecture and steer it.",
            "Good UI is a *discipline*: I started without *HTML, CSS, JS* or *React* basics, so I had to learn why things work. *Fill colors for touch feedback feel cleaner than outlines and focus rings.*",
            "*Touch is not a mouse*: VS Code and Photoshop use tiny icons because a mouse is precise. On Android, hands vary, so icons and buttons must be bigger (roughly 26–36 px) to avoid mis-taps.",
            "Friction is a product problem: in the offline apps I tried, you load and unload models by hand. Fixing that took engineering plus thinking through the real workflow.",
            "*A 6 GB phone does not have 6 GB for a model*: after the OS and other apps, maybe *~2.5 GB* is left. So model suggestions must match real usable RAM.",
            "Offline-first changes everything: rendering and exporting Mermaid with no server forced me to optimise resources.",
            "Privacy is architecture, not a feature, and 1,862 tests made it safe to keep changing things.",
          ]}
        />
      </StoryChapter>
    ),
  },
  {
    id: "whats-now",
    kind: "prose",
    body: (
      <StoryChapter heading="What's Now">
        <StorySubheading>Now (polish what exists):</StorySubheading>
        <StoryBulletList
          items={[
            "Faster first token and smoother streaming",
            "Better Mermaid rendering",
            "Wider community-model support, with frictionless updates when a model family releases a new version or architecture (not blind auto-update)",
          ]}
        />
      </StoryChapter>
    ),
  },
  {
    id: "what-next",
    kind: "prose",
    body: (
      <StoryChapter heading="What Next">
        <StoryBulletList
          items={[
            "Voice input and Vision/OCR",
            "Exploring (hard, offline-heavy): real-time voice conversation with a 1:1 voice model.",
          ]}
        />
      </StoryChapter>
    ),
  },
  {
    id: "closing-principle",
    kind: "prose",
    body: (
      <div className={`${STORY_CONTAINER_CLASS} py-12 sm:py-16 md:py-20`}>
        <div
          className="border-t pt-12 sm:pt-16 md:pt-20"
          style={{
            borderColor:
              "light-dark(rgba(0, 0, 0, 0.14), rgba(246, 245, 240, 0.14))",
          }}
        >
          <StoryClickReveal className="mx-auto max-w-[46rem]">
            <div className="flex flex-col items-center gap-5 text-center sm:gap-6">
              <blockquote
                className="story-fg m-0 font-bold tracking-[-0.025em] leading-[1.14]"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(1.5rem, 1.15rem + 1.3vw, 2.75rem)",
                  textWrap: "balance",
                }}
              >
                <LiquidWords text="Good *software* doesn't ask people to learn something *new* always." />
                <br />
                <LiquidWords text="It fits the *habits* they already have." />
              </blockquote>
              <p
                className="story-accent m-0 whitespace-nowrap italic"
                style={{
                  fontFamily: "var(--font-editorial)",
                  fontSize: "clamp(0.68rem, 2.15vw, 1.5rem)",
                  lineHeight: 1.35,
                }}
              >
                <LiquidWords text="I'm choosing features by what a student actually needs, not by what's trendy." />
              </p>
            </div>
          </StoryClickReveal>
        </div>
      </div>
    ),
  },
  {
    id: "closing-cta",
    kind: "custom",
    body: (
      <StoryClosingFooter
        projectTitle="Edu Babu"
        projectLinks={WORK_PROJECT_LINKS["edu-babu"] ?? []}
        summary={
          "Started with one *problem*: no internet in the classroom.\nIt became a working *offline* AI that tries to feel as *polished*."
        }
        ctaHeading="Let's build something *together*."
        contactLinks={DEFAULT_WORK_CONTACT_LINKS}
        closingNote={
          "Hiring, collaborating, or have feedback on Edu Babu?\nI'd ❤️ love to hear from *you*."
        }
      />
    ),
  },
];
