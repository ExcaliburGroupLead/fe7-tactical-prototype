# Validate fixed-content commits before publication

## Scope and plan

Continue private PR #7 on `codex/condition-evidence-continuation` from local
`4dc13bd14c529365a41e69fc5fb3f45b3296b52e`. Preserve original `GameState` and
`BattleController` authority, existing history limits, save schemas and successful
state identities, RNG, equipment, support and receipts. PRs #4–#6 stay frozen.

The supplied read-only reproduction starts from a valid fixed-v1 battle with
5,000 history lines. A final-unit Wait publishes enemy phase and a phase receipt
with 5,001 lines before host persistence rejects the state. The current
progression-only guard does not validate fixed-content snapshots.

1. Read controller/restore/snapshot code and relevant tests.
2. Add uniquely named failing regression tests for fixed-v1 ordinary actions,
   combat, explicit phase/AI, restored fixed-v1 and tower validation boundaries.
3. Add the smallest trusted opt-in precommit validation boundary using the
   existing snapshot validator; do not truncate history or invent gameplay rules.
4. Run focused pure tests and TypeScript with at most two test workers, then
   request independent review. Record each scoped update and hand each commit
   to the parent for serialized publication and remote verification.

## Constraints and validation status

- No production changes or new regression tests are present at this plan commit.
- Allowed production ownership: `src/battleController.ts`,
  `src/battleSnapshotController.ts`, and `src/rules/battleSnapshot.ts` if needed.
- Browser/emulator/server/CUA and CI actions are excluded: prior local startup
  was denied and the required browser skill is absent. No alternative route is
  authorized. Exact-head browser/package/reference acceptance remains pending
  and mandatory; pure checks do not replace it.
- No new inputs, dependencies, observers, settings, save migration, unsupported
  feature changes, merges, force pushes or edits to unrelated pending artwork.

## Next checkpoint

Reproduce the failure with tests, commit that evidence, then implement and verify
only the bounded precommit fix. Successful remote publication is reported by the
parent, not inferred from a local commit.

## Failing regression evidence

Added `tests/rules/fixed-content-commit-validation.test.ts` using only existing
controller and restore APIs. The focused command
`npx vitest run tests/rules/fixed-content-commit-validation.test.ts --maxWorkers=2`
ran before production edits: **21 failed, 1 passed**. Every failure is the
expected missing history rejection, rather than fixture/setup failure.

Coverage includes valid persisted fixed-v1 restoration; eleven last-unit
ordinary/combat/support/Canto routes; four action-only overflows; explicit End
Turn and empty enemy-step phase transitions; AI attack and move-plus-attack;
and persisted tower Wait across skipped factions. The passing compatibility
case keeps unregistered controllers' existing behavior. Each regression checks
no published result/receipt, unchanged state bytes and retained selections/root
and nested references on rejection, followed where applicable by exact canonical
success state, result, receipt, root contract and round-trip persistence.

The implementation will capture a detached trusted template through restore,
validate final detached candidates, and also audit movement, reversible Back and
restart so no alternate controller publication path bypasses this opt-in guard.
No production change is present in this evidence checkpoint. Full browser,
package and reference acceptance remain unrun and mandatory.

## Initial implementation and focused checks

`restoreBattleController` now opts into a detached copy of its already-trusted
fixed-content template. `BattleController` reuses `validateBattleSnapshot` before
publishing action/combat/promotion candidates, explicit phases and AI steps.
Movement previews, reversible/Canto Back and restart also validate before state
or selection changes. No validator rule, history limit or save schema changes.
Ordinary actions, movement, explicit phase and AI retain the public state root;
confirmed combat and restart retain their historical replacement behavior.

The original focused regression command now passes **22/22**. `npx tsc --noEmit`
was attempted and currently fails in another worker's in-progress
`tests/got-pov/completion-persistence-copy.test.ts:121` due to a campaign-service
union type; there are no reported diagnostics in this change's owned files.
This is not a passed TypeScript check. Additional direct path/authority tests,
focused compatibility suites and independent review are next. Browser/package/
reference acceptance remains unrun and mandatory.

## Alternate-path and compatibility checks

Expanded the new suite to **31 tests**. Additional cases cover direct movement,
reversible Back, Canto movement/Back, direct equip and retained Trade; invalid
1,001-character history lines cannot publish through those routes. Successful
state/selection bytes match an unregistered canonical controller exactly.
Restart rejects history or changed trusted content before changing state or
selection, including after a successful restart. Repeated Canto restoration
preserves the anchor/rescue state and keeps the guard. Tower Seize succeeds at
exactly 5,000 lines without inventing a phase receipt.

Focused validation passed **227/227 tests across 9 files**, with
`--maxWorkers=2`: the new suite, controller completion/phase receipts, battle
snapshot, original campaign/support plans/Take persistence, and tactical-tower
persistence/route suites. No full suite, build, browser or emulator was launched.
Independent production review has been requested. TypeScript will be rerun after
the other worker's in-progress test typing is resolved.

TypeScript was rerun on combined local head `57f6f3f` after the other worker's
committed test correction: `npx tsc --noEmit` and `git diff --check` both pass.
The earlier transient TypeScript failure remains recorded above. Independent
review is still pending; these checks do not establish full release acceptance.

## Independent review: restore regression (must fix)

Independent review of immutable `57f6f3f` ran 331 focused tests: 330 passed and
one existing allied-rescue persistence test failed. A local rerun of
`npx vitest run tests/rules/allied-rescue-persistence.test.ts --maxWorkers=2`
confirms **51 passed, 1 failed** before correction. The failure is
`allied carried-only terrain is accepted without synchronizing a stale position`
at line 129, with `Original unit occupies blocked terrain` from constructor
validation at `src/battleController.ts:44`.

The constructor incorrectly validates its temporary factory state, which restore
immediately discards. The trusted content template has an uncarried passenger
coordinate on a wall; the actual already-validated saved battle has that living
passenger carried and intentionally preserves its stale coordinate. This is an
existing supported persistence case, not malformed saved content.

Next correction: remove validation of the discarded temporary constructor
state. Retain both existing actual-snapshot checks in restore, the detached
trusted template, every final candidate guard and restart validation. Do not
weaken the fixture or validator or normalize legacy passenger coordinates.
This record captures the failing evidence before the production correction.

## Restore correction and focused validation

Removed only the constructor's validation of its temporary factory state.
Restore still validates the actual saved snapshot before and after normalization;
all candidate/restart checks and the detached authority capture remain intact.
The existing allied-rescue fixture and validator were not edited.

Added one regression showing that a valid carried-only snapshot restores with
its stale blocked coordinate unchanged, still rejects final-Wait history
overflow atomically, commits the fitting Wait normally, and rejects publishing
the invalid fresh uncarried roster on restart.

Validation after this correction: **280/280 tests across 10 focused files**
passed with `--maxWorkers=2`, including all 52 allied-rescue persistence tests,
all 32 new precommit tests and the previously listed compatibility suites.
`npx tsc --noEmit` and `git diff --check` also pass. Independent re-review is
requested on the corrected commit. No browser/package/reference acceptance has
executed; those final gates remain mandatory.

## Independent re-review

The minimal correction at `bd7451b57673a01fd53c177f940b34de0eb903dc` removes only
validation of the temporary discarded constructor state. Independent immutable
re-review passes 499/499 tests across 20 focused files plus TypeScript, with
production hashes unchanged throughout. The existing carried-passenger fixture
and validator are unchanged. The reviewer confirmed trusted-template isolation,
rejection immutability, receipt withholding, state-root identities and generic/
progression compatibility, with no remaining must-fix in this bounded package.
Full isolated aggregate and actual browser/package/reference acceptance are
still required; no frozen candidate has been changed by this repair.
