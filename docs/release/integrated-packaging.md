# Integrated private release packaging

## Active goal (2026-11-07)

Combine the existing tactics release, visual workshop and two story chapters in
one private production build and immutable local package. The owner's integration
request supersedes the earlier separation of these runtime entry pages, not the
restrictions on source assets, ROMs, deployment or public distribution.

- [ ] Build and serve `got-game.html`, `the-others-return.html`,
  `wolves-of-winterfell.html`, `winterfell-secrets.html` and `got-visual.html`.
- [ ] Include chapter/workshop/shared-story sources in the build receipt.
- [ ] Preserve all 55 existing art/notice hashes. Add only the 53 selected runtime
  PNGs from story commit `61166d2e9770228273de8074fe75c28184eb17e0`.
- [ ] Reject unselected art, raw archives, source/ROM leakage, changed inputs,
  mismatched receipts and missing entries before packaging.
- [ ] Update usage/credits and prove the build, immutable package and launcher.

Current state: implementation and tests are pending. Runtime images are being
materialized separately; shared story-navigation code is being implemented by
the integration worker. Use the existing `npm run build:release` and
`npm run package:release -- --out /path/to/new-folder` commands. No separate
release variant, merge, deployment or visibility change is authorized here.

Actual verification will be recorded below when run. Prior release acceptance is
historical and does not verify these integrated entries. Physical Mac/Safari and
mobile acceptance remain separate gates.
