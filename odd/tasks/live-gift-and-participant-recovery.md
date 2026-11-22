# Live gift and participant recovery

## Objective
Restore donations and their overlay totals from the same TikTok LIVE after a reconnect, and make the live participant visible when TikTok has exposed that user to the app.

## Problem and rationale
The user reported that roses were not recovered and a person from the live was not added. Current recovery is gated on exact room identity and a non-empty `client.room_id`; participant records are based on observed TikTok events and expire after three minutes. Investigate the connect/reconnect and participant publication paths, then fix the supported behavior without implying a complete viewer roster.

## Scope and constraints
- Authorized scope: same-room donation/gift recovery into history, counters and overlays, plus publication of observed live participants.
- Keep recovery scoped to the same channel and room; do not import gifts from a different live.
- Do not change or discard pre-existing user modifications in the worktree.
- Engram task mirror is pending because no memory provider is available in this session.
- Delivery strategy: ask-on-risk (default); forecast is below the ~400-line slice budget.

## Tasks
- [x] LGPR-1 — Correct same-room rose recovery when the connection event exposes the room ID but the client property is unavailable. Route: delegated direct; trigger: the connect callback and recovery archive flow must be changed with regression coverage. Acceptance: event room ID is used as fallback, same-room gifts restore once, and other rooms remain excluded. Check: `python -m unittest discover -s tests -p test_server.py`.
- [x] LGPR-2 — Capture names available in supported viewer and like events so those users reach the existing participant view. Route: delegated direct; trigger: multiple TikTok event callbacks and identity extraction feed the shared participant publisher. Acceptance: named contributors/likers and users with supported public ID fields are observed; count-only viewer updates remain anonymous; the UI does not claim a complete roster. Check: `python -m unittest discover -s tests -p test_server.py`.
- [ ] LGPR-3 — Reconcile recovered same-room donation quantities into every overlay counter that reads current-session gifts. Route: delegated direct; trigger: recovery currently publishes gift history and backfills the bank but skips live gift counters and can skip an archived quantity if the same gift ID arrived first after reconnect. Acceptance: donor, coin and per-gift overlay totals reflect recovered units; repeated recovery and live/recovery overlap do not double count; recovered history does not replay gameplay actions or duplicate alerts. Check: `python -m unittest discover -s tests -p test_server.py`.

## Progress and verification
- 2026-11-18: CodeGraph and a read-only explorer found the room-ID fallback gap in the connect callback. The participant view already renders updates; viewer-rank/seat user records and like users are not observed, and `observe_participant` accepts fewer public ID fields than comment ingestion.
- Native RDD status and risk assessment are unavailable because `gentle-ai` is not on PATH; status is unknown. No review transaction was started.
- LGPR-1: the registered ConnectEvent callback failed to invoke recovery in both new fallback cases before the fix. The callback now uses the event room ID when the client returns no ID or its getter raises. An available client room ID retains priority.
- LGPR-1 verification (writer report): `python -m unittest discover -s tests -p test_server.py` passed 55 of 57 tests, including the callback and same-room archive checks. `test_tiktok_comment_callback_logs_exception_without_event_content` and `test_page_has_only_real_connection_controls` also failed when run against commit `1234204`. Verification used the project virtual environment and an isolated temporary data directory. `git diff --check` passed. Native risk assessment unavailable.
- LGPR-1 work-unit commit: `9817f9f` (47 additions, including the feature document).
- LGPR-2: two regressions initially failed. The fake-client callbacks emitted no named viewers or likers, and comments lost alternate public usernames. Both regressions passed after using the public account fields, observing named likes, and batching rank and seat contributors into one participant update per event. Anonymous events and internal IDs produce no participant rows, and viewer records do not create join events.
- LGPR-2 verification (writer report): `python -m unittest discover -s tests -p test_server.py` passed 57 of 59 tests after refactoring. The same two failures were observed on `1234204`. Native risk assessment unavailable.
- LGPR-2 work-unit commit: `05b19bb` (94 additions and 34 deletions). Both work-unit commits total 175 authored changed lines, including tests and tracking.
- User clarified the expected outcome: archived donations must also restore overlay totals, and the live participant must be visible. Existing investigation confirms the point-drop bank and gift feed already backfill; live per-gift and coin counters do not. Extend scope to those counters and reconcile recovery/live overlap without replaying historical actions.
- Independent verification and parent spot check: both reran the suite with the project virtual environment and isolated data, but stalled in fake-client startup. The verifier observed 10 passes and one unnamed failure before the stall; the parent observed `...F.......` after 30 seconds. Both were interrupted. The verifier reproduced `WinError 10013` on a local loopback socket. The two reported baseline failure names were not confirmed by these later runs.
- Engram mirror remains pending because no memory provider was available. Native review remains unavailable because `gentle-ai` is not on PATH; no review transaction was started.

## Next step
LGPR-3 is the active task. Reconcile recovered gift totals into current-session overlay counters without replaying historical actions, then verify the targeted recovery paths. Rerun the full server suite outside the restricted socket environment and synchronize the Engram mirror when a memory provider is available.
