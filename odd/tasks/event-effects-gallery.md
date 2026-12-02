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
- Repeat catalog samples after each preview finishes so the effect cards stay animated; do not alter LIVE event timing.
- Keep catalog preview work light: show static placeholders by default and animate at most one card when the visitor explores it.
- Use expressive squash-and-stretch, bounce, lighting, and particles; do not depend on character art.
- Respect reduced-motion settings and existing overlay lifecycle cleanup.
- Do not fetch or push remote refs.
- Forecast: about 360 authored changed lines, generated files excluded; delivery strategy: ask-on-risk.

## Tasks

- [x] EFG-1 Separate short event reactions from continuous effects in the Overlays catalog.
  - Route: delegated direct; this requires catalog and UI-copy changes across an existing visual flow.
  - Authorized scope: `web/static/overlay_gallery.js`.
  - Acceptance: Efectos presents transient event reactions, while the existing ambient overlays remain clearly identifiable; existing reactions remain selectable and previewable.
  - Checks: focused structural readback and existing preview behavior.
- [x] EFG-2 Add three original event effects with private sample previews.
  - Route: delegated direct; the renderer, settings, backend event registration, styles, and tests share one behavior.
  - Authorized scope: `app/overlay_animations.py`, `web/static/overlay_animation_controls.js`, `web/static/overlay_animation_defaults.js`, `web/static/overlay_animation_renderer.js`, `web/static/overlay_animation_widget.js`, `web/static/overlay_animations.css`, `tests/test_overlay_animations.py`, `tests/test_animation_preview.cjs`.
  - Acceptance: all three effects appear in Efectos, map to gift/like/goal, render in private previews, and preserve reduced-motion and cleanup behavior.
  - Checks: focused backend and preview checks, ensure goal particles start inside the viewport, then inspect the private preview in the app.
- [x] EFG-3 Keep event-effect catalog cards animated with automatic private preview replay.
  - Route: delegated direct; the preview lifecycle and its focused deterministic test both change.
  - Authorized scope: `web/static/overlay_animation_widget.js`, `tests/test_animation_preview.cjs`, and this task document.
  - Acceptance: catalog samples replay after the current animation completes, never overlap, stop with the iframe lifecycle, and never poll or dispatch LIVE events; ordinary LIVE overlays remain event-triggered.
  - Checks: test replay and non-overlap behavior, run `node tests/test_animation_preview.cjs`, and run `git diff --check`.
- [x] EFG-4 Limit moving previews to the card the visitor is exploring.
  - Route: delegated direct; preview-card interactions and their deterministic gallery test change together.
  - Authorized scope: `web/static/overlay_gallery.js`, `tests/test_overlay_gallery.cjs`, and this task document.
  - Acceptance: cards begin as static placeholders; hover/focus starts a card preview; leaving or switching cards stops it; no more than one card preview runs at once. The selected editor preview and LIVE effects retain their current behavior.
  - Checks: focused gallery interaction test and `git diff --check`.
- [x] EFG-5 Restore a visible static preview when card animation stops.
  - Route: delegated direct; the card preview lifecycle, resting-state styling, and deterministic gallery test change together.
  - Authorized scope: `web/static/overlay_gallery.js`, `web/static/overlay_gallery.css`, `tests/test_overlay_gallery.cjs`, and this task document.
  - Acceptance: leaving or switching from a card returns it to a visible, nonblank static preview; hover/focus still activates at most one moving iframe; editor and LIVE previews remain unchanged.
  - Checks: run `node tests/test_overlay_gallery.cjs` and `git diff --check`.

## Progress and verification

- Project map: existing Efectos catalog destination is in `web/static/overlay_gallery.js`; current event reactions are registered by `OverlayAnimations` and rendered in `web/static/overlay_animation_renderer.js`.
- EFG-1 complete: `Efectos` now separates brief LIVE reactions from clearly labeled continuous ambience; the custom GIF/video option remains in `Animaciones`. Structural readback passed. `node tests/test_animation_preview.cjs` passed (11/11); `git diff --check` passed. Work-unit commit: `1e160fa` (`refactor(overlays): organize event effects gallery`).
- EFG-2 implementation: registered gift surprise, like burst, and goal celebration, with toy-like dimensional forms, bounce and squash motion, particles, reduced-motion CSS, and existing scene cleanup. The private catalog preview uses sample data and does not poll LIVE events. Test-first RED was observed: the CJS assertion failed before implementation and Python reported all three missing registrations (37-test run); after implementation, both focused suites passed. PowerShell required `$env:PYTHONPATH='app;tests'` for the requested unittest command to import app modules.
- EFG-2 verification follow-up: the independent verifier found goal celebration particles inherited `top:100%`, leaving the falling effect below the viewport. The CSS now starts them at `top:-15%`, matching the existing goal particle trajectory. The focused preview test passed again after the correction.
- EFG-2 checks: `python -m unittest discover -s tests -p "test_overlay_animations.py" -v` passed (37 tests) with `$env:PYTHONPATH='app;tests'`; `node tests/test_animation_preview.cjs` passed (12/12) after the correction; `git diff --check` passed. A visual screenshot was not available: the existing TikReader window was minimized and the browser access host was unavailable, so no second runtime was started.
- EFG-2 work-unit commit: `d1ab980` (`feat(overlays): add expressive event effects`).
- User approved EFG-3: repeat sample previews automatically every few seconds while preserving event-triggered LIVE behavior.
- EFG-3 complete: catalog previews now replay the sample 2.2 seconds after the current effect finishes. The queue stays serial, pagehide cancels the current render and clears the replay timer, and catalog mode does not create polling intervals or fetch LIVE events. Non-catalog previews retain their existing behavior.
- EFG-3 test-first evidence: the new deterministic timer test failed before implementation because no replay timer was scheduled after completion. `node tests/test_animation_preview.cjs` passed after implementation (13/13); `git diff --check` passed.
- EFG-3 work-unit commit: `7376c30` (`fix(overlays): replay catalog effect previews`).
- User approved EFG-4: show static card placeholders and animate only the card being explored, one at a time.
- EFG-4 complete: catalog card iframes start at `about:blank`; pointer hover or keyboard focus starts the matching preview. Switching/leaving, filtering, category changes, editor selection, offscreen visibility, tab hiding, and iframe removal stop the active card preview. The selected editor iframe remains on its existing path.
- EFG-4 test-first evidence: the interaction test failed before implementation because lifecycle helpers were absent. After implementation, the new card interaction test and existing microphone-card interaction test pass. `node tests/test_overlay_gallery.cjs` reports 23/25 passing; two unrelated existing assertions still fail: the cache-version test expects `webcam-custom-1` while `index.html` uses `overlay-loading-1`, and the timer source test expects `timerSource.append(sourceActions,code,sourceResolution)` while the current source appends only `sourceActions,code`. `git diff --check` passed.
- EFG-4 work-unit commit: `916e16c` (`perf(overlays): limit catalog preview animations`).
- User reported that stopped card iframes leave blank panels instead of a visible resting preview; EFG-5 reopens catalog preview work to restore that static resting state.
- EFG-5 complete: every non-compact catalog card has a styled, non-animated poster below its iframe. The poster remains visible at rest and returns when the moving preview stops; gift, like, and goal cards use distinct static artwork. The one-active-preview rule and editor/LIVE paths remain unchanged.
- EFG-5 test-first evidence: the regression assertion failed before implementation because catalog cards had no static poster. The final `node tests/test_overlay_gallery.cjs` run passes the new interaction/poster test and reports 23/25 overall. The two existing unrelated failures remain: point-drop expects cache version `webcam-custom-1` while the template uses `overlay-loading-1`, and timer source expects `timerSource.append(sourceActions,code,sourceResolution)` while production appends only `sourceActions,code`. `git diff --check` passed.
- EFG-5 work-unit commit: `cee87f7` (`fix(overlays): restore static card previews`).
- Test-first applies if the existing preview tests can express the new effects without adding unrelated harnesses.
- RDD mode could not be read because the `gentle-ai` CLI is unavailable in this session; it remains untouched.
- Engram mirror: pending because Engram tools are unavailable in this session.

## Next step

The previewable effects are ready in the feature branch. Open TikReader → Overlays → Efectos to inspect them. A visual screenshot, RDD status, and the Engram mirror remain pending as recorded above.
