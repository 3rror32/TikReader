# Optional Pixel FX Overlay

## Objective

Add a distinct, optional Pixel FX overlay to the animation gallery. Support several selectable PixelFX animations and a custom pixel effect with directly editable appearance and timing controls.

## Problem and why

The animation gallery lacks a separate pixel art overlay that streamers can layer alongside their existing overlays. The new source should offer recognizable PixelFX presets and a customizable mode, with a transparent preview and the same event protections used by other animations.

## Scope and constraints

- Add a dedicated, independently selectable/enableable `pixel-fx` animation to Overlays > Animaciones and the existing `OverlayAnimations` event path.
- Provide at least three distinct PixelFX presets and a custom pixel effect mode.
- Custom controls include palette/color, size, intensity/density, and duration.
- Keep all existing animations and Stream Buddies character sprites unchanged unless selected by the user.
- Keep the browser source transparent and usable at standard OBS canvas dimensions.
- Vendor only the minimum PixelFX runtime and selected effect sources, with required license attribution.
- Provide a replayable preview and test action without requiring a live stream.
- Preserve scene filtering, emergency mute, event deduplication, cooldowns, and existing queue behavior.
- Do not install packages, add unrelated effects/UI, modify other files, push, or create a pull request.

## Authorized scope

`odd/tasks/pixelfx-overlay.md`, `app/overlay_animations.py`, `web/templates/animation_widget.html`, `web/static/overlay_animation_renderer.js`, `web/static/overlay_animation_widget.js`, `web/static/overlay_animation_defaults.js`, `web/static/overlay_animation_controls.js`, `web/static/overlay_gallery.js`, `web/static/overlay_animations.css`, `tests/test_overlay_animations.py`, `tests/test_animation_preview.cjs`, `tests/test_overlay_frontend_build.py`, and `web/static/vendor/pixelfx/`.

## Task checklist

- [x] PF-1 Inspect the fetched PixelFX UI effects and select Confetti, Coin Collect, and Achievement with the minimal required core modules and upstream notices.
- [x] PF-2 Add a dedicated optional `pixel-fx` animation with existing event protections, transparent rendering, and editable custom options.
- [x] PF-3 Add gallery selection, controls, and replay/test preview; PixelFX is loaded only by `pixel-fx` and is absent from the existing `coins` animation.
- [x] PF-4 Add focused regression coverage and run the available checks. Candidate was reviewable; verification reopened for PF-5 and PF-6; both bounded corrections are complete and passed the requested checks. Chain strategy selected: feature-branch-chain; work-unit commit: `57cb351`.
- [x] PF-5 Address independent review: make configured duration control PixelFX simulation time and align confetti intensity with the advertised 1-100 range. Verification reopened because review found the simulation stopped at each preset's fixed metadata duration and confetti clamped below the control's lower range.
- [x] PF-6 Align the Pixel FX browser input minimum with the 1-100 intensity range. RED was reproduced in the preview test, then the conditional min was fixed and all 11 preview tests passed.

## Acceptance criteria

- PixelFX is a separate optional gallery animation, enabled and configured independently of `coins` and other effects.
- At least three distinct effects are selectable; custom mode exposes color/palette, size, density/intensity, and duration.
- A configured event uses the existing scene, emergency, dedupe, and cooldown protections.
- `/widget/animation-pixel-fx?preview=1` can replay/test the transparent effect without live event input.
- The browser source leaves the canvas transparent and does not depend on runtime network requests.
- PixelFX attribution/license terms accompany the vendored source.
- The focused overlay and applicable frontend checks complete; the work is ready for a work-unit commit on `experiment/pixelfx-stream-buddies` after chain-strategy selection.

## Route and estimate

- Route: delegated direct.
- Trigger evidence: implementation spans the Python event configuration, gallery controls and selection, preview renderer/template, focused tests, and multiple vendored effects; reading that prepares the multi-file write belongs with the single writer.
- Forecast: approximately 2,200 authored changed lines, including three PixelFX effect modules, required runtime/core source, gallery controls, backend settings, integration, and tests; generated files are excluded. The pre-correction measured candidate was approximately 2,191 additions plus deletions, including 2,045 vendored lines; PF-5 adds a small bounded runtime and regression-test correction.
- Delivery strategy: ask-on-risk; selected chain strategy: feature-branch-chain. This forecast exceeds the approximately 400-line slice threshold.

## Checks and progress

- Relevant check: `python -m unittest discover -s tests -p test_overlay_animations.py` - PASS, 36 tests.
- Preview check: `node --test tests/test_animation_preview.cjs` - PASS, 11 tests, including runtime-readiness replay and custom controls.
- Frontend structural check: direct invocation of all five functions in `tests/test_overlay_frontend_build.py` - PASS. `pytest` was unavailable (`No module named pytest`); no package was installed.
- JavaScript syntax: `node --check` passed for the PixelFX runtime, three selected effects, and changed overlay scripts. After final trailing-newline normalization, `git diff --check` passed; Git emitted only configured LF-to-CRLF normalization warnings. PF-5 and PF-6 focused checks passed after normalization: 36 Python overlay tests, 11 preview CJS tests, and syntax checks for the adjusted runtime, presets, controls, and vendor modules.
- Test-first: the new API and preview regression cases were observed RED before implementation, then GREEN in the focused check.
- Engram mirror: pending; no memory tool is available in this session.
- Verification status: all scoped implementation and review corrections are complete and verified; work-unit commit `57cb351` is on `experiment/pixelfx-stream-buddies`. OBS runtime use has not been exercised. RDD remains unknown because the gentle-ai command was unavailable. The `work-unit-commits` skill file was unavailable after the targeted search; frontend-design was loaded and applied. Engram mirror remains pending because no memory tool is available.

## Next step

Review the committed branch locally. Any future PR slices should follow the selected `feature-branch-chain` strategy; do not push or open a PR without explicit user instruction.
