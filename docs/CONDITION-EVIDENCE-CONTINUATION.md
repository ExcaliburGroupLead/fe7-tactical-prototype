# Continue shared-engine evidence and implementation

This branch, `codex/condition-evidence-continuation`, starts from frozen PR #6
remote `2527b51a36c4952582b6537a34a16f7a81a0792f` (local snapshot
`3185f9f0eee3f42b4aaa2ad314b6c13a2314a597`). Its [draft PR #7](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/pull/7)
targets `codex/phase-transaction-continuation`. PRs #4–#6 remain frozen; no merge or
deployment is authorized.

## Current goal and scope

Preserve the original GameState and BattleController as the shared tactical
authority across campaigns. Continue the next evidence-supported independent
engine package without speculative fidelity, new named-cast balance or a second
story rules engine. Every development update, including this intent, findings,
tests and blockers, is committed and remotely verified.

- [x] Freeze the independently reviewed PR6 candidate and preserve its base.
- [x] Complete isolated checks on that exact candidate.
- [x] Inspect its actual CI run/job results without retrying.
- [x] Investigate available local-browser routes without repeating or bypassing
  the documented startup restriction.
- [x] Inventory the next concrete runtime package supported by existing evidence.
- [x] Independently review and implement the two reproduced correctness packages.
- [ ] Execute full exact-head source/package browser and all-nine reference
  acceptance once the legitimate execution blocker is resolved.

## Frozen PR6 verification

On exact local snapshot `3185f9f0eee3f42b4aaa2ad314b6c13a2314a597`, whose
tracked files and modes were compared with published `2527b51a`:

- 340/340 Node report/gate tests passed.
- 1,786/1,786 unit tests across 113 files passed, with `--maxWorkers=2`.
- TypeScript, normal build, guarded release build and visual build passed.
- Release receipt: 142 production files, selected runtime art verified.
- Existing large-chunk warning only. No browser, emulator or physical-device
  acceptance is implied by these checks.

The isolated verification used the complete hash-verified canonical inputs.
It preserved production rules, selected tests, assertion strength, timeouts,
public report schemas, raw-input boundaries and all final acceptance gates.
The reviewed synthetic lifetime/timing models remain synthetic. They do not
establish a real condition reader, producer, observed schedule or live feature.

## Exact-head CI blocker

Both automatic runs for frozen `2527b51a`, attempt 1, completed with failure:

- [Reference run 42463787146](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42463787146):
  validation job `128678531580` and all nine observer jobs have runner ID 0
  and zero steps. No reference test executed.
- [Browser run 42463787164](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42463787164):
  verify job `128678531587` has runner ID 0 and zero steps. Source, package,
  story and tower jobs were skipped. No browser case or screenshot was produced.

This verifies failure before allocation, not its account/service cause. The
earlier PR5 failed job's two annotations remain inaccessible through the
connected reader; the cloud browser was signed out. No blind retry, settings
change or inferred billing/quota diagnosis is justified. See the retained
[prior blocker](reference/pr5-browser-runner-blocker-2026-11-08.md).
The actionable diagnostic is access to the authenticated failure annotations
or a supported service diagnostic. A successful diagnostic does not itself
authorize account/payment/security changes.

## Local-browser investigation

Read-only capability inventory found the managed cloud computer only, with
Chromium/Playwright and shared-browser tools available. Availability alone
does not establish a changed permitted execution route.

[Prior validation](got-integration-validation.md#browser-and-package-checkpoint)
records normal and approved escalated Chromium startup failures because the
executor rejected local socket creation; CUA could not reach shell loopback.
[Packaging guidance](release/integrated-packaging.md#portrait-runtime-boundary-check)
retains the instruction not to retry that denied startup. The original detailed
tool response was not recovered, so the exact enforcement scope is uncertain.
The required `~/src/browser-harness/SKILL.md` is still absent.

No browser, emulator, server, installation, environment attachment, forwarding,
deployment, retry or settings action was taken in this investigation. Do not
substitute CUA, another computer, a port bridge or a deployment for an unclear
denied operation. Resume only after an accessible original failure or supported
diagnostic/remediation establishes a permitted route. Full actual-input
source/package cases, PNG review, hashes and protected-route checks remain
mandatory; a spot check is not equivalent. Linux touch does not prove Safari or
physical-mobile behavior.

## Remaining boundaries and restart

The [bounded source-binding report](reference/fe7-condition-source-bindings.md)
is complete and independently reviewed, but both numeric process-pool binding
and trampoline definitions remain unresolved. The needed inputs are immutable
linked layout/symbol evidence and exact compiler/archive-member provenance.
Do not guess addresses or extend raw/reference inputs, driver hooks, producer
scope or observers. Existing nine-observer final acceptance remains mandatory;
all baseline acceptance fields remain null.

1. Verify this branch, current remote head, dirty paths and worker ownership.
2. Read this record, `AGENTS.md`, `MEMORY.md`, the
   [frozen candidate](release/SHARED-PHASE-CANDIDATE.md) and relevant source proofs.
3. Select only a bounded package supported by current evidence. Record its
   intent, tests, implementation and review in committed, pushed checkpoints.
4. Keep PR6 frozen. Record its later acceptance here; only a proven candidate
   failure may justify a repair and fresh acceptance.
5. Keep tutorial treatment, hosting/rights/access, physical-platform checks and
   full shared-engine/campaign completion separate. No completion estimate
   depends on treating unexecuted CI as passing.


## Next bounded correctness package

Read-only inventory reproduced two existing shared-runtime failures:

1. Fixed-v1 accepts and saves a valid 5,000-line history, but a final-unit Wait
   publishes an enemy-phase state with 5,001 lines and a detached phase receipt
   before the host rejects the invalid snapshot. The progression-only validator
   returns early for fixed-v1, leaving this durability boundary outside atomic
   completion. Reproduce with failing regressions before correcting the smallest
   shared validation/commit boundary. Preserve history limits, successful
   state/RNG/equipment/support behavior and old saves. Do not truncate history.
2. Both fixed-v1 and Company Trials v2 show "Your final battle state is saved"
   after final-write quota failure or protected invalid-save session play. Legal
   trial plans and the existing DOM adapter reproduce all four cases. Correct
   completion presentation without promising persistence that did not occur;
   preserve bytes, recovery and save-first receipts.

The next implementation record will separate failing evidence, fixes and actual
checks. No fix is present at this intent checkpoint. PRs #4–#6 remain frozen;
any proposed narrow backport must be reviewed and explicitly reconciled.

## Correctness package progress

Both bugs are reproduced and committed, followed by bounded implementation:

- Completion presentation has a two-expression-line fix. The new pure regression
  checkpoint failed 9 cases and passed 2 Promotion Practice controls before the
  fix; post-fix 84 focused tests and TypeScript pass. Independent immutable-copy
  review passed 25 cases and found no blocker. Home/Continue is host lifecycle,
  legacy coverage source-only and native assertions unexecuted.
- Fixed-content precommit validation now uses the unchanged snapshot validator
  and a captured trusted template. The first regression checkpoint failed 21
  cases with 1 compatibility control; author expansion passes 227 focused tests.
  Independent review caught a real compatibility failure in the existing allied
  rescue restoration suite: the new constructor validates a temporary factory
  state that restore immediately discards, rejecting a valid carried passenger
  with a retained legacy coordinate. Of 331 independent focused cases, 330 pass
  and this one fails. The fix must avoid validating that discarded state while
  preserving actual snapshot and final commit/restart guards. No fixture or
  validator weakening is permitted. Correction and re-review are underway.

The current checkpoint is not aggregate accepted. Frozen candidates have not
moved. Full exact-head browser/package/reference gates remain mandatory.

## Reviewed implementation checkpoint

Published remote `5edbf31775b5a3fee4fdbc1ea60e8be4689340af` corresponds to local
`bd7451b57673a01fd53c177f940b34de0eb903dc`. Both correctness packages are now
review-cleared in their bounded scope. The fixed-content restore correction
passes 499/499 independent focused tests across 20 files and TypeScript; the
completion-copy review passes 25/25 immutable focused cases. The initial
constructor regression and its original passing baseline are retained, not
hidden. No existing validator, fixture, save schema, history limit or mechanic
was weakened, and no frozen PR was moved.

Next: run complete isolated reports, units, types and all builds on this tracked
continuation, then read actual exact-head CI evidence. These local checks cannot
replace source/package native-input/PNG/security or all-nine reference gates.
The remaining major feature areas still require missing source/runtime evidence
or explicit versioned contracts; do not fill that gap with speculative rules.

## Complete isolated validation and current handoff

Exact local `4e250f586a89f03fd369b9ca6e4eb2bbc02ec327`, remotely verified as
`c57285178ab22b90c2bdbf8eae7231a40bf37c69`, passes:

- 340/340 Node report/gate tests, no failures, skips or TODOs.
- 1,829/1,829 unit tests across 115 files, maxWorkers=2.
- TypeScript and normal/release/visual builds; only existing large-chunk warning.
- Ten existing-sheet portraits verified unchanged; five extraction tests pass.
- Guarded release inventory of 142 production files and a verified immutable
  package with 146 served and 149 packaged files. Package size: 13,172,350 bytes;
  SHA256 `5cb235831f7c88ecd079ab18dae5ef927c2efa5e43575f31f188cd195e7d64cf`.
- Source native-test discovery: 62 cases / 11 files; package discovery: 60 / 10.
  Discovery did not start a browser/server or execute any native case.

The exact reviewed-head automatic browser run
[42465229859](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42465229859)
failed in verify job `128683093227` before allocation (runner ID 0, zero steps);
all downstream native/package/story/tower jobs skipped. Reference run
[42465229853](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42465229853)
failed in validation `128683093223` and all nine observers before allocation,
with runner ID 0 and zero steps in every job. Both were automatic attempt 1,
not a manual retry. No service/account cause is established.

This documentation handoff is followed by the same isolated checks against its
published head. The PR metadata records the resulting exact SHA and verdict;
that does not replace missing CI acceptance. Neither an inventory/package nor
synthetic/pure tests establish native input, screenshots, HTTP serving, protected
routes, physical devices or observed FE7 runtime equivalence.

### Remaining work and safe restart

Both bounded correctness fixes are implemented and independently review-cleared.
Do not call the full engine or current native release accepted. PRs #4–#6 remain
frozen, and no backport/merge/deployment was performed. If a frozen-candidate
repair is chosen, reconcile the exact narrow changes deliberately and repeat
all candidate acceptance; do not assume PR7 results accept another branch.

The next actionable blocker is authenticated CI failure-annotation access or a
supported execution diagnostic. Do not infer a cause, blindly rerun, change
account/security/payment settings, or substitute a denied local browser route.
Once legitimately resolved, run the full current source/package/native/PNG/hash
and protected-route checks plus all nine reference observers on the exact head.

Major remaining condition/fog, expanded support history/carrier-death, recovery
AI/location-defense and campaign/recruitment features still need missing
source/runtime evidence or explicit versioned contracts. Existing helpers do
not authorize their live adoption. The bounded source binding pass remains
blocked by linked layout and compiler/archive provenance. Tutorial/story choices,
private hosting/rights/access and physical-platform checks remain separate.
Do not create more synthetic infrastructure solely to conceal these blockers.
