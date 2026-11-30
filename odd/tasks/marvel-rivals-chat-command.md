# Marvel Rivals chat character command

## Objective

Allow an eligible TikTok donor to select a Marvel Rivals Stream Buddy by writing a chat command such as `!Marvel Spiderman`.

## Problem and rationale

Stream Buddies currently lets eligible donors select a Pokémon with `!pokemon <name-or-number>`. Marvel Rivals has a catalog of named characters but no equivalent chat command.

## Scope and constraints

- Parse `!marvel <character>` case-insensitively and match against the built-in Marvel Rivals catalog.
- Accept ordinary name variations such as `Spiderman` for the catalog character `Spider-Man`.
- Preserve the existing donor eligibility, per-session choice, and persistence behavior.
- Do not change the default assignment behavior or package selection behavior.

## Tasks

- [x] MRCC-1 Add Marvel Rivals chat selection through the existing comment flow.
  - Route: delegated direct; two non-trivial implementation files are involved.
  - Authorized scope: `app/stream_buddies.py`, `app/server.py`.
  - Acceptance: an eligible donor's valid `!Marvel <name>` command selects the matching `marvel-rivals-<slug>` character; invalid names, unrelated commands, and ineligible users do not change their selection.
  - Checks: structural readback of the changed flow and diff. Automated tests are not run under the current instruction.

## Progress and verification

- Status: implemented.
- Work-unit commit: `a70cbe3` (`feat(stream-buddies): add Marvel Rivals chat selection`).
- Verification evidence: `app/server.py` invokes the Marvel selection handler only for normalized TikTok identities, alongside the existing Pokémon selection call. `app/stream_buddies.py` accepts `!marvel <name>`, checks the existing donor set, resolves names against `MARVEL_RIVALS` after case and punctuation normalization, then updates and persists the identity's current choice. Structural readback confirmed invalid commands/names and ineligible handles return without changing the choice; the existing session reset and room persistence paths remain in use. Automated tests were not run under the task instruction.
- Engram mirror: pending because Engram tools are unavailable in this session.

## Next step

Engram mirror remains pending until its tools are available.
