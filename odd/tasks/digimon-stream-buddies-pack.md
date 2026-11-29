# Digimon Stream Buddies Pack

## Objective

Create and apply a portable eight-character Digimon sprite pack for TikReader Stream Buddies.

## Problem and rationale

Stream Buddies supports user-imported character packs. The requested Digimon collection should use animated sprite art, meet the existing four-direction PNG sheet contract, retain source credits, and become available in the local TikReader installation.

## Scope and constraints

- Work on branch `codex/sprite-packs-review`.
- Use the Digimon Pixels Adventure gallery and its stated permission to use gallery art in projects, self-host it, and provide credit where due.
- Roster: Agumon, Gabumon, Greymon, Biyomon, Tentomon, Palmon, Gomamon, and Tailmon.
- Keep original downloaded GIFs outside the import ZIP and document their source pages, artists, and sheet transformations.
- The supplied GIFs are single-frame, so use them as visual references and create animated four-direction sprite sheets for the import pack.
- Do not fabricate the pack by duplicating or rotating a static frame; preserve coherent walking animations and transparent RGBA sheets.
- Do not change application code or touch unrelated existing dirty work.
- The import ZIP contains only `manifest.json` and the character PNG sheets required by pack format v1.

## Authorized work

- Inspect the pack-v1 contract and selected public sprite sources.
- Download the eight approved public sprite files anonymously into the pack source directory.
- Create animated four-direction RGBA PNG sheets guided by the eight supplied GIFs, with explicit row order and a credit record.
- Create a portable ZIP and import it into the local TikReader Stream Buddies collection store.

## Acceptance criteria

- The ZIP passes pack-v1 structural validation and contains all eight characters.
- Each character sheet has four declared directions, transparent RGBA pixels, and the declared frame grid.
- Sources, artists, source terms, and transformations are documented next to the ZIP.
- The local importer confirms the collection and the UI lists it as a selectable option for preview.

## Tasks

- [x] DGP-1: Create animated sprite sheets for the eight approved Digimon, credit the visual references, and package them.
- [x] DGP-2: Import the new pack into local TikReader and confirm it appears in Stream Buddies.

## Route and delivery

- Route: delegated direct with one bounded writer; the task produces multiple source images, per-character sheets, a manifest, credits, and a ZIP artifact.
- Trigger evidence: eight animated source files must be converted to the existing v1 pack contract and imported into the local app state.
- Delivery strategy: `ask-on-risk`.
- Forecast: under 400 authored lines; generated image sheets are excluded.
- Work-unit commit: `29747be` (`feat(stream-buddies): add Digimon Adventure sprite pack`).
- Native review: unavailable; both mode status and candidate assessment fail because the `gentle-ai` command is not installed, so effective receipt-driven development state is unknown.
- Engram mirror: pending; no memory persistence tool is available in this session.

## Progress and next step

- Source and roster were authorized in chat. The Digimon Pixels page states that gallery art may be used in projects, should be self-hosted, and should receive credit where due.
- Pack contract: v1 requires a root manifest and one four-row RGBA PNG grid per character; imported collections persist in the local application data database.
- Generated sprite sheets use four directions and four walking frames per direction; generated sheets and the portable ZIP live beside the source references.
- Initial source review: all eight downloaded Digimon Pixels GIFs contain one frame. The originals and source-credit README are saved under `assets/sprite-packs/digimon-adventure/`; no static ZIP was created or imported.
- Alternative research found animated Digimon World DS sprite rips with no clear redistribution license; those were excluded.
- User selected sprite sheets over the available one-frame GIFs. The authorized gallery GIFs were used as visual references.
- DGP-1 evidence: the ZIP contains only `manifest.json` and eight character PNGs, measures 3,805,632 bytes, and passes the existing `read_pack` validator with eight catalog entries. Independent verification measured 3,732,480 total sheet pixels and confirmed transparent RGBA sheets with declared 4-by-4 grids.
- DGP-1 check: `.venv/Scripts/python.exe -m unittest tests.test_stream_buddies` failed at import with `ModuleNotFoundError: No module named 'stream_buddies'`; no replacement suite command was run. Direct pack validation passed.
- DGP-2 evidence: imported into the local `/stream-buddies/packs` endpoint; a fresh `/stream-buddies` read lists `Digimon Adventure` and all eight characters. Existing saved theme remains `pokemon` so the import does not replace the user's current selection.
- All implementation and import tasks are complete. The pack is available as a selectable theme; the previously saved theme remains unchanged.
- Native review could not run because `gentle-ai` is unavailable. The unit-test command failed during import, while direct pack validation and independent structural validation passed.
- Engram mirror remains pending because no memory persistence tool is exposed in this session.
