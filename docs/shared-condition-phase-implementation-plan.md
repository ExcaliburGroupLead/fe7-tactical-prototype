# Integrate shared conditions without guessing phase order

## Decision and current boundary

**Next safe implementation: make controller action plus automatic phase
completion atomic for every supported action.** This is a prerequisite repair,
not permission to enable poison. Then add detached phase receipts while retaining
the current phase rules. Live conditions remain blocked on the evidence and
versioned-state gates below.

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

## What the actual code does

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
- [ ] P0 implementation and failing-first permanent regressions.
- [ ] Full final-head unit/type/guarded-build, normal-input source/package browser,
  inspected images and all-nine private-reference acceptance for any runtime
  implementation. No such new acceptance is claimed by this documentation pass.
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
PR5 base, inspect branch/status, retain unrelated untracked artwork, and implement
P0a first. Do not move frozen PR5 for this next package. Assign a separate reference-evidence
owner for P1 rather than blocking the atomicity repair. Every code, plan and
validation update must be committed and pushed to the active private feature
branch, with remote SHA verified by the integrator. No merge, deployment,
visibility change, credential creation or new reference input is authorized.

### P0a implementation checkpoint (2026-11-08)

- Active isolated branch: `codex/phase-transaction-continuation`, based on frozen
  PR5 `c8f544b`; neither frozen checkpoint is being edited. Untracked artwork and
  unrelated files are excluded from staging.
- In progress: add failing-first controller regressions, then stage supported
  actions, selected combat equipment and automatic phase completion together.
  Preserve the existing root-state reference contract: ordinary `execute`
  mutates the existing state root; confirmed combat and promotion replace it.
  Nested action state was already replaced by the canonical action service.
- Committed support Back uses `execute(finish-command)` and must retain its
  pending intent on failure. Promotion previews remain detached. No phase,
  condition, progression, save, RNG or command rules are being changed.
- Pending checks: unsupported-phase and valid-history overflow regressions;
  full selection/state equality and same-intent recovery; representative action,
  support/Canto, promotion, objective and reference-identity coverage; view/host
  failure/save/receipt route; existing unit suites, TypeScript and builds.
- Local browser/emulator execution remains denied and is not attempted. The
  linked browser-harness skill remains absent. Browser/reference acceptance
  stays a separate parent-owned gate, not implied by in-process unit checks.

P0a failing-first checkpoint: the new 42-case controller suite has **26 expected
failures and 16 passes** against the unchanged controller. Failures reproduce
unsupported entering-phase status and valid history-cap overflow for Wait,
item, staff, selected-weapon combat, counter-kill, direct combat, committed
Trade/Take/Give Back, foot Rescue/Drop and Canto Wait. Full own controller fields
and battle bytes expose the premature commit; unrelated positive behavior,
promotion and explicit phase paths pass. `npx tsc --noEmit` passes. The actual
view/host dispatch suite additionally has three expected failures and three
passes, with pre-repair successful save-byte hashes retained. These deliberately
red regression checkpoints precede the fix, not a claimed acceptance pass.

P0a repair checkpoint: `BattleController` now stages ordinary `execute` and
confirmed combat with automatic advancement before publishing state/selection.
The existing promotion path is retained. Ordinary execution still preserves the
state root; combat/promotion still replace it. All **42 controller regressions
pass**, including the 26 failures above, same-intent recovery, exactly-once
progression/RNG and reference contracts. TypeScript and whitespace checks pass.
The combined view/host run is **5/6 passing**: its remaining failure is a new
assertion expecting Wait to leave progression sequence at zero; the unchanged
canonical Wait service increments it once. That test expectation is being
corrected, not the production progression behavior. Full suites/builds remain
pending. No browser or emulator has run.
