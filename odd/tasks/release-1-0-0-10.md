# Release 1.0.0.10 preparation

## Objective
Prepare a reviewable beta release candidate for TikReader 1.0.0.10, aligned across source, Windows packaging metadata, release notes, and the clean-install checklist.

## Problem and rationale
The latest local tag and application version are 1.0.0.9, while the current main branch contains 107 commits after that tag. The existing installer and validation reports describe older commits. A new candidate needs a consistent next build number and release documentation tied to the current source.

## Scope and constraints
- Proposed version: `1.0.0.10`, the next four-part build number after `1.0.0.9`.
- Preserve the beta channel and existing GitHub workflow; do not create or push a remote tag/release.
- Update only the version sources, beta release notes/checklist, and the hardcoded clean-Windows validator version listed below.
- Do not claim a new installer is validated until a candidate is built and the matching validation report is observed.
- A release build writes under `release/`, downloads Python/dependencies when absent, and removes old backups/artifacts after success. Keep the existing installer and evidence intact until the user approves that operation.
- Forecast: approximately 120 authored changed lines, generated files excluded.
- Delivery strategy: ask-on-risk; this documentation/version slice stays below the delivery budget.

## Tasks
- [x] RELEASE-1 — Align version metadata and refresh beta release notes/checklist for 1.0.0.10. All six version/document sources agree; release notes cover verified local history after `v1.0.0.9` through `a4ec70e`; independent review found no blockers.
- [ ] RELEASE-2 — Build and validate a matching installer, pending user approval for downloads and artifact replacement/cleanup.

## Authorized scope
- `app/app_config.py`
- `packaging/TikReader.iss`
- `packaging/TikReaderVersion.txt`
- `docs/BETA_RELEASE_NOTES.md`
- `docs/BETA_RELEASE_CHECKLIST.md`
- `packaging/validate_clean_windows.ps1`

## Acceptance criteria
- All four-part version sources agree on `1.0.0.10`; beta channel remains unchanged.
- Release notes summarize changes since `v1.0.0.9` without reusing old installer evidence.
- Checklist and clean-Windows validator name the new version and distinguish pending evidence from completed checks.
- No old release installer, backup, or report is removed before explicit approval and a matching candidate is preserved.

## Route and checks
- Route: delegated direct. Evidence trigger: release metadata is repeated across six files and accurate notes require mapping the post-tag changes.
- Applicable checks: structural version-string readback and `git diff --check`; do not run tests during the preparation edit.
- Build and package validation are a separate pending task because the documented build has downloads and cleanup side effects.
- Receipt-driven review is unavailable because `gentle-ai` is not installed; Engram mirror is pending because memory tools are unavailable.

## Progress and next step
- RELEASE-1 is complete on local branch `codex/release-1-0-0-10`; current app version/tag is `1.0.0.10` / prior tag `v1.0.0.9`.
- RELEASE-1 work-unit commit: `8bf60b2` (`chore(release): prepare 1.0.0.10 beta metadata`).
- `git diff --check` passed; structural readback and independent review confirmed version alignment, Beta branding, history references, and pending build evidence. Tests and builds were not run.
- RELEASE-2 remains pending: the documented build downloads Python from `python.org` and packages from the configured PyPI index when uncached, writes/replaces outputs under `release/`, and deletes old backups/artifacts after success. No build or cleanup has run.
- Engram mirror and native receipt review remain unavailable in this environment.
- Next: obtain approval for those specific downloads and artifact replacement/cleanup effects, then build and validate the exact 1.0.0.10 candidate.
