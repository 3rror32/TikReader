# Beta release checklist

This checklist prepares publication; it does not authorize builds, tags, uploads, or publication. Current target: **1.0.0.10 Beta**, Windows 10/11 x64. No matching installer or validation report has been produced during this preparation. Earlier artifacts and reports remain historical evidence only.

## Candidate and package

- [x] Align app, Inno definition, executable version resource, clean-Windows validator filename, and release notes on 1.0.0.10; preserve the Beta installer channel.
- [x] Refresh feature notes from local history after `v1.0.0.9` through `a4ec70ea961b9c9f45e67d46b7a2a1b3a5fb4728`.
- [ ] Select and record the final runtime source commit and final main/tag commit; the feature-history boundary above does not certify a binary.
- [ ] Obtain approval for `packaging/build_installer.ps1` downloads and release-artifact replacement/cleanup; preserve existing installer, backups, and reports until approved.
- [ ] Run applicable source tests, lint, and overlay build against the selected runtime commit; record observed results.
- [ ] Build `TikReader-1.0.0.10-Beta-Setup.exe` for the selected runtime commit and retain the compile log.
- [ ] Compare distributed sources with the selected runtime commit and record the result.
- [ ] Confirm final hosted CI checks for the delivery commit.
- [ ] Validate bundled-runtime startup, Spanish Vosk inclusion, separate data storage, diagnostic fields, full shutdown, and reopening with retained preferences on the development machine.
- [ ] Validate installation and operation on clean Windows.
- [ ] Check startup, close/reopen, data retention, overlays, voice output, and optional component installation.
- [ ] Validate external platforms with authorized test accounts; document anything still unverified.
- [ ] Inspect package contents for credentials, history, user models, private media, and development-only files.
- [ ] Record the matching installer size and SHA-256; prepare sanitized `release/SHA256SUMS.txt`.
- [ ] Verify the uploaded/downloaded file against that checksum.
- [ ] Ensure the documentation is merged into `main` before publishing; release-note links target that branch.
- [ ] Review [release notes](BETA_RELEASE_NOTES.md), screenshots, third-party notices, and unsigned-installer disclosure.

## GitHub release — explicit authorization required

- [ ] Obtain authorization for the repository, tag operation, upload, and authenticated session before remote actions.
- [ ] Confirm Actions is enabled and the release workflow can complete in GitHub's Windows runner.
- [ ] Confirm the approved tag name (candidate `v1.0.0.10`; availability not checked). Under the existing workflow, a pushed `v*` tag rebuilds and may replace a same-name installer asset. Preserve the intended binary and do not assume API/UI tag creation suppresses workflow execution.
- [ ] Keep the existing release workflow and identify the exact binary intended for delivery. Manual dispatch saves an Actions artifact; tag runs also prepare a draft. Validate any CI-built installer separately before attaching it as the release candidate.
- [ ] Confirm the release is **draft** and **prerelease**, attach the intended installer/checksum, and review notes. Automation must not publish automatically.
- [ ] Obtain explicit publication approval, then publish the reviewed prerelease.
- [ ] Verify the public release page and download from a signed-out session. Keep the README linked to the Releases page while beta is the only channel.

Do not use `/releases/latest` as the beta download destination: the stable-latest route does not reliably select a prerelease. Update README links to a concrete published beta tag or asset only after it exists.
