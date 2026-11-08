# Explicit FE7 single-unit condition stages

`src/rules/conditions/phaseSteps.ts` exposes `applyFe7ConditionStep`. It does not
connect to phase orchestration, actions, saves, the battle controller or RNG.
The live `applyStartOfPhaseEffects` guard rejecting statuses remains intact.

The caller must supply living-unit HP, **effective** maximum HP including any
equipped-item bonus, none/poison status and its valid packed-field duration.
Each call applies one explicitly selected step to a copy:

- Countdown: a combined single-unit convenience step that decrements active
  poison duration and clears it on expiry. The pinned duration updater and
  expiry consumer are distinct operations; this helper is not a faithful
  representation of their intermediate active-status/zero-duration state.
  Do not use it to derive scheduler timing or queue order.
- Terrain healing: floor(effective maximum HP × supplied percentage / 100),
  capped at effective maximum. Source-derived arithmetic and clamp, not a claim
  that the retained terrain trial independently measured its gross heal amount.
- Terrain cure: clear poison when the caller explicitly supplies cure=true;
  healing and cure remain distinct operations.
- Poison damage: apply a separately resolved amount 1–3 only to active poison,
  rejecting lethal amounts. Source establishes the numerical range; all three
  amounts and one controlled blue-unit death are now in the separate accepted
  boundary report. This helper still draws no RNG and has no death-intent output.

There is deliberately no array-of-units, phase scheduler, automatic call order,
terrain lookup, RNG adapter or inferred effect cancellation. The caller must
resolve faction/map eligibility and timing separately. Unsupported conditions,
zero-duration active poison, malformed HP/percent/amount and lethal damage fail
closed. The helper's lethal rejection is preserved until its return contract is
intentionally changed; it never silently imposes a one-HP floor. Death and Game
Over are distinct. The newer [poison queue/HP policy](fe7-poison-queue-policy.md)
represents source-local eligibility, complete supplied draw allocation and
`deathRequired` separately, without applying death or adopting live phase rules.

Evidence: [bounded observations and corrected interpretation](fe7-conditions-observation.md).
Pinned assembly blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3` at source commit
`5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b` provides duration updater 08018300,
GetUnitMaxHp 08018AB0, HP adjustment 08018C7C, terrain targets 080242E8,
poison targets 080243BC and effect/death commit 080327FC. Local function order
must not be mistaken for proof of global process order.

Validation: fourteen focused Vitest cases cover immutable copies, observed plain
countdown/damage and expiry, effective maxima 18 versus 23, floor/clamp boundaries,
separate heal/cure, explicit poison amounts, lethal rejection and invalid inputs.
Thirteen conditions report tests pass. These are source-derived pure helper and
retained-evidence checks; no new emulator execution is claimed.

Later evidence: source-pinned equipment/effective-HP and RNG diagnostics and
controlled lethal boundaries passed private CI; see the
[source ordering review](fe7-conditions-source-order-review.md). Scheduler/process
commands, multi-unit runtime replay, full death/event effects and the caller's
RNG integration remain gates before live adoption. Do not remove the live status
guard to use either module prematurely.
