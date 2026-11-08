# Shared mechanics implementation packages

## Current package status: November 8, 2026

The original GameState/BattleController remains authoritative. This inventory is
not a claim that unsupported features work. Every checkpoint is committed and
published in private draft PR4; no merge, hosting or cast assignment is implied.

- **Action economy:** Take and bounded Give are live. Exact e9db2545 normal-input
  source/package tactics pass48/48 and46/46, including all4 Give cases per job.
  Twenty-four Give PNGs and package bytes/routes were reviewed. Direct Trade,
  carried-terrain save and source-backed affordable-neighbor Canto repairs are
  included. Repeated Trade, fuller command history and carrier-death scope remain.
- **Committed progression:** original actions emit and persist once-only awards.
  Explicit neutral Company Trials v2 carries levels, EXP, ranks, stats, equipment,
  durability and RNG through all3maps. Eight actual-input progression cases pass
  per source/package job. Fixed-v1 and historical bytes remain separate.
- **Promotion:** pure eligibility/core helpers exist. All five observation-tooling
  review findings are fixed; reviewed ninth private CI job is published8add7c2b.
  The old eight-job baseline is invalidated. First actual sanitized promotion
  proof and live application/persistence remain pending. Synthetic tests alone
  do not close that gate.
- **Conditions/fog:** source-derived explicit condition steps, poison queue/HP,
  weather/grid and ordered fog flags are isolated helpers. Hidden-path resolution
  is being implemented without live callers. Scheduling, death, target/AI policy,
  reveal/collision timing and durable live integration remain guarded.
- **Campaign systems:** progression-v2 checkpoint/Continue/replay/recovery works
  for the declared trials. Broader event/recruitment and casualty policies, final
  cast/balance and expanded campaign content remain open. A Continue status-label
  correction is in progress; existing restored save values are valid.
- **Current slice acceptance:** repaired7148ad1 story flows pass28/28 in both
  variants and tower4/4 each. Latest source e9 story has a new failure under
  inspection. The Wolves ending-spacing repair and final current-head browser
  images remain pending. Final full acceptance requires all9actual observers,
  all source/package browser gates and inspected current artifacts.

See [active restart](got-integration.md), [validation](got-integration-validation.md)
and [completion inventory](shared-engine-completion.md) for current decisions and
working estimates. The sections below preserve the original November7 package
plan. Statements about then-missing fields/ownership are historical, not a newer
instruction to remove current implementations or recreate a second game engine.

## Foundation already in the integration branch

The canonical GoT entry now consumes the original `GameState`, `BattleController`,
actions, movement, combat and phase/AI modules. The first scenario is the exact
original playable company. Two more maps consume the same rules and equipment.
Forecasts call the original calculation without consuming RNG; animation receives
only already-resolved `ActionResult.rounds`. Three-trial controller plans, strict
save/rollback cases and cross-entry presentation tests exist. Private browser CI
and screenshot review are still required for the final integrated head.

This is the implemented baseline, not the complete shared product. Existing
unsupported guards remain truthful. In particular, neither the old GoT XP system
nor trial-wide roster restoration is automatically a shared campaign rule.

## Ownership and dependency boundaries

- **Support specification:** the original-rules worker is inspecting Take/Give,
  Trade chains, carrier outcomes and Canto evidence. This stage is read-only.
  A narrowly approved implementation package may subsequently own
  `src/rules/actions.ts`, `src/battleController.ts` and support fixtures.
- **Presentation/host:** the controller-view worker owns `originalControllerView`
  and its command view model. The host/forecast worker owns `originalHost`,
  `originalCombatPresentation`, forecast and main-shell routing. They consume
  shared APIs and do not add rules in DOM callbacks.
- **Shared type/action/event integration:** one designated worker must serialize
  edits to `src/rules/types.ts`, `actions.ts`, `phases.ts` and `battleController.ts`.
  Other packages can build independent pure modules and tests in parallel, but
  should not concurrently patch these central files.
- **Verification/publication:** the trial verifier owns legal player-input plans
  and full release flows. The integration coordinator owns final exact-head CI,
  screenshot review, asset boundary and private-branch publication.
- **Progression, conditions and campaign events:** implementation owners are not
  yet assigned. Agree their contracts and evidence first; do not silently reuse
  the former independent GoT reducers as authoritative mechanics.

## Package A: support and committed action economy

Read `src/content/evidenceLedger.ts`, the checked-in FE7 manifests and current
support/Canto tests together. `EXT-TAKE-01/02` positively establishes carrier
transfer, retained commands and the observed rider's Back-to-Canto sequence.
It does not establish every Take prerequisite, foot/exhausted movement variant,
Take-to-Drop chain or Give action. Repeated/multi-partner Trade, carrier death and
flier Canto mappings remain unobserved. The existing one-Trade cap is a documented
controller restriction, not a demonstrated FE7 limit.

First deliverable: a case-by-case evidence matrix and legal/illegal fixture plan.
Then implement only the verified Take slice through one action/controller path,
with exact ownership, reciprocal carry links, atomic rejection, action budget,
cancellation, persistence and two-scenario input acceptance. Broader transfers
need new observations rather than deleting the current safety guards.

Evidence constraint: this synthetic source snapshot contains observation JSON
and tests, but not `tools/reference`, the recorded narrative observation reports,
or a local reference runtime. Existing manifests are prior evidence, not a fresh
emulator replay. Recover the original authorized harness/evidence through a
supported source before claiming new reference observations.

## Package B: committed event contract

The original action result currently exposes combat rounds, objective completion
or `none`; its return path now reaches the GoT renderer unchanged. This is enough
for exact combat playback, but not an EXP/event system that needs precise staff,
item, support, recruitment and progression facts.

Add an additive, typed committed-event record in the shared layer, with stable
identity and explicit action/phase provenance. Emit once while the canonical
operation succeeds atomically. The renderer, XP and campaign subscribers consume
those facts; none may run the action again or infer RNG outcomes from a visual.
Keep existing `ActionResult.rounds` consumers compatible. Verify invalid actions
emit nothing, repeated presentation/loads do not duplicate events and phase-start
facts remain ordered around combat and objective evaluation.

This package is infrastructure, not permission to invent reward formulas or
status order. It can be built before those policy modules are selected.

## Package C: progression, equipment experience and promotion

Original `Unit`/`GameState` has no level, EXP, growth or promotion record. The
independent `gameplay-lab` uses provisional cumulative career XP, fixed or seeded
growth and level-five class paths; that is not verified FE7 progression.

Specify and evidence: combat/staff/kill/zero-damage EXP, weapon EXP, level caps,
growth timing and RNG consumption, stat caps, promotion eligibility/items/class
bonuses and any level-reset policy. Preserve the owner's fixed-class direction;
do not infer named-cast stats or turn the old prototype numbers into approval.
Implement one shared pure progression module consuming Package B facts, then
integrate its effects at the specified canonical action boundary.

Acceptance includes exact threshold crossings, caps, misses and zero damage,
kill/assist attribution, no repeated rewards, inventory/promotion atomicity,
forecast changes after real stat gains and save/reload across two distinct
scenario catalogs. The current trial save validator deliberately fixes roster
stats/classes, so progression requires a new content/schema contract rather than
loosening that validator without an explicit migration boundary.

## Package D: statuses, items, weather and fog

Separate four independent specifications rather than one large permissive mode:

1. Status damage/order/countdown/expiry, especially poison plus fort healing;
   sleep/silence/berserk control and targeting; cure/Restore effects. Current
   phase code rejects status timing. Partial sleep/silence eligibility checks
   are not complete effects.
2. Non-healing staff/items: exact effect, range/rank, durability and expiry.
   Existing type alternatives are not executable implementations.
3. Weather: verified per-terrain/per-movement-type tables and timing. The
   present lookup intentionally rejects absent tables; no generic multiplier.
4. Fog: visibility/reveal state, hidden collision commitment, remaining actions,
   target/AI visibility and persistence. The isolated path-stop helper does not
   authorize a playable fog action.

Each package needs shared reducer/unit cases and normal-input acceptance with
visibility and condition changes. Persist only canonical conditions, not visual
annotations. Two campaigns must use the same implemented policies. Keep missing
specifications visible rather than catching errors and pretending the action
succeeded.

## Package E: campaign persistence, events and recruitment

The current canonical three-trial wrapper deliberately creates the original
roster per stage and carries RNG. This verifies baseline reuse, not a persistent
campaign economy or casualty policy. The current strict validator is specific
to those three content fixtures.

Define a content-keyed shared campaign contract for persistent units, inventory,
progression, death/recovery, checkpoints, victory/defeat and objective transitions.
Add a deterministic, versioned event system with once-only processed IDs and
explicit trigger ordering. Story/UI receives presentation requests; it cannot
mutate battle state independently. Recruitment needs actual eligibility,
conversation/action-cost and faction-change rules or explicit scenario policy.
Do not infer a universal Talk/recruit rule from the existence of story dialogue.

Acceptance: two unrelated campaign fixtures reuse the same event and save
modules; interrupted/reloaded events do not double-recruit, replay rewards or
reapply stat changes; required-unit loss takes the specified precedence;
invalid content or edition is rejected without deleting raw saves. Continue the
existing source/art/ROM output boundary. The scripted prologue stays explicitly
authored staging until it consumes this canonical event contract.

## Package F: objective and AI fidelity boundaries

Defeat-boss, rout, exact-tile Seize and turn-count defense currently execute.
The optional defense tile has no loss implementation. Define or observe that
loss rule before exposing a location-defense scenario. Test simultaneous
required-unit loss and victory with explicit precedence.

Current stationary/attack-in-range/aggressive AI are named simple profiles.
Recovery is rejected, and exact FE7 per-chapter priorities/tie-breaks are not
validated. Implement recovery only from an evidenced or explicitly selected
profile. Do not label these policies exact FE7 AI without corresponding evidence.

The seeded generator and two-roll displayed-hit behavior support deterministic
save replay. Exact ROM RNG stream/consumption is an explicitly unresolved fidelity
boundary, not a reason to replace the current generator silently. Keep that claim
separate from whether the game has functioning combat RNG.

## Ordered completion gates

1. Finish the current canonical entry's exact-artifact desktop/touch flows,
   visual review, cancellation/interruption, support and save compatibility.
2. Close Package A evidence and approve its narrow implementation ownership;
   prepare Package B's additive contract in parallel.
3. Assign independent progression, condition and campaign-event workers only
   after policy inputs and central integration ownership are clear.
4. Re-run the complete suite, two-campaign parity, malformed-save tests and
   actual-input artifact checks after each integrated package. Earlier passing
   tests do not accept a later head.
5. Only call the reusable layer complete once all intended features are either
   implemented and accepted or explicitly resolved out of the intended contract.
   Unknown reference behavior is an open dependency, not a completed feature.

The earlier 3–7-day shared-layer estimate remains low-confidence until these
specification/evidence gates close. The longest unknown is reference acquisition
and verification, not drawing another forecast panel. No replacement deadline or
promise of unattended execution is introduced by this plan.

## Canonical tutorial migration package

The latest direction also moves interactive tutorial movement and combat onto
this shared engine. The current `got-prologue/tutorial.ts` milestone reducer is
not sufficient: fixed pixel routes and authored parry/death must not masquerade
as ordinary movement, HIT or combat resolution.

A dedicated tutorial worker can own new tutorial scenario/runtime/save files and
the `src/got-prologue` integration after the Take core interface stabilizes. It
must consume the same controller, reach queries, action legality, paired forecast
and committed events. The shared-core owner reviews any missing API; the tutorial
must not add an alternative reducer. Scenario values and named-cast bindings must
be labeled provisional, never represented as approved character classes.

A story decision is still required. Either provide a clearly identified canonical
training encounter alongside noncombat narrative staging, or allow the actual
Waymar/Other fight to have engine-determined branches, defeat/retry or other
explicitly specified outcomes. Do not force RNG, hit or death flags to preserve
a fixed scene and then call it normal combat. Story gating can pause for narration
but cannot rewrite the committed battle result.

Use a separate versioned canonical tutorial save. Preserve old cinematic/milestone
bytes and offer an explicit legacy-story continuation or new canonical tutorial.
An old completed lesson is not proof that a canonical action was performed. New
acceptance covers normal movement/cancel/action/forecast/phase mechanics,
checkpoint reload during each lesson, interrupted narration or animation,
unchanged RNG while previewing, and two campaign skins using the same lesson
runtime. The original prologue's approved artwork remains presentation data.

### Take presentation checkpoint

The shared GoT view model and original grid entry now expose the same controller
Take query, donor selection, explicit confirmation and layered Back behavior.
Neither UI performs a transfer itself. Target highlights use canonical eligibility;
committed support copy no longer incorrectly calls every commitment a Trade.
The focused view-model/Take/persistence group passes 20 tests and TypeScript passes.
The positive core observation package is being finalized separately; foot/exhausted
continuation, Drop chaining and the inherited Trade guard remain explicit contract
limits, not newly claimed reference observations. Browser checks remain pending CI.

### Registered-scene snapshot foundation

`src/rules/battleSnapshot.ts` now owns the existing strict canonical battle
validator and committed-movement normalizer. `src/battleSnapshotController.ts`
restores an original controller's command/Canto selection from that validated
snapshot. A scene must supply its own trusted authored factory and versioned
outer save/content ID; the template must never come from saved JSON. Tower and
later tutorial scenes can reuse these helpers without a second battle reducer.

The current profile is deliberately fixed-content: roster identity, base stats,
classes, map, items, AI and objectives stay authored; HP, item uses/ownership,
carrying, action state, RNG and history may change. Existing trial v1 checks
are preserved. New registered Seize scenes can persist the original exact-tile
completed Seize action. Dynamic progression, recruitment, status effects,
hidden units and cross-faction rescue persistence remain outside this profile
and require explicit versioned extensions, not relaxed catch-all validation.

Validation: 51 snapshot/campaign/three-trial tests pass, including 18 new generic
snapshot cases and full trial input-plan replay. TypeScript passes. No browser
run or new campaign acceptance is implied by this utility checkpoint.

### Take browser acceptance preparation

`tests/e2e/release-take.spec.ts` starts the ordinary authored trial and uses
actual unit/menu/tile inputs for Rescue → Take, layered Cancel/Escape,
confirmation, reload, Canto preview rollback, and Wait. Expected full state is
computed through an independent original controller, never injected into browser
storage. It also records the currently guarded Trade-after-Take limitation.
The same legal sequence has passed the canonical persistence unit fixtures.
TypeScript passes and five configured desktop/touch browser cases are discovered;
execution/screenshots remain pending private CI. Local Chromium was not retried.

### Cross-entry command parity gate

`tests/got-pov/original-entry-parity.test.ts` drives the actual GoT command-binding
module beside an independent original `BattleController` across all three legal
trial plans. It compares full state, mode, targeting, movement costs/reachable
squares, staff/combat return values, precombat values and every AI step, including
RNG continuity across scenes. More than 150 input checkpoints separately compare
saved preview normalization against the original Cancel action, not the helper
under test. UI inspection is repeatedly checked for state/RNG mutation.

The parity gate passes. Fresh working-tree aggregate validation passes 672 tests
across 61 files and TypeScript; concurrent authored scene work may add further
checks. This verifies controller bindings, not browser rendering or ROM execution.
Actual-input source/package CI and the unfinished shared-engine inventory remain
separate gates. The progression writer is preparing the evidence/profile/event
contract next; no legacy level-five or career-XP rules have been adopted.

### Explicit tower edition routing

The integrated shell forwards `?tower=legacy` only to Secrets and exposes a
separate “Winterfell Secrets · legacy climb” menu choice. Its frame and caption
label the preserved physics prototype and separate saves. The ordinary Secrets
route remains the canonical tower integration target. This is a routing seam,
not completed tower acceptance. TypeScript and diff checks pass; tower runtime
and actual-input coverage are owned by the separate scene integration package.

### Unavailable-save write protection

The canonical host previously blocked invalid-save overwrites but not initial
storage read failures. A backend that rejected reads while accepting writes
could therefore overwrite unreadable prior progress. The host now enters the
same protected recovery state for invalid and unavailable loads. Autosave remains
blocked until a valid reload or explicit new/replace action; existing in-memory
combat results remain untouched. Recovery copy distinguishes failed reads from
invalid content without claiming the original bytes were inspected.

Six new host lifecycle tests pass for unavailable reads with working writes,
later read failure, failed/recovered writes, forecast Home rollback, repeated
post-combat resume without RNG/use duplication, and explicit replacement while
legacy bytes remain unchanged. TypeScript passes. Browser storage-failure
acceptance still requires private CI; no local browser was started.

The companion `release-save-protection.spec.ts` now exercises that recovery
through normal trial/menu inputs while only faulting the isolated browser's
storage read API. It checks write protection, continued session play, successful
reload and unchanged prior bytes. TypeScript passes; five browser configurations
discover the case. Execution remains pending CI, distinct from the six passing
host lifecycle unit tests.

### Exact action facts: independent cross-entry gate

The additive detailed transaction API has a separate integration gate in
`original-action-facts-parity.test.ts`. Across all three authored trials it
compares 95 player/enemy transactions against the unchanged public reducer and
actual GoT controller commands. Full result/state/save JSON, RNG, participant
snapshots, strike weapon identity, useful HP loss and final outcomes agree.
Mutating returned observations leaves committed state and results intact.
The gate and TypeScript pass. No action facts, progression metadata, counters or
new RNG policies are added to existing canonical saves. The shared fact package
is infrastructure for future validated policies, not awarded EXP/WEXP itself.
