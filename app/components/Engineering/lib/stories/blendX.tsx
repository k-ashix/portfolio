import cloudflareIcon from "@/public/assets/stack-icons/icons/color/cloudflare.svg";
import javascriptIcon from "@/public/assets/stack-icons/icons/color/javascript.svg";
import nodejsIcon from "@/public/assets/stack-icons/icons/color/nodejs.svg";
import postgresqlIcon from "@/public/assets/stack-icons/icons/color/postgresql.svg";
import reactIcon from "@/public/assets/stack-icons/icons/color/react.svg";
import type { CoverSheetSection } from "@/app/components/CoverSheet";
import { DEFAULT_WORK_CONTACT_LINKS, WORK_LINKS } from "../workLinks";
import { StoryStackIcons, type StoryStackItem } from "./StoryStackIcons";
import {
  StoryBulletList,
  StoryChapter,
  StoryClosingFooter,
  StoryHeader,
  StoryParagraph,
  StorySubheading,
  StoryTwoColumnChapter,
  StoryUnderlineLinks,
} from "./StoryLayout";

const STACK_ICON_SIZE = 32;
const STACK_ICON_VIEWBOX = "0 0 24 24";

const BLEND_X_STACK: readonly StoryStackItem[] = [
  { name: "JavaScript", kind: "image", icon: javascriptIcon },
  { name: "React", kind: "image", icon: reactIcon },
  { name: "PostgreSQL", kind: "image", icon: postgresqlIcon },
  { name: "Node.js", kind: "image", icon: nodejsIcon },
  { name: "Cloudflare", kind: "image", icon: cloudflareIcon },
];

export const BLEND_X_SECTIONS: readonly CoverSheetSection[] = [
  {
    id: "header",
    kind: "custom",
    body: (
      <StoryHeader
        title="Blend X"
        subtitle="A full-stack booking and operations platform for a studio."
        stats="589 tests · 98 suites"
        links={WORK_LINKS["blend-x"]}
      />
    ),
  },
  {
    id: "problem-and-workflow",
    kind: "prose",
    navLabel: "01 · Problem & Workflow",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 1"
        heading="Problem & Workflow"
        lead={
          "Bookings ran on paper bills. Prices, dates, and balances were tracked by hand."
        }
        centerLead
        left={
          <>
            <StorySubheading>End-to-End Flow</StorySubheading>
            <StoryParagraph>
              {"Paper bill → Inquiry → Quote → Order → Event → Delivery"}
            </StoryParagraph>
            <StoryUnderlineLinks
              links={[
                {
                  label: "Track Order",
                  href: "https://blendx.vercel.app/#track-order",
                },
                {
                  label: "Contact",
                  href: "https://blendx.vercel.app/#contact",
                },
              ]}
            />
          </>
        }
        right={
          <>
            <StorySubheading>Two Surfaces</StorySubheading>
            <StoryBulletList
              items={[
                "**Client app.** Book, review price, and track order status",
                "**Admin app.** Manage orders, balances, and team access",
              ]}
            />
          </>
        }
      />
    ),
  },
  {
    id: "role-and-design",
    kind: "prose",
    navLabel: "02 · Role & Design",
    body: (
      <StoryChapter eyebrow="Chapter 2" heading="Role, Outcomes & Design" wide>
        <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 md:gap-10 lg:gap-12 xl:gap-16">
          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
            <StorySubheading>My Role</StorySubheading>
            <StoryBulletList
              items={[
                "Built the single-date smart timeline, replacing multi-date forms, and wrote tests with AI-assisted coding tools",
                "Added a built-in discount calculator with time-based expiry, usage limits, and protection against repeat use",
                "Mapped real studio workflows, suggested design paths, and assisted with admin UI/UX",
                "Refined friction points, tested edge cases, and caught bugs before shipping from both client and admin perspectives",
              ]}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
            <StorySubheading>Design Decisions</StorySubheading>
            <StoryBulletList
              items={[
                "Guided booking flow to cut manual input",
                "Package suggestions by tier reduce choice overload",
                "One start date auto-fills the event schedule",
                "Pre-filled messages for WhatsApp and other contact links",
                "Reusable design tokens for light and dark modes",
                "Reduced-motion support for accessibility",
              ]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-2 sm:gap-5">
          <StorySubheading>Metrics & Workflow Changes</StorySubheading>
          <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 md:gap-10 lg:gap-12 xl:gap-16">
            <div className="flex min-w-0 flex-col">
              <StoryBulletList
                items={[
                  "***10 real bookings*** tracked across ***3 core staff roles*** (Super Admin, Admin, Recovery Admin), with temporary roles added as needed",
                  "Fixed live bugs: discounts exceeding the allowed limit and API calls failing silently, traced through Vercel and browser console logs",
                ]}
              />
            </div>
            <div className="flex min-w-0 flex-col">
              <StoryBulletList
                items={[
                  "Moved task follow-ups from WhatsApp to in-app tickets",
                  "Made rates editable without code changes, with 1-click templates for price hikes or discounts applied by Admin and Super Admin",
                ]}
              />
            </div>
          </div>
        </div>
      </StoryChapter>
    ),
  },
  {
    id: "architecture",
    kind: "prose",
    navLabel: "03 · Architecture",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 3"
        heading="Architecture"
        left={
          <>
            <StorySubheading>Stack</StorySubheading>
            <StoryStackIcons
              items={BLEND_X_STACK}
              iconSize={STACK_ICON_SIZE}
              viewBox={STACK_ICON_VIEWBOX}
              ariaLabel="Blend X technology stack"
            />
            <StoryParagraph>
              {"Client / Admin → Shared Core & Zod → PostgreSQL & Snapshots"}
            </StoryParagraph>
          </>
        }
        right={
          <>
            <StorySubheading>System Structure</StorySubheading>
            <StoryBulletList
              items={["One booking model enforced with Zod validation"]}
            />
          </>
        }
      />
    ),
  },
  {
    id: "engineering-and-security",
    kind: "prose",
    navLabel: "04 · Security & Highlights",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 4"
        heading="Security & Highlights"
        left={
          <>
            <StorySubheading>Security</StorySubheading>
            <StoryBulletList
              items={[
                "Least-privilege RBAC: Super Admin holds full control; Admins cannot alter restricted security views; Editors are limited to their own domain",
                "Locked contracts stay immutable — only Super Admin can override for dispute resolution",
                "Audit trail access restricted to Admin and Super Admin",
                "Two-factor login: username and password, plus a TOTP code with backup codes",
                "Session tracking shows who signed in, with date, time and device",
                "Spam bookings isolated from financial records",
              ]}
            />
          </>
        }
        right={
          <>
            <StorySubheading>Highlights</StorySubheading>
            <StoryBulletList
              items={[
                "One pricing engine prevents quote drift between client and admin",
                "Single start-date scheduling replaced manual multi-event entry and blocks invalid order",
                "Downloadable agreements generated for both client and admin",
                "Snapshot rollback captures a safety undo point before restoring",
              ]}
            />
          </>
        }
      />
    ),
  },
  {
    id: "trade-offs-and-next",
    kind: "prose",
    navLabel: "05 · Trade-offs & Handoff",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 5"
        heading="Trade-offs & Handoff"
        left={
          <>
            <StorySubheading>Trade-offs & Field Decisions</StorySubheading>
            <StoryBulletList
              items={[
                "Custom auth gave control, but lacks enterprise IAM maturity",
                "TOTP window raised from 3 to 5 seconds after staff login feedback",
                "Rules replaced AI for predictable, instant scheduling",
              ]}
            />
          </>
        }
        right={
          <>
            <StorySubheading>Next for the Studio</StorySubheading>
            <StoryBulletList
              items={[
                "Add client-side caching to cut repeat load latency",
                "Refine client UI and archive old records",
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
    navLabel: "06 · What I Learned",
    body: (
      <StoryTwoColumnChapter
        eyebrow="Chapter 6"
        heading="What I Learned"
        left={
          <>
            <StoryBulletList
              items={[
                "**Mapping real workflows.** Translating how a studio actually runs into software starts by naming the exact pain point each step solves",
                "**Knowing the user.** Learning to spot friction for the person using the tool daily mattered more than adding extra controls",
              ]}
            />
          </>
        }
        right={
          <>
            <StoryBulletList
              items={[
                "**Don't build what isn't needed.** One real lesson was accidentally delivering a feature nobody asked for — confirming the need first saves time and complexity",
                "**Better UI/UX discipline.** Every rough edge in the studio app sharpened design choices you can see across this portfolio today",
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
        projectTitle="Blend X"
        projectLinks={WORK_LINKS["blend-x"] ?? []}
        summary={"A full-stack booking and operations platform for a studio."}
        ctaHeading="Let's build something ***together***."
        contactLinks={DEFAULT_WORK_CONTACT_LINKS}
        closingNote=""
      />
    ),
  },
];
