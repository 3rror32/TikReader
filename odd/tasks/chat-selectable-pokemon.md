# Chat-selectable Pokémon

## Objective
Let a viewer who has donated during the current TikTok LIVE choose a companion Pokémon by chat command, and expand the available Pokédex to entries 001–150 with local sprites.

## Problem and rationale
Stream Buddies currently assigns each participant a random character from a roster of 16. The user wants viewers to choose their Pokémon through chat after donating and wants the first 150 National Pokédex entries available in the overlay.

## Scope and constraints
- Authorized scope: recognize a chat command for a current-live donor, persist the selected species for that live participant, publish it to the existing Stream Buddies state, and add local sprites for Pokédex entries 001–150.
- Use public PokeAPI sprite files from `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/{id}.png`; the user explicitly authorized unauthenticated HTTPS downloads to `assets/sprites/pokemon-150/`.
- A gift during the current live qualifies the viewer. Permit one species choice per live; a repeated command may update that choice.
- Preserve random assignment for participants who have not selected a species and existing live settings/layout behavior.
- Do not alter pre-existing user modifications in the worktree.
- Engram task mirror is pending because no memory provider is available in this session.
- Delivery strategy: ask-on-risk (default); estimated authored source/test changes are below the ~400-line slice budget; binary sprites are excluded.

## Tasks
- [x] CSP-1 — Add the donor-gated chat selection command and make Pokédex entries 001–150 available in the existing friends overlay. Route: delegated direct; trigger: this behavior spans server event handling, character state/data, frontend rendering, tests, and sprite assets. Acceptance: a current-live donor can select a species by chat, the choice appears for that participant in the overlay, repeated selection updates it, non-donors cannot claim a choice, random fallback continues for everyone else, and all 150 local sprites resolve. Checks: focused Stream Buddies server and frontend tests; sprite ID/count and file-resolution check; `git diff --check`.

## Progress and verification
- 2026-11-18: CodeGraph mapping confirmed that chat comments are routed by `app/server.py`, character assignment and donor lookup live in `app/stream_buddies.py`, and the browser overlay resolves its roster in `web/static/stream_buddies.js`. The checked-in animated walk/idle art covers only 16 Pokémon. The authorized PokeAPI sprites are static images, so the renderer must support them without breaking animated local characters.
- Native RDD status and risk assessment are unavailable because `gentle-ai` is not on PATH; status is unknown. No review transaction was started.
- After any TikTok gift, type `!pokemon Ivysaur` or `!pokemon 002` in chat. A later valid command changes the same companion. The command matches the public TikTok account and works with every theme. Confirmed room identity allows SQLite to restore a choice on reconnect.
- Sprites for IDs 1–150 come from the public [PokéAPI sprites collection](https://github.com/PokeAPI/sprites). Pokémon artwork and characters belong to their respective owners. The overlay uses the existing animated sheets for the 12 overlapping species and retains the four animated companions from later generations.
- RED: Python reported two missing methods and a roster of 16 instead of 154. Node reported a walk-sheet URL for a species that uses a static sprite.
- GREEN: `python -m unittest discover -s tests -p test_stream_buddies.py` passed all 13 cases with the project venv and `PYTHONPATH=app`. `node tests/test_stream_buddies.cjs` passed all 7 cases. `git diff --check` passed.
- Verified the complete ID set, PNG structure and 96 × 96 dimensions for all 150 downloaded sprites. A local Flask smoke check exercised the real gift and chat handlers, rejected a nickname collision, changed Ivysaur to Pikachu in the live feed and served all 150 sprite URLs as PNGs.
- Work-unit commit `18e90ac` contains 156 task files and 249 authored changed lines. Delivery strategy remains `ask-on-risk` below the 400-line slice budget.
- Independent verification found that reconnecting after more than 100 gifts dropped eligibility for earlier donors. Correction commit `8631563` restores distinct verified handles from all archived gifts in the confirmed room. Display history still loads the 100 most recent distinct gifts. Historical entries containing only a nickname confer no eligibility.
- The 101-gift reconnect regression first reproduced the earliest donor's rejection, then passed after the correction. It checks another room, a nickname-only gift and the selected species in the overlay feed. Stream Buddies passed 13 Python cases and 7 Node cases. `git diff --check` passed.
- `python -m unittest discover -s tests -p test_server.py` completed with Windows loopback available. It passed 57 of 59 cases, including the reconnect regression. The two previously reported failures were `test_tiktok_comment_callback_logs_exception_without_event_content` and `test_page_has_only_real_connection_controls`. The sandboxed attempt stalled while asyncio opened its local socket pair and was stopped.

## Next step
Functional checks are complete. The Engram mirror and native review remain unavailable in this session.
