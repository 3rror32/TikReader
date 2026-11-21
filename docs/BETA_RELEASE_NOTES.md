# TikReader 1.0.0.10 Beta — release notes draft

This beta feature overview does not certify the installer or real-broadcast integrations. See the known limitations and validation checklist before installation.

## Windows package

Local build: `release/TikReader-1.0.0.10-Beta-Setup.exe` for Windows 10/11 x64. This installer is **unvalidated**, has dirty source provenance, and is not ready for public release. The packaging configuration includes an isolated Python runtime, PySide6/Qt WebEngine, and the Spanish Vosk caption model. Optional Kokoro voices download separately; custom RVC requires separate preparation.

## Package verification

A local build completed with these recorded artifact facts:

- Installer size: **554,073,997 bytes**.
- SHA-256: `9F6E8883ABA746F40FA997639D6F19B758983D610F659CB9CFE6CE198DB805CE`.
- Build log: `release/build-installer-20261118-095833-111.log`.
- Package ID: `a2ed10cff834765e50a6d5e05b1e13f38a016e20510635fd220580e0bc2ba2a0`.
- Distribution manifest: source revision `98f3ee3`, with `source_dirty:true`.

The official build regenerated tracked `web/static/build/broadcast.css`, `web/static/build/broadcast.js`, and `web/static/build/controlCenter.js`. A decision to commit those generated assets and rebuild for clean provenance remains pending. The current installer does not establish a final source-matched candidate.

No tests, validation, QA, upload, tag, or publication ran. Distributed-source comparison, packaged-runtime checks, clean-Windows checks, and hosted CI results remain pending. Earlier installers and reports describe older candidates and are not validation evidence for 1.0.0.10.

After a final source-matched candidate is built and validated, prepare its checksum attachment and verify the downloaded installer against it. Local reports containing private paths are not release attachments.

## Changes since 1.0.0.9

This summary follows local commits after `v1.0.0.9` through `a4ec70ea961b9c9f45e67d46b7a2a1b3a5fb4728`; that revision is the feature-history boundary, not a new installer source certification.

- TikTok LIVE remembers the last username, and the comment connector updates its signing fallback (`495c099`, `3ba761c`).
- Voice controls customize spoken names and greetings, honor the selected name mode, clarify account/profile labels, and repair comment-reading toggle behavior (`e5f9c4e`, `a6ca1c9`, `1af7259`, `968516c`).
- Minecraft adds a persistent paced gift queue, queue activity and countdown feedback, gift identity/action provenance, and gift announcements (`56e6306`, `92ac82a`, `8f77b23`, `29104fe`, `b49565b`, `7b4037e`).
- Gift and action pickers support search; simulated Minecraft gifts resolve saved mappings and catalog identifiers (`675c8fa`, `5e5f77a`, `f4134d7`, `4fa5a9e`, `ce4797d`).
- The simulator improves keyboard navigation, retry/focus behavior, mobile clearance, and explanations of real effects (`7feda1f`, `edb075c`, `0edad03`, `3ee74e1`, `f8c2e7f`).
- Minecraft interactions add chat bubbles and a community wolf (`a0a8198`).
- Stream Buddies refreshes sprite atlases, adds and expands animated Pokemon, and adds classic anime characters (`e5ba3e6`, `4d91812`, `25b1f74`, `a4ec70e`).
- Desktop updates address native palette polling and Windows GPU compositor glitches; sidebar navigation alignment and Studio controls also receive updates (`1f43ac1`, `b4f9543`, `dcd2f30`, `a4ec70e`).
- Presenter mode is removed from the operator interface (`9d7976c`).

## Feature overview

- TikTok LIVE chat and observable live events.
- Additional YouTube Live and Twitch chat connectors.
- Voice reading, filters, history, overlays, points, games, and event automations.
- Optional OBS WebSocket scene/source control.
- Experimental Spotify requests, Minecraft Java RCON, and Streamer.bot action bridge.

## Installation and updates

Once this candidate is validated and published, download its attached installer, close TikReader, install, and open it from the Start menu. Updates are designed to retain personal data; retention still needs validation for this candidate. See [installation instructions](https://github.com/3rror32/TikReader/blob/main/docs/BETA_INSTALACION.md).

## Known limitations

- External integrations depend on their services and user-provided configuration. Real-broadcast validation is pending for this release candidate.
- Spotify requires Premium and an active playback device; it does not provide an internal music player.
- RVC is not automatically installed by the basic package.
- The installer is currently unsigned by the author.
- Clean-Windows installation and real-broadcast validation remain pending; development-machine checks do not establish those outcomes.

## Feedback

Report issues with the version, reproduction steps, expected result, and actual result. Remove secrets and participant data. See the [release checklist](https://github.com/3rror32/TikReader/blob/main/docs/BETA_RELEASE_CHECKLIST.md) for outstanding publication work.
