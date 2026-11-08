# Promotion Practice validation

## Current checkpoint

Local `eefeb2e77e75f9808c378d94d06fbd1fb796cfcf` was published and remotely
verified as `c8777f95552460d0d5b91589ed3a71075e058880` on private draft PR #5.
All 417 tracked blobs and intended modes matched. This record does not move or
reopen frozen PR #4; its separate 158-case browser and nine-observer acceptance
is linked in [the final slice record](reference/pr4-story-tower-acceptance-28af475-2026-11-08.md).

An isolated checkout of this exact committed checkpoint passed:

- 1,630 unit tests across 104 files, with the unchanged complete suite and
  `--maxWorkers=2` resource bound.
- 203 reference/report/security-gate tests, with no failures or skipped cases.
- TypeScript and the guarded release build: 142 production files, runtime art
  verified. The existing large-bundle warning remains; it is not a test failure.

The earlier exact `7fbe5cf` checkpoint passed 1,623 units, the same 203 gate
tests, types and the guarded build. These are isolated checks, not mixed
working-tree observations. Browser test discovery is not browser acceptance.

## Review findings and corrections

- The first UI checkpoint failed closed on an unrecorded authored source
  import. Only `promotionTrials.ts` and `promotionTrialInputs.ts` were added to
  the explicit source allowlist, with positive and negative boundary tests.
  No directory glob, art/reference access or workflow permission was expanded.
- Independent review reproduced a failure after material promotion committed
  when the last-ready actor's automatic phase transition exceeded the log cap.
  The controller now prepares action and phase completion on one detached
  draft. The reproduced failure preserves state, mode and pending intent;
  successful completion publishes once and reaches the normal receipt/save path.
- Preview and receipt now show ordered retained inventory/uses. Receipt text is
  snapshotted at commit, so later item use cannot rewrite the displayed record.
- Current-case and completion copy no longer claim persistence for session-only
  or failed-save runs. The host separately reports actual storage status.
- The same-ID stale-context counterexample is rejected before mutation. A
  bounded canonical context token accepts equivalent object-key order, preserves
  meaningful array order and binds consumed metadata. It is not a cryptographic
  claim or saved authority, and is absent from receipts, state, logs and saves.
- Primitive-string metadata guards reject coercible and boxed enums. Published
  fixture/save bytes were not changed. Neutral Ally/Opponent HP variants are
  explicitly authored balance, not additional FE7 observation claims.

Independent core/context/enum read-only review is clear. The UI reviewer ran
125 focused tests in an isolated snapshot and cleared all reported code
findings. That review did not execute a browser or emulator.

## Pending acceptance and next actions

Six native desktop/touch tests are authored and discoverable. They exercise
preview/cancel/Home, duplicate confirmation, receipt/Journal, immediate reload,
case replacement, checkpoint retry, edition switching and opaque future-save
recovery. Actual successful gameplay is never injected. A test-only extension
is adding last-ready promotion with automatic phases and victory/results/reload
through normal input. Expected controllers remain in the test process.

After that scoped test checkpoint is published, freeze the continuation
candidate and inspect its complete exact-head source and immutable-package
browser results, actual screenshots, served-file hashes, protected paths and
all nine private reference observers. Keep baseline null and the existing
artifact/provenance restrictions. Earlier PR #4 or intermediate PR #5 results
must not substitute for this acceptance. Record failures truthfully and rerun
the complete gate after any repair.

Physical devices, Mac/Safari and hosting/access approval remain separate.
Promotion is a bounded neutral practice feature, not full FE7 class/item
coverage or completion of the shared engine/campaign. Wider support history,
conditions/death, fog/AI/targeting and campaign/event systems remain active work.
No merge, deployment, credential creation or visibility change is authorized.
