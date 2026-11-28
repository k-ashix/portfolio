# Portfolio Project Guidelines & REA Asset Collection

This repository (`Portfolio`) is equipped with a repository-scoped installation of **REA (Reverse Engineer Anything)** by `morluto/rea`.

## REA Tooling & Capabilities

- **Local Scope**: REA is installed directly in this repository (`node_modules/rea-agents`).
- **CLI Commands**:
  - `npm run rea -- <command>`: Run any REA command
  - `npm run rea:analyze -- <target>`: Analyze an application, binary, or package
  - `npm run rea:web -- <url>`: Capture and analyze web bundles
  - `npm run rea:js -- <dir>`: Analyze JavaScript/Electron applications
  - `npm run rea:recover-js -- <dir>`: Recover clean JavaScript sources
  - `npm run rea:collect -- <target>`: Run the automated asset collector script to extract media, styles, scripts, and evidence into `assets/`
- **MCP Server**:
  - Configured in `.agents/plugins/rea/mcp_config.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, and `.mcp.json`.
  - Server ID: `rea`
- **Agent Skill**:
  - Located at `.agents/skills/reverse-engineer-anything/SKILL.md`.
  - Supports reverse engineering native binaries, web bundles, Electron apps, Android APKs, and .NET assemblies.

## Asset Directory Conventions

When inspecting targets or collecting assets for the portfolio, organize extracted materials into the following folders:

- `assets/images/`: Images, icons, SVGs, logos, graphics, and screenshots
- `assets/fonts/`: Web fonts (`.woff2`, `.ttf`, `.woff`, `.otf`)
- `assets/styles/`: Extracted CSS, stylesheets, and design tokens
- `assets/scripts/`: Client-side libraries, widgets, or animations
- `assets/extracted/`: Decompiled or recovered source code
- `assets/evidence/`: REA analysis reports, graphs, and structured JSON evidence

## Rules for Agents

1. Keep all analysis, extraction, and asset management contained within this repository.
2. Store gathered assets under `assets/` and keep evidence in `assets/evidence/`.
3. Do not modify external global agent configuration files unless explicitly requested.
