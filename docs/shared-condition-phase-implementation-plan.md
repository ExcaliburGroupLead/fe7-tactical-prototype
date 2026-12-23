# Integrate shared conditions without guessing phase order

## Decision and current boundary

**P0a and P0b are implemented and independently source-reviewed:** supported
controller action plus automatic phase completion is atomic, and detached phase
receipts reach the save-first presentation and Journal without changing current
phase rules. Native browser/package acceptance is still unexecuted on this
branch because the recorded CI jobs failed before runner allocation. These
repairs do not authorize live poison or establish FE7 scheduler timing.

The isolated synthetic condition-witness package at local
`a089dae043b9fd07d0bbde9d171019357e582fcf`, published as
`0124115397b4d4cc69735cfcef51fcfbc1bb6051`, passes **1,786 unit tests / 113 files**,
**284 Node report/gate tests**, TypeScript and the guarded **142-file release
build**. Independent source review clears only its implemented synthetic scope.
Its five complete report fixtures are validator tests; the kernel supports an
execution/process/queue subset, not a complete five-case report producer or real
core adapter. See the [current model record](reference/fe7-condition-schedule-implementation.md).

The [source-anchor audit](reference/fe7-condition-anchor-audit.md) and the separate
[model correction plan](reference/fe7-condition-model-correction-plan.md) are
published and independently reviewed. Package A now retains ended lifetimes
through actual matched unwind and prevalidates exception receipts before facts
can publish. Corrected implementation `18b027e`, published as
`9ec8914a4c9467b7e5a003e4be1836ab8a980189`, passes independent source review,
319 Node tests, 1,786 units / 113 files, types and the guarded 142-file build.
Package B's resettable-cycle versus timing/event-return correction is also
review-cleared. Its combined implementation `197356c`, published as
`491638f31c623ca12a411c73ea4eddff74a8bf05`, passes 340 Node tests, 1,786 units,
types and the guarded build; the reviewer passed 62 additional timing probes.
Next is a bounded static source-binding check, not real-reader implementation.
These corrections do not establish real acquisition or FE7 schedule proof.
Live conditions remain blocked on the evidence and versioned-state gates below.
The [development/final CI plan](ci-development-final-acceptance-plan.md) is design
only. Full frozen-head browser/package and all nine reference observers remain
mandatory; no workflow, baseline or account setting has changed.

This plan was prepared against private draft PR5, branch
`codex/shared-engine-continuation`, stacked on frozen PR4. PR5 is now frozen for
acceptance. Publish this document and future P0 work only in the separately
assigned continuation worktree/feature branch and draft PR, based on that frozen
checkpoint, on `codex/phase-transaction-continuation` in the separate
`fe7-phase-integration` checkout. This change owns only this document; it changes no gameplay, saves,
workflow, guards or artwork.
The original `GameState` and `BattleController` remain the sole battle model and
controller. Do not revive the historical GoT campaign/status reducers.

Inspection began at `eefeb2e77e75f9808c378d94d06fbd1fb796cfcf`. Concurrent promotion
acceptance changes do not make this report full exact-head acceptance. The
inspected condition/phase/controller source was unchanged through `c8f544b`.
The repository's linked browser-harness skill is absent here. Local browser and
emulator execution remain denied and were not attempted.

## Frozen PR5 baseline before the P0a repair

| Surface | Implemented today | Acceptance gap |
| --- | --- | --- |
| `rules/status.ts` | Rejects statuses on entering-faction on-map units; otherwise heals with `floor(stats.maxHp * healPercent / 100)` and clamps. | No countdown, expiry, cure, poison, effective-item HP, receipts or death. The guard is not a complete status capability check for every unit. |
| `rules/phases.ts` | Clones, cycles player/enemy/NPC, skips absent enemy/NPC factions, refreshes entering faction, applies status hook, appends phase log, then commits. | No source-proven complete schedule; no ordered phase result. Turn increment is unbounded by FE7's 999 cap. Empty-phase skipping is existing prototype policy, not proved by the source transition function. |
| `conditions/phaseSteps.ts` | Pure explicit single-unit stages, living HP only. | Its countdown combines decrement and clear. That cannot represent the source-visible active-status/duration-zero interval. Its poison step intentionally rejects lethal damage. |
| `conditions/poisonQueue.ts` | Exact 63-slot input, local source eligibility/order, supplied u16 allocation, separate zero-HP/death-intent result. | No `GameState` adapter, generator, scheduler, death application or live caller. |
| `rules/types.ts` | `Status[]`, HP, `hidden`/`defeated`, rescue links and one saved RNG word. | No source slot identity, character-presence/deployment/away model, single packed-status invariant, terrain cure metadata or equipment HP bonus. Do not fabricate raw source flags from these fields. |
| `rules/combat.ts` / `actions.ts` | Combat sets `defeated=true` at zero HP; actions forbid combat by or against a carrier. | No shared carrier-death/rescue-release/event routine. Poison cannot reuse a nonexistent complete death path. |
| `battleController.ts` | Promotion stages the action and automatic phase on one draft. Other `execute` actions and `confirmCombat` publish the action first. | A later automatic phase error can leave changed live state and cleared UI selection while reporting failure. |
| `battleSnapshot.ts` | Strict trusted-template snapshot; empty statuses only; hidden true rejected; exact roster and valid living rescue pairs. | Cannot persist conditions or source-style enemy deletion. Progression session/runtime serializers reuse this validator, so they also reject statuses. |
| `actionFacts.ts` / view / host | Detached successful action facts, action result playback and host save before playback. | Phase advancement returns no receipt; action facts do not include its later effects. `dispatch` calls `onCommit` only after the controller returns successfully. No phase-effect replay contract exists. |
| `objectives.ts` / `ai.ts` | Required-unit defeat precedes existing victories; simple AI ignores hidden targets. | No chapter death-event system; no proof when a condition queue must stop for terminal events. Fog/berserk AI is not implemented. |

### Reproduced precondition bug

An in-process source probe used the unchanged reference scenario and no browser,
emulator or reference input file:

1. Mark every player acted except the knight; put poison duration 2 on the enemy
   bandit solely to exercise the existing unsupported-status guard.
2. Select the knight and its current tile through `BattleController.clickTile`.
3. Snapshot state/mode, then execute knight Wait.
4. The entering enemy phase throws `Status timing has not been validated`.
5. Nevertheless state changes: knight is acted, activation is absent, and mode
   changes `command` to `idle`; phase remains `player`.

This is an intentionally unsupported-state negative test, not a normal-input
poison feature or evidence that current saved trials contain poison. It proves
the transaction boundary defect before live conditions expand its reach. The
view's exception path cannot treat that partially committed action as saved.
The existing promotion regression already covers the analogous 4,999-history
last-unit finalization failure, but only for promotion.

## Evidence: accepted facts versus open decisions

Use the existing [source-order review](reference/fe7-conditions-source-order-review.md),
[condition observations](reference/fe7-conditions-observation.md),
[accepted lethal boundaries](reference/fe7-conditions-boundaries.md#accepted-lethal-boundary-execution)
and [poison helper contract](reference/fe7-poison-queue-policy.md). This pass
inspected those retained records and code; it did not replay their reference
runs or independently re-fetch the pinned assembly.

**Source-proven local behavior:**

- Source transition is blue 0 → red 128 → green 64 → blue, with the blue return
  increment capped at 999. This is not proof of surrounding empty-phase policy.
- Current-faction slots `faction+1..faction+0x3f` are visited ascending. Null
  unit/character and `0x0001002c` (dead/not deployed/rescued/away) are excluded.
  Hidden, ended, rescuing and fog flags are not extra builder filters.
- Duration decrement and expiry clear are different operations. Terrain queue
  construction appends heal then cure **per unit**, using effective equipped
  max HP and explicit terrain table values.
- Poison queue construction allocates every target's `RandNext(3)+1` before
  individual HP commits. Its low poison nibble is eligible even at duration zero
  if an upstream scheduler supplies that intermediate state.
- HP adjustment clamps to zero. The zero-HP path invokes death; blue units gain
  DEAD/HIDDEN and lose supports, while non-blue character presence is cleared.
  Rescue release and chapter-event paths involve additional operations/children.

**Retained runtime proof is narrower:** sampled player countdown precedes damage;
expiry and selected healing/cure terrain avoid poison draws/damage in the
observed cases. Controlled draws demonstrate amounts 1, 2, 3 and one blue-unit
HP0+DEAD outcome. The lethal observation remains phase-locked; it does not prove
settled Game Over, rescue release or cross-faction deletion behavior. Synthetic
63-slot queue tests are not multi-unit runtime replay.

**Not established:** the complete global phase process schedule, all blocking
children/branches, action refresh timing relative to conditions, multi-target
death interruption, terrain/fog commit paths, support cleanup, passenger landing
and action state, chapter loss-event timing, or exact ROM RNG stream. The pinned
process/event data are incbin-only; alphabetical callback names and public
function order cannot fill those gaps.

**Proposed implementation decisions, not newly accepted FE7 facts:**

- Keep a canonical in-memory phase transaction synchronous and atomic. Expose
  detached receipts only after commit; browser animations do not run reducers.
- Supply stable scenario slot assignments and condition capability through a
  trusted registered catalog, never through saved executable policy or DOM data.
- Reuse the explicitly named `prototype-mulberry32-u16-v1` adapter if the new
  condition edition is approved to retain that existing prototype RNG policy.
  One `nextInt(65536)` per eligible queue target, then source scaling, preserves
  the helper contract; `nextInt(3)` is not an interchangeable stream contract.
  Neither choice reproduces the ROM's three-word RNG.
- An engine tombstone (`hp=0`, `defeated=true`, identity retained) differs from
  source non-blue character deletion. It needs an explicit bounded mapping;
  do not silently delete roster records or set `hidden=true` in old snapshots.
- Start with a separate neutral condition-practice edition, no named cast,
  fog, carrier deaths, new items, recruitment or automatic old-save migration.
  Scope exclusions are guards, not claims those mechanics never occur in FE7.

Unknown FE7 behavior cannot be made an authored default without the owner's
explicit decision. Architecture and fixture identifiers do not select mechanics.

## Bounded work packages and ownership

### P0a: repair the existing controller transaction boundary (unblocked)

In the separately assigned continuation worktree, one worker owns
`battleController.ts` and focused controller tests. Do not change phase rules,
the status guard, action legality, RNG, reward calculations, save shape or UI
commands. Extend the existing detached completion pattern rather than add a
second action reducer or call the live action twice.

Prepare supported action execution, any required automatic phase transition,
and resulting controller selection on a candidate. Publish state and selection
only after the entire operation succeeds. Include `confirmCombat`'s previewed
equipment and committed support Back/finish-command. Preserve successful
Trade/Take/Give command retention, Canto movement/Wait and promotion intent
semantics. Direct `endPhase` and empty `enemyStep` must retain their current
clone-before-commit behavior. Do not trigger an extra phase merely because the
controller code is consolidated.

Acceptance before P0a is complete:

- Failing-first reproduction above, plus ordinary last-unit completion failing
  progression snapshot/history validation. On failure compare complete state,
  RNG, inventory, rewards, activation and **all** relevant controller selections
  byte-for-byte; the same intent must remain usable after the blocker is fixed.
- Cover Wait, item/staff completion, combat including counter-kill, committed
  support Back, Canto Wait and promotion. Test both auto-phase and no-auto-phase
  success, objective completion suppressing advancement, and repeated input.
- Confirm combat's selected weapon is neither committed on failure nor applied
  twice on success. Retain existing detached result/promotion receipt tests.
- View/host negative route: failed completion produces no save or receipt;
  recovery succeeds once. Existing successful routes/save bytes remain equal.
- Existing full shared-controller/entry parity, progression/support/Canto and
  host lifecycle suites pass. No existing condition/fog/carrier guard weakens.

### P0b: add phase receipts without new phase mechanics (unblocked after P0a)

One integrator owns `phases.ts`, the additive result contract and controller
handoff; presentation consumes it afterward. Introduce a detailed phase API
beside the legacy wrapper rather than change the meaning of action reward facts.
Record entering/exiting phase/turn, actual unit changes, ordered existing terrain
heals, RNG before/after and objective before/after. Keep facts detached and emit
none on failure. Do not add condition draws, new reward attribution or a generic
event interpreter. Preserve old public call behavior and legacy saves.

Carry receipts from explicit End Turn, last-action advancement and AI phase
completion to the host exactly once. UI may display committed changes but may
not reconstruct effects from HP deltas or replay a receipt into state. Test
mutation isolation, no effects while previewing, once-only refresh/heal/logging,
empty-faction skipping, restart/disposal and save before presentation. If durable
receipt identity is needed, specify it with P3; a session counter is not proof
against replay after reload.

### P1: close the minimum reference schedule (live dependency)

This is an evidence request, not an instruction to launch a denied local runtime
or add reference files. Parent must assign any reference extension through the
already authorized private/sanitized route. Keep the nine independent existing
observers and their completion gates. Do not broaden upload allowlists, commit
process dumps/source/ROM data or accept a partial report as success.

Required outcome: an independently reviewable schedule of actual stages,
branches and blocking completion boundaries, with source pins and exact replay:

1. At least two current-faction poison targets in deliberately distinguishable
   slot order, with observed queue draw allocation before first HP commit.
2. Mixed normal, expiring and terrain-curable poison on distinct eligible slots;
   distinguish countdown, expiry clearing, each unit's heal/cure and poison
   allocation. Include full HP and equipped-effective-max cases where supported.
3. A lethal early target followed by a later surviving target, and a required
   unit death: establish remaining queue work and objective/event checkpoints.
   Do not assume first death aborts or completes the entire queue.
4. Verify each faction and empty-phase/refresh behavior intended for the first
   live edition; otherwise explicitly constrain the edition and keep unsupported
   phase/condition combinations guarded. Carried/away/deployed flag filtering
   remains source-only until corresponding live cases are accepted.

Use minimal scalar derived observations and recorded interventions, normal-input
continuations, identical replay, unchanged terminal gates and bounded artifact
size. A callback's absence from a sparse sample is not proof it did not run.
An equivalent reviewed source/process reconstruction can close a specific gate,
but pointers alone cannot. No full scheduler is inferred from four unit outcomes.

### P2: prepare explicit stages and death contract (parallel, no live callers)

An isolated rules worker may own new files under `rules/conditions/` and focused
tests. Preserve the existing helper contracts. Add distinct validated decrement
and expiry operations only if needed to represent the source-visible transient
status, plus an explicit per-unit terrain queue builder. The caller must supply
ordering/capability; no default scheduler is allowed in these helpers.

Design one shared death-result contract for combat and future conditions. It
must separate numerical HP0, canonical death, rescue/support cleanup, chapter
events and objective outcome. Initially it may reject unsupported linked-carrier
deaths before any live commit. Do not call that complete FE7 death support or
remove carrier-combat guards. Do not grant kill EXP from a poison receipt.
Carrier support/event completion remains a separate evidenced package.

### P3: opt-in canonical runtime and durable edition (blocked on P1/P2)

Only after reviewed evidence and representation/RNG choices are complete:

1. Register a trusted, versioned condition catalog with exact supported status
   count/type/duration, immutable unit slots, faction mapping, terrain cure/heal
   metadata, effective-HP support and death policy. Reject unsupported weather,
   fog, flags, linked deaths and contradictory metadata before consuming RNG.
2. Extend the original battle model/validator under an explicit versioned
   capability. Do not make `Status[]` accept arbitrary simultaneous conditions
   when the source has one status nibble. Transient duration zero lives inside
   the transaction unless evidence requires a durable resumable boundary.
3. Compose the evidenced stages on the P0 transaction draft. Allocate the entire
   eligible poison queue's draws before applying its individual results. Route
   lethal outcomes through the shared death contract, then evaluate objectives
   at the **evidenced** checkpoints. Validation failure publishes no state,
   RNG, receipt, reward or UI-selection change.
4. Create a separate content ID/save namespace and strict campaign service using
   `OriginalTacticsHost`/`BattleController`. Keep fixed-v1, Company Trials v2,
   promotion-practice and historical raw bytes unchanged. Test combined
   progression/condition capability explicitly rather than stripping statuses
   before the existing progression validator.
5. Preserve current unsupported defaults. An opt-in profile is allowed only
   after all its evidence/acceptance gates close; absence or mismatch of trusted
   context fails closed. Never catch a condition failure and continue the turn.

### P4: live acceptance and later scope

Use two distinct authored neutral scenario catalogs through the same controller
and host, one with the reviewed progression capability. Normal desktop/touch
input must reach surviving poison, expiry, healing/cure and supported lethal
outcomes without injecting successful battle state. Compare full canonical
state/RNG/inventory/status/outcome to independently prepared controller plans.

Acceptance includes multiple eligible/excluded units, exact draw counts/order,
first/last slot, no-draw expiry/cure, zero healing after clamp, death exactly
once, required-loss precedence where evidenced, no action after terminal state,
end-phase button repetition, automatic last action, AI completion, forecasts,
Back, Journal, skipped/reduced-motion playback, Home/dispose/reload, checkpoint
retry, malformed/future/cross-edition saves, failed reads and failed writes.
Committed saves precede presentation; reload cannot repeat countdown/damage,
death, phase increment or rewards. Inspect actual viewport PNGs and check
source/package byte identity and protected routes.

Fog is a separate package: the existing path/grid/flag helpers do not establish
visibility timing, targeting/AI, collision reveal or poison presentation.
Sleep/silence/berserk, Restore/antitoxin, barriers/torch expiry, equipment HP
bonuses beyond the chosen profile, full carrier death, chapter events and
campaign casualty policy remain explicit open inventory. A bounded condition
practice is not a completed reusable engine or GoT campaign.

## Validation and restart

- [x] Read `AGENTS.md`, `MEMORY.md`, active continuation/completion records,
  relevant retained source/observation contracts and actual modules/tests.
- [x] Reproduced the controller failure above with an in-process Vite module
  loader (`middlewareMode`, watcher disabled, no `listen` call), then closed it.
  No browser launched or emulator ran; no repository test/source file was added.
- [x] Existing focused baseline: **86 tests passed across 7 files**, command below.
  This is working-checkout evidence, not full exact-head release acceptance.
- [x] Documentation whitespace and relative-link checks completed.
- [x] P0a implementation and failing-first permanent regressions; final controller
  source `48eb432` passes tracked unit/type/build checks below.
- [ ] P0a final-head normal-input source/package browser, inspected images and
  parent-owned independent acceptance. In-process checks do not replace these.
- [x] P0b core/controller and save-before-display presentation implemented;
  pure checks pass at the checkpoints below.
- [ ] P0b independent presentation review and native source/package acceptance.
- [ ] P1 evidence and P3 policy/schema gates before live condition enablement.

Focused command used:

```sh
npm test -- --maxWorkers=2 \
  tests/rules/conditionPhaseSteps.test.ts \
  tests/rules/conditionPoisonQueue.test.ts \
  tests/rules/objectives-ai-status.test.ts tests/rules/flow.test.ts \
  tests/rules/battle-snapshot.test.ts \
  tests/got-pov/promotion-ui-route.test.ts \
  tests/rules/committed-results.test.ts
```

Restart: confirm the separately assigned continuation worktree and its frozen
PR5 base, inspect branch/status, retain unrelated untracked artwork, and review
the P0a repair before starting P0b. Do not move frozen PR5 for this package. Assign a separate reference-evidence
owner for P1 rather than blocking the atomicity repair. Every code, plan and
validation update must be committed and pushed to the active private feature
branch, with remote SHA verified by the integrator. No merge, deployment,
visibility change, credential creation or new reference input is authorized.

### P0a implementation and validation (2026-11-08)

- [x] Implemented on isolated `codex/phase-transaction-continuation`, based on
  PR5 `c8f544b`. Only `src/battleController.ts` changes production behavior.
  Ordinary execution and confirmed combat stage action plus automatic phase
  completion before publishing state or clearing any pending selection.
- [x] Preserved ordinary `execute`'s public state-root identity and the existing
  replacement behavior of confirmed combat/promotion. Canonical action services
  already replaced nested state. Committed support Back still routes through
  `execute(finish-command)`; promotion preview/intent behavior is unchanged.
- [x] No changes to phase rules, conditions, progression rewards, RNG, saves,
  commands, carrier/fog guards or historical reducers. Unrelated artwork and
  untracked files were neither edited nor staged.
- [x] Failing-first proof at `bdd6365`: **26 controller failures / 16 passes**
  before the repair. The six-case real view/host suite had **3 failures / 3
  passes**. Failures expose prematurely changed complete battle/selection state,
  not a weakened phase guard. Test-only fixture corrections do not change rules.
- [x] Repaired source `48eb432f02782dfc8790dc0af597fb240afd6fc7`: **42/42
  controller tests and 6/6 actual view/host tests pass**. This includes ancestor
  `c81bab2` correcting the new Wait assertion to its existing one-increment
  progression behavior; no test correction remains pending.
- [x] Controller matrix covers unsupported entering-phase status and valid
  pre-action history overflow for Wait, item, staff, selected-weapon combat,
  counter-kill, direct combat, committed Trade/Take/Give Back, foot Rescue/Drop
  and Canto Wait. Each failure retains all own controller fields and battle
  bytes, with the same intent recovering exactly once. Positive cases cover
  no-auto-phase, victory/required-unit-death suppression, selected equipment,
  explicit End Turn/empty AI-phase atomicity, root references and promotion.
- [x] View tests execute real view dispatch, controller and host save callbacks
  through a narrow Node tree/EventTarget adapter. Failure emits no save, session
  action record, progression/promotion receipt or playback; recovery commits
  once. Successful Wait/combat serialized save hashes match their pre-repair
  values. Save precedes combat playback, and repeated/stale input cannot replay.
- [x] Full effective working-checkout unit suite: **1,680 tests / 107 files
  pass**, maxWorkers 2. This includes canonical remote-only input
  `tests/got-secrets/tower.test.ts`, Git blob
  `5d9d9adad4614aa56d1f28125e9daf5a16230397`, verified identical locally and in
  the current private GitHub tree. Its untracked status is a synthetic-checkout
  artifact, not evidence that the ten tests are unrelated or untrusted. The
  **1,670 / 106** local-index-only run is a subset, not complete CI acceptance.
  The remote-only file was not changed or staged.
- [x] The integrator independently reran exact isolated controller checkpoint
  `48eb432f02782dfc8790dc0af597fb240afd6fc7` with all verified remote inputs:
  **1,680 tests / 107 files**, **203 report/gate tests**, TypeScript and the
  guarded **142-file release build** pass. Separate clean logs:
  `/tmp/fe7-atomic-48eb-units.log`, `/tmp/fe7-atomic-48eb-reports.log` and
  `/tmp/fe7-atomic-48eb-build.log`. These results belong to that checkpoint,
  not to a later UI repair or a newer untested head.
- [x] `npx tsc --noEmit`, `git diff --check`, `npm run build`,
  `npm run build:release` and `npm run build:visual` pass. Release build produces
  its guarded 142-file receipt and verifies selected runtime art. Existing
  large-bundle and npm environment warnings remain; no dependencies changed.
- [ ] Browser/layout/native-input/animation, extracted-package and new
  nine-observer acceptance remain parent-owned gates. Local browser/emulator execution remains denied
  and was not attempted. The repository-linked browser-harness skill is absent.
  This is working-checkout unit/type/build evidence, not a fresh packaged
  release acceptance or new FE7 runtime evidence.

Reproduce the full unit gate only after restoring/verifying all canonical remote
inputs, including the tower-test blob above. Do not infer the complete remote
file set from this synthetic checkout's local index:

```sh
npm test -- --maxWorkers=2
npx tsc --noEmit
npm run build
npm run build:release
npm run build:visual
git diff --check
```

For diagnostics only, `git ls-files tests | grep '\.test\.ts$' | tr '\n' '\0' |
xargs -0 npm test -- --maxWorkers=2` reproduces the 1,670-test local-index subset.
That narrower command is not a replacement for the full unit gate above.

Next: independent review and parent-owned final-head acceptance of P0a, then
P0b receipts if assigned. P1 schedule evidence and P3 versioned policy gates
still block live conditions. Publication/remote verification belongs to the
integrator; this worker made no direct push, merge, deployment or visibility
change. Later UI repairs carried from another branch require their own final
head checks and do not inherit these results automatically.

### P0b additive API contract (2026-11-08; approved for scoped implementation)

Inspection at `71c4906` confirms that all current phase changes originate in
`advancePhase`, while the shared view receives legacy `ActionResult` values or
`void`. Explicit End Turn, the last player action, committed support Back and
the empty AI-phase step therefore need a separate successful-completion return
path. Existing action reward facts remain action-local.

Integrator approved the following additive scope after compatibility review:

- Add a detached `PhaseReceiptV1` contract in `rules/phaseReceipt.ts`: exiting and
  entering phase/turn, phases actually skipped, RNG and objective before/after,
  changed-unit snapshots, ordered refresh/terrain-heal facts and appended log
  entries. Record operations where they already run, including zero-effective
  terrain healing, rather than infer effects from final HP deltas.
- Add `advancePhaseDetailed`; preserve `advancePhase` as the void compatibility
  wrapper. Both use one canonical draft and publish after the existing final
  progression validation. Keep the status rejection, refresh eligibility,
  insertion order, terrain formula, empty-phase policy and turn increment.
- Add return-only `ControllerCompletion<T> { result, phaseReceipts }` and
  `Detailed` variants for execute, combat/promotion/support confirmation, tile
  clicks, Back, explicit End Turn and AI steps. Existing public methods remain
  wrappers with their existing result shapes. Nested completion routes carry
  their receipt; preview-only promotion dry runs do not expose receipts.
- Store no receipt queue, subscriber, durable identity or new `GameState` field.
  Each successful detailed call owns its detached result once. Legacy callers
  discard that return data without accumulating pending effects. AI retains its
  current separate empty-phase completion step, not a new automatic transition.
- Core worker owns `phaseReceipt.ts`, `phases.ts`, the existing status-effect
  recording hook, `battleController.ts` and focused rules tests. Presentation
  ownership remains with the integrator: migrate dispatch calls to detailed
  returns, hand receipts through save-before-presentation metadata, and test
  refresh/logging once, restart/disposal and stale callbacks without reducer
  replay. No central production files changed for this proposal.

Planned checks: legacy/detailed state and return parity; detached mutation
isolation in both directions; actual phase/turn/skipping and refresh/heal order;
zero/clamped heals; unsupported-status/activation/terminal/progression failures
with no state or receipt publication; all player/AI/Back completion paths;
preview silence; unchanged action rewards/RNG/saves. Run focused then full unit
checks with at most two workers, TypeScript and guarded builds. Browser/emulator
execution remains prohibited; browser/package acceptance is parent-owned.

Restart: continue the approved additive controller handoff after the core receipt checkpoint below. Preserve
unrelated untracked artwork and canonical remote-only inputs. Commit scoped
checkpoints locally and report full SHAs; publication and remote verification
belong to the integrator. P1/P3 still block live conditions and save expansion.


### P0b core receipt checkpoint (2026-11-08)

- [x] Integrator approved return-only envelopes and preserved legacy wrappers.
  No pending receipt queue or persisted identity is introduced.
- [x] Added `PhaseReceiptV1`, `advancePhaseDetailed` and an optional existing-loop
  terrain fact recorder. The legacy phase wrapper still returns `undefined`.
  Refresh assignments precede terrain assignments; zero-effective healing is
  explicit. Changed-unit snapshots are separate from no-op operation facts.
- [x] Independent frozen pre-receipt algorithm tests cover every starting phase
  with NPC present/absent, byte equality, insertion order, eligibility, skipped
  factions, current uncapped turn increment, terminal results, mutation
  isolation and unsupported-status/activation/history failures.
- [x] Focused core checks: **29 tests / 3 files passed**, `maxWorkers=2`;
  `npx tsc --noEmit` and `git diff --check` pass. Before implementation, the
  controller/flow/result/status baseline passed **60 tests / 4 files**.
- [ ] Controller detailed handoff and focused completion tests are next.
- [ ] Presentation, full final-head checks and parent-owned browser/package
  acceptance remain pending. These core tests are not release acceptance.

The parent is integrating the separately reviewed PR5 touch repair in its
owned view/guard files. This worker did not edit those files. Publication and
remote verification remain parent-owned; no direct push occurred.


### P0b controller handoff checkpoint (2026-11-08)

- [x] Added return-only `ControllerCompletion<T>` and all eight planned detailed
  controller entry points. Legacy wrappers return their former values. Nested
  staff, support and committed Back preserve their completion receipt; existing
  action/progression/promotion results are unchanged. No controller queue exists.
- [x] Automatic completion captures phase facts on the action candidate before
  publishing state/selection. Promotion preview dry runs discard local receipts;
  explicit End Turn and the separate empty-AI step each return their own receipt.
- [x] New detailed-route matrix covers Wait, item, staff, selected/direct combat,
  counter-kill, Trade/Take/Give Back, foot Rescue/Drop and Canto Wait with automatic
  success, non-last success, unsupported-status failure and final-history failure.
  Separate tests cover promotion preview/confirmation, explicit/AI completion,
  terminal suppression, repeated intent, mutation isolation and restart.
- [x] The new core/controller suites pass **75 tests / 2 files**. Existing
  controller/result/flow/actual-view-host regressions pass **62 tests / 4 files**.
  TypeScript and whitespace checks pass. Full final-head checks remain next.
- [x] Receipt comments explicitly identify observed current prototype behavior.
  Existing entering-faction refresh is unchanged and is not claimed to match
  source-proven FE7 refresh timing. Source-schedule review remains separate.
- [ ] Integrator-owned presentation wiring and its once-only save/display,
  disposal/reload/stale-callback tests remain pending. Return-only receipts are
  not durable replay identities and do not change saved battle bytes.

Restart: use the additive `*Detailed` entry points in shared-view dispatch, pass
`phaseReceipts` alongside legacy action `result` values, and save committed state
before displaying receipt effects. Do not replay receipts into any reducer. The
core worker runs unit/type/build checks while the integrator coordinates view
ownership. Local browser/emulator restrictions and P1/P3 live-condition gates
remain unchanged.

### P0b core/controller validation at `1cf90c9` (2026-11-08)

The complete working-checkout suite at
`1cf90c9228ac4b16c4e45d0409dfcb6ba6fc0ee9` passes **1,763 tests / 110 files**
with `maxWorkers=2`. Tracked files were clean before and after the run. This
checkpoint includes the parent's carried PR5 touch repair and the 75 new
receipt tests, but not later presentation wiring. Canonical remote-only
`tests/got-secrets/tower.test.ts` was included and its Git blob reverified as
`5d9d9adad4614aa56d1f28125e9daf5a16230397`; it was not changed or staged.

`npx tsc --noEmit`, `npm run build`, `npm run build:release`,
`npm run build:visual` and `git diff --check` pass. The guarded release build
reports **142 production files** and verifies selected runtime art. Existing
npm environment and large-chunk warnings remain; no dependency changed.

Logs for this checkpoint:

- `/tmp/fe7-phase-1cf90c9-units.log`
- `/tmp/fe7-phase-1cf90c9-types.log`
- `/tmp/fe7-phase-1cf90c9-build.log`
- `/tmp/fe7-phase-1cf90c9-release.log`
- `/tmp/fe7-phase-1cf90c9-visual.log`

These are unit/type/build checks of core/controller infrastructure. They do not
claim new FE7 evidence, a fresh report-gate rerun, browser/layout/native-input
acceptance, packaged-release acceptance or completion of presentation wiring.
No browser/emulator was launched. The core worker changed no view, host,
protected guard, save schema, reward policy, runtime artwork or reference input,
and made no push, merge or deployment. The parent owns publication, independent
review, presentation integration and later exact-head acceptance.

### P0b presentation scope (2026-11-08; native acceptance pending)

The presentation worker owns the shared original view, additive command metadata,
a detached phase-message formatter, focused view/host tests and narrow native
acceptance definitions. Core/controller production ownership remains separate.
The carried promotion pointer guard and all legacy command return values stay
unchanged.

- [x] Consume all detailed completion envelopes, including nested support/Back,
  staff tile clicks, explicit End Turn and the existing empty AI completion step.
- [x] Call the host's existing synchronous save boundary before capturing or
  displaying action/phase facts. Keep phase receipt strings in a bounded,
  view-local Journal section and a compact status summary, never a reducer,
  saved receipt queue, durable identity or new modal.
- [x] Prove no phase capture/save on failed completion or previews; preserve
  successful save bytes and action receipts. Cover ordered healing/refresh facts,
  detached mutations, repeated rendering, stale callbacks, disposal and reload.
- [x] Define native source/package flows for later authorized acceptance; run
  only pure tests, types and builds here with at most two workers. Browser,
  emulator, physical device and packaged native-input acceptance remain pending.

The initial plan checkpoint was documentation only; implementation and actual
checks are recorded below. No live conditions, save changes, RNG/reward changes, inferred FE7 timing,
new art, reference inputs, pushes, merges or deployment are part of this worker.
Parent owns publication and remote verification for each scoped checkpoint.

### Independent presentation checkpoint verification

The immutable final presentation checkpoint
`610a6432d2fb312d3f16103b970b3f3ad5a574ce` was independently rerun in the isolated
verifier with the verified canonical runtime inputs. All **1,786 unit tests in
113 files**, **203 report/gate tests**, TypeScript and normal/release/visual
builds pass. The guarded release still contains 142 verified production files.
Separate clean logs are `/tmp/fe7-presentation-610a-{units,reports,main,release,visual}.log`.

Independent immutable source/log review found no must-fix presentation issue.
Save precedes detached receipt display; the existing action history, successful
save bytes and promotion pointer guard remain intact. Two native definitions
are selected by unchanged source/package commands, including the authentic
Garron Fort route, but discovery is not execution or viewport acceptance.

Later CI runs failed before executing steps, including PR6 browser run
42455606025 and reference run 42455606030 at `eb8ba518`. No code assertion or
exact service/account cause was available. No retry was requested for those
runs. See the [runner-allocation blocker](reference/pr5-browser-runner-blocker-2026-11-08.md)
for the separately verified PR5 attempts. Native/package and final-head
reference acceptance remain open; this record does not substitute local tests
for those gates or authorize settings changes, a merge or deployment.

### P0b presentation implementation checkpoint (2026-11-08)

- [x] Shared command metadata now offers `invokeDetailed()` beside its unchanged
  legacy `invoke()` result. The view consumes all detailed controller routes;
  no central reducer, command legality, RNG/reward policy or saved field changed.
- [x] The host snapshots and attempts its existing save before any receipt
  capture, action-record callback or combat playback. Successful save hashes
  remain pinned by the prior atomic-completion tests. Storage quota failures
  retain their existing session-only warning and do not rerun the phase.
- [x] The existing status header shows the latest committed phase summary after
  playback. The existing Journal has a separate recent-phase section with
  actual ordered refresh/healing facts, including clamped/full-HP Fort effects.
  No new modal is introduced. It retains only detached strings for 20 phases,
  at most 100 detail lines each, and clears them on disposal/reload. Original
  action-session history is separate; phase effects never enter saved logs or
  any reducer a second time. Plain-tile zero heals are omitted as display noise.
- [x] Added pure formatter and actual-view/host tests for End Turn/cancel,
  automatic Wait/combat/promotion, staff board/menu inputs, nested Trade/Take/Give
  Back, Canto movement/Back/Wait, separate empty-AI completion, explicit/AI/action
  failure/recovery, save-before-display/playback, detached metadata, quota,
  repeated rendering, duplicate/stale callbacks, disposal, reload and bounds.
  Existing promotion pointer handling is unchanged.
- [x] Focused checks pass: **53 tests / 7 files**, `maxWorkers=2`, TypeScript and
  whitespace checks. Log: `/tmp/fe7-phase-ui-focused.log`. New test fixture name
  assertions were corrected during development; the reported run is green.
- [x] Added two native source/package acceptance definitions. Their helper uses
  the unmodified first ten orders from the existing original release plan:
  ordinary attacks wound Garron on his authored Fort, and automatic advancement
  heals exactly **5 HP**. Two pure route/save tests pass; no gameplay state,
  balance, RNG or receipts are injected into the browser definitions.
- [x] Full presentation production checks pass at the checkpoint below.
- [x] Independent immutable presentation source review found no must-fix issue.
- [ ] Native acceptance remains pending.
  The new native definitions are typechecked/discovered only. They have not run on source,
  extracted package, browser, mobile, Safari or physical devices here. Local
  browser/emulator execution remains denied and was not attempted.

Separately, the parent reports independent checks on the immutable earlier core
checkpoint `1cf90c9228ac4b16c4e45d0409dfcb6ba6fc0ee9`: **1,763 tests / 110
files**, all **203 report/gate tests**, TypeScript and the guarded **142-file**
build passed; read-only core review found no blocker. Evidence is in
`/tmp/fe7-receipts-1cf-{units,reports,build}.log`. Those checks do **not** validate
this later presentation implementation or its native acceptance definitions.

Restart: review the scoped presentation changes, run full pure checks/types and
all guarded builds on its immutable commit, then assign native source/package
acceptance through the authorized separate route. Preserve the frozen earlier
PRs, prototype-only phase semantics, unsupported-condition guards and P1/P3
blocks. The worker commits locally; parent owns every push and remote check.


### P0b presentation validation and native selection (2026-11-08)

The production implementation at `3e5207b81cac13d4b6b3a659fa202723a5fecf58`
passes **1,786 tests / 113 files**, `maxWorkers=2`, TypeScript, normal/release/
visual builds and whitespace checks. The guarded release build still verifies
**142 production files** and selected runtime art. Existing npm environment and
large-chunk warnings remain. No dependency changed. Logs:

- `/tmp/fe7-phase-3e5207b-units.log`
- `/tmp/fe7-phase-3e5207b-types.log`
- `/tmp/fe7-phase-3e5207b-build.log`
- `/tmp/fe7-phase-3e5207b-release.log`
- `/tmp/fe7-phase-3e5207b-visual.log`

The working checkout included the unchanged canonical remote-only tower test,
as earlier checkpoints did. A concurrent evidence-owner documentation edit was
present by the end of verification; it changes no tested production/test file.
These are working-checkout checks of the stated implementation, not an isolated
fresh checkout or browser/package acceptance.

Native selection was checked with **list-only discovery**, never a browser
launch: the actual `tactics-browser` command from
`.github/workflows/integrated-game.yml` selects both new cases on Chromium desktop
and touch (**62 total cases / 11 files**). The unchanged
`packagedBrowserArgs('tactics')` command from `scripts/verify-got-package.mjs`,
with its package environment, also selects both (**60 cases / 10 files**).
Only the existing legacy-file exclusion differs. No workflow, runner, filter,
permission or security setting changed. Discovery logs are
`/tmp/fe7-phase-source-discovery.log` and
`/tmp/fe7-phase-package-discovery.log`.

After that full pass, the native definitions alone were refined to scroll the
actual Garron **Fort +5 HP** entry into the screenshot and attach observed saved
checkpoints before/after each normal input. TypeScript, both pure native-route
tests and whitespace checks passed again. There was no later production edit.
The screenshot/JSON are intended outputs of future acceptance, not artifacts
already captured here. All native browser/package and physical-device execution
remains pending; no browser or emulator was launched.

The scoped checkpoint is published and independently reviewed. Next: recover
the verified runner-allocation blocker before running the selected native
source/immutable-package cases through the authorized CI route. Preserve the unsupported
condition guards, FE7 evidence boundary, frozen earlier PRs and P1/P3 gates.
