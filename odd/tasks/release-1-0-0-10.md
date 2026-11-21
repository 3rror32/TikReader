# Release 1.0.0.10 preparation

## Objective
Prepare a reviewable beta release candidate for TikReader 1.0.0.10, aligned across source, Windows packaging metadata, release notes, and the clean-install checklist.

## Problem and rationale
At the start of preparation, the latest local tag and application version were 1.0.0.9, with 107 commits after that tag. Earlier validation reports describe older commits. Version metadata is now aligned on 1.0.0.10, and an unvalidated local build exists; final clean source provenance and validation remain pending.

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
- [ ] RELEASE-2 — Build and validate a matching installer. Approved local build and cleanup completed; the current installer is unvalidated with dirty source provenance. A decision on committing regenerated overlay assets and rebuilding for clean provenance remains pending.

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
- RELEASE-2 route: delegated execution for the approved official build, followed by bounded documentation updates. The build completed; validation remains pending and was not run.
- Receipt-driven review is unavailable because `gentle-ai` is not installed; Engram mirror is pending because memory tools are unavailable.

## Progress and next step
- RELEASE-1 is complete on local branch `codex/release-1-0-0-10`; current app version/tag is `1.0.0.10` / prior tag `v1.0.0.9`.
- RELEASE-1 work-unit commit: `8bf60b2` (`chore(release): prepare 1.0.0.10 beta metadata`).
- RELEASE-1 verification: `git diff --check` passed; structural readback and independent review confirmed version alignment, Beta branding, history references, and pending build evidence. Tests and builds were not run during that preparation task.
- RELEASE-2 local build completed after approval for official-build downloads and artifact replacement/cleanup. Output: `release/TikReader-1.0.0.10-Beta-Setup.exe`, **554,073,997 bytes**; SHA-256 `9F6E8883ABA746F40FA997639D6F19B758983D610F659CB9CFE6CE198DB805CE`.
- Build log: `release/build-installer-20261118-095833-111.log`. Package ID: `a2ed10cff834765e50a6d5e05b1e13f38a016e20510635fd220580e0bc2ba2a0`. Distribution manifest: source revision `98f3ee3`, `source_dirty:true`.
- Approved cleanup removed the old 1.0.0.9 installer/backup and temporary build files. Historical validation reports are not evidence for this build.
- The official build regenerated three tracked files: `web/static/build/broadcast.css`, `web/static/build/broadcast.js`, and `web/static/build/controlCenter.js`. Committing these generated assets and rebuilding for clean provenance is a pending user choice; no such source-scope change was decided or applied in this documentation update.
- The local installer is unvalidated and is not a final source-matched or public-ready candidate. No tests, validation, QA, upload, tag, or publication ran. Package/runtime, clean-Windows, hosted CI, and final provenance checks remain pending.
- Engram mirror and native receipt review remain unavailable in this environment.
- Next: resolve the choice to commit generated overlay assets and rebuild for clean provenance before selecting a final source-matched candidate and running its validation.
