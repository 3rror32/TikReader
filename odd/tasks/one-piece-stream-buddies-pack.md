# One Piece Stream Buddies Sprite Pack

## Objective
Add an importable One Piece themed character pack for the Stream Buddies live overlay.

## Problem and rationale
Stream Buddies supports ZIP based character collections. A Straw Hat crew pack gives the user a cohesive One Piece collection to import and use for live donors.

## Scope and constraints
- Add a pack directory with the ZIP, manifest, sprite sheets, and README.
- Include original pixel-art sprites for Luffy, Zoro, Nami, Usopp, Sanji, Chopper, Robin, Franky, Brook, and Jinbe.
- Follow the existing pack manifest and 4-direction sprite-sheet format.
- Preserve all pre-existing workspace changes; do not edit application code or tests.

## Tasks
- [x] OPP-1 Create and validate the Straw Hat crew sprite pack.

## Authorized scope
- `assets/sprite-packs/one-piece/README.md`
- `assets/sprite-packs/one-piece/manifest.json`
- `assets/sprite-packs/one-piece/sheets/*.png`
- `assets/sprite-packs/one-piece/one-piece.zip`
- `odd/tasks/one-piece-stream-buddies-pack.md`

## Acceptance criteria and checks
- The archive contains a version 1 manifest and one RGBA PNG sheet for each of the ten characters.
- Each sheet uses four direction rows and four animation frames per row, with dimensions matching its manifest metadata.
- The directory manifest and sheets match the archive contents.
- The application pack reader accepts the ZIP and returns ten characters.
- The archive stays below the 8 MiB import limit.

## Route and progress
- Route: delegated direct. Ten sprite assets, the import archive, and distribution documentation require coordinated generation and packaging; the existing importer contract and pack directory layout were mapped before delegation.
- Forecast: one README and ten sprite sheets plus a manifest and archive; binary assets are excluded from line counts.
- Delivery strategy: ask-on-risk.
- Engram mirror: pending because no Engram memory tools are available in this session.
- Native review: unavailable because `gentle-ai` is not installed or discoverable in this environment; both `review mode status` and `review assess` returned command-not-found. No review approval is claimed.
- Observed results: the first required reader check failed with `ValueError: Entrada ZIP no admitida` because the ZIP stored sheets as `sheets/<id>.png`; `read_pack` expects root-level `<id>.png` entries. Repacked the unchanged manifest with ten root-level PNG entries. The required reader check then printed `accepted 10 characters`; archive entries and sheet SHA-256 contents match the directory manifest/sheets, and the ZIP is 795,802 bytes (below 8 MiB). An independent verifier and parent spot check also accepted the final ZIP. No test suite was run.
- Work-unit commit: `269bbd3` (`feat(stream-buddies): add One Piece sprite pack`).
- Next step: import `assets/sprite-packs/one-piece/one-piece.zip` from the Stream Buddies settings.
