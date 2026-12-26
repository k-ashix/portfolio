# Skills Index (Zero-Token Cheat Sheet)

> Kept outside `skills/` so it costs **0 context tokens** every session. Search this file (or ask an agent to check it) whenever you forget a skill's name.

---

## Quick Start — When You Forget a Skill Name

Ask one of the **3 Router Skills** instead of memorizing names:

| Router Skill | Source | Covers |
| :--- | :--- | :--- |
| `ask-emil` | `emilkowalski/skills` | All 23 UI, motion, gesture, polish & Swift skills |
| `ask-matt` | `mattpocock/skills` | Planning, grilling, architecture, TDD, specs, tickets, writing |
| `using-agent-skills` | `addyosmani/agent-skills` | Core software engineering, performance, security, launch, context |

---

## Core Design Principles & Taste (Keep Always Ready)

| When you need… | Skill | Source |
| :--- | :--- | :--- |
| Overall UI craft, polish, hover/press/popover details | `emil-design-eng` | `emilkowalski/skills` |
| Apple-style fluid physics, depth, translucent materials, typography | `apple-design` | `emilkowalski/skills` |
| Distinctive non-generic websites, portfolios & dashboards | `design-taste-frontend` | `Leonxlnx/taste-skill` |
| Design a new page/site that looks designed, not generated | `hallmark` | `Nutlope/hallmark` |
| Full UX/design critique, polish, hierarchy, tokens, a11y | `impeccable` | `pbakaus/impeccable` |
| Research how top apps solve a UI pattern before building | `ui-research` | `emilkowalski/skills` |
| Save session design corrections as durable rules / `DESIGN.md` | `learn-taste` | `emilkowalski/skills` |
| Pick the right frontend library (primitives, toast, chart, DnD) | `pick-ui-library` | `emilkowalski/skills` |
| Explore multiple UI directions behind a live visual picker | `prototype` | `emilkowalski/skills` |
| Stress-test UI with worst-case data (long names, zero items, emoji) | `break-ui` | `emilkowalski/skills` |
| Make a web app feel native on mobile (100vh, tap flash, sticky hover) | `mobile-native` | `emilkowalski/skills` |

---

## Core Engineering, Planning & Architecture (Global)

### Thinking, Alignment & Specs
| When you need… | Skill | Source |
| :--- | :--- | :--- |
| Optimize rules, context window & session structure | `context-engineering` | `addyosmani/agent-skills` |
| Break work into ordered implementable tasks | `planning-and-task-breakdown` | `addyosmani/agent-skills` |
| Clarify an underspecified request one question at a time | `interview-me` | `addyosmani/agent-skills` |
| Stress-test a plan or decision relentlessly | `grill-me` / `grilling` | `mattpocock/skills` |
| Stress-test a plan grounded in repo docs | `grill-with-docs` | `mattpocock/skills` |
| Fresh-context adversarial review of non-trivial decisions | `doubt-driven-development` | `addyosmani/agent-skills` |
| Turn the current conversation into a spec | `to-spec` | `mattpocock/skills` |
| Turn a plan/spec into tracer-bullet tickets | `to-tickets` | `mattpocock/skills` |
| Turn an open decision into a questionnaire | `to-questionnaire` | `mattpocock/skills` |
| Plan huge multi-session work as a decision map | `wayfinder` | `mattpocock/skills` |
| Investigate a topic against primary sources → Markdown | `research` | `mattpocock/skills` |
| Re-pitch something that didn't land clearly | `wait-what` | `mattpocock/skills` |

### Building, Debugging & Architecture
| When you need… | Skill | Source |
| :--- | :--- | :--- |
| Deep debugging loop for hard bugs & regressions | `diagnosing-bugs` | `mattpocock/skills` |
| Test-driven development (red-green-refactor) | `tdd` | `mattpocock/skills` |
| Implement a feature or spec | `implement` / `implement-spec` | `mattpocock/skills` |
| Ship changes in thin verifiable slices | `incremental-implementation` | `addyosmani/agent-skills` |
| Design deep modules with clean interfaces | `codebase-design` | `mattpocock/skills` |
| Find & execute architecture deepening refactors | `improve-codebase-architecture` | `mattpocock/skills` |
| Wire `dependency-cruiser` for deep TS modules | `setup-ts-deep-modules` | `mattpocock/skills` |
| Sharpen domain language, `GLOSSARY.md`, ADRs | `domain-modeling` | `mattpocock/skills` |
| Write a hard quality contract (`CONSTRAINTS.md`) | `constraint-driven-development` | `addyosmani/agent-skills` |
| Verify implementation decisions against official docs | `source-driven-development` | `addyosmani/agent-skills` |
| Optimize frontend, backend, query & CWV performance | `performance-optimization` | `addyosmani/agent-skills` |
| Safely deprecate/migrate APIs or DB schemas | `deprecation-and-migration` | `addyosmani/agent-skills` |
| Add logging, metrics, tracing & alerting | `observability-and-instrumentation` | `addyosmani/agent-skills` |
| Set up or modify CI/CD pipelines & quality gates | `ci-cd-and-automation` | `addyosmani/agent-skills` |
| Pre-launch checklist, rollout & rollback | `shipping-and-launch` | `addyosmani/agent-skills` |
| One-time repo setup for Matt's issue/label/doc conventions | `setup-matt-pocock-skills` | `mattpocock/skills` |

### Security
| When you need… | Skill | Source |
| :--- | :--- | :--- |
| Harden input handlers, auth, cookies & OWASP checks | `security-and-hardening` | `addyosmani/agent-skills` |
| Security guidance, vuln research & full codebase audit | `security-audit` | `cloudflare/security-audit-skill` |

### Git, Collaboration & Agents
| When you need… | Skill | Source |
| :--- | :--- | :--- |
| Commits, branches, PRs, versioning, changelogs | `git-workflow-and-versioning` | `addyosmani/agent-skills` |
| Block dangerous git commands via Claude Code hooks | `git-guardrails-claude-code` | `mattpocock/skills` |
| Write a PR body | `pr` | `mattpocock/skills` |
| Triage issues & external PRs | `triage` | `mattpocock/skills` |
| Run a session retrospective | `retro` | `mattpocock/skills` |
| Hand off work to next session / background agent | `handoff` / `claude-handoff` | `mattpocock/skills` |
| Interactive bash wizard for human-only setup steps | `wizard` | `mattpocock/skills` |
| Teach a concept inside the workspace | `teach` | `mattpocock/skills` |
| Repeated iteration loop | `loop-me` | `mattpocock/skills` |
| Design automated software factory workflows | `software-factory` | `mattpocock/skills` |
| Author/edit `SKILL.md`, `AGENTS.md`, `CLAUDE.md` | `writing-for-agents` | `mattpocock/skills` |

---

## Motion & Animation (Install Per-Project for Web Repos)

| When you need… | Skill | Source |
| :--- | :--- | :--- |
| Build a web animation from scratch (purpose, curve, exit) | `animate` | `emilkowalski/skills` |
| Keep animations smooth inside the 60fps frame budget | `animation-performance` | `emilkowalski/skills` |
| Find the exact name of an animation effect you're describing | `animation-vocabulary` | `emilkowalski/skills` |
| Coordinate staggered lists, hero entrances & view swaps | `choreograph` | `emilkowalski/skills` |
| Spot places worth animating (read-only proposal) | `find-animation-opportunities` | `emilkowalski/skills` |
| Find & fix layout shifts (CLS, jumping buttons/text) | `fix-layout-shift` | `emilkowalski/skills` |
| Drag, swipe, fling, sheets & rubber-banding | `gestures` | `emilkowalski/skills` |
| Make animations interruptible mid-flight | `interrupt-ui` | `emilkowalski/skills` |
| Audit a codebase's motion & produce an improvement roadmap | `improve-animations` | `emilkowalski/skills` |
| Remove unnecessary/slow/decorative animations | `remove-animations` | `emilkowalski/skills` |
| Critique animation code against Emil's craft bar | `review-animations` | `emilkowalski/skills` |

---

## Stack-Specific & On-Demand Only (Don't Keep Globally)

| When you need… | Skill | Install / Run On Demand |
| :--- | :--- | :--- |
| React Native / Expo animations & haptics | `animate-expo` | `npx skills@latest add emilkowalski/skills -s animate-expo -p` |
| Modern Swift / Swift 6 concurrency & SwiftUI | `write-swift` | `npx skills@latest add emilkowalski/skills -s write-swift -p` |
| React toast library (Sonner) setup & fixes | `ask-sonner` | `npx skills@latest add emilkowalski/skills -s ask-sonner -p` |
| Chrome Extension (Manifest V3) | `chrome-extensions` | Already in `modern-web-guidance-plugin` |
| Modern HTML/CSS/JS best practices | `modern-web-guidance` | Already in `modern-web-guidance-plugin` |
| PR/local code review | `code-review` | Already in `coderabbit` plugin (or `mattpocock/skills`) |
| Replace `as` casts in tests with Shoehorn | `migrate-to-shoehorn` | `npx skills@latest add mattpocock/skills -s migrate-to-shoehorn -p` |
| Scaffold course exercises | `scaffold-exercises` | `npx skills@latest add mattpocock/skills -s scaffold-exercises -p` |
| Documentation site structure & audit | `perfect-docs` | `npx skills@latest use mattpocock/skills@perfect-docs` |
| Long-form writing & editing | `writing-beats`, `writing-fragments`, `writing-shape` | `npx skills@latest add mattpocock/skills -s <name> -p` |

---

## Rare / Niche Ops (OpenSRE — Install Only When Needed)

Source: `Tracer-Cloud/opensre`

- **CI & PR repair:** `onboarding-github-ci`, `operating-github-ci-fixer`, `repair-github-ci`, `reporting-github-ci-failures`, `fixing-github-merge-conflicts`, `fixing-github-security-alerts`, `operating-github-security-fixer`
- **GitHub & local repo ops:** `operating-github-cli`, `tracking-github-work-status`, `analyzing-local-repositories`, `measuring-github-star-velocity`
- **Incidents & digests:** `investigating-incidents-with-runbooks`, `summarizing-posthog-analytics`, `summarizing-sentry-issues`, `delivering-morning-briefings`

Run on demand without permanently installing:
```bash
npx skills@latest use Tracer-Cloud/opensre@<skill-name>
```

---

## Retired / Deleted Upstream (Safe to Remove Whenever Ready)

- `chief-of-staff` (`mattpocock/skills` — deleted upstream)
- `setup-pre-commit` (`mattpocock/skills` — deleted upstream)

---

## Useful Commands

```bash
npx skills@latest list -g          # List global skills
npx skills@latest check -g         # Check global skills for updates
npx skills@latest update -g -y     # Update all tracked global skills
npx skills@latest remove <name> -g # Remove a global skill
npx skills@latest find <keyword>   # Search skills.sh
```
