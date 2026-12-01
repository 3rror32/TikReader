# Event effects gallery

## Objective

Make brief LIVE reactions easier to find and add three polished, previewable effect designs.

## Problem and why

The Overlays catalog already has an Efectos destination for ambient visuals, while short event reactions are grouped under Animaciones. The user wants to explore expressive, cartoon-like effects and preview their appearance before deciding which to keep.

## Scope and constraints

- Keep Efectos as the catalog destination and distinguish its short event reactions from continuous ambience.
- Move Pixel FX and the relevant event-reaction overlays into the Efectos destination without changing their behavior.
- Add three original, transient effects: gift surprise (gift), like burst (like), and goal celebration (goal).
- Make each effect previewable with sample data from the private catalog preview; preview must not dispatch a LIVE event.
- Use expressive squash-and-stretch, bounce, lighting, and particles; do not depend on character art.
- Respect reduced-motion settings and existing overlay lifecycle cleanup.
- Do not fetch or push remote refs.
- Forecast: about 300 authored changed lines, generated files excluded; delivery strategy: ask-on-risk.

## Tasks

- [x] EFG-1 Separate short event reactions from continuous effects in the Overlays catalog.
  - Route: delegated direct; this requires catalog and UI-copy changes across an existing visual flow.
  - Authorized scope: `web/static/overlay_gallery.js`.
  - Acceptance: Efectos presents transient event reactions, while the existing ambient overlays remain clearly identifiable; existing reactions remain selectable and previewable.
  - Checks: focused structural readback and existing preview behavior.
- [ ] EFG-2 Add three original event effects with private sample previews.
  - Route: delegated direct; the renderer, settings, backend event registration, styles, and tests share one behavior.
  - Authorized scope: `app/overlay_animations.py`, `web/static/overlay_animation_controls.js`, `web/static/overlay_animation_defaults.js`, `web/static/overlay_animation_renderer.js`, `web/static/overlay_animation_widget.js`, `web/static/overlay_animations.css`, `tests/test_overlay_animations.py`, `tests/test_animation_preview.cjs`.
  - Acceptance: all three effects appear in Efectos, map to gift/like/goal, render in private previews, and preserve reduced-motion and cleanup behavior.
  - Checks: focused backend and preview checks, then inspect the private preview in the app.

## Progress and verification

- Project map: existing Efectos catalog destination is in `web/static/overlay_gallery.js`; current event reactions are registered by `OverlayAnimations` and rendered in `web/static/overlay_animation_renderer.js`.
- EFG-1 complete: `Efectos` now separates brief LIVE reactions from clearly labeled continuous ambience; the custom GIF/video option remains in `Animaciones`. Structural readback passed. `node tests/test_animation_preview.cjs` passed (11/11); `git diff --check` passed.
- Test-first applies if the existing preview tests can express the new effects without adding unrelated harnesses.
- RDD mode could not be read because the `gentle-ai` CLI is unavailable in this session; it remains untouched.
- Engram mirror: pending because Engram tools are unavailable in this session.

## Next step

Implement EFG-2, run the focused backend and preview checks, and inspect the private visual previews.
