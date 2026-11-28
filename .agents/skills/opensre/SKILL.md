---
name: opensre
description: "OpenSRE Site Reliability Engineering (SRE) and CI/CD reliability agent. Diagnoses and fixes failing GitHub CI/Actions, repairs PRs and branches, investigates production incidents with runbooks, remediates merge conflicts and security alerts, and inspects local git/CI repository health."
metadata:
  version: "1.0.0"
  source: "https://github.com/Tracer-Cloud/opensre"
---

# OpenSRE: The Open-Source Agent for CI/CD Reliability

OpenSRE helps developers and platform engineers automatically diagnose, report, and repair CI/CD failures, investigate production incidents with runbooks, and maintain repository health.

## Core Capabilities & Workflows

### 1. Repair GitHub CI / Actions (`repair-github-ci`)
- **When to use**: Fix failing CI, broken GitHub Actions checks, failing pull requests, or broken branches.
- **Workflow**:
  - Identify the failing check logs from GitHub Actions or local test runner.
  - Diagnose the root cause (syntax errors, failed unit/integration tests, broken dependencies, lint failures).
  - Implement minimum required code changes to resolve the failure.
  - Run local verification if possible before pushing or submitting a patch.
  - See full runbook in [workflows/repair-github-ci/SKILL.md](workflows/repair-github-ci/SKILL.md).

### 2. Report GitHub CI Failures (`reporting-github-ci-failures`)
- **When to use**: Summarize failing checks, identify recent failure patterns, or audit CI health for a repository or PR.
- **Workflow**:
  - Check currently failing jobs and steps.
  - Extract relevant log snippets and failure annotations.
  - Provide a concise summary of failure categories (environment, flakiness, regression).
  - See full guide in [workflows/reporting-github-ci-failures/SKILL.md](workflows/reporting-github-ci-failures/SKILL.md).

### 3. Runbook-Guided Incident Investigation (`investigating-incidents-with-runbooks`)
- **When to use**: Triage alerts, service incidents, or high-latency events using structured team runbooks.
- **Workflow**:
  - Load the specified runbook or locate runbook guidance for the affected service.
  - Follow read-only diagnostic steps first; verify evidence against live metrics/logs.
  - Never execute destructive commands without explicit confirmation.
  - Document findings, root cause hypothesis, and suggested remediations.
  - See full guide in [workflows/investigating-incidents-with-runbooks/SKILL.md](workflows/investigating-incidents-with-runbooks/SKILL.md).

### 4. Remediate Security & Dependabot Alerts (`fixing-github-security-alerts`)
- **When to use**: Remediate Dependabot, CodeQL, and dependency vulnerability alerts.
- **Workflow**:
  - Identify the vulnerable package and target version satisfying the patch requirement.
  - Update dependency manifests (`package.json`, `requirements.txt`, `pyproject.toml`, etc.) and lockfiles.
  - Verify that the upgrade introduces no breaking API changes or compile errors.
  - See full guide in [workflows/fixing-github-security-alerts/SKILL.md](workflows/fixing-github-security-alerts/SKILL.md).

### 5. Resolve Pull Request Merge Conflicts (`fixing-github-merge-conflicts`)
- **When to use**: Merge base branch into open pull requests that have conflicts.
- **Workflow**:
  - Fetch latest base branch and inspect conflicting files.
  - Resolve conflicts by preserving both features/fixes without losing intent.
  - Regenerate lockfiles if dependencies changed.
  - Run verification and report resolved conflicts.
  - See full guide in [workflows/fixing-github-merge-conflicts/SKILL.md](workflows/fixing-github-merge-conflicts/SKILL.md).

### 6. Analyze Local Repository Health (`analyzing-local-repositories`)
- **When to use**: Inspect local git hygiene, CI definitions, uncommitted work, and workflow structure.
- **Workflow**:
  - Check git status, branches, commit hygiene, and workflow configuration files (`.github/workflows/`).
  - Report findings concisely with clear action items.
  - See full guide in [workflows/analyzing-local-repositories/SKILL.md](workflows/analyzing-local-repositories/SKILL.md).

## Operational Principles

1. **Safety First**: Never bypass access controls, execute unapproved destructive commands, or modify protected branches directly.
2. **Evidence-Driven**: Base diagnoses on real logs, compiler output, and test traces rather than assumptions.
3. **Minimal Blast Radius**: Fixes should be surgical and focused strictly on the failing test or broken check.
