# Zelda Stream Buddies Sprite Pack

## Objective
Add a distributable Zelda themed character pack for the Stream Buddies live overlay, following the repository's sprite-pack directory convention.

## Problem and rationale
Stream Buddies supports ZIP based character collections, but the built-in choices do not include Zelda characters. A ready-to-import pack lets the user select a Zelda collection in the live overlay. Existing packs also keep the manifest, sprite sheets, and README beside the archive.

## Scope and constraints
- Add a pack directory with the ZIP, manifest, sprite sheets, and README.
- Include original pixel-art sprites for Link, Zelda, Ganondorf, and Navi.
- Follow the existing pack manifest and 4-direction sprite-sheet format.
- Preserve all pre-existing workspace changes; do not edit application code.

## Tasks
- [x] ZSP-1 Match the existing pack directory layout and validate the Zelda collection.
- Reopened after initial ZIP verification: the existing Digimon pack established a directory convention with a root archive, manifest, sheets, and README. Zelda now follows that layout under `assets/sprite-packs/zelda/`.

## Authorized scope
- `assets/sprite-packs/zelda/README.md`
- `assets/sprite-packs/zelda/manifest.json`
- `assets/sprite-packs/zelda/sheets/*.png`
- `assets/sprite-packs/zelda/zelda.zip`
- `assets/sprite-packs/zelda.zip` (source archive to relocate)

## Acceptance criteria and checks
- The archive contains a version 1 manifest and one RGBA PNG sheet for each character.
- The directory manifest and sheets match the archive contents.
- The README documents the characters, sheet layout, and archive.
- Each sheet uses four direction rows and four animation frames per row, with dimensions matching its manifest metadata.
- The application pack reader accepts the ZIP and returns four characters.
- No unrelated files are changed.

## Route and progress
- Route: delegated direct. Image generation and packaging require multiple coordinated steps; the existing importer contract was mapped through CodeGraph before delegation.
- Forecast: one README and one task-document update plus the relocated pack directory; binary asset contents are excluded from line counts.
- Delivery strategy: ask-on-risk.
- Engram mirror: pending because no Engram memory tools are available in this session.
- Native review: unavailable because `gentle-ai` is not installed or discoverable in this environment; both `review mode status` and `review assess` returned command-not-found.
- Initial verification: the pack reader accepted four characters when run from `app`; ZIP integrity passed; all four sheets are 256×256 RGBA, matching 4 directions × 4 frames at 64×64 pixels per frame. No test suite was run.
- Initial check note: the first reader invocation from the repository root failed to resolve `app_paths`; the corrected invocation from `app` passed.
- Directory-layout verification: `assets/sprite-packs/zelda/` contains `zelda.zip`, `manifest.json`, `README.md`, and `sheets/link.png`, `sheets/zelda.png`, `sheets/ganondorf.png`, and `sheets/navi.png`. The directory manifest and four sheets byte-match the five ZIP entries; the old root-level `assets/sprite-packs/zelda.zip` is absent.
- Reverification from `app`: the relocated archive was accepted and the reader reported `accepted 4 characters`.
- Initial work-unit commit: `4b2afe2` (`feat(stream-buddies): add Zelda sprite pack`).
- Directory-alignment work-unit commit: `e7dc2e5` (`feat(stream-buddies): align Zelda pack layout`).
- Next step: import `assets/sprite-packs/zelda/zelda.zip` from the Stream Buddies settings.
