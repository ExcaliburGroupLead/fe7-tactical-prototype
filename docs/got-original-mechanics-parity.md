# Original mechanics parity audit

Updated November 7, 2026. Status: implementation audit, canonical restoration and
shared-mechanics completion inventory. Passing original-rules parity is a
necessary checkpoint, not a claim that all shared mechanics are finished.

## Authority and audit boundary

The owner's latest direction is explicit: the original grid prototype controls
battle, movement and other mechanisms; GoT supplies story, artwork and UI.
The former deterministic GoT exchange was an implementation assumption, not an
authoritative replacement. The authoritative implementation is:

- [GameState and data types](../src/rules/types.ts), the modules in `src/rules/`,
  and [BattleController](../src/battleController.ts).
- [createPlayableScenario](../src/content/playableScenario.ts), which derives
  its real classes, items and terrain from
  [createReferenceScenario](../src/content/referenceScenario.ts).
- [Original UI](../src/main.ts) and [map renderer](../src/presentation/scene.ts)
  establish which implemented actions are actually exposed.
- [Evidence ledger](../src/content/evidenceLedger.ts) distinguishes implemented
  rules from observations, open questions and deliberate prototype limits.

The comparison below describes the GoT implementation **before the concurrent
original-engine restoration**. Sources were inspected from the committed local
snapshot at audit start, while uncommitted restoration files were kept separate.
A combat-only adapter was being built concurrently; its existence does not close
movement, action, support, AI, objective or campaign differences. The coordinator
reported remote checkpoint `f622bd5` at assignment; this audit does not independently
claim remote verification of that SHA.

### Immediate architectural decision

Use **one canonical `BattleController` and `GameState`**, not a second controller
that copies rules. GoT should call the original controller, render its state and
animate facts that already resolved. Saves wrap that state with a versioned
edition/content contract. No art asset, DOM event handler, tutorial animation or
forecast may rewrite legality, damage, movement budgets or phase progression.

A new renderer can change layout, unit art, speed, labels and access to history.
It must expose every supported controller command with the same commitment and
Back behavior. Scenario data may be authored separately, but changing a bow's
range, a unit's movement, an objective or recovery policy is not merely a skin.
Start with the actual original playable scenario as the parity fixture. Do not
invent named-cast classes/stats to fill gaps.

## Priorities

- **P0:** replace the parallel tactical rules path and preserve deterministic
  state/commit semantics before calling the release restored.
- **P1:** expose every already implemented original interaction through the new
  renderer and verify it through real pointer/touch input.
- **Decision:** data or campaign behavior has no original equivalent. Keep it
  separate/deferred rather than inventing an FE7 rule or claiming parity.
- **Open shared work:** unsupported, guarded or TODO behavior is not restored
  merely by copying its guard. The owner now wants shared mechanics finished;
  these gaps need the evidence/specification listed below before implementation.
  They are not permission to invent FE7 behavior.

## Movement, range, terrain and occupancy

| Priority / subject | Actual original behavior and references | Pre-restoration GoT difference | Restoration and acceptance |
| --- | --- | --- | --- |
| P0: path authority | `movement.reachableTiles` returns cost, valid endpoint and path; `actions.performAction(move)` accepts a generated reachable endpoint. `BattleController.clickTile` calls it. Tests: `rules/movement.test.ts`, `rules/regressions.test.ts` (“movement consumes the activation budget”). | `got-pov/battle.ts` maintains separate `routes`, `cost`, `reachableTiles`, `move`. `tacticalPresentation.previewWalkPath` duplicates path search for animation. | Render and animate the canonical reachable result. Remove the release dependence on the second search. Paths must agree with the authoritative destination and budget, including unequal terrain costs. |
| P0: movement costs | `movementCost` reads the class's movement type. Reference forest: foot/armor/bandit/pirate/mage 2, cavalry 3, flier 1. Mountain and fort tables exist; closed walls block everyone. | GoT treats all forest as 2 and all non-wall plain as 1; only plain/forest/wall are represented. | Use canonical terrain/class tables, not colors or sprite category. The original playable map contains a fort. Reference-only mountain/flier cases remain engine tests, not invented content. |
| P0: remaining budget and rollback | `GameState.activation` tracks `origin`, `movementSpent`, `committed`, plus a Canto anchor. Uncommitted movement cancels to origin. Subsequent movement cannot renew the budget. | GoT has `moved/acted`, a detached destination preview and atomic move+terminal command. It cannot express committed Trade followed by commands or post-support Canto. | Canonical activation must survive renderer changes. Back at each menu depth must call controller cancellation, never blanket-reset a committed activation. Test full state, inventory and RNG equality before commitment. |
| P0: occupancy/factions | `stats.isOnMap` excludes dead/carried units; allies can be passed but not stopped on, enemies block. `isEnemy` considers player/NPC allied and neutral non-hostile. `actions` restricts actions to current faction. | GoT only models player/enemy, with same-team pass-through and different-team blocking; no carried/NPC/neutral states. | Preserve canonical faction and carrying identities. Green/yellow visual roles must not redefine hostility or add a new mechanical faction. Temporary controllability requires explicit scenario ownership, not a color-based rule. |
| P0: weapon reach | `attackableTilesFromReach` unions ranges of **usable inventory weapons**, suppresses attack overlay during Canto, and uses exact range arrays. Original Iron Bow is `[2]`; swords/axes are `[1]`. `BattleController.targets` checks `actionError`. | GoT uses one fixed min/max interval; the player's short bow is 2–3. Overlay helpers exclude wall tiles and are detached from weapon inventory eligibility. | Call original range/target queries. Restore actual equipment ranges and range-based counters. Do not keep 2–3 to preserve an old solution plan. Red fills are presentation of these results only. |
| Decision: numerical movement | Actual playable infantry have MOV 5; cavalier has MOV 7. These are fixture stats, not a universal class formula. | GoT factory gives every player MOV 4 and enemies MOV 3. | The parity fixture must use the original data. Later scenario tuning is explicit content work, not a UI change. Do not infer every cavalry/flying class's approved stats. |
| Excluded: fog/weather | Helpers represent fog collision and weather-cost tables. `actions.applyAction` rejects fog entirely; weather movement throws without validated tables. `resolveMovementPath` is a helper, not a safe public path validator. | GoT has neither. | Preserve the original guards. A helper test for hidden collision does not establish playable fog or authorize a new fog/weather implementation. |

## Turns, actions and support

| Priority / subject | Actual original behavior and references | Pre-restoration GoT difference | Restoration and acceptance |
| --- | --- | --- | --- |
| P0: atomic rejection | `performAction` applies to a clone then assigns only after success; `actionError` probes a clone. It checks phase, objective, controllability, active actor and Canto restrictions. | GoT clones state too, but validates a smaller action union and allows no persistent activation owner. | Keep the canonical reducer as authority, including after stale UI selections. A rejected command must leave all gameplay state and renderer mode coherent. Tests: `rules/regressions.test.ts`, `rules/support-interface.test.ts` invalidated confirmation. |
| P0: phase loop | `advancePhase`: player → enemy → NPC → player, skipping absent non-player factions; increment turn only on return to player. Refresh only entering faction and apply phase effects once. Active activation blocks phase advance. | GoT has player/enemy only; resolves whole enemy phase and refreshes both movement/action flags. End player phase directly marks every player acted. | Use `BattleController.endPhase/enemyStep` and `phases.advancePhase/runAiUnit`. Visual banners must observe actual phase changes. Test last available rider in Canto cannot be skipped by End Turn. |
| P0: action completion | Attack/Wait end activation. Staff ends healer's action. Noncombat item/Rescue/Drop use the Canto-aware finish path. Controller automatically advances when no controllable player remains. | Attack/care/interact/Wait all call one terminal `finishActor`; no support continuation. | Drive completion from controller output rather than assuming every button ends a unit. Do not reset defender activation for a counterattack. |
| P1: weapon choice/equip | Usable inventory weapons are selectable before target/forecast. Equipment is free, reorders inventory; preview weapon is applied on a cloned `previewState`, actual choice commits on attack. Class ranks, ownership, uses and silence gate use. | Fixed loadout with no item selection, inventory ownership or rank gate. | Present Weapons and Items from `canUseItem/getItemDefinition`; call `chooseWeapon/previewState/confirmCombat`. Cancel must not equip the preview or consume uses/RNG. |
| P1: inventory/trade | At most five dense inventory slots; swap or transfer into one empty slot; normalize equipment ownership on both units. Trade commits movement and exchange but keeps commands. Original UI allows **one** exchange per activation. Foot Back after Trade ends; opted-in rider Back enters Canto. | No Trade, item instances, dense slots or committed support command. | Render `beginSupport`, `alliedTargets`, `inventorySlots`, `chooseTradeSlot`, `confirmSupport` and layered `cancel`. Preserve the one-exchange limit. Tests: `rules/support-interface.test.ts`, `rules/flow.test.ts`, `rules/reference-observations.test.ts` REF-FLOW-04. |
| P1: Rescue | Adjacent, living, on-map, non-neutral ally; no nested carrier/passenger. Aid ≥ target CON. Foot Aid = CON−1, male mounted 25−CON, female mounted 20−CON. Carried unit leaves map; effective carrier SKL/SPD are floored halves. | No carrying state, Aid/CON or Rescue menus. | Use `stats.canRescue/calculateAid/getEffectiveStats` and controller confirmation. Show passenger/carrying labels. Tests: `rules/actions.test.ts`, `rules/reference-observations.test.ts`, `rules/support-interface.test.ts`. |
| P1: Drop | Adjacent empty tile that **passenger** can occupy. Clear reciprocal carry link; passenger ends action only if its faction matches current phase. Noncombat finish can enter Canto. | Absent. | Render `dropTargets/confirmSupport`; do not validate terrain using the carrier. Invalid/occupied/distant drops must preserve passenger and state. Tests: `rules/regressions.test.ts`, `rules/support-interface.test.ts`, `rules/canto.test.ts`. |
| P1: Canto | Only explicitly opted-in classes; original catalog opts in cavalier, **not every mounted/flier**. Remaining budget after Rescue/Drop/healing item or Back after Trade; movement-only, Wait-only menu. Back restores post-action anchor, never the support action. Attack/Wait do not start Canto. | Absent; moved boolean cannot represent it. | Render modes `canto/canto-command` and controller budget. Full ordinary-input gate must include exact budget, over-budget refusal, Back, Wait, exhaustion and interruption. `rules/canto.test.ts` is the authoritative regression set. |
| P1: healing staff | Eligible staff, class rank, allowed range, injured allied target; heal `min(missing HP, 80, staff power + MAG)`, consume one use, end action. Original Heal: range1, power10, uses30; Vale MAG6. | Nonmagical “care” uses a custom care-stat formula and three charges; medic also has a melee knife. | Skin staff/items only if labels remain truthful; do not keep a separate care reducer. A nonmagical healing system would be an explicit new mechanic, not parity. Tests: `rules/flow.test.ts`. |
| P1: healing item | Own consumable heals to cap, consumes uses, removes exhausted instance from inventory; mounted eligible use enters Canto, foot use ends. Original Vulnerary heals10 with3 uses. | No consumable inventory; care applies only to adjacent ally. | Present item effects using `actionError` and call `execute(useItem)`. Preserve state after invalid full-HP use. Tests: `rules/actions.test.ts`, `rules/canto.test.ts`. |
| P1: terrain healing | `applyStartOfPhaseEffects`: entering faction heals floor(maxHP×healPercent/100), capped at max. Fort20%. | No fort or phase healing. | Use original phase effects. Verify exactly once per entry, including reload, animation skip and AI transition. Test: `rules/flow.test.ts`. |
| Excluded: extra support/status | Take has a specific `test.todo`; Give and repeated transfers are absent. Carrier combat is explicitly rejected pending passenger-death validation. Restore/status staves and non-heal consumables exist only as type possibilities; action layer rejects unsupported effects. Status timing rejects phase transitions with statuses. | Absent, but adding them would not be restoring the implemented prototype. | Retain guards and TODO. No relationship-support bonuses, recruitment, new status tick, generic mounted Canto or “temporary support” mechanic should be invented from FE7 familiarity. |

## Combat and forecast

| Priority / subject | Actual original behavior and references | Pre-restoration GoT difference | Restoration and acceptance |
| --- | --- | --- | --- |
| P0: forecast | `combat.forecastCombat` produces both sides' damage, displayed HIT/CRIT, AS, count, follow-up, range, counter, triangle/effectiveness. `src/main.ts` displays names/weapons/HP/DMG/HIT/CRIT and explicit confirm. | `attackForecast/exchangeForecast` promise deterministic strikes/final HP; no hit or critical probability. | Use the canonical forecast, never roll to populate it or promise resulting HP. New panel may be visually different, but paired stats and no-counter notation must come from the same preview state used at confirm. |
| P0: formulas | Physical STR versus DEF+terrain defense; magical MAG versus RES+terrain resistance. Weapon might/triangle/effectiveness; damage can be **zero**. HIT uses weapon hit, SKL, LCK, AS and terrain avoid; CRIT uses weapon/class/SKL versus target LCK. | Minimum1 `power−guard`, no terrain hit/defense, triangle, magic, skills/luck or crit. | Reuse `forecastCombat/resolveCombat`, not a partial formula copy. Controlled tests compare exact fields and resolution against original functions. `rules/combat.test.ts`, `rules/reference-observations.test.ts`. |
| P0: speed/sequence | AS=max(0,SPD−max(0,weight−CON)), with carrier penalties from effective stats. Gap≥4 grants follow-up. Initial attack, eligible counter, one side's follow-up; death stops immediately. | GoT uses explicit agility-derived AS and deterministic fixed-loadout exchange. | Preserve actual weapon/class/stat data. Do not map every combatant to equivalent all-foot stats and call it a reskin of the original roster. Tests include AS floor, gap3/4 and lethal opening. |
| P0: RNG | Seeded `battleRandom` stored in `GameState.rngState`; hit uses 2RN, successful hit then crit uses 1RN. Rates0/100 short-circuit. Seed makes replay reproducible, **not certain hits**. Exact FE7 RNG stream remains deferred. | No combat RNG; seeded growth is separate and does not substitute for combat RNG. | Persist/restore RNG atomically with resolved combat. Forecast, Back, Journal and animation must consume none. `rules/combat.test.ts`, `rules/flow.test.ts`. |
| P0: durability | Ordinary physical misses preserve use; successful physical, magical misses and consumeOnMiss weapons spend use; unbreakable skips use. Ordinary last-use break prevents later rounds; backup equips only after entire exchange. Brave completes current pair, even if first strike breaks, but no later pair. | Only finite care supply, no weapon uses. | Canonical item instances must be durable state, not regenerated on every adapter call. Preserve spent weapon and backup ownership across save/reload. `rules/regressions.test.ts`, `rules/reference-observations.test.ts`. |
| P1: special properties | Shared engine implements Brave, single-reaver reversed/doubled triangle, double-reaver ordinary triangle, tag effectiveness (×2 in this baseline), physical/magical distinctions. Most are controlled test fixtures, not stock scenario inventory. | Absent. | Preserve engine support and tests; do not invent new scenario items. Observed formulas do not establish every special item's menu eligibility. |
| P0: playback | Original resolution returns actual strike hit/crit/damage/HP. GoT has a useful separate committed event-to-animation layer. | Old clips assumed damage-only deterministic strikes; false attacks/miss text possible if reused unchanged. | Retain presentation separation while adapting actual rounds, including miss/critical/zero damage/break/death. Skip/Back/navigation cannot resolve again, consume extra RNG, award rewards or advance a phase twice. |

## AI, objectives, death, progression and saves

| Priority / subject | Actual original behavior and references | Pre-restoration GoT difference | Restoration and acceptance |
| --- | --- | --- | --- |
| P0: AI dispatch | `chooseAiAction` attacks from current square first. Best legal current target is greatest forecast damage, then lower HP. Aggressive otherwise moves toward nearest target (distance then ID); `runAiUnit` then attacks if possible or Waits. Stationary/attack-in-range never move. Controller consumes `availableUnits` insertion order. | GoT searches all reachable attack endpoints, prioritizes lower target HP then route cost/ID, moves all non-leaders and sorts actors by ID. | Reuse `enemyStep/runAiUnit/chooseAiAction`, including original profiles/order. Regenerate trial/browser plans from new mechanics rather than tuning AI to preserve an old plan. `rules/objectives-ai-status.test.ts`, `rules/flow.test.ts`. |
| P0: terminal conditions | `evaluateObjective` prioritizes required-unit death, then recorded victory. Implements defeat-boss, rout, explicit seize and defend-turn completion. Stock playable scenario is defeat-boss with required lord. Carried living lord is not dead. | GoT loses only when all players die or maxTurns expires; wins after rout plus beacon. | Canonical objective state decides outcomes. Actual original fixture must preserve lord loss/boss win. “All enemies + beacon +20 turns” is a new scenario contract, not a presentation choice. Tests: `rules/objectives-ai-status.test.ts`, `rules/regressions.test.ts`. |
| P0: seize | Specific `seizeUnitId` must stand **on** objective tile; action records victory and ends turn. The action uses explicit ID, not an inference from art or any class name. | Any player on/adjacent to beacon may secure it; victory waits for rout. | Expose canonical Seize only when `actionError` permits. Do not retain generic adjacent Interact as a replacement. |
| Decision: death/recovery | Combat marks defeated at HP0 and removes unit from map/control. Required unit death loses. Restart rebuilds the scenario. No multi-chapter permanent-death/revival system exists. | GoT preserves party identities, restores knocked-out units/full HP/care at next camp and rolls back to checkpoint on retry. | Restore in-battle death. Separate/defer camp revival and multi-mission injury policy; do not invent FE7 permadeath persistence or silently claim the existing revival is baseline. |
| Decision: XP/growth/promotion | Original `GameState`, `Unit`, `BattleController`, original entry and rules have **no** XP, level, growth or promotion implementation. `gameplay-lab` is explicitly an independent prototype, not the original battle engine. | GoT starts neutral units at career level4, accrues event XP at custom rates/caps, applies only on victory, promotes at level5 with career XP preserved, derives later stats from lab growth. | Separate/defer this system in the original-mechanics edition. Preserve raw old saves. Do not introduce FE7 XP formulas, growth rolls, promotion reset or item requirements without a distinct established implementation/decision. `got-pov/rewards.ts`, `campaign.promoteMember/advanceEncounter`, `gameplay-lab/progression.ts`. |
| Decision: content versus mechanics | Original playable content has Rowan/Mara/Vale/Nia/Alder and three opponents, inherited classes/equipment and MOV/stat values. Reference includes a flier/mountain, excluded from playable content. | GoT substitutes three trainees, custom stats, stronger enemies over three trials and no mounted unit. | An exact original-scenario reskin is the first parity acceptance fixture. Later GoT encounter/roster content must explicitly retain authoritative mechanics and distinguish data changes. Named story cast bindings remain unapproved. |
| P0: save state | Original battle has deterministic state and restart, but no browser persistence API. Its mechanical state includes RNG, inventory instances/equipment, class/terrain content, statuses, carry links, objective/victory, phase and activation. | GoT strict versioned saves omit most original mechanical fields, serialize simplified roster/reward/checkpoint, and preserve transient destination/menu separately. | Build a versioned storage wrapper around canonical state. Preserve old raw namespaces with explicit legacy continuation or non-destructive archive. Never reconstruct depleted equipment, carrying or committed Canto from defaults. Validate data/content identities and reciprocal ownership; no callbacks/code from saves. |
| P0: save commitment/interruption | Original uncommitted movement has a cancel anchor; Trade/Canto can be committed while activation remains open. | GoT only saves before/after complete activation; `clearControl` on navigation knows nothing about committed intermediate actions. | Define save projection: an uncommitted preview may restore canonical origin, but committed Trade/Canto **must** retain current inventory, support links, budget and anchor. Reconstruct controller mode from saved committed activation. Test reload/navigation during forecast, after Trade, during Canto, and during playback. |
| P1: history | Original log is a state array; GoT Journal additionally exposes battle log and separate story conversations. | Useful UI addition, not a rules authority. | Journal reads state/event history. Reopening or scrolling it cannot replay actions, consume RNG or re-award progression. Keep authored dialogue checkpoints separate from tactical edition. |

## Scripted tutorial boundary

`src/got-prologue/tutorial.ts` is a pure milestone reducer with fixed pixel
routes and prescribed Waymar/Will/Gared outcomes. `lessons` explicitly says these
are authored routes, **not a terrain/collision map**. Selection, one destination,
Wait/attack/end-turn/escape set tutorial milestones; there is no `GameState`,
inventory, forecast probability or AI simulation.

This remains valid **story staging**, but cannot certify shared movement or
combat rules. Do not present the authored parry as the normal battle engine's
HIT/DMG result. Keep fixed narrative outcomes isolated, or implement an explicitly
authored event layer around canonical mechanics where appropriate. Do not invent
Waymar/Other combat stats merely to get a probability panel. The real original
scenario should teach actual weapon choice, forecast/counter, inventory and
support behavior independently of these cinematic milestones.

Relevant tests: `tests/got-prologue/tutorial.test.ts`,
`tutorial-persistence.test.ts`, `tutorialPresentation.test.ts`; these validate
milestones and presentation cancellation, not original-rules parity.

## Finite restoration packages and acceptance

1. **P0 canonical model/edition:** one controller created from original playable
   content; original `src/rules/*` and `BattleController` untouched. New save
   edition with raw legacy preservation. No new gameplay from the renderer.
2. **P0/P1 presentation adapter:** original map reach/target queries; viewport
   action menus, paired forecast, original inventory/weapon choice, Trade,
   Rescue/Drop/Canto, Items/staff, phase banners and Journal. Animation uses the
   reducer's route/result and never a second simulation.
3. **P0 state proofs:** compare direct original controller and skinned adapter
   snapshots after identical command streams. Include canceled weapon previews,
   physical miss, critical, zero damage, break/follow-up, Trade commitment,
   Canto Back, passenger/terrain validity, required-unit loss and NPC phase.
4. **P0 persistence proofs:** preview and Journal leave raw saves/RNG unchanged;
   committed intermediate state survives reload; outcome and phase events apply
   once; strict malformed-save rejection preserves data. Legacy edition is
   explicit, not a silent behavior migration.
5. **P1 real-input gate:** desktop and touch through stock original scenario,
   forecast confirm/cancel, inventory/support/Canto and full enemy cycle. Assert
   in-viewport controls and pixels, no horizontal/document growth, no browser
   errors, and no external or private/source/ROM requests. Only after canonical
   parity should any separately approved GoT trial/content plans be regenerated.

### Explicitly not promised by this audit

Complete FE7 emulation; exact FE7 RNG stream; arbitrary weather/fog; status tick
rules; Take/Give; carrier combat/passenger death; repeated Trade chains; every
mounted class's Canto; relationship support bonuses; a new XP/promotion/permanent
loss system; approval for cast stats, deployment or public visibility.

## Shared-mechanics completion inventory

The owner's later clarification expands the goal beyond restoring the existing
prototype: shared mechanics must be completed for all campaigns. The earlier
matrix's “Excluded” labels mean **not already implemented in the original**, not
“finished” or permission to defer the owner's request. No arbitrary deadline
supersedes quality or verification. The following is the remaining work inventory;
unknown behavior must be resolved with verified evidence or an explicit game
specification before its guard is removed.

| Shared capability | Current implementation/evidence | What remains before implementation can be called complete |
| --- | --- | --- |
| Take | `tests/rules/reference-observations.test.ts` has an explicit TODO. Ledger records EXT-TAKE-01/02: Lowen takes Eliwood from Marcus, retains commands, Back enters Canto. No `GameAction` or controller menu exists. | Implement the verified transfer/commit/Back scope with reciprocal carrier links, capacity/eligibility and atomic refusal; verify transfer prerequisites and additional Take→Drop/transfer chains separately. Add source-controller, save and actual-input tests. The existing observation alone does not settle every chain. |
| Give | No action, menu or validated prerequisite/action-economy record. | Verify giver/receiver eligibility, capacity, adjacency, commitment, remaining commands/Canto and passenger state. Then one shared action/controller/UI/save implementation. Do not derive it by simply reversing Take. |
| Carrier combat and passenger death | Effective carrier SKL/SPD halving is implemented/tested. `actions` rejects attacking when attacker **or target** is carrying. Ledger identifies passenger death as unresolved. | Verify carrier death, passenger survival/placement/action status, terrain/occupancy constraints and nested phase/outcome effects; implement shared outcome handling and corresponding playback/save records. Removing the guard without this handling is incomplete and unsafe. |
| Fog | Reach helper can encounter hidden opponents and `resolveMovementPath` reports the blocked step; playable action layer rejects fog. | Establish visibility/reveal rules, hidden collision commitment and remaining action semantics, target eligibility, AI visibility, save state and presentation. Add full turn/controller tests, not just the isolated helper test. |
| Weather movement | Type and lookup hook exist; missing weather tables throw. No playable validated weather data. | Verify per-terrain/per-movement-type rain/snow tables and any timing exceptions; introduce shared content data and boundary tests. Do not substitute generic doubled costs. |
| Status timing/effects | Types include poison/sleep/silence/berserk; control/item checks partially recognize them. Start-of-phase effects reject any statuses. Poison/terrain order remains unresolved. | Verify damage/rolls, order with healing, countdown/expiry, control/AI effects and cure behavior. Then implement atomic shared phase effects with RNG/save equivalence. Existing sleep/silence eligibility checks do not constitute complete statuses. |
| Restore/status staves and non-healing items | Types list Restore/status staff and poison cure/resistance boost. Only Heal staff and healing consumables are executable. | Verify target/range/rank/use/effect/timing rules and explicit supported item data; add action/controller/persistence/forecast or confirmation treatment. Type alternatives alone are not shipped behavior. |
| Recovery AI and exact AI claims | `chooseAiAction` throws for recovery. Stationary/attack-in-range/aggressive are intentionally simple named profiles; exact FE7 tie-breaks are unresolved. | Define or verify recovery selection/path/action behavior. Keep named current profiles truthful; exact FE7 chapter AI needs its own evidence, not guessed priorities. |
| Repeated/multi-partner Trade | Reducer supports individual exchanges; normal controller intentionally allows one per activation based on established scope. | Verify commitment, menu retention, allowable repeated partners and ending/Canto behavior before lifting UI limit. Add cancellation, inventory-ownership and save round-trip cases. |
| Expanded Canto class/trigger mappings | Cavalier opt-in and current noncombat triggers are implemented; other mounted classes and transfer triggers are not established. | Verify explicit mappings and triggers. Do not make every mounted/flier class Canto-capable simply because it has `mounted:true`. |
| Additional objective variants | Defeat-boss/rout/exact-tile seize and defend-turn completion exist. Optional `defend.tile` is represented but not used to detect tile loss. | Define or verify defense-location loss and any new event objectives. Preserve required-unit priority and explicit victory timing. Do not imply every objective type has full scripted-campaign support. |
| XP/growth/promotion across campaigns | Original battle has none. Separate lab/old GoT experiment has fixed paths and provisional career-XP/growth/reward choices. | Reconcile the shared progression specification with the owner's earlier fixed-class goal and latest single-mechanics direction. Adopt one explicit shared contract, with evidence for any claimed FE7 behavior, then integrate saves/rewards/stat effects. No inferred FE7 XP formula or silent conversion of old saves. |
| Between-chapter recovery/death | Original engine resolves battle defeat/death and restart. Current canonical trials instantiate original roster/checkpoints; this is trial content, not a permanent-loss/revival campaign system. | Specify shared campaign recovery, persistent resources and death policy; implement once outside story skins with clear edition/migration tests. Do not call full-party trial reset a universal mechanics rule. |

This list follows actual implemented types, guards and documented unresolved
areas. It does not expand scope to unrelated mechanics merely because another
Fire Emblem game has them. Each campaign must consume the shared implementation;
story/art/UI must not silently implement an alternate version.

### Canonical renderer checkpoint

`src/got-pov/originalControllerView.ts` and `originalViewModel.ts` now render the
original controller directly, with all currently implemented weapon/item/staff,
Trade/Rescue/Drop/Canto and eligible Seize controls. Grid range/path data comes
from `src/rules/movement.ts`. Actual command return values flow to a separate
committed-animation callback; no resolver is replayed. New read-only command
presentation tests compare state and results with direct controller calls.

`temporarySupportIds` is a **presentation annotation only**: only existing
player-faction units can be colored yellow. The original scenario contains no
temporary support recruit, and the Journal states that honestly. Control and
hostility remain original controller decisions.

Fresh scoped check for that checkpoint: TypeScript and **107 tests plus one
existing Take TODO** pass across the original rules and new command presentation
suite. This is not browser, pixel, full shared-mechanics or cross-campaign
completion. Canonical save/host/forecast/animation integration is coordinated
separately; exact final-head private CI remains required.

## Validation and restart

Fresh audit validation: `npx vitest run tests/rules` passed **94 tests, 1 existing
Take TODO**, across10 files. No original rules/content/controller/source-UI file
was changed during this audit. This checks the authoritative baseline, not the
concurrent restored GoT edition. No local browser retry was attempted after the
known socket restriction. Private CI must validate the final remotely published
head; physical Safari/mobile remain unverified.

Read this file with `docs/got-integration.md` and the evidence ledger. The
coordinator owns publication and the canonical runtime integration plan. Update
rows only after the corresponding implementation and acceptance evidence exist;
a new combat panel or a passing old deterministic trial is not full parity.

## Viewport follow-up

The canonical renderer now leaves combat confirmation layout to the shared
forecast panel, so its comparison scrolls internally while Cancel/Confirm stay
on screen. The mobile command grid reserves space for the original roster's
actions, including Wait. Phase banners wait until committed combat presentation
finishes instead of expiring behind it. These are presentation-only changes.
TypeScript, focused command/forecast tests and the guarded build are rerun for
this checkpoint; actual desktop/touch and short-landscape bounds remain private
CI gates, not a claimed local pixel pass.

Movement presentation additionally verifies an actual canonical position change
before playing a stored route. Back after committed Trade can end commands
without moving the unit; it must not animate a false return to the pre-trade
square. Five focused regressions cover original routes, this committed case,
ordinary rollback, Canto rollback and mismatched proposed endpoints. They pass.
Full TypeScript/build rerun waits for the concurrent Take interface additions;
that pending integration is not a failure of the tested movement helper.

### Essential forecast visibility correction

Private CI's 28/28 tactical input pass verified outer bounds but the actual mobile
and short-landscape screenshots exposed a weaker test: only HP was initially
visible, while DMG/HIT/CRIT required internal scrolling. The panel now keeps each
side's name, weapon and all four essential values in a fixed compact comparison.
Only class/full stats/range/uses/counter details and attack order scroll below it.
New browser assertions require every HP/DMG/HIT/CRIT value and both choices to be
fully visible before scrolling and after expanding/scrolling secondary details.
Eight forecast units, TypeScript and the 142-file guarded build pass. This new
layout still requires its own private CI and actual screenshot review.

### Bounded Take-to-first-Trade acceptance (November 8)

Confirmed own-phase Take now relocates/ends the passenger only on confirmation
and grants an explicit optional first-exchange allowance, separate from movement
commitment. The original controller supports the own carried passenger through
its carrier tile or named partner button, plus existing adjacent allies. Only
confirmed first swap consumes the allowance; selection and layered cancel are
pure. Back enters mounted Canto or ends foot/exhausted receivers. Unmarked old
activation saves retain their historical behavior without inferred permission.
Give, other-phase passenger correction, repeated/multi-partner Trade and full
carrier combat remain unresolved. Exact evidence is recorded in
[Trade confirmation](reference/fe7-trade-confirmation.md).

`release-take.spec.ts` retains its ordinary Take/cancel/save/Canto coverage and
adds two authored-training-encounter input cases for passenger and donor Trade.
Both exercise cancel before commitment, available/consumed save reload, repeat
button refusal, inventory/RNG preservation and final Canto/Wait, with direct
controller expectations only as the oracle. No browser state is injected.
Desktop uses clicks and touch projects use taps. TypeScript and discovery of
15 cases across five release projects pass; actual execution awaits private CI.
No local browser was launched or retried for this checkpoint.

Exact-head acceptance: private `cc0d7346575ef6918f78161439413500cab82c08`, run
`42433821255`, source tactical job `128589106241` passed 36 desktop/touch cases;
immutable tactics job `128589106372` passed 34. These include the new passenger
and donor first-Trade flows. Package evidence artifact `13599460704` reports
browser exit 0 for archive SHA-256
`898a2b2d3153862f7ee31a5fde18dbfbbfba8c47c3b21ea82cace75ece56ac08`.
Desktop/touch Take screenshots were inspected: Trade is visibly enabled and the
carrier remains selected. They exposed stale help saying further trades await
validation before this first exchange. The shared original view-model and
standalone prototype now describe the available first Trade explicitly; no rule
changed. Ten view-model tests, TypeScript and 15-case discovery pass. New targeted
inventory/committed Trade screenshots and an inventory-slot viewport assertion
are prepared for the next CI run, not claimed already inspected or passed.
