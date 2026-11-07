# Canonical original-rules campaign and saves

## Authoritative state

The current GoT tactical entry uses the original `GameState`, `BattleController`
and `createPlayableScenario`, not the neutral `BattleState` adapter. First trial
state is exactly the original playable factory: Rowan, Mara, Vale, Nia and Alder;
their complete original inventories, stats, classes and AI; original forest/fort
movement and combat; boss victory and required-lord defeat.

`src/got-pov/originalCampaign.ts` adds only campaign content and persistence.
The first trial is Eastern Watchpost. The next two use the already-approved Ridge
Patrol and Beacon Road maps with the original roster and defeat-boss objective.
Map positions are content, not different movement or attack rules. Trial
boundaries refresh the base roster and equipment, restore full HP and carry the
battle RNG. The first trial retains Mara's original opening wound. No invented
XP, promotions or growth are applied; those features remain in labeled historical
modes rather than silently replacing the original engine.

## Contract and compatibility

The independent key is `got-original:save:v1`. Record fields are schemaVersion,
gameId (`got-original`), stageIndex, screen, battle and checkpoint. Earlier demo,
deterministic-release and neutral FE7-adapter raw keys are never read as this
format, migrated, overwritten or deleted by canonical persistence.

The factory, start/update/next/retry operations and load/save helpers are exported
from `originalCampaign.ts`. `createOriginalController` restores the actual
controller, including active committed Trade and Canto selections. Its restart
factory uses the trial checkpoint. Results are derived from the original
`evaluateObjective`, including victory reached by an enemy-initiated counter.
There is no new per-trial turn cap or custom beacon requirement.

Saving clones the state and invokes the original Cancel action for an uncommitted
move, or for tentative post-action Canto movement. It never changes the live
controller. Committed Trade inventory and movement anchor stay committed; Canto
retains its action, carried links and remaining movement anchor. RNG, durability,
inventories, staff healing, consumables, carried units and enemy-phase progress
round-trip without replaying a command. The host must not replace the live
controller with this persisted snapshot during a preview.

Validation checks exact original content definitions, unit IDs/classes/stats/AI,
map/objective and checkpoint. Dynamic HP, equipment ownership/uses, rescue
symmetry, active-unit/Canto fields, RNG and outcome are validated separately.
Unsupported or damaged data is left untouched and cannot be silently reinterpreted.
These are structural checks, not authentication that a local outcome was earned.

## Actual validation (November 7)

- 27 new canonical persistence/controller cases passed: exact factory parity,
  original movement and forecast parity, preview rollback, committed Trade,
  Rescue/Canto/Drop, staff/item use, enemy-phase stream, outcome, trial/retry,
  namespace preservation and invalid-state rejection.
- Complete available unit suite: 555 passed and one existing FE7 Take TODO.
- Separate canonical verifier reports all three original-roster trials won at
  turns 4/2/3 with all five units alive, save/reload after each command/AI step and
  identical checkpoint replay. No stats or seed modifications were needed.
- Aggregate TypeScript is pending the concurrently-written
  `originalControllerView` module. The current diagnostic is the missing import
  from `originalHost.ts`, not a campaign-module error. Browser/visual acceptance
  remains pending private CI; local socket-blocked Chromium was not retried.

Next: finish the original controller renderer/host, retain committed combat rounds
through a narrow return hook for playback, run the final aggregate checks and
private browser workflow. No merge or deployment is authorized by these commits.

## Committed presentation return hook

The coordinator approved a narrow observability change to the original controller
and phase runner. `confirmCombat`, `execute` and `confirmSupport` now return the
existing `ActionResult` from the action already performed. Targeted staff clicks
pass through that result. `runAiUnit` and `enemyStep` return the existing result
sequence from one AI step. No action is replayed and no new random rolls occur.
The UI can consume exact hit/miss/critical rounds rather than infer them from HP.

Five new hook cases compare returned results, full state and RNG with direct
original actions/AI sequencing. All five pass. The complete available unit suite
now passes 560 tests with one existing Take TODO. The canonical validator accepts
any positive safe-integer turn, imposing no custom encounter turn cap. Aggregate
TypeScript still reports only the pending renderer-module import at this point.

## Save hardening follow-up

The canonical suite now has 30 passing cases. Additional checks cover original
last-use sword removal/automatic backup equipment, depleted staff removal, and
malformed uncommitted/Canto rollback anchors. A loaded snapshot is validated again
after canonical cancellation; a forged anchor cannot restore a unit onto a wall
or another living unit. Raw invalid saves remain unchanged. No battle rule or
original-controller behavior changes in this follow-up.
