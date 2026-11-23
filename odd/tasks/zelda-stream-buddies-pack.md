# Zelda Stream Buddies Sprite Pack

## Objective
Add an importable Zelda themed character pack for the Stream Buddies live overlay.

## Problem and rationale
Stream Buddies supports ZIP based character collections, but the built-in choices do not include Zelda characters. A ready-to-import pack lets the user select a Zelda collection in the live overlay.

## Scope and constraints
- Add one distributable ZIP under `assets/sprite-packs/`.
- Include original pixel-art sprites for Link, Zelda, Ganondorf, and Navi.
- Follow the existing pack manifest and 4-direction sprite-sheet format.
- Preserve all pre-existing workspace changes; do not edit application code.

## Tasks
- [x] ZSP-1 Create and validate the Zelda Stream Buddies ZIP pack.

## Authorized scope
- `assets/sprite-packs/zelda.zip`

## Acceptance criteria and checks
- The ZIP contains a version 1 manifest and one RGBA PNG sheet for each character.
- Each sheet uses four direction rows and four animation frames per row, with dimensions matching its manifest metadata.
- The application pack reader accepts the ZIP and returns four characters.
- No unrelated files are changed.

## Route and progress
- Route: delegated direct. Image generation and packaging require multiple coordinated steps; the existing importer contract was mapped through CodeGraph before delegation.
- Forecast: one authored pack ZIP; binary asset contents are excluded from line counts.
- Delivery strategy: ask-on-risk.
- Engram mirror: pending because no Engram memory tools are available in this session.
- Native review: unavailable because `gentle-ai` is not installed or discoverable in this environment; both `review mode status` and `review assess` returned command-not-found.
- Verification: the pack reader accepted four characters when run from `app`; ZIP integrity passed; all four sheets are 256×256 RGBA, matching 4 directions × 4 frames at 64×64 pixels per frame. No test suite was run.
- Initial check note: the first reader invocation from the repository root failed to resolve `app_paths`; the corrected invocation from `app` passed.
- Next step: record the work-unit commit and deliver the importable ZIP.
