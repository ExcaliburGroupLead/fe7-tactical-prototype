# FE6 class functions and the shared combat stats contract

Mechanics draft #7. This is evidence and a starter class design for review, not a
campaign roster, weapon-access change, stat rebalance, promotion implementation,
or claim of full FE6 parity. The shared engine remains authoritative.

## Existing combat uses stats and gear

| Outcome | How the current engine computes it | Controlled paired check |
| --- | --- | --- |
| Damage per normal hit | Physical attacks compare Strength and weapon might against Defense; magic uses Magic and Resistance. Defense/Resistance terrain is applied, and the existing weapon-triangle and class-effectiveness multipliers still apply where eligible. | Physical 11 → 14 with +3 Strength, 11 → 9 with +2 Defense, 11 → 10 with forest cover. Magic 7 → 9 with +4 Magic and +2 Resistance. Irrelevant stat-pair controls do not change damage. |
| Displayed hit and actual miss | Skill adds two displayed HIT points per point and attacker Luck adds half rounded down. Defender attack speed, Luck, and terrain avoidance reduce hit. Weapon accuracy and the current triangle bonus apply before clamping 0–100. For intermediate chances the ordinary resolver averages two independent 0–99 rolls; displayed HIT is not literal true hit. | Skill +1 gives displayed 73% → 75%. The same 74/74 misses at 73 and hits at 75. Enumerating 10,000 pairs gives actual misses 14.31% → 12.25% in this fixture. |
| Critical | Weapon critical + floor(Skill/2) + any existing class critical bonus − defender Luck, clamped 0–100. A successful critical is three times normal damage, and a miss cannot crit. | Skill +2 and defender Luck −1 move displayed CRIT 3% → 5%; the same crit roll turns an 11-damage normal hit into 33 damage. A separate fixture confirms the existing class bonus input; no starter class gets such a bonus from this proposal. |
| Follow-up | Attack speed is Speed minus excess weapon weight above Constitution, floored at zero. An advantage of at least four permits another attack if range, survival and durability still allow it. Attack speed also affects enemy displayed HIT. | Effective speed 10 against 7 cannot follow up; 11 against 7 can. Lower Constitution by one under the same weapon weight and the attack speed returns to 10, removing the follow-up. Strike counts agree with the forecast. |

The figures are test inputs/outputs, not balance targets. Nothing changes the
current hit algorithm, damage constants, critical multiplier, weapon triangle,
ranges, RNG, or save schema. The [preceding range checkpoint](combat-range-foundation.md)
covers distance and counter eligibility separately.

## Four functional starting classes

The FE6 column describes the matching Japanese game data at the linked source
revision, not a prescription to copy its numbers. Listed ranks are base class
weapon experience, not guaranteed ranks of every recruit. FE6 checks the
specific unit's weapon experience and any relevant item restrictions at
[weapon use](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/item.c#L254-L290).

| FE6 class reference | How it functions in FE6 | Shared engine today and proposed GoT starting spec for review |
| --- | --- | --- |
| [Mercenary → Hero](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/jinfo.h#L47-L177) | A sword infantry class. Base Move 5; sword D. Ordinary foot terrain costs and no mounted or class crit flag. Hero Crest promotion points to Hero, with Move 6, a higher sword base and new axe access. | Existing mercenary definition has foot movement and stock sword equipment. Its fixed test-catalog rank table also permits lances, so it is not an FE6 sword-only definition. Proposed functional reference: unmounted sword infantry, ordinary foot terrain, no special class bonus; rank and any future Hero extension stay open. |
| [Knight → General](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/jinfo.h#L493-L625) | A lance armor class. Base Move 4; lance D. Forest still costs two, but mountains are impassable. Knight Crest promotion points to General, with Move 5, higher lance base, and new axe access; it retains the armored movement table. | Engine already supports armor movement and armor-targeting effectiveness. The current stock guard uses an axe, so leave that encounter exactly as authored. Proposed functional reference for any future player Knight: armored movement and FE6-style lance use, defense through stats rather than damage immunity, no mounted removement. No stock loadout or rank change. |
| [Cavalier → Paladin](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/jinfo.h#L1400-L1533) | Mounted sword/lance class. Base Move 7; sword E and lance D. Forest is costlier than on foot; its mountain cells are impassable. Its remaining-move behavior is conditional and excludes combat and staff actions. Knight Crest points to Paladin, which has Move 8 and a base axe rank. The promoted terrain table also changes mountain traversal; don't assume a speed boost is the only difference. | Stock Cavalier already has the mounted class and sword/lance rank entries; the current trial equips a sword. Rescue eligibility uses Aid, and certain validated support actions permit remaining movement, not a free second attack. Proposed functional reference: keep mounted terrain, access tiers and explicit removement action rules; do not expand Canto or quietly implement the FE6 Paladin branch. |
| [Archer → Sniper](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/jinfo.h#L673-L805) | Bow infantry. Base Move 5, bow D with foot terrain. Orion's Bolt points to Sniper, with Move 6 and a higher base bow rank. Both have ballista eligibility in the source; it is not reach granted to their handheld bows, which use their own item ranges. | Stock Archer has the foot table, bow rank, and range-two Iron Bow. The supported engine already handles item-specific ranges and cannot conjure an adjacent counter for that bow. Proposed functional reference: bow equipment and foot terrain; treat FE6 ballista eligibility as a separate future map/equipment spec, not approval to implement it now. |

### Reference mechanics and review boundaries

- [Original terrain tables](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/terrain_info.h#L60-L167)
  make terrain a part of each class rather than a flat Move budget: ordinary
  foot and armor both spend two on forest; ordinary foot can cross a mountain
  for four while armor cannot. [Mounted class tables](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/terrain_info.h#L555-L663)
  charge three in forest; base Cavalier cannot cross a mountain, whereas
  Paladin's promoted table charges six. These are examples, not a copied table.
- [Remaining movement](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/playerphase.c#L630-L659)
  in the source needs an eligible class/state and spendable movement, and
  explicitly excludes combat and staff. Its [Aid calculation](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/unit.c#L930-L939)
  also distinguishes foot and mounted units. Shared engine behavior is scoped
  to accepted actions; this does not certify all FE6 Canto/rescue edge cases.
- [FE6 promotion checks](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/itemuse.c#L384-L425)
  require level 10 or above and [class membership for the item](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/itemuse_info.h#L66-L94);
  the [original transition](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/battle.c#L1009-L1054)
  follows the fixed target class, applies class-base and weapon experience
  differences and resets level/EXP. The shared engine's current Promotion
  Practice is a single bounded, separate item transition; Company Trials
  tracks progression but does not enable promotion. This is not evidence that
  these four FE6 routes are implemented.
- **Recommended for review:** If Parth wants these classes in campaign rather
  than research only, introduce a separate class catalog instead of changing
  the stock trials. Favor the reference fixed paths over original branching
  promos for the first pass, if promotions enter scope. Confirm exact weapon
  access and ranks, which classes appear in the first tactical map, and when
  promotions enter the campaign before implementation. No named-cast mapping,
  character stats, numerical ranges, or siege decisions are made here.

The reference is reverse-engineered original game data rather than a Nintendo-authored
manual or an emulator run in this task. No upstream code, character data, assets,
or ROM are included; the tests independently describe our existing rules.

## Verification

- Five new combat-stat regressions test the paired examples above without
  changing runtime code.
- TypeScript and 67 focused combat, range, FE6 arithmetic, movement and Canto
  tests pass. Eight packaged Chromium checks total passed on desktop and
  emulated touch. The new test exercises the real training encounter: Iron Sword
  shows **11 DMG / 100% HIT / 4% CRIT**; Steel Sword shows **14 / 88% / 4%**
  against the same target. Querying both forecasts does not change the save.
  Confirming the steel attack matches the existing controller's committed state.
- No hosted CI, Safari, physical-device, FE6 emulator or campaign integration
  claim. No merge, deployment or animations in this checkpoint.

## Campaign-neutral class-function implementation checkpoint

The [four-class reference fixtures](../../tests/rules/fe6-four-class-function-reference.test.ts)
create independent synthetic class definitions using the pinned reference's
functional distinctions: Mercenary sword infantry, Knight lance armor,
Cavalier mounted sword/lance with conditional remaining movement, Archer bow
infantry. Tests cover reference movement costs, explicit category/rank gates,
Aid, armor effectiveness and the handheld bow's inability to attack siege
range. The reference ranks and Move values are fixture inputs only; none is
registered as a campaign class, and no recruit stats, growth, caps, equipment,
named cast, promotion item or save format changed.

The shared forecast presentation now distinguishes the last-use ordinary
physical attack that may follow up after its first miss. It preserves the
existing numeric attack count and resolver/RNG/durability semantics. The hint
requires an eligible non-brave, breakable physical weapon, one use, a possible
miss, and existing follow-up speed/range eligibility; the order text requires
both units surviving. Consumes-on-miss, guaranteed-hit and two-use controls are
separate. Both attack and counter sides have acceptance tests. High Road's
separate preview should reuse the same presentation condition in its own
integration review, not infer a new combat rule.

## Fixed-path promotion: explicit owner decisions before runtime adoption

The current registered Promotion Practice is a frozen evidence-bound FE7
practice path, requires exactly one mounted source/target pair, and rejects
weapon distances above ten. Do not broaden those validators to admit a
campaign merely to get around their guards. The FE6 reference paths above
are separate candidates.

| Decision | Recommendation for review | Acceptance after adoption |
| --- | --- | --- |
| Promotion structure | Four fixed paths at first (Mercenary→Hero, Knight→General, Cavalier→Paladin, Archer→Sniper); defer branching. | Only listed source/target pairs and item eligibility can succeed. Unknown class/item/target rejects without spending uses or changing saves. |
| Timing / resource | FE6-style level-10 minimum and class-specific promotion item as reference, but decide when each route/item first appears in the campaign before implementing roster. | Below-level, wrong-item, wrong-class and already-promoted attempts fail atomically; legal transition spends one item exactly once. |
| Stat and proficiency transition | Use explicit per-class transition data; reference-class base differences/EXP reset give the model, but approve campaign starting stats, growth, caps and rank changes separately. | Old class, equipped gear, unit ranks and progression state are validated, new caps/modifiers are coherent; legal loadout preserved or explicitly normalized. No overwrite of unrelated profile. |
| Action finalization / persistence | Proposed promotion consumes the ordinary action and carries forward stable unit identity, HP policy and explicit save revision; review HP gain and any remaining-move exception before code. | Save/reload after legal commit cannot repeat the upgrade or duplicate item consumption; old practice, archive and campaign saves remain compatible or visibly rejected with a reviewed migration. |
| Siege/equipment | Keep handheld bow range separate; review emplacement versus portable siege and operator/counter/ammunition policy, then add a dedicated campaign capability fixture covering 10+ tiles. | Legal exact distance, gap/adjacency rejection, counter behavior, movement, durability and save/reload tested together. Existing evidence-bound Promotion Practice range limit is unchanged. |

The four class-function fixture tests and conditional precombat controls were
replayed in Node against the exact locally hash-matched engine inputs. Full
Vitest/package/browser/CI at the updated branch head must be checked separately:
the current attached local workspace is read-only (Vitest cannot write its
temporary configuration or per-run SSR path). This checkpoint does not assert
cartridge or campaign parity, merge, publication or a new runtime class policy.

## Fixed-route validation checkpoint (reusable, not campaign activation)

The detached [fixed-promotion routing kernel](../../src/rules/progression/fixedPromotionRoute.ts)
validates trusted class links, explicit item-to-source membership and an authored
positive level minimum before selecting one fixed terminal target. It does not
accept a requested target, infer a target from a class name or touch inventory,
stats, EXP, RNG, action phase, save or equipment. Duplicate classes/items,
unknown/self/chained target links, terminal/duplicate item membership and missing
source membership fail closed before route selection.

The [four-route fixture](../../tests/rules/fe6-fixed-promotion-route.test.ts)
uses reference labels and the pinned FE6 subset: Mercenary → Hero with Hero
Crest, Knight → General and Cavalier → Paladin with Knight Crest, Archer →
Sniper with Orion's Bolt. The latter item lists are directly checked at
[itemuse_info.h lines 66–94](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/itemuse_info.h#L66-L94)
and the [level condition](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/itemuse.c#L384-L425)
is explicit fixture metadata (10), not a campaign default. Distinct sources
sharing the Knight Crest have distinct destinations. The four fixture routes
are a subset of the source lists, not a transcription of full FE6 data.

Nineteen executable fixture cases passed in a Node source replay using the
identical authored kernel and tests (assertion shim only; full Vitest/CI
reported separately). No production caller imports the kernel. Existing
evidence-locked FE7 promotion eligibility/material planning and the
runtime state validator remain unchanged. It is not safe to simply relax
their exact mounted class/evidence assumptions.

Before a playable promotion exists, review the options above: fixed versus
branching paths (fixed recommended), exact items and first availability,
level eligibility, rank/stat/HP transition and action end behavior; then
wire a reviewed campaign catalog to an atomic planner and commit boundary,
with save migration before exposing it through the UI. Keep the current
campaign and all existing promotion practice rules unchanged while those
decisions remain open.

## Detached promotion material planning checkpoint

The [neutral material planner](../../src/rules/progression/fixedPromotionMaterial.ts)
builds on the detached fixed route selector and the engine's existing unit,
item-instance, stats and progression types. It consumes a trusted authored
policy and an ordered projection of one actor's held items, not a whole battle.
No campaign catalog, resolver, action, UI or save caller imports it yet.

The caller must supply **all** stat and proficiency channels with explicit
deltas, lower/upper limits and reject-versus-clamp semantics, an approved fixed
route identity, level/EXP preserve-versus-reset mode and target limits, current
HP mode (preserve, preserve missing, or full) and overflow handling, item use
quantity/slot, and target weapon-category access plus item point requirements.
Equipped item resolution is explicit (reject, unequip, or first eligible in
inventory order); an initially unequipped actor stays unequipped. Source
proficiencies must be complete rather than silently filling omitted ranks with
zero. These are configurable data, not FE6 or campaign defaults.

The result is a detached before/after material plan plus a consumed-instance
receipt, or a categorized rejection (source, route, policy, bounds, inventory,
equipment). It validates the route before using the material policy, keeps
stable actor/growth identity and appends the fixed target to class history.
A zero-use item leaves this actor's positive-use inventory projection, but
the receipt preserves its identity and zero balance; the eventual runtime
adapter must decide how global item instances retain the spent record.
Neither source state nor caller policy is mutated. Phase, faction, status,
carry, activation, inventory ownership across actors, save version, operation
receipt/idempotence, and atomic whole-state commit are intentionally outside
this material planner and remain gates at the actual application boundary.
Do not use this projection as an action authorization or a way around the
existing exact FE7 profile and promotion checks.

The [12 synthetic tests](../../tests/rules/fixed-promotion-material.test.ts)
verify deterministic repeated evaluation, reset/preserve, all three HP modes,
clamp/reject, partial/exhausted item consumption, equipment outcomes,
malformed and foreign inventory projections, missing points, wrong route/item,
level/rank/stat limits, and unchanged inputs on rejected partial plans. All
12 passed in native Node replay using the identical authored code and test
assertions (assertion shim); exact-head hosted CI is separate.

**Decisions still needed before playable adoption:** approve the campaign class
links and item eligibility/availability, the level policy, authored transition
deltas/caps, HP treatment, item consumption/location, weapon access and gear
normalization, and action finalization. Next engineering step after an approved
catalog is a separate whole-state adapter that validates phase/ownership/status,
canonical save context and request revision, applies the entire material plan
once, and commits only after validating the candidate. Then implement browser
presentation/commit confirmation and save/reload/UI acceptance. Existing
Promotion Practice remains unchanged.

## Neutral whole-state transaction rehearsal

The [fixed promotion transaction boundary](../../src/rules/progression/fixedPromotionTransaction.ts)
reuses the detached route/material planner and existing GameState/types, but
does **not** register a GameAction or runtime progression profile. Its ephemeral
holder contains the existing battle plus explicit test progress and revision; it
is not a save schema. It rejects an existing Production FE7 progression state.
The trusted caller must provide a whole-state validator, exact route/stat/item/
rank/HP policy, explicit activation and action-finalization modes.

Preparation checks source snapshot through the detached validator, current
request revision/class, ordinary player availability, held promotion-item
identity, cross-actor unique inventory ownership and bounded positive uses,
existing class metadata and a supported activation. The narrow fixture rejects
carry, status, hidden, fog/weather and committed activation paths rather than
silently choosing their promotion rules. The explicit modes permit fresh-only
or uncommitted movement and end-action or retain-action; a retained movement
budget must remain valid. Material planning then creates a fully detached
candidate, updates the actor, class history, consumed global item balance and
revision, validates ownership and calls the supplied candidate validator.
Commit recomputes from the holder's current state and publishes exactly one
holder replacement only after validation, with an object/revision concurrency
guard. The caller's result is detached from the published state. It never
replays a preview or touches RNG, battle log or unrelated actors.

[Eight synthetic transaction tests](../../tests/rules/fixed-promotion-transaction.test.ts)
passed in native Node source replay: preview/commit/replay, preserved unrelated
state, rejection on validator/ownership/phase/material failures, explicit
activation/finalization and stale-holder controls. The tests exercise the
identical kernel with a fixture validator; they do not claim the production
save validator accepts changed classes or that a live campaign can promote.
A real campaign adapter still needs its approved policy, authenticated
catalog and whole-state save/context validator and user-visible controls.

## Protected encounter mechanics evidence

[Five protected-objective tests](../../tests/rules/protected-objective-reference.test.ts)
pass in native source replay on the exact shared engine/controller source.
There is no added objective or combat system. Stock required-unit IDs fail
on dead NPCs *and* neutrals before a victory flag. Enemy AI can target a live
NPC and commit ordinary combat, and NPC phase may Wait unarmed. A neutral
unit is deliberately untargetable and receives no active phase; its protection
is therefore a safety invariant, not a claim enemies can attack it. The raw
forecast is arithmetic/range only, so the UI must gate selection on the shared
controller targets or action validation, which reject neutral/friendly targets.
A defend objective finishes only after the authored turn budget and a seize
objective does not finish on rout. A scene-specific Secure/surrender outcome
requires an explicit outer scene predicate that latches a committed outcome;
it is not a stock surrender or hostage action. No map, roster, surrender,
permadeath or story policy was adopted.
