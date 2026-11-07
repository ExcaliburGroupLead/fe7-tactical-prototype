# Integrated crossover build

## Active goal
Combine PR #2 tactical gameplay, PR #1 visual overhaul and PR #3 authored story/cast sprites in one browser app. Primary entry: `got-game.html`. Optional local packaging is a reproducibility fallback, not the intended browser-access handoff. No merge/deployment authorized by this branch.

## Sources and integration choices
- Visual/release baseline: `8ec0674e364794ac78a356e208b103043f18a627`; source release head `c0550f89ab1fe9cfd419ab5d96484e376c1719e6`.
- Imported two later chapter sources, their tests, 53 selected runtime PNGs and source/adaptation metadata from story head `61166d2e9770228273de8074fe75c28184eb17e0`. The newer interactive prologue/tutorial/save contracts are retained, not replaced by the divergent story copy.
- Existing records do not approve named-character tactical stats/classes. Authored story cast and fixed outcomes stay separate from the neutral Company Trials squad. Missing combat poses retain explicit fallback; no new art is invented.

## Current status
- [x] Inspect source PRs and publish dedicated draft integration branch.
- [x] Import applicable story source and asset blobs without copying raw packs/masters.
- [ ] Connect chapter navigation, independent strict story checkpoints and shared main menu.
- [ ] Extend the allowlisted production build to all five entry pages and verify exact runtime content.
- [ ] Run unit/type/build/browser acceptance against final code and produce browser-ready artifact.

## Verification and blockers
Source text and 99 small runtime PNGs materialized locally. Fresh `npm ci --ignore-scripts --cache /tmp/fe7-npm-cache` succeeded (47 packages); default cache path was unwritable and was not used further. GitHub connector returns empty content for >1 MB PNG contents and binary decoding errors from blob reads: 7 existing backgrounds cannot yet materialize locally. No placeholder assets are substituted. Their original Git blobs are preserved on this branch; private CI is being prepared to validate the exact real checkout and supply an artifact. Runtime/build/browser acceptance is pending. Physical Mac/Safari and mobile remain unverified.

## Next steps and restart
Continue `codex/got-integrated-build`, draft PR #4. Read `AGENTS.md`, `MEMORY.md` and this record. Finish chapter adapters and menu integration, validate units/types, build with real large images through repository CI, then test the extracted allowlisted build. Hosting requires a concrete authorized destination/access choice; never deploy the checkout or ROM/raw reference assets. Every code/plan/status/validation update must be committed, pushed and remotely verified; retain truthful pending/failed checks.
