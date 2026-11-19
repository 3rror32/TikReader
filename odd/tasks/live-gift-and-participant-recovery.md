# Live gift and participant recovery

## Objective
Restore the roses from the same TikTok LIVE after a reconnect, and make the live participant visible when TikTok has exposed that user to the app.

## Problem and rationale
The user reported that roses were not recovered and a person from the live was not added. Current recovery is gated on exact room identity and a non-empty `client.room_id`; participant records are based on observed TikTok events and expire after three minutes. Investigate the connect/reconnect and participant publication paths, then fix the supported behavior without implying a complete viewer roster.

## Scope and constraints
- Authorized scope: same-room gift recovery and publication of observed live participants.
- Keep recovery scoped to the same channel and room; do not import gifts from a different live.
- Do not change or discard pre-existing user modifications in the worktree.
- Engram task mirror is pending because no memory provider is available in this session.
- Delivery strategy: ask-on-risk (default); forecast is below the ~400-line slice budget.

## Tasks
- [x] LGPR-1 — Correct same-room rose recovery when the connection event exposes the room ID but the client property is unavailable. Route: delegated direct; trigger: the connect callback and recovery archive flow must be changed with regression coverage. Acceptance: event room ID is used as fallback, same-room gifts restore once, and other rooms remain excluded. Check: `python -m unittest discover -s tests -p test_server.py`.
- [x] LGPR-2 — Capture names available in supported viewer and like events so those users reach the existing participant view. Route: delegated direct; trigger: multiple TikTok event callbacks and identity extraction feed the shared participant publisher. Acceptance: named contributors/likers and users with supported public ID fields are observed; count-only viewer updates remain anonymous; the UI does not claim a complete roster. Check: `python -m unittest discover -s tests -p test_server.py`.

## Progress and verification
- 2026-11-18: CodeGraph and a read-only explorer found the room-ID fallback gap in the connect callback. The participant view already renders updates; viewer-rank/seat user records and like users are not observed, and `observe_participant` accepts fewer public ID fields than comment ingestion.
- Native RDD status and risk assessment are unavailable because `gentle-ai` is not on PATH; status is unknown. No review transaction was started.
- LGPR-1: the registered ConnectEvent callback failed to invoke recovery in both new fallback cases before the fix. The callback now uses the event room ID when the client returns no ID or its getter raises. An available client room ID retains priority.
- LGPR-1 verification: `python -m unittest discover -s tests -p test_server.py` passed 55 of 57 tests, including the callback and same-room archive checks. `test_tiktok_comment_callback_logs_exception_without_event_content` and `test_page_has_only_real_connection_controls` also failed when run against commit `1234204`. Verification used the project virtual environment and an isolated temporary data directory. `git diff --check` passed. Native risk assessment unavailable.
- LGPR-1 work-unit commit: `9817f9f` (47 additions, including the feature document).
- LGPR-2: two regressions initially failed. The fake-client callbacks emitted no named viewers or likers, and comments lost alternate public usernames. Both regressions passed after using the public account fields, observing named likes, and batching rank and seat contributors into one participant update per event. Anonymous events and internal IDs produce no participant rows, and viewer records do not create join events.
- LGPR-2 verification: `python -m unittest discover -s tests -p test_server.py` passed 57 of 59 tests after refactoring. The same two failures were observed on `1234204`. Native risk assessment unavailable.

## Next step
Parent spot check and independent verification are pending.
