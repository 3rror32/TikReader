# Interface motion independent of Windows

## Objective

Make TikReader's explicit interface motion selection control interface animation independently of Windows `prefers-reduced-motion`.

## Problem and why

The selected `subtle` or `expressive` level is currently overridden by the Windows reduced-motion preference in both JavaScript and CSS. This makes the visible selection misleading and prevents users from choosing interface motion explicitly.

## Scope and constraints

- Make `subtle` and `expressive` enable interface motion regardless of the Windows preference.
- Make `reduced` disable interface motion.
- Preserve legacy stored-value mappings (`off` to `reduced`, `on` and unknown values to `subtle`).
- Update Spanish status copy so it describes TikReader's selected level without claiming Windows overrides it.
- Preserve independent overlay behavior and other motion safety behavior.
- Use strict RED → GREEN → REFACTOR with the exact focused test commands.
- Do not modify files outside the authorized surfaces; do not push.
- Engram mirror: pending because no Engram memory tools are available in this session.

## Authorized scope

- `web/static/sidebar.js`
- `web/static/motion_system.js`
- `web/static/motion_system.css`
- `tests/test_sidebar_navigation.cjs`
- `tests/test_motion_system.cjs`
- `odd/tasks/interface-motion-independent-windows.md`

## Acceptance criteria

- Windows reduced-motion does not disable `subtle` or `expressive` interface animation.
- Selecting `reduced` disables interface animation.
- Legacy values retain their existing mapping.
- Status copy follows the selected level and does not say Windows overrides TikReader.
- Both prescribed test commands pass; `git diff --check` passes; changed logic is structurally read back.
- Implementation and task evidence are recorded in two Conventional Commit work units, with no push.

## Tasks

- [x] MOTION-1 — Add regression coverage, implement explicit motion selection independently of Windows, verify, and commit the implementation.

## Route and estimate

- Route: delegated direct.
- Trigger evidence: preparation spans the sidebar, motion controller, stylesheet, and two test files; at least two non-trivial implementation files are required.
- Authored-line forecast: approximately 150 lines across implementation, tests, and this document; generated files excluded.
- Delivery strategy: `ask-on-risk`.

## Verification plan

- RED, GREEN, and final focused run: `node --test tests/test_sidebar_navigation.cjs`
- RED, GREEN, and final focused run: `node --test tests/test_motion_system.cjs`
- Before implementation commit: `git diff --check` and bounded structural readback of changed logic.
- After the implementation commit, record its identity here, then commit this evidence update separately.

## Progress

- Exploration confirmed the Windows override in `sidebar.js`, `motion_system.js`, and the unconditional reduced-motion block in `motion_system.css`.
- RED observed before implementation: sidebar test failed 1/15 on the Windows-gated `motionAllowed` expectation; motion test failed 4/9 on the unconditional CSS override, OS-gated disclosure, and explicit reduced-selection cancellation behavior.
- GREEN observed after implementation and harness cleanup: `node --test tests/test_sidebar_navigation.cjs` passed 15/15; `node --test tests/test_motion_system.cjs` passed 9/9.
- One intermediate post-implementation run exposed test-harness assumptions about `Element.closest` and the removed OS change listener; a follow-up run exposed one remaining stale helper call. Both were corrected, and the final exact commands pass.
- `git diff --check` passed. Structural readback confirmed that only an explicit reduced selection sets the reduced classes/data state; the global Windows media override is absent.
- Implementation work unit committed as `f4dc63f43aadbbd2d90b0e97171f323bd1633383` (`feat(motion): honor TikReader motion selection`); it includes the task document, tests, and behavior.
- Engram mirror pending; no memory tool was available.
- Next step: commit this task-document evidence update as a small documentation work unit.
