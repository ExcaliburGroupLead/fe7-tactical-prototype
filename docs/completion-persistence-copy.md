# Truthful completion presentation

## Scope and plan

This bounded PR7 package starts from local `4dc13bd` on
`codex/condition-evidence-continuation`. The original shared controller and
campaign services remain authoritative. Completion copy must describe victory
without claiming persistence; the existing selected-edition status reports
whether the save succeeded, failed, or remains protected.

- [x] Inspect the actual host, save-status lifecycle, legacy results renderer and
  existing test adapters. Both trial editions inherit the same unconditional
  saved-state claim; the two legacy result variants also claim saving.
- [x] Commit failing regressions using the existing Node DOM adapter and legal
  full-trial routes for fixed-v1 and Company Trials v2.
- [x] Correct only completion presentation in `originalHost.ts` and `main.ts`.
- [x] Verify successful saves, final-write quota failure, invalid/unavailable
  save recovery, Home/Continue lifecycle, storage recovery, edition isolation
  and unchanged Promotion Practice completion text.
- [x] Strengthen existing native final-victory definitions after confirming
  their file ownership. Definitions are not browser execution evidence.
- [x] Run focused pure tests and TypeScript, record actual results, and hand
  committed checkpoints to the parent for serialized private publication.

Owned paths: `src/got-pov/originalHost.ts`, `src/got-pov/main.ts`, this record,
`tests/got-pov/completion-persistence-copy.test.ts`, and the ownership-confirmed
`tests/e2e/release-flow.spec.ts` and `tests/e2e/release-progression.spec.ts`.
Other workers own controller,
restore, snapshot and shared release records; this package does not edit them.

## Boundaries and pending acceptance

No mechanics, save behavior, schemas, recovery behavior, receipt ordering or
Promotion Practice copy changes are intended. No new dependencies, raw inputs,
observer changes, settings, CI actions, merge, deployment or visibility change.
The sibling legacy renderer is code-traced only at this checkpoint.

Local browser/emulator startup remains blocked, and the required browser skill
is absent. Do not retry startup, run a server or substitute another execution
route. Full exact-head source/package browser and reference acceptance remains
mandatory and pending. Focused Node tests do not establish browser/device
acceptance. This initial checkpoint contains no implementation or executed
regression evidence; publication is owned by the parent coordinator.

## Failing regression checkpoint

Before any production changes, the new focused Node test file ran twice with
`--maxWorkers=2`. The final run reported **9 failed, 2 passed** (11 tests,
10.06 seconds). All eight full-trial host cases reached legal victory through
the existing view's button/tile dispatch and timer-driven enemy turns, with no
battle-state injection or service replacement. Their only failures were the
expected completion string: the actual text still asserted that the final
battle state was saved. Soft completion assertions allowed later recovery
checks to execute; they still fail each affected test.

The cases cover both fixed-v1 and Company Trials v2 with successful saving,
only the final results write failing for quota, invalid protected bytes, and
an unavailable read hiding a valid earlier save. Their storage/status assertions,
session Home/Continue lifecycle, edition switching, later explicit save, valid
reload and invalid-save replacement checks passed. Both unchanged Promotion
Practice completion overrides passed using legally derived result fixtures.

The ninth failure is an explicitly source-only guard for both legacy completion
variants. Its persistence and results branches were code-traced, not executed
as the complete legacy shell. Existing fixed-v1 and progression native final
victory tests now assert the neutral text. These definitions have not executed
and do not constitute browser acceptance. Production files remain unchanged at
this failing-test checkpoint.

## Implementation checkpoint

The shared host now says only **All three trials complete.** Its existing
status remains the persistence authority. Both legacy variants retain their
victory/replay wording but remove unconditional save claims; the release
variant also removes the unconditional promise about Continue returning to the
ending. The existing Promotion Practice override is unchanged.

The production diff consists of two text-expression lines. No controller,
campaign, save, status, recovery, lifecycle or receipt code changed. The failing
regression checkpoint is local `5b5c04e`; post-fix focused verification is pending
at this implementation checkpoint. Full exact-head acceptance remains pending.

## Focused verification checkpoint

Implementation is local `5993dae`. The first post-fix run passed **84/84 tests
across seven files** in 12.68 seconds, using `--maxWorkers=2`. TypeScript then
found a test-only generic inference error in the edition-switch helper: passing
a union of differently typed campaign services to the generic mount function.
The helper now branches the mount call instead, preserving both typed services
without a cast or production change.

After that correction, `tsc --noEmit` passed and the same focused run again
passed **84/84 tests across seven files** in 10.98 seconds:

```sh
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/vitest run \
  tests/got-pov/completion-persistence-copy.test.ts \
  tests/got-pov/campaign-status.test.ts \
  tests/got-pov/original-host-lifecycle.test.ts \
  tests/got-pov/company-trials-campaign.test.ts \
  tests/got-pov/promotion-host-lifecycle.test.ts \
  tests/got-pov/atomic-completion-view-host.test.ts \
  tests/got-pov/phase-receipt-view-host.test.ts --maxWorkers=2
```

The new 11 cases pass, including eight legal full-trial host endings, both
Promotion Practice overrides and the legacy source guard. The retained suites
also verify saved-byte fixtures, save-before-playback/receipt behavior, edition
status, recovery and host lifecycle. This package made no save or rule changes.

Home/Continue coverage is explicitly the host-only lifecycle. It does not
execute the shell's `renderHome` legacy-menu storage probes or prove zero I/O
for whole-shell navigation. Native input, layout, focus, browser timing,
legacy-shell execution and physical-device behavior remain unverified here.
No browser, server, emulator, build or CI command ran in this package.

Remaining steps: independent review and parent-owned verified private
publication, followed by aggregate exact-head checks and full source/package
browser and reference acceptance when a permitted route is established.

## Independent scoped review

Read-only review of immutable implementation `5993dae063ef3c6377e0ddacb1af882a0f21334a`
confirmed exactly two production expression changes, with no save/status/recovery,
schema, receipt or Promotion Practice override changes. An extracted immutable
snapshot passed 25/25 focused tests in the new completion suite and original/
promotion host lifecycle suites; all extracted source/test hashes were unchanged
after execution. No blocking finding remained in this copy package. The later
service-union test typing correction and combined final head still require
aggregate verification; the actual browser/reference gates remain open.
