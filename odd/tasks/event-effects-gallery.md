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
- Forecast: about 560 authored changed lines, generated files excluded; delivery strategy: ask-on-risk.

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
- [ ] EFG-6 Give every Efectos card a clear, custom static illustration.
  - Route: delegated direct; poster artwork, iframe visibility during loading/stopping, and gallery regression coverage change together.
  - Authorized scope: `web/static/overlay_gallery.js`, `web/static/overlay_gallery.css`, `tests/test_overlay_gallery.cjs`, and this task document.
  - Acceptance: every card in Efectos has a recognizable, overlay-specific static illustration with no generic “Muestra estática” label; blank iframe content never covers the artwork; hover/focus still animates at most one card and preserves editor/LIVE behavior.
  - Checks: run `node tests/test_overlay_gallery.cjs` and `git diff --check`.
- EFG-6 evidence: the deterministic test was RED before implementation because the per-overlay artwork mapping was absent. The final gallery run passes all EFG-6 artwork and load-gating assertions and reports 24/26 overall; the remaining two failures are the recorded unrelated cache-version and timer-source expectations. `git diff --check` passed. Static art maps each Efectos key to a distinct SVG glyph and hue; iframe content stays hidden until the active preview finishes loading. No app/browser inspection was run.
- EFG-6 correction status: reopened after independent review found that nine cards added to Efectos were missing from `posterArtwork`: `point-drop`, `stream-buddies`, `chat-emojis`, `user-info`, `webcam-frame`, `talking-banner`, `announcement`, `timer`, and `fortune-wheel`. Added a distinct recognizable icon and hue pair for each. The exact-coverage test was not rerun per instruction; correction verification remains pending apart from the requested `git diff --check`.
- [x] EFG-7 Center and enlarge the active animation inside its catalog card.
  - Route: delegated direct; the catalog-only preview mode, its scoped effect styling, and deterministic preview test change together.
  - Authorized scope: `web/static/overlay_animation_widget.js`, `web/static/overlay_animations.css`, `tests/test_animation_preview.cjs`, and this task document.
  - Acceptance: active catalog animations fill the card preview area and appear centered; editor previews and LIVE effects keep their existing size and placement.
  - Checks: run `node tests/test_animation_preview.cjs` and `git diff --check`.
  - Evidence: RED produced 13/14 passing tests because catalog preview sizing left the frame's inherited transform in place. After implementation, `node tests/test_animation_preview.cjs` passed 14/14, including catalog-only iframe transform removal, centered caption, enlarged emblem, and unchanged editor transform. `git diff --check` passed.
- [x] EFG-8 Apply catalog sizing to widgets and scene environments.
  - Route: delegated direct; the generic widget, seasonal renderer, original-rain renderer, and shared deterministic gallery coverage need the same catalog-only iframe sizing behavior.
  - Authorized scope: `web/static/widgets.js`, `web/static/seasonal_overlay.js`, `web/static/rain_original.js`, `tests/test_overlay_gallery.cjs`, and this task document.
  - Acceptance: previews in Ambiente, Metas, Herramientas, and Favoritos use the full card viewport when `catalog=1`; the editor and LIVE views retain existing sizing and placement.
  - Checks: run `node tests/test_overlay_gallery.cjs` and `git diff --check`.
- EFG-8 evidence: the deterministic gallery assertion was RED at 24/27 because generic, seasonal, and original-rain renderers lacked the guarded reset. After implementation, the assertion passes and `node tests/test_overlay_gallery.cjs` reports 25/27 overall. Two existing unrelated failures remain: point-drop cache version expected `webcam-custom-1` versus template `overlay-loading-1`, and timer source expected `timerSource.append(sourceActions,code,sourceResolution)` while production appends only `sourceActions`. `git diff --check` passed.
- [x] EFG-9 Apply catalog sizing to special microphone and like-fountain previews.
  - Route: delegated direct; two dedicated preview renderers and deterministic gallery coverage need the same catalog-only frame sizing behavior.
  - Authorized scope: `web/static/voice_ripple_widget.js`, `web/static/like_fountain.js`, `tests/test_overlay_gallery.cjs`, and this task document.
  - Acceptance: Herramientas' microphone preview and Animaciones' Fuente de Me gusta fill their card previews when `catalog=1`; their editor and LIVE views retain current sizing.
  - Checks: run `node tests/test_overlay_gallery.cjs` and `git diff --check`.
  - Evidence: the expanded deterministic assertion was RED at 24/27 because the microphone and fountain renderers lacked catalog resets. After implementation, `node tests/test_overlay_gallery.cjs` reports 25/27 and the sizing assertion passes across all five renderer entry points. The two remaining failures are the existing point-drop cache-version expectation and timer-source append expectation documented above. `git diff --check` passed.

## Tasks (continued)

- [x] EFG-10 Remove the private-data badge and injected scene-editor button from Overlays, and add a dedicated scene-editor destination.
  - Route: delegated direct; the template, destination routing/menu policy, and creator bridge injection share one navigation change.
  - Authorized scope: `web/templates/index.html`, `web/static/shell.js`, `web/static/creator_bridge.js`, and this task document.
  - Acceptance: remove only the top-right `.overlay-signal` “VISTA PRIVADA / DATOS DE EJEMPLO” badge while preserving labels inside the editor preview; remove the injected “Abrir editor de escenas” button; add an “Editor de escenas” destination immediately below Animaciones in the Overlays submenu; keep `creator-suite` and `creator-scenes` outside `basicDestinations` so Preparar remains Full-mode-only; update relevant static asset cache versions.
  - Checks: `git diff --check`; no tests are authorized for this task.
  - Route trigger: coordinated route, template, and bridge behavior changes require reading and editing multiple non-trivial files.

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
- User approved distinct static thumbnails for every overlay in Efectos; EFG-6 replaces the placeholder art and hides blank iframe content until its preview has loaded.
- User reported the loaded gift animation is too small and pinned to the card’s upper-left; EFG-7 scopes centering and enlargement to catalog animation previews.
- EFG-8 complete: generic widgets, seasonal canvas effects, and original rain now remove the gallery’s half-scale iframe transform only when the URL has `catalog=1`. Ordinary editor and LIVE requests retain their existing frame styles.
- EFG-8 test-first evidence: the CJS gallery test was RED at 24/27 before source edits and GREEN for the new assertion afterward. The final exact gallery command reports 25/27 with the two existing unrelated failures documented above. `git diff --check` passed.
- User confirmed the same incomplete preview sizing affects Ambiente, Metas, Herramientas, and Favoritos; EFG-8 extends the catalog-only fit behavior to their widget routes.
- User reported that Herramientas' microphone and Fuente de Me gusta cards still appear incomplete; EFG-9 covers their dedicated preview renderers.
- EFG-9 complete: voice ripple resets its frame transform only for its `preview=1&catalog=1` sample mode, and like fountain resets only when `catalog=1`. Their LIVE paths remain unchanged.
- EFG-9 test-first evidence: the expanded CJS assertion was RED at 24/27 before the two renderer edits and GREEN for the catalog-sizing assertion afterward. The exact final gallery command reports 25/27 with the two recorded unrelated failures. `git diff --check` passed.
- EFG-7 complete: `catalog=1` adds a dedicated body class, removes the gallery iframe's inherited half-scale transform from that iframe only, centers catalog captions, and enlarges event emblems. Editor and LIVE widget sizing do not enter the catalog branch.
- EFG-7 test-first evidence: the focused CJS assertion was RED at 13/14 before source changes and GREEN at 14/14 afterward. `git diff --check` passed.
- User chose `Apilar hacia main`; the combined event-effects work unit is recorded in commit `5b82a0b` (`feat(overlays): complete effects gallery and previews`).
- Test-first applies if the existing preview tests can express the new effects without adding unrelated harnesses.
- RDD mode could not be read because the `gentle-ai` CLI is unavailable in this session; it remains untouched.
- Engram mirror: pending because Engram tools are unavailable in this session.
- EFG-10 Engram mirror: pending because Engram tools are unavailable in this session.
- EFG-10 complete: removed the top-right private-data badge and bridge-injected editor button; added the “Editor de escenas” destination below Animaciones with its own active navigation state; preserved editor-preview labels and the Full-mode allowlist; bumped the creator bridge and shell asset cache keys. `git diff --check` passed (Git emitted only existing LF-to-CRLF working-copy warnings). Tests were not run as instructed.
- EFG-6 correction: added distinct artwork icon and hue pairs for the nine cards added to Efectos. `git diff --check` passed; the exact artwork-coverage test was not rerun.
- Local main integration: fast-forwarded `main` from `e53f02c` to `5b82a0b`, integrating the only local branch reported by `git branch --no-merged main` (`codex/event-effects-gallery`). No remote was fetched or pushed.
- RDD assessment and status were unavailable because the `gentle-ai` CLI is not installed in this session; no review receipt is claimed.

## Next step

The previewable effects are integrated into local `main`. Open TikReader → Overlays → Efectos to inspect them. A visual screenshot, RDD status, and the Engram mirror remain pending as recorded above.
