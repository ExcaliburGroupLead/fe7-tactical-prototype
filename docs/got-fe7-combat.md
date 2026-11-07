# Restore original combat rules in the GoT interface

## Active implementation (November 7)

The original grid prototype's rules are authoritative. GoT presentation must not
invent its battle mechanics. The first restoration package adapts neutral trial
combatants into the unchanged `src/rules/combat.ts` forecast/resolution engine.
The broader movement, items, AI, action timing and other base-mechanics audit is
in progress separately; this package is not a claim that every system is restored.

`previewCombat` returns the original paired forecast for `combatModel: "fe7"`.
`buildFe7Battle` creates an isolated `GameState` without mutating source data or
consuming RNG. Only committed attacks call original `resolveCombat`. That engine
owns 2RN displayed HIT, crit, zero damage, terrain, weight/constitution AS,
triangle, counters, follow-ups, durability and existing special-weapon behavior.
The neutral roster currently equips only ordinary iron weapons, not Brave or
magical weapons. No original baseline file or formula is modified.

## Explicit neutral data mapping

These are reversible prototype data choices, not named-character assignments:

- Growth vitality maps to max HP, power to strength (without pre-added might),
  precision to skill, agility to speed and guard to defense. Existing class
  progression modifiers apply before mapping.
- All six units have luck, magic and resistance zero. Constitution is 8 for the
  shieldbearer, 6 for bows, 4 for the medic and 10 for enemy axe infantry.
- Shieldbearer and medic equip the original Iron Sword. Both bow units equip the
  original Iron Bow, with range 2 rather than the older invented range 2–3.
  Enemy melee combatants equip the original Iron Axe.
- Enemy strength is its existing encounter attack budget minus actual weapon
  might, floored at zero. Skill is 5 plus the zero-based encounter index. Speed
  preserves existing neutral release inputs (raider 6, bow 5, captain 3).
- All trial units are foot infantry. Only equipped weapon categories are eligible
  in the adapter; there are no inherited named-character, armor or crit bonuses.
- Item definitions and terrain are cloned from `createReferenceScenario`, never
  duplicated or modified. Forest grants original avoid 20/defense 1. Plains and
  walls keep their original combat values.

## Save and event contract

New campaigns explicitly opt into content `neutral-fe7-v1` and storage
`got-pov:fe7:v1`. Omitted model and `exchange` retain their historical behavior
and save shapes under their old keys. Loading never migrates or writes old saves.
New FE7 fields are rejected in old models; mismatched content/keys are rejected.

Battle RNG is persisted as an unsigned 32-bit state, initially 7. Every committed
exchange uses the original engine's stream; opening/canceling a preview consumes
nothing. Current equipment uses persist, including broken/unarmed state. Existing
camp transitions refill weapons and carry the RNG stream, while retry restores
the encounter checkpoint's stream. These camp/retry choices are explicit existing
campaign behavior, not assertions about vanilla FE7.

Committed attack events contain hit, critical, base/full damage, actual HP lost,
exchange ID and strike order. Miss/zero-damage clips do not show a hurt reaction.
Critical overkill preserves full damage separately from bounded HP loss. The
existing provisional XP policy awards attack XP once per participant's first
positive-damage hit in an exchange, and one kill award per actual defeat. A miss
followed by a hit cannot lose or duplicate that attack award. This campaign XP
policy and nonmagical care supplies remain separate from original-engine combat
and are included in the broader base-mechanics audit.

## Validation and next steps

Initial implementation: TypeScript passed; all 130 pre-existing GoT tactical unit
tests passed. These regression passes establish old behavior preservation, not
new FE7 acceptance. The new 35-case parity, seeded RNG, durability, miss/critical presentation,
strict persistence and campaign-continuation suite now passes. Its mixed-rank
fixture found and fixed a shared-class rank overwrite in the adapter. A fresh
GoT tactical run passed 172 tests across 16 files, including the separately added
trial-plan tests. TypeScript passed again. The separate
trial-play verifier is using the new public API. Browser verification remains in
private CI because local Chromium launch is blocked by executor socket policy.
No browser launch retry, merge, push from this synthetic checkout or deployment
is performed here. Parent publishes scoped commits through the GitHub connector.

## Canonical restoration supersedes neutral adapter as the live target

The owner subsequently clarified that every base mechanic, including movement,
must remain the original prototype. The live target therefore now uses the
original `GameState`, `BattleController` and `createPlayableScenario` roster, not
this neutral adapter as its authority. The adapter remains an explicitly
versioned compatibility checkpoint. Canonical campaign/save work is next in
`originalCampaign.ts`; no full canonical acceptance is claimed by these tests.
