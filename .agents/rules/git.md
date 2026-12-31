# Git & GitHub Rules

Read this file **before** any git or GitHub action (`add`, `stage`, `commit`, `branch`, `merge`, `rebase`, `PR`, `push`).

**Prerequisite**: Complete [verification.md](./verification.md) first (and [build-and-servers.md](./build-and-servers.md) before any build or server check).

## Human Confirmation Gate

- **Read-only inspection allowed**: `git status`, `git diff`, `git log`, `git show`, and `git branch --list` may run without asking.
- **Mutations require explicit human confirmation**: Ask before every state-changing git or GitHub action (`add`, `stage`, `commit`, `branch` create/rename/delete, `merge`, `rebase`, `reset`, `stash`, `checkout`, `push`, `PR`).

## Branch Naming

- Format: `<type>/<short-slug>` in lowercase kebab-case (e.g., `feat/pixel-mask-reveal`, `fix/shade-switch-flicker`, `chore/clean-production-build-cache`).
- Allowed `<type>`: `feat`, `fix`, `chore`, `refactor`, `docs`, `perf`, `test`, `ci`.
- Keep slugs short, descriptive, and directly justified by the diff. Avoid vague names (`updates`, `changes`, `misc`, `temp`), personal tags, or jargon (`v1`, `v2`, `wip`, `final`).
- **Verify before committing**: Treat default worktree or auto-generated branch names as untrusted—check that the current branch name matches and justifies the actual diff impact; if it does not, rename it cleanly with `git branch -m <type>/<short-slug>` before committing.

## Commits

- Follow **Conventional Commits**: `<type>(<scope>): <imperative summary>` (e.g., `chore(build): clean build and cache artifacts before production runs`).
- Keep the summary concise (~50–72 chars), imperative, lowercase, and free of trailing periods, jargon, or vague labels (`fix stuff`, `update files`, `WIP`).
- Group logically related changes into atomic commits. Add a short body only when the _why_ is non-obvious.

## Staging & Push Safety

- **Explicit staging**: Stage specific file paths (`git add <path>`) and inspect `git status` / `git diff --cached` before committing so unrelated or untracked files stay out.
- **Pre-commit hooks**: Let Husky / `lint-staged` / boundary / scrollbar checks run; fix any failures rather than bypassing hooks.
- **Local-only default**: Never push to `origin` (or force-push / delete remote branches) unless the user explicitly asks.
- **Fast-forward**: Use `--ff-only` when advancing a local base branch (`master`) from a verified feature branch.

## Branch Cleanup & Pruning

- **Never delete or clean `master`**: Strictly prohibited in every case, even after general approval to clean branches or worktrees.
- **Explicit cleanup request (merged)**: When asked to clean/prune local branches or worktrees, any local branch already merged into `master` may be pruned immediately—even if it is less than 24 hours old.
- **Proactive 24-hour prompt**: Outside an explicit cleanup request, when a local branch is already merged into `master` and is at least 24 hours old, ask whether to delete/prune it to keep the worktree list clean.
- **Unmerged branches (never force-merge)**: If a branch went in an unwanted direction and is not merged into `master`, do not force-merge it—summarize the unmerged commits/diff and ask for **2 separate explicit confirmations** before pruning it.
