import dartIcon from "@/public/assets/stack-icons/icons/color/dart.svg";
import flutterIcon from "@/public/assets/stack-icons/icons/color/flutter.svg";
import huggingfaceIcon from "@/public/assets/stack-icons/icons/color/huggingface.svg";
import sqliteIcon from "@/public/assets/stack-icons/icons/color/sqlite.svg";
import type { CoverSheetSection } from "@/app/components/CoverSheet";
import { LiquidText } from "@/app/components/LiquidText";
import { MediaFrame } from "@/app/components/MediaFrame";
import { DEFAULT_WORK_CONTACT_LINKS, WORK_LINKS } from "../workLinks";
import { StoryLoadingCircle } from "./StoryLoadingCircle";
import { StoryStackIcons, type StoryStackItem } from "./StoryStackIcons";
import {
  STORY_CONTAINER_CLASS,
  StoryBulletList,
  StoryCallout,
  StoryClosingFooter,
  StoryDivider,
  StoryHeader,
  StoryHeadingBlock,
  StoryInlineQuote,
  StoryParagraph,
  StoryQuote,
  StorySubheading,
  StoryTwoColumnChapter,
} from "./StoryLayout";

// Drop the real Edu Babu architecture diagram path/URL here when ready.
// When undefined/empty, "Chapter 5: Under the Hood" automatically adapts to
// the standard two-column chapter layout with zero dead space.
const ARCHITECTURE_DIAGRAM_SRC: string | undefined = undefined;
const EDU_BABU_GITHUB_URL = WORK_LINKS["edu-babu"]?.find(
  (link) => link.label === "GitHub"
)?.href;

const STACK_ICON_SIZE = 32;
const STACK_ICON_VIEWBOX = "0 0 24 24";

const EDU_BABU_STACK: readonly StoryStackItem[] = [
  { name: "Flutter", kind: "image", icon: flutterIcon },
  { name: "Dart", kind: "image", icon: dartIcon },
  { name: "llama.cpp (C++ FFI)", kind: "cpp" },
  { name: "Drift (SQLite)", kind: "image", icon: sqliteIcon },
  { name: "Groq", kind: "groq" },
  { name: "mDNS", kind: "mdns" },
  { name: "Hugging Face", kind: "image", icon: huggingfaceIcon },
];

function HowItsBuiltSection() {
  const hasDiagram = Boolean(ARCHITECTURE_DIAGRAM_SRC?.trim());

  const stackSection = (
    <>
      <StorySubheading>Stack</StorySubheading>
      <StoryStackIcons
        items={EDU_BABU_STACK}
        iconSize={STACK_ICON_SIZE}
        viewBox={STACK_ICON_VIEWBOX}
        ariaLabel="Edu Babu technology stack"
      />
    </>
  );

  const sqliteSection = (
    <>
      <StorySubheading>Why SQLite (Drift)?</StorySubheading>
      <StoryParagraph>
        {
          "It runs on Android with ***no internet*** and gives reliable reads and writes."
        }
      </StoryParagraph>
    </>
  );

  const pipelineSection = (
    <>
      <StorySubheading>
        One prompt pipeline for all three modes:
      </StorySubheading>
      <StoryBulletList
        items={[
          "Analyse: detect the intent (26 types)",
          "Strategy: pick the right approach",
          "Assemble: combine role, safety, math, code and reasoning modules",
          "Compress: fit the model's context limit",
          "Validate: check before sending",
        ]}
      />
    </>
  );

  if (!hasDiagram) {
    return (
      <StoryTwoColumnChapter
        eyebrow="Chapter 5"
        heading="Under the Hood"
        left={pipelineSection}
        right={
          <>
            {stackSection}
            {sqliteSection}
          </>
        }
      />
    );
  }

  const pipelineContent = (
    <>
      {stackSection}
      {sqliteSection}
      {pipelineSection}
    </>
  );

  return (
    <div className={`${STORY_CONTAINER_CLASS} py-6 sm:py-8 md:py-9 lg:py-10`}>
      <StoryDivider />
      <div className="grid grid-cols-1 items-center gap-8 pt-6 sm:gap-10 sm:pt-7 md:pt-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 xl:gap-16">
        <div className="flex max-w-[68ch] flex-col gap-5 sm:gap-6 lg:order-1">
          <StoryHeadingBlock eyebrow="Chapter 5" heading="Under the Hood" />
          {pipelineContent}
        </div>

        <div className="lg:order-2">
          {/* Images inside CoverSheet stories render borderless (no surrounding outline/line). */}
          <MediaFrame
            src={ARCHITECTURE_DIAGRAM_SRC}
            alt="Edu Babu architecture diagram"
            fit="natural"
            sizes="(min-width: 1024px) 44vw, 90vw"
            seam
            className="story-media-frameless"
          />
        </div>
      </div>
    </div>
  );
}

// Story convention: for non-chronological two-column chapters, keep the
// denser/more detailed column on `left` and the lighter column on `right`.
export const EDU_BABU_SECTIONS: readonly CoverSheetSection[] = [
  {
    id: "header",
    kind: "custom",
    body: (
      <StoryHeader
        title="Edu Babu"
        subtitle="Your study companion. Even when the signal drops."
        stats="1,862 tests passing · Zero tracking · 3 compute modes"
        links={WORK_LINKS["edu-babu"]}
      />
    ),
  },
  {
    id: "word-on-the-board",
    kind: "prose",
    navLabel: "01 · Word on the Board",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 1"
        heading="The Word on the Board"
        left={
          <>
            <StoryParagraph>
              {
                "One afternoon,\nI sat in a Compiler Design theory class. No labs, no laptops, just pen, paper, ***phones***, and people."
              }
            </StoryParagraph>
            <div className="flex flex-col gap-1.5">
              <StoryParagraph>
                {
                  "Mid-lecture, our professor stopped, turned to the board, and wrote a single word:"
                }
              </StoryParagraph>
              <StoryCallout variant="board">
                {'***"sesquipedalian"***'}
              </StoryCallout>
            </div>
            <StoryParagraph>{"The room went dead silent."}</StoryParagraph>
            <StoryParagraph>
              {'Then he said, **"Go ahead. Look it up."**'}
            </StoryParagraph>
            <p
              className="story-fg m-0 font-normal leading-[1.68]"
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
                textWrap: "pretty",
              }}
            >
              <LiquidText
                as="span"
                variant="body"
                reveal="line"
                once
                tone="neutral"
                engine="css"
                scrollRange={{ start: 0.96, end: 0.72 }}
                text="Phones appeared everywhere. Google, ChatGPT, dictionary apps, everyone racing to be first. And then, nothing. No signal. No Wi-Fi. Just a room full of loading circles."
                className="story-fg font-normal leading-[1.68]"
                style={{ fontFamily: "var(--font-body)", fontSize: "inherit" }}
              />
              <StoryLoadingCircle />
              <br />
              <LiquidText
                as="span"
                variant="body"
                reveal="line"
                once
                tone="neutral"
                engine="css"
                scrollRange={{ start: 0.96, end: 0.72 }}
                text="I looked up from my screen."
                className="story-fg font-normal leading-[1.68]"
                style={{ fontFamily: "var(--font-body)", fontSize: "inherit" }}
              />
            </p>
            <StoryParagraph>{"**He was smiling.**"}</StoryParagraph>
            <div className="flex flex-col gap-1.5">
              <StoryParagraph>
                {
                  "A few minutes later, he gave up on us and wrote the meaning below the word:"
                }
              </StoryParagraph>
              <StoryCallout variant="board">
                {"***- a long-winded word with many syllables.***"}
              </StoryCallout>
            </div>
          </>
        }
        right={
          <>
            <StoryParagraph>{"Then his eyes landed on me."}</StoryParagraph>
            <div className="flex flex-col gap-1">
              <StoryCallout variant="spoken">{'"Hey, you."'}</StoryCallout>
              <StoryParagraph className="tracking-[0.03em] [&_em]:tracking-[0.035em]">
                {
                  "***Now explain that. What do long-winded and syllables mean?***"
                }
              </StoryParagraph>
            </div>
            <StoryParagraph>
              {
                "The whole room turned toward me. I had nothing. No signal. No answer."
              }
            </StoryParagraph>
            <StoryParagraph>
              {
                "The smartest ***AI*** in the world was sitting in every pocket in that room, and it was useless. **What if the** *AI* **lived** *inside the phone* **itself?** Offline, instant, ready the moment the signal drops."
              }
            </StoryParagraph>
            <StoryParagraph>
              {
                "Later, I searched the ***Play Store*** for an offline ***AI*** made for studying. I found chat apps, but nothing that helped you learn."
              }
            </StoryParagraph>
            <StoryParagraph>{"***So I built***"}</StoryParagraph>
            <StoryInlineQuote align="center" href={EDU_BABU_GITHUB_URL}>
              {"Edu Babu."}
            </StoryInlineQuote>
          </>
        }
      />
    ),
  },
  {
    id: "the-gap",
    kind: "prose",
    navLabel: "02 · The Gap",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 2"
        heading="The Gap"
        left={
          <>
            <StoryCallout variant="board">
              {"***Online AI is already great.***"}
            </StoryCallout>
            <StoryParagraph>
              {
                "The gap is the moments when you have ***no internet***. Recharging a SIM on time isn't always possible, hotspots aren't there ***24/7***, and travel kills the signal. In my college, the network doesn't even reach the classrooms. To look up one word, I had to walk out of class."
              }
            </StoryParagraph>
            <StoryParagraph>
              {
                "And even with internet, why send a quick definition to a server? A phone can answer that. The cloud should handle the hard, logical work."
              }
            </StoryParagraph>
          </>
        }
        right={
          <>
            <StoryParagraph>
              {
                "The offline apps I tried had ***powerful models***, but the experience felt jittery, buggy and unfinished, like someone's first to-do app. Offline models earn ***no revenue***, so polish rarely gets priority. It's like fitting an ***aircraft engine*** on an ***electric bicycle***."
              }
            </StoryParagraph>
            <StoryParagraph>
              {
                "No ***6 GB*** phone will run a ***frontier*** model, and I'm not pretending it will. What I can fix is the experience: a modern UI, less friction, and real features. Like switching between Mac and Windows, your ***muscle memory*** should still work."
              }
            </StoryParagraph>
          </>
        }
      />
    ),
  },
  {
    id: "three-ways-to-think",
    kind: "prose",
    navLabel: "03 · Three Ways to Think",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 3"
        heading="One App, Three Ways to Think"
        left={
          <>
            <StorySubheading>
              Built for studying, not small talk:
            </StorySubheading>
            <StoryBulletList
              items={[
                "Academic, study-focused answers instead of generic chat",
                "LaTeX math and Mermaid diagrams inside the chat (beta: handles most, not all)",
                "Export any chat to PDF or text, in light or dark theme",
                "Chats, notes and history stored in an encrypted local database, available with zero internet",
                "Language depends on the model. English is smooth. Hindi works on an 8B (~4 GB) model, but slower.",
              ]}
            />
          </>
        }
        right={
          <>
            <StorySubheading>Switch anytime, mid-conversation:</StorySubheading>
            <StoryBulletList
              items={[
                "On-device: a local model through llama.cpp, fully offline",
                "Paired PC: send heavier models to your laptop over your local network",
                "Cloud: free providers like Groq for instant, complex questions",
              ]}
            />
          </>
        }
      />
    ),
  },
  {
    id: "offline-never-feels-offline",
    kind: "prose",
    navLabel: "04 · Frictionless Offline",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 4"
        heading="Offline That Never Feels Offline"
        lead={
          "Most offline apps make you load and unload models by hand.\nEdu Babu removes that friction:"
        }
        left={
          <StoryBulletList
            items={[
              "Auto-***offload*** and auto-***reload***: the model unloads when you leave and returns when you come back",
              "***Idle*** timeout: an unused model unloads after a time you choose",
              "Community models: browse and download from Hugging Face inside the app",
            ]}
          />
        }
        right={
          <StoryBulletList
            items={[
              "Custom models: import your own GGUF files",
              "Offline benchmark: test models on your device and see which one runs best",
              "Privacy controls: one-click erase of app data, saved AI keys, or cache",
            ]}
          />
        }
      />
    ),
  },
  {
    id: "under-the-hood",
    kind: "custom",
    navLabel: "05 · Under the Hood",
    body: <HowItsBuiltSection />,
  },
  {
    id: "what-was-hard",
    kind: "prose",
    navLabel: "06 · What Was Hard",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 6"
        heading="What Was Hard"
        left={
          <>
            <StorySubheading>
              What isn&apos;t done yet (honestly):
            </StorySubheading>
            <StoryBulletList
              items={[
                "Some community and custom models fail to load when their architecture isn't supported by the bundled llama.cpp",
                "Mermaid sometimes ***fails*** to render",
                "Heavier models may not run even on capable-looking devices, because the hardware ceiling decides",
                "First token is ***slow*** in on-device mode, and I'm working on it",
                "Smart History entries don't open their chat yet. Learning Studio flips and integrations are pending. Minor diagnostics bugs remain.",
                "No voice input, and no image attach or Vision/OCR",
                "Android, 64-bit ARM only. About 4 GB free RAM recommended.",
              ]}
            />
          </>
        }
        right={
          <>
            <StorySubheading>What was hard:</StorySubheading>
            <StoryBulletList
              items={[
                "Running a GGUF model through C++ FFI without ***freezing*** the UI",
                "Managing model ***memory*** across foreground, background and idle states",
                "Rendering LaTeX and Mermaid fully offline (the hardest of all)",
                "Auto-discovering the paired PC on the network using mDNS",
                "Going 64-bit only by design: native C++ libraries are built for arm64-v8a, and a 32-bit or split APK would install but couldn't run models, so I ship one ***universal 64-bit APK***",
              ]}
            />
          </>
        }
      />
    ),
  },
  {
    id: "what-i-learned",
    kind: "prose",
    navLabel: "07 · What I Learned",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 7"
        heading="What I Learned"
        left={
          <StoryBulletList
            items={[
              "Vibe-coded vs AI-assisted: a solo developer can't maintain a large app by ***prompting blindly***. AI helps most when I understand the architecture and steer it.",
              "Good UI is a ***discipline***: I started without ***HTML, CSS, JS*** or ***React*** basics, so I had to learn why things work. ***Filled colors feel cleaner than outlines for touch feedback.***",
              "***Touch is not a mouse***: VS Code and Photoshop use tiny icons because a mouse is precise. On Android, hands vary, so buttons need to be bigger (roughly 26 to 36 px).",
            ]}
          />
        }
        right={
          <StoryBulletList
            items={[
              "Friction is a product problem: fixing it took engineering plus thinking through the real workflow.",
              "***A 6 GB phone doesn't have 6 GB for a model***: after the OS and other apps, maybe ***2.5 GB*** is left. Model suggestions must match real usable RAM.",
              "Offline-first changes everything: rendering and exporting Mermaid with no server forced me to optimise.",
              "Privacy is architecture, not a feature, and 1,862 tests made it safe to keep changing things.",
            ]}
          />
        }
      />
    ),
  },
  {
    id: "whats-next",
    kind: "prose",
    navLabel: "08 · What's Next",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 8"
        heading="What's Next"
        left={
          <>
            <StorySubheading>Now (polishing what exists)</StorySubheading>
            <StoryParagraph>
              {
                "Faster first token and smoother streaming, better Mermaid rendering, wider community model support with frictionless updates when a model family ships a new version (not blind auto-update)."
              }
            </StoryParagraph>
          </>
        }
        right={
          <>
            <StorySubheading>Next</StorySubheading>
            <StoryParagraph>{"Voice input and Vision/OCR."}</StoryParagraph>
            <StorySubheading>
              Exploring (hard and offline-heavy)
            </StorySubheading>
            <StoryParagraph>
              {"Real-time voice conversation with a 1:1 voice model."}
            </StoryParagraph>
          </>
        }
      />
    ),
  },
  {
    id: "closing-principle",
    kind: "prose",
    body: (
      <StoryQuote
        quoteLines={[
          "Good *software* doesn't ask people to learn something *new* every time.",
          "It fits the *habits* they already have.",
        ]}
      />
    ),
  },
  {
    id: "closing-cta",
    kind: "custom",
    body: (
      <StoryClosingFooter
        projectTitle="Edu Babu"
        projectLinks={WORK_LINKS["edu-babu"] ?? []}
        summary={
          "It started with one ***problem***: no internet in the classroom.\nIt became a working ***offline*** AI that tries to feel as ***polished*** as any top AI app."
        }
        ctaHeading="Let's build something ***together***."
        contactLinks={DEFAULT_WORK_CONTACT_LINKS}
        closingNote={
          "Hiring, collaborating, or have feedback on Edu Babu?\nI'd love to hear from ***you***."
        }
      />
    ),
  },
];
