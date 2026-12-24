# Shared ordinary promotion: implementation proposal

Status: **canonical transaction and separate catalog/save implemented; UI/native pending**, November 8, 2026.
Independent review cleared design `92ac880`; implementation is isolated in
`/workspace/shared/fe7-shared-engine`, branch `codex/shared-engine-continuation`,
private draft PR5. Frozen PR4 and `/workspace/shared/fe7-integration` are not
implementation targets. Company Trials v2 remains unchanged. This is the next
shared-engine package, not a GoT story implementation or completed promotion.

The first checkpoints add trusted policy validation, the pure material planner
and the canonical promote action/preview/dry run, with complete neutral test
worlds. The following checkpoint adds the separate campaign catalog and save boundary;
the native host/UI flow is still being implemented independently. The Trade owner released
central actions/stats after `591d8c6`; the next checkpoint can integrate the
canonical transaction without overlapping that correction.

## Evidence and initial supported scope

The [actual promotion record](reference/fe7-promotion-runtime-observations-2026-11-08.md)
retains two normal-input HP cases for one decoded mounted pair, class40→42,
item100/scenario2. It proves unchanged currentHP, one core application, last-use
consumption/compaction, exact cancellation/replay and a settled ended unit with
no remaining activation. The [source contract](reference/fe7-promotion-application-contract.md)
separately establishes the signed level/class-list predicate, fixed class link,
core arithmetic and distinct ordinary/event callers. Prototype uint32 RNG is
not the ROM stream.

The first live policy should intentionally admit only:

- Explicitly opted-in catalog/profile/content and ordinary registered item rule;
  current player phase, living unacted visible actor, unfinished battle.
- No status, passenger/carrier links, fog or unsupported weather. Both source
  and destination class explicitly marked mounted/Canto-capable in the neutral
  catalog; no name-based inference and no event/special-character finalizer.
- Fresh ordinary activation: either none, or this actor's uncommitted activation
  at its original tile, movementSpent0. No Canto, committed Trade, Take, Give,
  postTakeTrade field or transferUsed field. Their absence is required, not a
  false-valued history override. Do not infer permission after partial actions.
- Source-eligible registered class/item/scenario2 tuple, canonical level10..20
  (therefore signed-byte positive), a distinct fixed target, no repeated class
  in history, one-use breakable promotion item at inventory slot0. Other slots,
  multi-use/unbreakable items and moved activations remain separate extensions.
- Supported nonoverflow core inputs; final base maxHP must still contain current
  HP. Capped/over-max cases requiring clipping remain guarded. No equipped stat
  bonuses or unsupported class ability transitions. Restrictions are explicit
  implementation boundaries, not claims that FE7 rejects every excluded case.

This permits a useful neutral mounted promotion slice without treating one
observation as coverage of every class, item, event or action history.

## Baseline constraints considered during design

- `src/rules/actions.ts`: `performActionDetailed` owns the detached draft, action
  facts, progression sequence and sole `Object.assign` commit. `applyAction`
  currently has no trusted context. `actionError` applies only the original
  action draft and also lacks context; it cannot validate promotion as-is.
- `src/rules/progression/runtime.ts`: unique catalog resolution uses profile ID,
  version, content ID/version. Rewards are derived only for attack/staff. Growth
  is currently keyed only by growthProfileId. Promotion needs target-class
  growth caps without changing an existing unit's growthProfileId.
- `session.ts` already permits declared acyclic class-history transitions,
  bounded class/stats/ranks and numeric equipment. It delegates original item,
  ownership, terrain, activation and rescue checks to `battleSnapshot.ts`, then
  checks carrying capacity. This is legal-state validation, not authentication
  that advancement was earned.
- `battleSnapshot.ts` requires the exact trusted item-instance dictionary. A
  depleted item remains in that dictionary with uses0; remove it only from the
  inventory array. Deleting the instance would break valid restore.
- `BattleController` and `originalViewModel.ts` currently execute consumable
  use directly. Promotion needs a pure confirmation mode, not `useItem` healing
  or a UI-only class change. `originalControllerView.ts` already commits before
  animation, and its callbacks must remain presentation-only.
- Company Trials has campaign/save identity v2, but its trusted profile/content
  versions are1. `createCompanyTrialsCatalog` has no promotion paths and policy
  `not-enabled`. Neither that factory nor its namespace may be silently upgraded.

## Proposed trusted metadata boundary

Add an optional registered `promotion` capability to
`RegisteredProgressionCatalog`. Absence means unsupported, exactly as today.
No policy implementation, source membership, class definition, target or cost
comes from an action payload or saved JSON. Catalog factories produce detached
validated metadata and may not mutate it after registration.

A narrow `RegisteredPromotionPolicyV1` contains:

- Policy identity `fe7-ordinary-item-promotion-v1`; explicit category order matching
  the catalog's eight numeric slots; equipment model `no-stat-bonuses-v1`.
- Rules keyed by a safe rule ID: canonical from/to class IDs, canonical item
  definition ID, fixed source IDs40→42/item100/scenario2, positive decoded
  membership fact with the retained artifact/source provenance, ordinary
  finalization, and the exact supported scope above. No caller-selected target.
- Per-class core metadata: six target bonuses/caps, eight class bases, explicit
  POW→str mapping, class base CON/MOV and compatible profile stat/rank bounds.
  Magical POW mapping and class changes with unimplemented abilities stay out of
  the first live policy. Target class definitions already exist in the template.
- Per-class ordinary reward metadata, including promoted flag, class power,
  linked class power and base WEXP. Build the trusted award adapter from this
  same source of class data, so a new class cannot fall through to old rewards.
- `growthByClass[classId][growthProfileId]` for every registered source/target
  combination, with explicit rates, caps, POW axis and growthBoost. For a
  promotion-enabled catalog this map is mandatory and has no fallback to stale
  source-class caps. Existing catalogs continue using `catalog.growth` unchanged.

Do not fabricate nine complete decoded class lists from one accepted membership.
The existing `canUseFe7PromotionItem` full-list API stays unchanged. The live
adapter resolves only a registered positive tuple, checks its exact scenario,
item and current class, and applies the same signed-level>9 predicate. It cannot
answer unregistered class/item questions. Tests may use explicitly synthetic
complete lists for predicate parity, but cannot label them decoded ROM metadata.
If broader source lists are needed later, obtain and review that evidence first.

### CON/MOV and equipment are not six-stat bonuses

The source [GetUnitAid](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L14091-L14145)
uses signed class baseCON + character bonusCON + unit bonusCON. The source
[0801865C](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L14389-L14481)
uses signed class baseMOV + unit bonusMOV. `UnitPromote` changes the class link
without rewriting those personal bonus fields. Thus an adapter whose canonical
CON/MOV are already totals can preserve personal components with
`nextCon = oldCon - oldClassBaseCon + targetClassBaseCon` and the analogous MOV
formula. These are source-derived representation rules, **not measured CON/MOV
values from the first artifact**, which did not retain them.

Require explicit trusted bases, integral supported residuals and bounded positive
MOV/nonnegative CON; reject overflow or profile-cap conflict rather than inventing
new clamping. Class movement type/attributes come from the target definition.
The first neutral fixtures use explicitly authored bases, not guessed FE7 tables.
No equipped-stat-bonus field exists in current `ItemDefinition`/effective stats;
register that limitation explicitly and reject bonus-bearing metadata. Never
promote effective combat stats or accidentally include equipment/carrier bonuses.

## One public intent and pure preview

Additive canonical API (implemented; controller/host acceptance tracked separately):

```ts
type PromoteAction = {
  type: 'promote';
  unitId: string;
  itemInstanceId: string;
  ruleId: string;
  expectedClassId: string;
  expectedOperationSequence: number;
  expectedContextToken: string; // Unsaved canonical data equality guard.
};

promotionOptions(state, unitId, context): readonly PromotionPreview[];
previewPromotion(state, request, context): PromotionPreview;
performAction(state, promoteAction, context): ActionResult;
actionError(state, action, context?): string | undefined;
```

`PromotionPreview` is detached display data: catalog/rule identity, old/new class,
base stats, currentHP, ranks, item use/remaining inventory, equipment, CON/MOV,
end-action result and the current sequence guard. It is not an executable saved
plan or authoritative payload. Options and preview call the same internal pure
planner used on confirm. The planner validates the catalog and input state,
constructs a candidate clone and validates the complete result. No RNG, rewards,
growth, events, log entries or sequence increments occur during preview.

At confirmation re-resolve the unique trusted catalog and recompute from current
state; reject stale sequence, changed class/item ownership/uses, changed context
or unsupported activation. Do not commit a cached preview clone. One successful
promotion increments operationSequence once. Duplicate input after commit, after
reload or on a later turn fails the sequence/class/item guards without mutation.
There is no need to persist an executable operation or replay it on load.

Keep the optional context argument backward compatible for existing actions.
Thread it through `applyAction`, promotion dry-runs and controller queries;
existing calls without a promotion-enabled catalog cannot use `promote`.
Add an explicit promotion-item definition discriminator in the shared type
union, authored only in new content. It must not pretend to be a heal item or use
`power` as a target identifier. The generic `useItem` branch continues to reject
promotion, preventing a second route and its ordinary consumable Canto behavior.

## Atomic application and detached result

Inside the existing canonical draft transaction only:

1. Validate original state/context and all fresh-activation/item/metadata guards.
2. Recompute the pure promotion plan. Call `transformFe7PromotionCore` once with
   base maxHP/POW/SKL/SPD/DEF/RES/LCK and explicitly ordered numeric ranks.
3. Apply target class, six core stats, level1/EXP0 and eight ranks. Preserve LCK,
   currentHP, unrelated offensive stat, character identity, growthProfileId and
   positions. Derive CON/MOV from explicit bases while preserving personal
   components. Append exactly one target class to the existing classHistory.
4. Consume the selected item once, set its retained dictionary instance to
   uses0, and compact the inventory by stable filtering. No item copy is restored
   from battle/comparison/presentation records. Preserve other item identities,
   order and uses.
5. Run numeric-rank equipment normalization after class/rank/inventory updates.
   This chooses the first usable retained weapon without reordering inventory;
   it never edits class-wide ranks to imitate one unit's numeric rank.
6. End the actor's action and clear activation, including partial/Canto history.
   Do **not** call `finishNoncombatAction`. The prototype need not add a raw FE7
   HAS_MOVED flag: `hasActed=true` plus no activation is its supported settled
   representation. Do not expose a transient half-promoted animation state.
7. Advance the existing progression operation sequence once, with no reward
   adapter, growth or RNG call. Validate the entire candidate with the same
   trusted runtime/session/battle checks before the sole original commit.
8. Publish detached action facts and a new optional `promotionEvents` receipt
   only after successful validation. Do not disguise a level reset as a combat
   EXP reward. The receipt carries sequence, rule ID, old/new class/progression,
   item cost and stat/rank changes for display only. Failed commits emit nothing.

Prefer an explicit non-reward promotion branch in the shared transaction over
calling a separate public mutation reducer. Existing attack/staff progression
behavior remains unchanged. The planner and application assert identical RNG
before/after. No UI, animation-end, skip, load or Journal callback can apply the
receipt or call growth/reward logic again.

### Precommit invariants

- All profile caps, level/EXP/rank categories, class-history edges, equipment
  eligibility and initial roster identity still validate for the target class.
- Target movement type can occupy the current terrain under supported weather;
  no overlapping living units or broken carrier links. Although initial live
  eligibility rejects carrying, retain the whole-state capacity check for other
  units and regression-test that future invalid carried states cannot slip in.
- The target has registered ordinary reward data and class-specific growth caps;
  a follow-up combat or staff action cannot silently use source-class settings.
- Failure at any validation stage preserves byte-identical live battle, RNG,
  operationSequence, inventory, classHistory and log. UI selection may show the
  error, but it cannot partially mutate state or dismiss into a false success.

## Two explicit neutral fixtures

Create a separate `promotion-trials` catalog/factory, not edits to the existing
Company Trials or any named GoT cast. The two maps can share neutral geometry,
ally and training opponent, but have distinct content IDs. Use a5×5 plain map
with explicit cavalry/foot cost1, candidate at(1,1), ally at(2,1), stationary
training opponent at(4,4), defeat-opponent objective and candidate required.
Both start turn1/player phase with fixed prototype RNG seed12345, no activation
and no carry/status/weather/fog modifiers. These are authored scenario inputs.

Common authored candidate `trial-rider`, target `trial-veteran`, item `trial-seal`:

- Display names: Rider, Veteran Rider, Promotion Seal. They are neutral fixture
  labels, not FE7 named-unit/item translations or approved GoT choices.
- Rule explicitly maps those IDs to the observed class40→42/item100 positive
  tuple. The policy mechanics and rank/stat test vector use that evidence;
  map, unit identity, balance and CON/MOV bases are labelled authored.
- Level10/EXP37; base maxHP23, str7, mag0, skl5, spd7, def7, res0, lck3.
  Ordered WEXP `[31,31,0,0,0,0,0,0]`; category order
  sword/lance/axe/bow/staff/anima/light/dark.
- Target bonuses `[2,1,1,1,2,1]`, caps `[60,25,26,24,25,25]`, old class ranks
  `[1,1,0,0,0,0,0,0]`, target ranks `[31,31,1,0,0,0,0,0]`.
- Explicit authored old/target CON bases7/9 and MOV bases7/8. Candidate total
  CON9 represents personal residual2; total MOV7 residual0. Result CON11/MOV8.
  These values test residual preservation and changed target movement/capacity;
  they are not claimed as observed class40/42 CON/MOV values.
- Both class definitions mounted/Canto true, explicit gender male and cavalry
  movement. Old six-stat caps `[60,20,20,20,20,20]`, target caps as above; LCK30,
  MAG0, CON20 and MOV15 bounds on both. Both levels cap20/EXP sentinel255;
  all eight old WEXP caps181 and target caps251. Growth profile `trial-growth`
  stays fixed, with authored rates `[70,40,45,40,25,20,35]` in both class entries
  and caps equal to the respective six-stat vector plus LCK30. Target reward
  metadata says promoted,
  classPower3 and linkedClassPower3 as **authored neutral values**, not decoded
  proof. Class-specific growth maps are present for both sides.
- Inventory instances: seal/use1, practice-sword/use46, practice-axe/use20.
  All definitions have zero stat bonuses. Sword rankD stays usable and the axe
  rankE becomes usable after promotion. No test needs forced equipment injection.

Fixture A `promotion-trials-wounded`: HP18. Expected final18/25.
Fixture B `promotion-trials-full`: HP23. Expected final23/25.
The published v1 factories also give Ally and Training Opponent HP18 in the
wounded case and HP23 in the full case; their base stats share the authored
starting vector. This is explicit neutral practice balance, not an FE7 observation
about those units. Do not describe candidate HP as the only case difference or
silently alter these existing catalog-v1/checkpoint bytes. The source/runtime
proof below applies to the candidate's promotion only.

Both expect target class, level1/EXP0, stats8/6/8/9/1/LCK3, ranks61/61/1/0…,
seal instance uses0 and absent from inventory, unchanged retained uses/order,
normalized equipment, one history edge, hasActed true, no activation and unchanged
RNG. Neutral CON/MOV expectation is11/8, separately labelled above. Pure-core
cap/wrap tests remain source-derived tests, not newly observed live scenarios.

## Save compatibility and lifecycle

Keep shared runtime envelope `schemaVersion:2`, runtime metadata version1 and
UnitProgressV1/classHistory shape unchanged: they already represent the result.
No optional serialized policy object, preview, receipt, raw flag or callback is
added. New promotion capability is resolved solely from new trusted catalog IDs.

Use a new campaign kind `promotion-trials`, schemaVersion1 and namespace
`got-promotion-trials:progression:v1`, containing the selected finite case ID,
validated battle and starting checkpoint with the existing runtime-v2 envelope.
The parent approved the exact new header below before implementation. Existing
`got-company-trials:progression:v2`, all fixed-v1/GoT namespaces and their
factories, profile/content versions, catalogs and byte strings remain untouched.
There is **no implicit import, fallback parse, migration or namespace reuse**.

Approved exact disk keys and finite values (no additional keys):

```ts
{
  schemaVersion: 1,
  gameId: 'promotion-trials',
  caseId: 'wounded' | 'full',
  screen: 'briefing' | 'battle' | 'results',
  battle: { schemaVersion: 2, kind: 'shared-progression-runtime', battle: GameState },
  checkpoint: { schemaVersion: 2, kind: 'shared-progression-runtime', battle: GameState }
}
```

Bound the complete save to 2 MiB. Resolve both envelopes from the selected
trusted case/profile only; their case/content identity must agree with caseId.
The starting checkpoint is fixed: validate exact equality with that trusted
case's expected initial state, rather than permitting a promoted or mismatched
retry baseline. No policy metadata, preview or display receipt is persisted.
Unknown/future bytes and every old namespace are preserved. No old-edition
migration or load-time mutation, rewards or healing is permitted.

Save after the atomic action, before optional presentation. Load validates and
restores the committed result directly, preserving wounded HP and exact RNG,
item cost, history and sequence. No load-time healing or reward application.
Saving in preview rolls back only any canonical uncommitted movement on the
snapshot copy, using the existing save rule; preview selection is never saved.
A checkpoint retry is an explicit player reset to its stored prior state, not a
second promotion applied to the current state. New invalid/future bytes remain
untouched until explicit replacement, including storage-failure/session-only paths.

Validation remains a legal-state contract, not proof a user earned advancement.
Do not claim a class-history list alone authenticates the item transaction.
Atomic commit tests and exact save/reload identity provide the supported guarantee.
If persistent per-operation provenance is later required, review a new schema
rather than silently adding fields to old envelopes.

## Native UI and acceptance path

Expose an explicit neutral Promotion Practice entry with wounded/full fixture
choice. Use the existing original host/controller/view, not a separate game
reducer. Native click/tap selects the rider, current tile, Items, Promotion Seal,
then a new `promotion-confirm` mode. Show fixed target, actual stat/rank/HP result,
one-use cost and that the action ends. The target is a display, not a guessed
choice list. Back returns to Items without mutation; continuing Back follows the
existing command/movement rollback. Confirm sends exactly one canonical intent.

A receipt and Journal use committed detached facts; class/stats/equipment details
refresh from the real state. Any short visual presentation starts after commit.
A repeated native double click/tap, Skip, Home, modal close, Journal or reload
cannot award, consume or promote again. Completion returns to idle, not Canto.

Required acceptance after implementation, through authorized private CI only:

1. Pure planner/catalog tests: observed material vectors, signed-level boundary,
   missing/duplicate metadata, ambiguous target, unsupported tuple/scope, stale
   preview, numeric category ordering, POW mapping, CON/MOV residuals, malformed
   caps, item ownership/slot/use, equipment/terrain/capacity and no mutation.
2. Canonical action/controller tests: preview/cancel byte equality; one commit;
   exact item compaction and retained zero-use instance; one history/sequence;
   replay rejection after load/next turn; no award/growth/RNG calls; no Canto even
   with remaining movement; failure at final validation is fully atomic.
3. Post-promotion ordinary combat/growth test: target promoted reward metadata,
   linked power, numeric rank and class-specific caps are used, without changing
   unchanged legacy catalog results.
4. Save tests: both fixtures round-trip wounded/full HP, class/ranks/items/history,
   equipment and sequence; wrong catalog/version, forged/unknown fields, broken
   carry/terrain/equipment and oversized saves fail. Old namespace bytes and
   catalog output remain exact before/after new-edition play and reload.
5. Real input desktop and emulated-touch flows for both fixtures, including
   cancel/reopen, save during preview, double confirm, receipt, reload immediately
   after commit, Home/Continue, Journal, checkpoint retry and invalid-save recovery.
   Read-only localStorage inspection may verify bytes; no injected controller,
   forced action, synthetic DOM click or fixture edits through the browser.
6. Immutable packaged-build versions of those same native flows with concise PNG
   labels and current viewport bounds. Run all existing unit/type/build/report/
   browser/package checks; all nine actual FE7 observers remain independent.
   Physical Safari/mobile remain separately labelled until actually tested.

No local browser/emulator retry, new reference input or workflow permission is
part of this design. Preserve the reviewed artifact allowlist and all nine jobs.

## Review and implementation order

The API/metadata boundary, additive class-growth resolution, neutral fixtures,
finite scope and exact namespace/header are approved. Implement in this order:
pure planner/catalog tests (complete); one canonical action and context-aware
preview (complete); compatible save round trips (complete); controller/UI/native
CI acceptance (pending).
Commit/publish each scoped update and review material scope changes before
widening eligibility or save behavior.

The pure checkpoint validates exact rule/evidence/category identity, trusted
class/item metadata, signed-level-compatible supported inputs, fresh activation,
base stats/ranks/history, one-use slot0 item, stale guards and equipment. It
returns detached before/after material facts and ended intent, never mutates a
GameState or advances RNG/sequence/rewards. The canonical adapter must still
validate the complete input and output state, including map terrain, capacity,
global item ownership, catalog identity and post-action sequence, before the sole
commit. Those full-state checks are not claimed by material-only tests.

Remaining larger promotion work: ordinary moved/post-support contexts, other
classes/items/routes, full CON/MOV table provenance, equipped bonuses, capped
currentHP, multi-use/unbreakable items, carrying/status, event promotions, class
abilities and actual FE7 game-save paths. This first shared implementation is a
reusable bounded transaction, not completion of those contracts.

Validation at the pure checkpoint: 102 focused tests passed (77 planner,
7 core and 18 eligibility), TypeScript and diff/whitespace checks passed.
Observed-vector tests use the retained compact artifact for HP, six stats, LCK
and ranks; authored CON/MOV and catalog reward/growth values are explicitly
separate. Malformed metadata, sparse vectors, level boundaries, unsupported
partial actions, repeated/stale requests, atomic failure and detached previews
are tested. No local emulator/browser, new actual FE7 observation or live UI
acceptance is claimed. Full-state action/save/controller/build gates remain for
the next checkpoints.

Independent pure-planner review found that JSON key order incorrectly affected
fresh-activation position equality. The planner now validates exact origin keys
and compares x/y values, with reordered-key acceptance and unknown-key rejection
regressions. Canonical integration remains pending in the next scoped checkpoint.

## Canonical transaction checkpoint

`GameAction` now admits the guarded promote request and `ItemDefinition` has an
explicit one-use promotion variant. `performActionDetailed` evaluates one draft
through the shared path; preview and promotion `actionError` evaluate that same
path without committing it. Confirm re-evaluates the request rather than taking
a display clone. A successful promote replaces only the planned actor/progress/
item material, normalizes equipment, ends the action with no Canto and appends
one log line. Ordinary progression advances sequence once with no award callback,
growth or RNG use. Full canonical input and resulting-state validation run before
the sole live commit, including terrain, ownership and other-unit carry capacity.
Detached `promotionEvents` are separate from EXP events and never saved.

Promotion-enabled catalogs now require trusted `promotionRewards`, checked for
complete class/unit/weapon coverage and exact source/target promoted flags,
powers and class-base ranks. Ordinary combat/staff uses the adapter made from
that validated metadata; a stale custom callback cannot override it. Growth
uses the mandatory current-class map. Legacy catalogs keep their callback
receiver, old growth resolution, factories and save bytes. This extra metadata
exists only in trusted context, not GameState or any save header.

Independent review's optional static `weaponRanks` gap is fixed by exact plain
map/key/rank validation. Numeric WEXP still controls actual equipment. Tests
cover valid optional maps and invalid shapes, categories and ranks.

Validation: 195 focused planner/canonical/legacy runtime tests and the full
1,528-test unit suite passed. The guarded release build passed (142 verified
production files; existing bundle-size warning).
TypeScript/diff checks passed. Canonical tests include both HP vectors, all
preview/dry-run/commit rejection paths, final-only blocked terrain/CON/log-cap
failures, unrelated carry capacity, retained depleted item ownership, no Canto,
replay/load/next-turn rejection, no callback on promotion, detached receipts and
post-promotion combat using promoted rewards and target growth caps. Existing
runtime envelopes round-trip in tests, but campaign namespace/service/UI/native
acceptance remains pending. No local emulator/browser was run.

## Separate authored catalog and save checkpoint

`src/content/promotionTrialInputs.ts` supplies the explicit authored full/wounded
material inputs; `promotionTrials.ts` builds their detached complete trusted
catalogs, reward adapters and states. The unit tests now consume those same
registered factory outputs, retaining independent expected vectors from the
sanitized FE7 artifact. The map and three units are authored neutral fixtures;
no named-cast assignment or decoded CON/MOV/reward/growth claim is introduced.

`promotionTrialsCampaign.ts` implements the approved six-field campaign header,
namespace and runtime-v2 envelopes, with selected-case-only context resolution.
The full checkpoint must equal the exact selected starting state, including HP,
RNG, inventory, level, history and sequence. A legally promoted checkpoint is
rejected. Byte accounting is UTF-8 with a 2 MiB ceiling, not JavaScript character
count. No policy, receipt, preview or new schema field is persisted. Existing
Company Trials v2 and all older factories/namespaces remain unchanged.

Save preparation snapshots tentative movement on a detached copy through the
existing canonical rollback. Parsing itself performs no Cancel, reward, RNG or
healing. It rejects uncommitted activation on disk because the writer never
emits it, rather than silently repairing it. Committed support/Canto is retained
and restored. Retry is an explicit reset to the fixed starting case; Continue
loads whichever finite case was saved. There is no next-stage carryover. The
shared host's existing recovery gate is responsible for blocking writes after
invalid/unavailable reads until the user explicitly replaces that save.

Validation: 48 new campaign/save tests, the combined 265-test focused suite
and a 1,576-test full working-tree run passed. TypeScript and guarded release
build passed; isolated committed-head validation remains the publication gate
while the UI worker edits independently. Tests include exact keys and
versions, both material outcomes, repeated load/no replay, UTF-8 oversize limits,
unknown/mismatched case data, invalid checkpoint, ownership/equipment/terrain/
capacity, preserved old bytes, immutable input, write/read errors and support
activation. Controller/host/menu/presentation integration and real native-input
CI acceptance are assigned separately and still pending; no browser or emulator
was executed locally. All nine reference jobs and artifact boundaries are unchanged.

## Canonical context guard correction

Independent review reproduced a STR8 preview followed by a valid same-ID bonus
change and a STR9 confirmation. The parent approved an unsaved direct/controller
request guard. `expectedContextToken` now compares an exact bounded canonical
representation of all consumed trusted catalog data: profile and template,
ordered categories, promotion/class/item/rule/growth/reward data, level policy
and RNG policy. It includes no executable callback or bypassed legacy growth
map. The request's token is only compared, never parsed as authority.

Object keys are sorted recursively; arrays preserve their order. Equivalent
cloned/reordered contexts work. Optional undefined object fields have the same
meaning as absent snapshot fields. Non-data objects, accessors, symbols, hidden
properties, cycles, sparse arrays, nonfinite values, excessive nesting and tokens
above 262,144 UTF-8 bytes fail closed. Exact serialization avoids hash collisions;
this is a stale-context guard, not authentication or cryptographic provenance.

The material-only kernel keeps a separate `PromotionMaterialRequest`; the whole
canonical action validates and strips the additional context guard before calling
it. Both preview and confirm enforce the token, including fresh context objects,
and the controller retains the original returned request until cancellation or
commit. Reopening a preview is required after valid trusted metadata changes.
Detached catalog factories remain separate; correctness no longer relies on a
caller convention never to edit them. No token appears in a display receipt,
unit history, battle/log or any save envelope. No schema migration is introduced.

Focused regressions cover the exact STR counterexample, valid changes across
relevant metadata, equivalent reordered/cloned contexts, direct/controller
atomic rejection, replacement context objects, malformed action tokens, bounded
canonical data, presentation/save exclusion and fresh-token final-terrain
validation. The independent reviewer must recheck this separate correction before
native live UI acceptance. Full promotion acceptance still waits for that review
and the independent host/native-input CI work.

Context correction validation: 219 focused planner/context/canonical/save/UI tests,
1,621 full working-tree unit tests, TypeScript and diff checks passed. The guarded
release build failed closed at the independently added live UI import boundary:
`Unrecorded release import: src/content/promotionTrials.ts`. The UI/package owner
is reviewing explicit new source-module allowlist entries; no guard was bypassed.
This build failure is not a local browser/emulator run or a mechanics failure.

Final pure-metadata tightening: weapon/staff rank, weapon category, damage kind
and class gender must be actual allowed strings, not objects or boxed values
accepted through String coercion. Six focused regressions close that material-
only validator gap; no catalog, fixture, save or supported action data changed.
