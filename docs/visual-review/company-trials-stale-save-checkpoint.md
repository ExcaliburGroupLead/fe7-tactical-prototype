# Company Trials sequential stale-save guard

Base: draft #8, codex/got-encounter-visual-lab,
093f7ff01b73a3ae3cb62931ab7f5133047c1c7d.

## Change

The shared host remembers exactly the bytes validated on load and the payload of
its last verified successful write. Both manual Save game and committed-action
autosaves compare that baseline at the actual storage write boundary. A mismatch
preserves the current stored bytes, keeps the local action in the current session,
and tells the player to use Load saved game. Loading a missing key does not
silently authorize saving an older in-memory run over that deletion.

Explicit New game remains a replacement operation. Its confirmation captures the
affected bytes when displayed and checks them again before replacement. Fixed-v1
checks both its tactical key and its tutorial key before either reset, including
the initially-empty home-page path. Invalid-save recovery can replace only the
same invalid bytes the recovery view displayed. It cannot use an invalid-save
prompt to authorize replacing a valid save that appeared meanwhile.

Rules, RNG, save keys, serialized formats, and storage namespaces are unchanged.
No merge, deployment, or real browser save was involved.

## Regression evidence

The previous packaged release reproduced all four cases: after B committed Rowan
Wait at (1,4), A's manual Save restored (1,5), or A's committed Wait replaced it
with (2,5), with a saved-success message.

New tests:
- tests/got-pov/stale-host-save.test.ts: 18 tests across both editions and
  compound/invalid-only confirmation boundaries.
- tests/e2e/release-stale-save.spec.ts: eight scenarios per browser project,
  using the actual got-game.html menu, movement, Wait, Save game, Load saved game,
  New game, and recovery controls. Synthetic test profiles only.

In the existing combined release validation workspace, all 416 GoT unit tests
passed and the normal TypeScript/release build passed. All 16 new browser checks
passed in Chromium desktop and emulated touch on the rebuilt package. Package
SHA-256: 44277e53171f805f26b717158baedeadf41d618f5d8a8554c482e337110012a6.

The patch in this draft was separately rebased onto the exact three source files
from the base commit above. Promotion Practice overlay additions are deliberately
not included. Those exact host/service variants passed 37 targeted unit tests
(18 new plus existing host lifecycle/status tests). Browser verification also
uses a package with these exact patched three files, with the remaining mechanics,
story, art, packaging, and presentation inputs from the combined release workspace.
This is not a claim that the entire combined source tree equals draft #8.

## Limits

This detects sequential stale saves; localStorage compare/write is not atomic.
Truly simultaneous writers, a change-and-restore to identical bytes, and
cross-device/browser synchronization are not covered. No storage format or lock
protocol was introduced. Physical mobile devices, Safari, Firefox, production
hosting, and the user's real saves were not tested by this checkpoint.

## Independent integrated-package check

The combined package with the same SHA-256 above passed **76 Chromium release
browser checks** across desktop and emulated touch, including the full tutorial
and all three trials in each of the two Company Trials editions, existing
single-tab resume, and the new stale-save cases. The combined source tree passed
**1,873 unit tests across 121 files**. The standalone loopback launcher served
all 146 allowlisted files at their manifested hashes and denied the six protected
artifact, source, and reference paths tested. All 112 production PNGs in the
previous package were byte-identical; only the game entry HTML and its
content-hashed JavaScript were replaced.

A separately staged static mirror passed the desktop stale-save suite from a
fresh local address, and its root redirected to the game. This local check does
not verify authorization on a hosted service. Nothing was published. These
results are from the combined integration package, not a pristine checkout of
this draft or a full Safari or physical mobile device test.
