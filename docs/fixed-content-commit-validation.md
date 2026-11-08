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
