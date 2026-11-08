# Integrated private release packaging

## Active goal (2026-11-07)

Combine the existing tactics release, visual workshop and two story chapters in
one private production build and immutable local package. The owner's integration
request supersedes the earlier separation of these runtime entry pages, not the
restrictions on source assets, ROMs, deployment or public distribution.

- [x] Configure the build and launcher to serve `got-game.html`, `the-others-return.html`,
  `wolves-of-winterfell.html`, `winterfell-secrets.html` and `got-visual.html`.
- [x] Include chapter/workshop/shared-story sources, notices and launcher in the
  immutable build receipt.
- [x] Preserve all 55 existing art/notice hashes. Allow only the 53 selected runtime
  PNGs from story commit `61166d2e9770228273de8074fe75c28184eb17e0`.
- [x] Reject unselected art, raw archives, source/ROM leakage, changed inputs,
  mismatched receipts and missing entries before packaging.
- [x] Update usage/credits and launcher/boundary regression tests.
- [ ] Prove the full production build and immutable extracted package.

## Current implementation and validation

The existing release command now builds all five entries. Vite's public-directory
copy is disabled, imports outside recorded owned code/selected art or installed
runtime dependencies are rejected, and emitted art/notice bytes must match the
selected input hashes. Raw source imports and copied raw JavaScript assets are
rejected. The package still uses `got-game.html`, the same immutable receipt and
local-only launcher; its output directory is never overwritten.

The version-2 art manifest contains exactly 108 paths. The original 55 path/hash
pairs are additionally pinned by a canonical digest. The 53 added story paths are
an explicit set from the pinned commit, not a directory-wide import permission.
The six new background SHA256 values come from their conversion records in that
same story commit. Their bytes are not yet locally verified.

Actual checks on 2026-11-07:

- 26 packaging/launcher regression tests passed, with no skips or retries.
- TypeScript `--noEmit` and `git diff --check` passed.
- A temporary five-entry Vite fixture passed the same import/emission guards
  and strict collection (8 output files). This checks tool compatibility only,
  not the full game or missing backgrounds; the synthetic fixture was removed.
- Full production build/package execution is pending: the connector cannot
  materialize seven PNGs over 1 MB, including the already pinned prologue ground
  and six story backgrounds. No placeholder image was substituted. Verify those
  actual bytes from a full checkout before claiming the integrated build passes.
- The shared-story adapter/navigation work is in progress separately. Browser
  acceptance, physical Mac/Safari and real mobile validation are not claimed.

Restart with `npm run build:release` after obtaining the full recorded inputs,
then `npm run package:release -- --out /path/to/new-folder`. Run
`npx vitest run tests/demo-launcher.test.ts tests/release-package.test.ts` for the
focused boundary gate. Follow with immutable ZIP extraction, launcher startup,
all five entry checks and the integrated actual-input browser suite. No merge,
deployment or visibility change is authorized here. Prior release acceptance is
historical and does not verify these integrated entries.

## Current portrait extraction revision (2026-11-07)

The owner now requests the speaker's face from the existing character sheets,
with narration visually distinct from speech. Prepare deterministic face crops
from nine selected Stark/Lannister detail sheets after inspecting their actual
pixels. Record source commit, Git blob/hash, exact rectangle, output dimensions
and output hash. Do not regenerate art, alter the original sheets, or include a
full sheet/master in production. Only small explicitly selected runtime portrait
PNGs may enter the release art receipt; the crop manifest stays development-only.
Prologue speakers without a matching detail sheet retain the explicit sprite
face fallback. Dialogue/UI integration belongs to the interface workers.

Status: all ten existing sheets (including Robert) were inspected, and their
clean face crops are complete. `scripts/extract-dialogue-portraits.py` decodes
PNG with Python 3/Pillow, selects exact pixel-center nearest samples and writes
an explicitly specified metadata-free RGB PNG stream. The checked-in 160×160
outputs do not need Python/Pillow at runtime or during ordinary release builds.
The script never alters originals. `docs/release/dialogue-portrait-crops.json`
records exact sheet identities, source hashes, rectangles and output hashes.

The version-3 art manifest permits 118 exact files: the unchanged 108 baseline
inputs plus ten named portrait PNGs. Only explicitly imported portraits enter
the build. The sheet files themselves are not build inputs, and import/emission
boundaries still refuse their paths and hashes. Crop metadata and extraction
script are receipt inputs, not served runtime files.

Actual focused checks: ten real source-to-crop reproductions passed, including
source Git blob/SHA256 validation. All outputs were visually inspected; Sansa's
rectangle was inset to remove neighboring text. Five Python extraction tests
pass (exact pixels/repeatability, original preservation, changed hash/output,
wrong identity/path, invalid bounds and symlink refusal). The 27 packaging and
launcher tests pass. Revised UI/browser acceptance remains pending.

Reproduce in a full private checkout with Python 3 and Pillow (tested 13.0.0):
`python scripts/extract-dialogue-portraits.py --check`.
For the separately materialized inspection inputs, add
`--sheet-root /workspace/shared/dialogue-face-inputs`.
Run asset-tool regressions with `python tests/dialogue-portrait-extraction.py`.
Do not publish the source sheets or private inspection artifact. Prior full build/package acceptance is
baseline evidence only; it does not validate this portrait/interface revision.
The earlier seven-background materialization blocker was resolved, as recorded
in `docs/got-integration-validation.md`. Do not retry the denied local Chromium
startup. Use unit/type/build boundaries and the approved private CI browser gate.


### Portrait runtime boundary check

The current working-tree production build passed with 139 files. A fresh
immutable package at this checkpoint contained 143 served / 146 packaged files;
its ZIP SHA256 was
`61f7e03d426813c1f24ca07db302e7272216100b7bddb8826034c11f47cf8452`
(12,961,635 bytes). The runtime includes exactly six imported face crops:
Catelyn, Cersei, Eddard, Jaime, Jon and Robert. None of the ten original sheet
hashes, source-sheet paths, crop recipes or extraction tools is served. All 108
previous runtime art/notice hashes were independently compared and unchanged.
This validates packaging boundaries on the working-tree snapshot, not final
UX acceptance or the later published revision. Revised actual-input private CI
and visual/browser review remain required before a release claim.
