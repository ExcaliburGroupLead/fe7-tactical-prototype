# Shared progression contract and evidence inventory

## Current implementation status: November 8, 2026

The proposal below records the original November7 gaps. It is historical where
it says the original engine has no progression fields or formulas. Current shared
runtime/profile/session/reward modules now apply explicit source-backed EXP/WEXP
and growth through the original action transaction. Neutral Company Trials v2
carries earned levels, ranks, stats, inventory/durability and RNG through all3maps;
its actual source/package browser cases and protected old-save checks pass at
e9db2545. See [current progression UI](company-trials-progression-ui.md) and
[package inventory](shared-mechanics-packages.md). Authored balance and prototype
RNG remain labeled; no named cast or exact-ROM random stream is implied.

Promotion eligibility/core helpers and the ninth private observer are now present.
The first actual normal-input wounded/full trials at8add7c2 validate real-unit
class/stat/rank/item transformation, unchanged current HP and ordinary ended
state, with exact replay and cancellation. See [bounded findings](reference/fe7-promotion-runtime-observations-2026-11-08.md).
Live atomic promotion, trusted content and compatible save integration are the
next design package; no existing edition has silently gained promotion behavior.

## Historical proposal and evidence inventory

Status: **design proposal and source inventory, not an implemented or approved
numeric progression ruleset**. Prepared November 7, 2026 against integration
checkpoint `526960f`. Scope is reusable EXP, weapon EXP/ranks, level growth,
stat caps and promotion through the original shared engine. This document alone
does not authorize editing central rules, changing an existing save or assigning
classes/growths to named story characters.

The owner requires GoT to be presentation/content over shared mechanics and asks
for unfinished reusable mechanics to be completed. The older choice of fixed
classes with defined promotion paths remains useful direction. It does not
approve the lab's numbers, career-level policy, character bindings or random
stream. See `MEMORY.md:76–81`, `docs/got-classes-and-advancement.md` and Package C
in `docs/shared-mechanics-packages.md`.

## 1. Findings that determine the implementation

1. The original engine has **no progression state or resolver**. `Unit` has no
   level, EXP, WEXP, growth profile or promotion history. `ClassDefinition` has
   static weapon letter ranks, and `canUseItem` compares those letters. This is
   functional item eligibility, not earned weapon ranks.
2. The checked-in FE7 observation manifests contain **no progression assertions**.
   The original report explicitly lists EXP, WEXP, growth, promotion and caps as
   remaining questions. Controlled weapon-rank setup for a Brave test is not a
   weapon-experience observation.
3. The separate lab is useful tested engineering precedent, not FE7 authority.
   Reusing its provisional career EXP/no-reset promotion or independent per-stat
   RNG as the new shared default would silently introduce another mechanic.
4. Shared combat results alone are insufficient reward input. They omit weapon
   identity and pre-hit HP; staff returns `kind: "none"`. Committed event facts,
   level/eligibility snapshots and atomic application must be designed first.
5. Strict current canonical saves fix base stats/classes. Dynamic progression
   needs a new opt-in schema/content profile. Do not relax the existing fixed
   snapshot validator or silently start advancing old saves.

No numeric FE7 EXP formula, WEXP threshold, growth guarantee, promotion reset or
cap is asserted here without evidence. Those are an executable specification
backlog, not reasons to defer the reusable feature indefinitely.

## 2. Evidence and reusable-code inventory

| Area | Existing source and exact role | What is established | What is not established |
| --- | --- | --- | --- |
| Original state | `src/rules/types.ts`: `Stats`, `ClassDefinition`, `Unit`, `GameState` | Current canonical data contracts, including separate `str` and `mag`, `rngState`, inventory and carrying | Level, EXP, WEXP, growth/caps/promotion state do not exist |
| Weapon eligibility | `src/rules/stats.ts`: `canUseItem`, `normalizeEquipment`; `src/content/referenceScenario.ts`: class definitions/rank fixtures | Static class rank lookup and weapon/staff eligibility | Numeric thresholds, personal progress, rank gains, class ceilings or S-rank exclusivity |
| Combat application | `src/rules/combat.ts`: `CombatStrike`, `applyStrike`, `resolveCombat`; `src/rules/actions.ts`: `attack` | Ordered actual hit/crit/damage and HP-after, durable resolved combat, counter/follow-up/Brave behavior | EXP/WEXP timing, level/rank changes during an exchange, weapon-use reward identity |
| Staff/items | `src/rules/actions.ts`: `staff`, `useItem`, `spendItemUse` | Actual healing, finite uses, inventory/equipment changes and action completion | Staff EXP/WEXP; full-HP, failure and non-healing staff reward rules |
| RNG | `src/rules/random.ts`; evidence ledger `exact-rng-sequence` | Persisted deterministic prototype battle generator; 2RN combat checks | Exact FE7 stream, level-up roll order/consumption, blank-level retries or other special growth handling |
| Fixed-class lab | `src/gameplay-lab/progression.ts`: `validateClassCatalog`, `grantExperience`, `availableAdvancements`, `advanceClass` | Pure cloned transitions, strict safe-integer validation, acyclic configured paths, threshold events, rejected illegal paths | FE7 formulas, promotion items, level reset, stat gains, WEXP or integration with original `GameState` |
| Growth lab | `src/gameplay-lab/growth.ts`: `simulateGrowth`, `statStream` | Cumulative fixed-floor experiment; independent keyed per-stat streams; caps; 0–100 integer rates; replay from origin | FE7 RNG or growth order, above-100 rates, changing profiles, real mid-battle growth or HP treatment |
| Authored lab content | `src/gameplay-lab/example.ts`, `roster.ts`; `docs/got-classes-and-advancement.md` | Six neutral draft paths and test data | Approved named cast, final balance or FE7 class tables |
| Legacy mission rewards | `src/got-pov/rewards.ts`: `accrueRewards`, `applyMissionRewards`; `catalog.ts`: `rewardPolicy` | Idempotent event IDs, validated pending rewards, capped useful care, once-only victory application, retry protection | Shared or FE7 reward schedule. Attack 10/kill 20/heal 15/objective 25/victory 100, mission caps and victory-only application are legacy prototype policy |
| Persistence | `src/rules/battleSnapshot.ts`: `validateBattleSnapshot`, `committedBattleSnapshot`; `src/got-pov/originalCampaign.ts` | Trusted fixed-content snapshots, inventory/carry/RNG validation, uncommitted movement normalization | Dynamic stats/classes, WEXP, recruitment or persistent cross-chapter progression |
| Existing tests | `tests/gameplay-lab/{progression,growth,roster}.test.ts`, `tests/got-pov/{rewards,persistence,campaign,sequence}.test.ts` | Useful boundary/atomicity/replay patterns in their own models | New shared progression acceptance or reference equivalence |

The lab's level thresholds `[0, 100, ..., 900]`, level-5 promotions, level-10 cap,
fixed career XP after promotion and replacement class modifiers are explicit test
choices. Its axes are vitality/power/precision/agility/guard/care, not the original
Stats. Keep existing lab and legacy saves unchanged; reuse patterns and test
ideas, not these numbers or a second progression reducer in the GoT host.

### FE7 reference provenance and acquisition status

Available locally now (the earlier support inventory's missing-harness statement
is historical):

- `docs/reference/fe7-us-observations.json`, 23 named prior checks;
  `fe7-us-extended-observations.json`, 30 named prior checks. Neither contains
  progression expected/observed records.
- `docs/reference/fe7-runtime-observations-2026-10-31.md`, Remaining Questions;
  `fe7-runtime-observations-2026-11-01.md`, Next Work;
  `next-pass-plan-2026-11-01.md`. These explicitly retain progression as unfinished.
- `tools/reference/{README.md,build.mjs,mgba-driver.c,session.mjs,observe-fe7.mjs,observe-fe7-extended.mjs}`
  have been recovered. The session supports normal input, RAM reads/controlled
  setup, save/load, screenshots and isolated ROM function calls. The observer's
  `unit` reader currently extracts `pow`, stats, items, flags and rescue links,
  but not a complete level/EXP/WEXP/progression record.
- Pinned source locator:
  [StanHash FE7 US at 5c8b3c5](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b).
  Known cited files are `include/unit.h`, `include/bm.h`, `asm/code.s`. Their
  relevant progression definitions/routines/tables have **not** been recovered
  or inspected in this pass. Retrieve this exact tree to locate actual paths and
  symbols; do not invent routine addresses or substitute FE8 rules.
- FE7 US ROM identity is SHA-1 `c735fdbb9e8abe19e0c6a44708df19acc962e204`,
  Eliwood Normal. mGBA 0.10.5 source is pinned to
  `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`.

At this read-only inventory, neither `.local-reference/` nor `reference-roms/`
is present in this workspace. Node, `cc` and Git are on PATH; `cmake` is not.
This does not establish whether an authorized reference runner elsewhere has
those inputs or a built driver. No emulator/build command or ROM acquisition was
attempted. The recovered README defaults to `.local-reference/fe7-us/reference.gba`
and accepts an explicit authorized ROM path. It requires the first observer's
baseline before the extended observer; do not assume recorded hashes mean the
baseline bytes are available.

**Minimal recovery/request:** materialize the pinned reference definitions and
relevant table/routine locations; use the existing authorized ROM and built
runner, or follow the recovered build guide on an approved environment. Add a
separate `observe-fe7-progression.mjs` and separate result manifest after its
scope is approved. Preserve both old manifests. Raw ROM/code/assets/save states
stay out of browser output and publication. Extract factual tables with provenance
and licenses reviewed; do not copy original routines into our runtime.

## 3. Specification matrix: what must be settled

| Mechanism | Missing reference/specification | Minimal acceptance families |
| --- | --- | --- |
| Combat EXP | Participant eligibility; initiator/counter; miss versus connected zero damage; nonlethal versus lethal; effective-level/class/route modifiers; special enemy/boss bonus; rounding/clamps; dead actor; reward timing | Same pair with miss, zero damage, positive damage, lethal first strike, lethal counter, follow-up and Brave; equal/lower/higher levels; promoted/unpromoted pairs; boss/nonboss; capped level; action crossing victory/defeat |
| Staff and other EXP | Per-staff award versus useful healing; misses/failure; promoted/class modifiers; full-HP invalid attempt; Dance/Play/Steal/other future action kinds | Heal at 1 and large missing HP; invalid full-HP/no-use attempt; finite staff exhaustion; later supported status/utility staff. Unsupported action kinds must be explicit, not silently mapped to attack XP |
| Numeric WEXP | Per-weapon/staff values; per action/strike/hit; miss/zero damage; lethal multiplier if any; critical/Brave effects; last-use break; threshold/cap restrictions; who receives | Same weapon across miss/zero/nonlethal/lethal/counter/follow-up/Brave; different weapon values; staff; one use; exact threshold ±1; multiple rank crossings; unpromoted/promoted ceilings; potential S exclusivity |
| Level growth | EXP-to-level conversion and overflow; maximum-level EXP representation; stat order; each draw condition; zero/100/above100 rates; blank-level behavior; boosts/special flags; current-HP change | Threshold −1/exact/+1; multiple gains if legal; 0/100/mixed rates; no-gain roll; one/all stats capped; next combat after level-up; wound before HP growth; every relevant class/profile |
| Caps | Class/unit stat caps; HP/luck exceptions; growth versus promotion ordering; cap reached/exceeded before promotion; applicable modifiers | Cap −1/exact; attempted multiple-point gain; already-above-cap input; new class with different cap; HP/current HP bounds; reject unknown fields |
| Promotion | Fixed path; minimum level; eligible items/events; inventory consumption; class/level/EXP reset; stat/HP/CON/MOV bonuses; WEXP bases/additions/preservation; action cost/Canto; availability while carrying or disabled | Wrong class/item/level; legal item and event route; cancel; item last use; injured/near cap; retained ranks/new weapon type; duplicate confirmation; promoted unit; carrying/active command; exact save/reload |

Do not fill this table with familiar numbers from memory. A source-derived
candidate formula plus fixtures must identify integer division/truncation order,
reference region/mode and exceptions. Controlled function probes establish a
calculation, not menu eligibility or full action timing; pair them with normal
input whenever the acceptance is about action behavior.

### Stat-axis constraint

Original `Stats` has both `str` and `mag`; the recovered FE7 observer's unit
record exposes one `pow` (`observe-fe7.mjs`, `unit` helper). The FE7 profile must
explicitly specify the primary offensive axis and its growth/promotion mapping.
Never give a FE7 profile independent STR and MAG growth rolls simply because the
prototype has both fields. Neutral authored profiles may deliberately support
both, but that is content/ruleset configuration, not proof of FE7 parity.
CON and MOV must not accidentally join ordinary growth. Any promotion or item
change to them needs explicit profile data and capacity/movement validation.

## 4. Proposed modular architecture

This is a proposed API boundary, not code to enable immediately. One designated
core integrator owns `types.ts`, `actions.ts`, `combat.ts`, `stats.ts`, phase and
controller hooks. Other packages can implement pure modules/tests independently.

### Shared modules

- `src/rules/progression/types.ts`: typed facts, versioned profile references,
  unit progress, progression events and prepared transitions.
- `src/rules/progression/profile.ts`: strict profile/catalog validation and
  registered policy selection. Configuration is data and recognized policy IDs,
  not executable code loaded from a save.
- `src/rules/progression/experience.ts`: pure award calculations from committed
  action facts and pre-action level/class metadata.
- `src/rules/progression/weaponExperience.ts`: numeric thresholds, gains and
  `getWeaponRank` projection. `canUseItem` consumes this one shared projection.
- `src/rules/progression/growth.ts`: capped stat changes from explicit random
  source and declared roll policy; no DOM, global RNG or hidden reseeding.
- `src/rules/progression/promotion.ts`: eligibility preview and atomic legal
  promotion plan, including item/cost/rank/stat effects.
- `src/rules/progression/index.ts`: orchestration of the above **inside the shared
  action transaction**, not a second host reducer or asynchronous reward consumer.
- `src/content/progression/`: separate observed reference profile and explicitly
  authored neutral test catalog. Version profile data and source evidence. Do not
  infer named cast classes/growths from sprites, dialogue or the old lab roster.

### Public/internal API proposal

- `validateProgressionProfile(profile)` rejects missing, contradictory or
  unsupported policy inputs. Exact FE7 profile activation requires its filled
  evidence manifest; synthetic test profiles are labeled as such.
- `getWeaponRank(state, unitId, category)` and
  `promotionOptions(state, unitId, context)` are pure, detached queries. Original
  fixed-state mode continues using its current static ranks. A progression-enabled
  state with missing personal data fails validation rather than falling back.
- `calculateExperience(facts, profile)` and
  `calculateWeaponExperience(facts, profile)` return reasoned award records,
  including zero awards, without mutation or RNG.
- `resolveProgression(draft, committedActionFacts, profile, random)` is internal
  to the shared transaction. It mutates only the transaction draft and emits
  actual EXP/WEXP/rank/level events. It is not callable from animation completion.
- `previewPromotion(state, unitId, optionId)` returns legal requirements and
  deterministic effect preview without consuming an item/RNG. New original
  `GameAction` promotion intent invokes the same validator then commits once.
- `validateProgressionSnapshot(value, trustedCatalog)` validates a new dynamic
  profile. Old `validateBattleSnapshot` fixed-content behavior remains intact.

Do not expose a UI `grantXp(amount)` mutation. Test helpers can exercise pure
award functions; gameplay eligibility must derive from canonical action facts.
Story events can grant an explicitly configured award only through the shared
event/action contract with authorized scenario data.

## 5. Proposed state and serialization contract

Introduce an explicit new outer save/schema/content ID for progression-enabled
campaigns. Keep current `got-original:save:v1`, the canonical tutorial versions
and all legacy GoT bytes unchanged. Starting the new mode requires newly authored
profile data; loading a v1 fixed roster must not silently create level 1/0 EXP.
Any future conversion needs a separate named, validated migration and user-visible
edition choice, not permissive validation.

Proposed optional shared `GameState.progression` (absent preserves fixed mode):

- `schemaVersion`, `profileId`, `profileVersion`, `contentId`, `contentVersion`.
- `units: Record<UnitId, UnitProgress>` for exactly the configured eligible units,
  with explicit treatment of enemies/NPCs rather than accidental missing data.
- Each `UnitProgress`: current level, residual EXP under the chosen policy,
  numeric WEXP by the known weapon categories including staff, stable growth
  profile reference and promotion records with from/to class and operation ID.
  If the chosen policy needs lifetime levels or fixed-growth accumulators, make
  those explicit versioned fields; do not invent them for the FE7 profile.
- The shared action/event package owns a persisted encounter identity and monotonic
  commit sequence. Progression commits in that same operation; a last-applied
  sequence is useful only if the protocol validates missing/duplicate/out-of-order
  operations. Do not add an unbounded second reward ledger by default.
- RNG algorithm/version and stream ownership belong to the new ruleset contract.
  Prefer one saved gameplay stream unless the accepted profile explicitly calls
  for another. Do not silently inherit the lab's per-stat seeded streams.

`Unit.classId` and `Unit.stats` remain the authoritative current battle class and
stats; progression metadata must not hold a competing mutable copy. Rank letters
are derived from numeric WEXP and class/profile permission rules, not saved twice.
A trusted content registry supplies class definitions, growth tables, starting
records, item WEXP and promotion definitions. Save JSON cannot supply a new
reward formula, class graph or random policy.

Dynamic validation must check known identities/paths, bounded safe integers,
rank/category limits, legal class transitions, stat/HP caps, inventory ownership,
item cost consumption and consistent operation/profile versions. It checks legal
shape/content, not cryptographic proof that the user earned a local save. Changes
from promotion must also preserve valid carrying, terrain occupancy and movement
anchors; do not let a changed MOV renew movement or a changed Aid corrupt links.

Checkpoint/retry restores the whole canonical battle, progression and RNG to the
chosen chapter checkpoint. Whether casualties/rewards survive chapters is campaign
content policy, not a universal victory-only XP rule. At first ship two neutral
campaign fixtures with the same progression implementation and different content
profiles to prove reuse.

## 6. Committed action/event and RNG contract

The action/event package must supply facts from the successful resolver, not
presentation text. Required facts include:

- Stable operation/encounter identity, action sequence, phase, actor/target IDs,
  their pre-action class/level/faction/eligibility and post-action survival.
- Per actual strike: weapon instance and definition/category, hit/crit,
  theoretical damage and effective HP loss, HP before/after, use before/after,
  actor/target and strike order. A miss or last-use break still retains identity.
- Staff/item: exact instance/definition, success/failure, effect amount and
  target pre/post state. Full-HP rejected staff input commits nothing.
- Objective/event context where the selected profile actually uses it. Boss
  metadata is not inferred from the objective's current target ID alone.

EXP/WEXP may be calculated from a whole exchange or its constituent facts, but
never accidentally award once per animation frame/Brave visual. The profile must
settle the real internal timing: rank growth or level changes must not change
later strikes unless the reference actually applies them then. Atomic outward
commit is compatible with a specified internal sequence; it does not justify
inventing that sequence.

Use a staged transaction: validate intent, clone canonical state, resolve action
and collect facts, apply progression at its specified internal boundary, validate
result, then commit the state/RNG/events together. If calculation, promotion cost
or validation fails, commit no combat, EXP, items or RNG. Preserve compatibility
for existing `ActionResult.rounds`; add events rather than rerunning combat.

Growth must use an injected counted random source with an explicit ordered stat
list. Observe whether 0%, 100%, capped stats and failed/blank level attempts consume
draws. `rollPercent` currently skips draws at 0/100; reusing it without this decision
would silently determine later combat outcomes. Synthetic tests should use a
finite recorded stream that throws on exhaustion, not rely on the cycling behavior
of `makeFixedRandom`. Deterministic replay with the prototype generator is a valid
engineering property, but does not establish the exact ROM RNG algorithm.

Forecasts, promotion options, level-up previews, cancel, help/Journal, render,
Skip and repeated loading consume zero gameplay RNG. A level-up presentation
shows already-committed gains. It never rerolls them. Do not display predicted
random final stats as a guaranteed promotion/level outcome.

## 7. Acceptance fixture plan

### New source/reference tests

Add separate `tests/rules/progression/` files matching the pure modules and
`tests/rules/progression-reference.test.ts` only after recorded reference outputs
exist. Every reference fixture includes before/after snapshots, input method,
source/version, expected/observed result, level/EXP/WEXP and RNG snapshot/count
where measurable. Each matrix row in section 3 needs at least one positive and
boundary/rejection fixture, not just a happy-path reward.

Reference observation batches, in dependency order:

1. **PREF-EXP:** nonlethal/miss/zero/lethal/counter, level/class/boss modifiers and
   exact rounding; staff at small/large effective heal; threshold and cap.
2. **PREF-WEXP:** same action matrix with numeric rank deltas and weapon values;
   threshold edges, restrictions, staff and breaking/Brave weapons.
3. **PREF-GROWTH:** controlled EXP just below a level, full before/after stats and
   RNG state, zero/full/mixed/capped/blank-growth cases, HP effects and next combat.
4. **PREF-PROMOTE:** real eligible item/action with before/after class, level, EXP,
   HP/stats, WEXP, inventory and action flags; rejection/cancel; event promotions
   separately. No normal-input claim for isolated table or function probes.

These are proposed IDs, not observations already made. Existing harness unit
readers need verified field decoding first; read the pinned definitions before
writing RAM setup. Start with smallest formula probes and pair with normal input
rather than attempting an entire campaign to establish every boundary.

### Engine/controller/persistence acceptance

- Pure previews and invalid actions preserve byte-equivalent canonical state and
  RNG. Original fixed profiles still pass all existing tests with no new fields.
- Zero EXP, threshold −1/exact/+1, legal multiple threshold crossings and level
  cap/overflow; nonfinite/fractional/negative/unknown profile values reject.
- All growth boundary cases and exact recorded draw count/order. Capped stats
  obey the specified RNG behavior. HP gain changes current HP exactly as specified.
- Two units of the same class can have different WEXP. Rank crossing changes
  future `canUseItem` and forecast through the shared helper; unsupported S bonuses
  are not quietly implied by a letter. Existing no-rank behavior stays compatible.
- Promotion has one atomic effect: item removed/decremented once, class/stat/rank
  state updated once, equipped item normalized, correct action/Canto result.
  Wrong path/item/level, stale preview, duplicate confirmation and missing costs
  reject without partial changes. Near caps and carrying/movement anchors tested.
- Actual action versus controller sequence agrees for both player and enemy-phase
  participation. Last-enemy victory and required-unit defeat do not bypass or
  duplicate progression; precedence must be specified, then tested.
- Save/load immediately after earned EXP, level-up, rank-up and promotion; reload
  during their presentation; skip/reduced motion/home/return. Final state and next
  combat RNG equal an uninterrupted run. Retry restores the intended checkpoint.
- Two unrelated neutral scenario/catalog fixtures use the same modules, with
  distinct starting classes/items/progression data. No named GoT class assignment
  is required to accept the reusable mechanism.
- Reject wrong schema/profile/content version, impossible rank/class/path, illegal
  stats/caps, duplicate items/events or stale operation sequence. Never delete or
  rewrite the original invalid/older raw save on failed load.
- Actual-input desktop/touch checks consume committed facts; production allowlist
  excludes ROMs, raw reference sources/captures and synthetic test controls.

## 8. Implementation packages, ownership and effort

**P0, evidence/profile contract:** recover pinned progression tables/layouts and
run the four minimal observation batches. Produce a versioned profile and explicit
unresolved matrix. Estimate 1–2 focused engineering days after a working runner
and required state/input are available, with low confidence: finding exceptional
rank/growth/promotion behavior can expand the work. Input recovery is a dependency,
not an ETA promise or an authorization to download a new ROM.

**P1, transaction/types/profile skeleton:** new pure modules, synthetic profiles,
strict validators and deterministic tests; no live default behavior. Coordinate
Package B event facts and new-save namespace before central edits. Approximately
4–8 engineering hours after the contracts are agreed. This can proceed in parallel
with observations, but must not call synthetic values FE7-verified.

**P2, EXP/WEXP/growth:** implement evidenced policies and fixtures, then one core
integration boundary including rank-aware item eligibility. Approximately 8–16
engineering hours after profile/evidence and event API are ready.

**P3, promotion and persistence:** atomic item/class/stat/WEXP transitions, dynamic
snapshot profile, explicit campaign checkpoint carry and two-fixture reuse.
Approximately 8–16 engineering hours after the promotion policy is settled.

**P4, presentation and acceptance:** thin progression/promotion view consuming
committed events, source/controller parity, malformed saves and browser interruption
cases. Approximately 4–8 engineering hours, plus external CI/device scheduling.
These overlapping rough effort ranges are not a deadline; re-estimate from the
first observation batch. Completing the shared layer includes P0–P4, not merely
adding profile interfaces while leaving every intended behavior disabled.

Next decisions for the coordinator: approve the module/schema boundary, assign
reference observation ownership, reserve the shared event/core integration owner,
and choose whether a provisional neutral profile should be playable before the
FE7 numeric profile is evidenced. The latter must be explicitly labeled and must
not replace old canonical saves or be presented as restored FE7 progression.

## 9. Actual validation for this document

Read-only inventory of the cited sources, recovered observer tools and current
snapshot validator; no runtime, content profile, save or harness edits. No new
emulator/ROM/browser execution, dependency installation, push, merge or deployment.
Fresh `vitest run tests/gameplay-lab tests/got-pov/rewards.test.ts` passes **39
tests across four files**. Document diff and cited local source-path checks pass.
Those isolated lab/reward tests establish only their present behavior, not
acceptance of this proposed shared progression contract.

## 10. Implemented action-facts foundation

The additive `performActionDetailed(state, action)` in `src/rules/actions.ts`
returns `{ result, facts }` from one successful original draft transaction.
`performAction` still returns the exact legacy `ActionResult`; current controllers,
renderers and save state receive no new fields. There is no persisted operation
counter, reward award, subscription callback or second combat resolution.

`ActionFactsV1` in `src/rules/actionFacts.ts` contains detached action/actor,
turn/phase, related unit before/after records, activation/RNG before/after,
objective outcomes and actual effects. Movement previews/rollback and equipment
changes are labeled separately from ordinary actions. These observations are
not permission to award EXP, stable cross-load event IDs or a claim that every
record ends an activation. Explicit fixed-value test RNG is distinguished from
the saved battle stream and nonrandom actions.

`resolveCombatDetailed` exposes exact per-strike weapon instance/definition/type,
uses before/after, HP before/after and effective damage alongside the original
round facts. Identity is retained inside a Brave pair even when its first strike
breaks the equipped weapon. The old resolver returns only `{ forecast, rounds }`.
Staff/item facts preserve actual healing and exhausted item identity without
parsing text or inferring effects from final inventory. Failed/stale commands
throw before commit; query/forecast functions emit no facts and consume no RNG.
Returned action, unit, effect and activation data are detached from live state
and from the legacy result.

Fresh tests: **14 focused action-facts tests** cover miss durability (physical and
magical), zero damage, overkill/critical, counters/follow-ups, last-use Brave,
staff/item exhaustion, Take links, reversible movement, actor/phase metadata,
mutation isolation and exact RNG/result/state parity. The integrated working tree
passes **694 unit tests**, TypeScript and guarded release build (**142 files**),
plus diff checks. No browser or fresh progression ROM check was performed.
Opt-in progression profile/session infrastructure is the next implementation
step; these facts alone do not implement EXP/WEXP/growth/promotion policies.

## 11. Opt-in profile/session foundation checkpoint

Recovered and completed November 8, 2026. `src/rules/progression/{types,profile,session}.ts`
now defines a separate opt-in envelope with explicit trusted profile/content
versions, bounded personal level/EXP/WEXP, growth identity, acyclic class paths
and dynamic class/stat limits. Every referenced runtime policy is reported as
**disabled/pending** by `progressionReadiness`; an ID is not executable code.
No profile is registered with the game, and no existing save namespace, rule,
controller or fixed-content validator changes.

The session validator validates declared dynamic fields, then reuses the original
battle validator against a detached trusted template. Inventory, equipment,
terrain, roster identity, RNG, occupancy and activation checks remain original.
Unregistered units remain fixed. Carrying capacity is checked again after dynamic
stat changes. This establishes bounded legal data, not proof that a level,
promotion or item cost was earned. Numeric WEXP is retained metadata only; it
does not yet change static weapon ranks or eligibility. There is no reward,
growth-roll, promotion-cost or cross-load event-id implementation here.

Creation detaches inputs. Serialization applies original Cancel to a clone so
uncommitted movement rolls back while committed Rescue/Canto survives; it never
writes storage or changes live state/RNG. Both serialization and parsing reject
records exceeding 1,048,576 UTF-16 code units; identifiers are trimmed, nonempty,
at most 128 code units and exclude object-prototype names. Invalid input throws
without deleting or rewriting any prior data.

Actual validation: **28 new progression tests** pass across two distinct
synthetic scenario/profile catalogs, covering round trips, mutation isolation,
original fixed-save rejection of dynamic stats, declared class paths, cap/version/
roster/item/RNG rejection, malformed/oversized input, movement rollback, committed
Wait and Rescue/Canto with carrying-capacity rejection. Together with the existing
battle-snapshot suite, **46 tests pass**. TypeScript and diff checks pass. Initial
reference-fixture tests rejected its unnormalized equipped staff; the fixture now
uses original `normalizeEquipment`, matching playable initialization. No core
validation was weakened to accommodate it.

Next: obtain the specified FE7 progression observations and policy tables, then
implement EXP/WEXP/growth/promotion through one atomic original transaction and
versioned event contract. Browser/ROM execution, earned progression, gameplay
rank changes and campaign integration were not performed by this checkpoint.

## Opt-in canonical transaction implementation (2026-11-08)

`progression/runtime.ts` now provides a working registered-catalog runtime, not
only an envelope readiness check. It is explicitly opt-in: existing/default GoT
factories, canonical fixed v1 saves, and legacy saves are unchanged. The original
`performAction`/`performActionDetailed` draft resolves battle exactly once, then
applies progression before its single commit. Controller commands, combat
confirmation and enemy AI carry the same optional trusted context. Phase changes
validate that context but do not mint rewards.

A runtime catalog supplies the trusted profile/template, eight explicit WEXP
category slots, growth tables and a detached-facts adapter. The adapter must
supply source-verified eligibility, damage markers, class powers, post-resolution
item WEXP and battle counters before a real campaign can use it. The two neutral
synthetic test catalogs explicitly choose their own metadata; their adapter is
not evidence for named-cast or ROM reward inputs. No policy code is loaded from a
save. Unknown/mismatching catalogs and malformed data reject the transaction.

The registered level application is `fe7-ordinary-v1`, using the source-derived
level transition helper, including growth on entering level20 and EXP255. Both
EXP awards happen before actor-then-target growth. Max-HP growth does not heal
current HP. Numeric WEXP, rather than cached letter ranks, controls item use for
registered units. Promotion execution, real initial character metadata, staff
EXP, exceptional combat contexts and the real-campaign adapter remain pending.

The explicit RNG edition is `prototype-mulberry32-u16-v1`: growth draws uint16
values from the existing saved uint32 prototype stream. Each draw is counted in
the returned growth event and committed in that same draft. This is NOT FE7's
three-word RNG stream and is not claimed to produce ROM-identical random
sequences. Selecting this edition for any live campaign remains a rollout
choice; it is selected only by the opt-in synthetic catalogs today.

`operationSequence` is a bounded safe integer counting successful original
commands with facts stage `action`, including Wait, Trade, and Finish Command.
It is not an activation count or a reward ledger. Move, equipment selection,
Cancel and snapshot normalization do not increment it or invoke award adapters.
Each valid Attack/Staff command may call the adapter once. A rejected command
commits nothing, including no sequence, HP, items, EXP, WEXP or RNG changes.
Events are detached return values, never inputs to a second reducer. An invalid
later growth policy rolls back the whole already-resolved combat draft.

The explicit `shared-progression-runtime` snapshot v2 contains the battle and
its metadata, validates against the supplied trusted catalog, and normalizes a
tentative move/Canto on a copy through the original Cancel behavior. It never
silently converts fixed v1 or the older opt-in envelope. Serialization preserves
live state and the sequence, and resumption validates dynamic stats, carrying
links and bounded numeric progression. Tests cover both catalogs, single combat
resolution, counted growth, current-HP preservation, late failure rollback,
missing/duplicate/mismatched metadata, preview/Cancel/save behavior, dynamic
ranks, AI and controller entry points. Local full suite: 814 tests passed across
73 files; TypeScript passed. Browser proof and production-build reruns are
separate release gates, not claimed by these unit results.

Follow-up validation: opt-in `ActionResult.progressionEvents` exposes the same
committed detached events through controller/AI results, without changing fixed
result shapes. Five repeated forecast/target/preview queries leave live state
byte-identical; confirmation advances once and cannot be confirmed twice.
Entering level20 still grows and displays only EXP needed to reach the cap.
Overflowing the operation sequence and invalid saved EXP reject atomically.
Reward participant level/faction/liveness inputs are checked against the same
pre-award progression and resolved combat facts, so the first unit's level-up
cannot contaminate the second unit's EXP calculation. Updated full local suite:
817 tests across73 files; production Vite build and TypeScript passed (existing
large-bundle warning only). Exact-head browser validation remains external.

Additional edge coverage: committed Rescue plus a tentative Canto move survives
snapshot normalization with the passenger links and exactly one operation;
neither support nor its preview invokes reward adapters. Enemy-initiated combat
uses the same transaction and awards/grows the surviving player defender after
the ineligible enemy actor. A mismatching adapter participant flag rejects the
resolved draft without committing battle or RNG. Runtime integration tests now
14/14; these are synthetic orchestration checks, not new ROM observations.

Transaction-facts correction: award adapters receive the internal resolver-stage
facts, but returned `ActionFactsV1` is recaptured after progression and before
the sole commit. Its `rngAfter` and participant `after` snapshots therefore match
the final committed battle, including growth. The original strike/item effects
are retained exactly; they are not reconstructed from grown stats. The existing
`randomSource` identifies the action resolver's random-input selection; counted
growth draws are separately exposed in progression events under the explicitly
registered RNG edition. Regression tests compare all returned participant states
and RNG with committed state, preserve exact strike effects, verify detached
facts/events, and reject a post-growth profile-cap failure without any commit.

Numeric-rank validation correction: runtime v2 now supplies validated per-unit
WEXP to the original equipment legality check during snapshot/action validation.
A D-rank numeric unit may equip a D weapon despite a fixed E class rank; a zero-
rank unit cannot keep an E weapon equipped merely because its class allows E.
The strict original snapshot schema and inventory, ownership, durability,
silence and weapon-type checks remain intact. No class rank table is rewritten,
so two units in the same class can retain different numeric ranks.

Historical raw envelope v1 APIs retain their default fixed-class equipment
semantics and byte-preserving round trips. Callers may explicitly select
`numeric-wexp` on create/validate/parse/serialize; they must supply that same
policy at every boundary. This selection is not inferred from old envelope
bytes and performs no silent migration. Runtime v2 always selects numeric WEXP.
Regression coverage includes both directions, legal equip followed by Wait,
repeated restores, distinct same-class ranks, numeric raw-envelope symmetry and
unchanged historical v1 behavior.

## Standard rewards and neutral Company Trials catalog

`createFe7OrdinaryRewardAdapter(metadata, template)` now provides the shared
ordinary combat/Heal reward adapter. Catalogs supply explicit checked class
powers/promotion links/base ranks, unit levels and boss/thief/assassin/final-boss
flags, item WEXP/cost/eligibility, and category order. Names never imply these
values. Unknown/incomplete metadata rejects the action before its sole commit.
Special battle EXP overrides, special battle configuration, silencer/devil/drain
and non-Heal staff effects are not implemented by this adapter.

Original resolver strike facts now record positive computed damage before the
HP-loss clamp, and the source ordinary WEXP counter contribution: one attempted
strike (including a miss), plus one to that same striker when either combatant
ends at zero HP. This is not inferred from animation or durability. Pinned source
trace confirms these rules in BattleGenerateHitEffects/func080294D8 and the
positive-damage marker in08029264. The parent source policy review supplied the
exact trace; existing actual combat and staff fixtures remain the runtime
comparison evidence. No new emulator/browser observation is claimed here.

Staff EXP uses the original staff's authored pre-use cost; WEXP uses its
post-use depletion state. Final-use staff EXP11/WEXP0 therefore remains correct
even when equipment normalizes to a different weapon. EXP255 independently
blocks EXP but not eligible WEXP. Runtime applies staff EXP through the same
level/growth transaction and exposes the same committed events. A category-order
check prevents a catalog/adapter disagreement from silently awarding another
slot. Existing custom adapters remain compatible.

`src/content/companyTrials.ts` explicitly authors a neutral progression edition:
class power3, unpromoted classes, authored numeric starting ranks, ordinary
item reward values, growth rates70/40/45/40/25/20/35 and declared caps. These are
campaign balance choices, not recovered FE7 character data or approved named
story-cast assignments. It selects the documented prototype uint32 RNG edition.
The original fixed campaign and all old save namespaces remain unchanged.

API for the separate UI/save wrapper:
- `createCompanyTrialsCatalog(stageIndex=0)` returns the trusted catalog.
- `createCompanyTrialsState(stageIndex=0, catalog?)` returns opted-in GameState.
- `createCompanyTrialsContext(stageIndex=0, catalog?)` returns controller context.
- `advanceCompanyTrialsState(current, nextStageIndex)` requires prior-stage
  victory and matching trusted profile, then returns the next battle.

Stages0..2 reuse the original three trial maps, with distinct trusted content IDs.
Advancement carries every player's level/EXP/WEXP/class/stats/inventory and item
durability, plus RNG and operationSequence. Explicit training regroup restores
HP, revives fallen trainees and clears temporary status/carry/action state;
enemies and map reset. The next-stage checkpoint must be this actual carried
state, not a fresh factory reset. UI must use matching per-stage context and the
runtime v2 serializer for Save/Load/Continue/Retry. The new campaign wrapper,
visible EXP/WEXP/growth presentation and actual browser acceptance are separate
pending integration work. Unit checks cover all three stage transitions and
round trips; full local suite982/982 across84 files and TypeScript passed.

Further adapter regressions verify depleted-weapon WEXP0, the counterattacker's
terminal extra count, no rewards for a dead actor, staff-triggered growth without
healing the actor or replaying target healing, missing metadata rejection and
atomic category-order mismatch rejection. Standard adapter tests9/9 and
TypeScript pass; guarded release build passes with142 production files and
verified selected runtime art. The existing large-bundle warning remains.

### Corrected per-action weapon availability

Source review clarified that battle byte0x52 is an initialized per-battle
inventory/availability flag, not an item's required rank. The adapter metadata
no longer accepts `usableWeaponLevel`. Detailed combat captures each side's
availability at resolver setup from the original equipped-weapon/range path,
with original item identity; successful staff initialization records true.
These detached facts persist through breakage, death and replacement equipment.
A defender killed before its counter retains true availability despite zero
attempts; unarmed/out-of-range defenders record false. WEXP still separately
requires living player, unsuppressed ordinary mode and allowed item attributes.

Regression coverage includes unarmed/out-of-range defenders, death before
counter, depleted weapon and last-use staff, original item identity, and atomic
rejection of unsupported status input. Existing fixed trials already reject
status effects; sleep/berserk special availability is also excluded by the
standard adapter rather than guessed. No fixed combat behavior or save schema
changed. Full local suite1008/1008 across85 files and TypeScript passed. Guarded
release build currently stops on the new UI worker's unrecorded Company Trials
import; its source allowlist update is pending, with boundary checks retained.
