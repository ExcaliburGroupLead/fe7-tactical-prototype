# Integrated crossover build

## Active goal
Combine PR #2 tactical gameplay, PR #1 visual overhaul and PR #3 authored story/cast sprites in one browser app. Primary entry: `got-game.html`. Optional local packaging is a reproducibility fallback, not the intended browser-access handoff. No merge/deployment is authorized by this branch.

**Current work: November 8 shared-engine completion and exact-artifact acceptance.**
The viewport grid, direct movement, paired forecast, turns, on-screen dialogue,
portraits, distinct narration and Journal are implemented. Accepted heads and
remaining gates are separated below; no older test pass accepts later code.

### Current cross-machine handoff

This section supersedes the historical checkpoint and estimate text below.
Work now continues in stacked draft [PR #7](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/pull/7)
on `codex/condition-evidence-continuation`; PRs #4–#6 remain frozen.

- **PR #4, playable slice:** frozen `28af47530bc3b921ba22fe38a77e4953808d0eec`
  passed all 158 actual source/package browser cases and all nine reference
  observers. Its exact artifact and native-input evidence is retained in the
  [tactical](reference/pr4-tactical-acceptance-28af475-2026-11-08.md),
  [story/tower](reference/pr4-story-tower-acceptance-28af475-2026-11-08.md) and
  [reference](reference/fe7-final-slice-reference-2026-11-08.md) records.
- **PR #5, promotion:** repaired frozen `7e1d5a6d32de57e6b4ca1dfed048d557e408b880`
  passed 1,640 isolated units, 203 report/gate tests, types/build and all nine
  exact-head reference observers. Its browser attempts failed before runner
  allocation; repaired-head native acceptance is still unexecuted.
- **PR #6, phase completion:** frozen `2527b51a36c4952582b6537a34a16f7a81a0792f`
  (local `3185f9f`) passes 1,786 isolated units / 113 files, 340 Node gates,
  TypeScript and normal/release/visual builds, with a guarded 142-file release.
  Atomic completion, detached save-first phase receipts and the bounded Journal
  are implemented. Both synthetic model corrections and bounded source reports
  are independently reviewed. Synthetic checks do not prove a real reader or
  observed FE7 schedule; pool/trampoline bindings remain unresolved.
  Frozen-head reference run `42463787146` and browser run `42463787164`
  failed before allocation, with zero steps; final native/package/reference
  acceptance remains open. No account/service cause is verified.
- **PR #7, independent correctness work:** reviewed implementation
  `5edbf31775b5a3fee4fdbc1ea60e8be4689340af` fixes fixed-v1/tower precommit
  validation and misleading completion copy after failed/protected saving.
  The constructor compatibility regression found during review is corrected
  without changing the existing fixture or validator. Independent review passes
  499 focused guard/compatibility tests and 25 isolated completion-copy cases.
  Complete isolated checks at `c5728517` pass 1,829 units, 340 Node gates,
  TypeScript, all three builds and portrait checks. Actual CI/browser/reference
  acceptance remains blocked. No alternative permitted browser route has been
  established.

Use [the continuation record](CONDITION-EVIDENCE-CONTINUATION.md) for current
scope, blockers and restart steps. Full exact-head source/package native-input,
PNG/hash/security and all-nine reference acceptance remain mandatory. No blind
retry, account/settings change, new observer or broader reference acquisition
is authorized. The playable slice is an automated checkpoint, not full engine
or campaign completion. Tutorial treatment, private hosting, rights/access and
physical Mac/Safari/mobile checks remain separate gates. No reliable completion
estimate is available until the execution blocker is understood.

## Frozen playable-slice candidate

After Take eligibility correction758e8e3, freeze this PR4 candidate for full
exact-head browser and nine-observer acceptance. The verified candidate SHA and
run links live in PR4 metadata. Only a proven acceptance failure should change
this branch now; each such repair requires another exact-head gate.

The narrow Take correction enforces donor exact-faction and explicit unit/class
Supply exclusions across direct actions and controller targets. Thirty new
regressions reproduce fourteen earlier failures. The author's full1304-unit run,
types and guarded142-file build pass. Final isolated candidate checks and actual
CI remain required. Rescue alliance, provisional passengers and old saves/history
remain unchanged.

Independent shared-engine implementation continues in a separate feature branch
and draft PR, based on this candidate. Live promotion design is committed in
[the implementation plan](shared-promotion-implementation-plan.md); Company Trials
v2 stays frozen. Confirmed Trade faction/Supply/Berserk gaps, wider command history,
condition/fog/death and campaign systems remain explicit continuation work. This
bounded slice is not complete shared-engine or full-campaign acceptance.

Wolves ending spacing is now accepted atbf25acdc: source/package story28/28 and
canonical4/4 each, actual fresh desktop/touch endings and >=8px banner gap reviewed.
The later desktop-observation and Continue-status fixes require current-head
acceptance. See [candidate handoff](release/PLAYABLE-SLICE-CANDIDATE.md).

## Latest checkpoint

Current published implementation checkpoint **bb2dc573** (local **9070a0d**) includes the separate **Company Trials: Progression** edition and
bounded shared Give. Original GameState/BattleController owns all tactical rules.
Explicit authored neutral balance supplies levels, growth, EXP and numeric ranks.
All three existing maps carry progression, equipment/durability and RNG while
retaining the explicit training regroup. Protected v2 current/checkpoint saves
are isolated from fixed-v1 and all historical bytes. No named-cast assignment,
silent migration or ROM-identical prototype RNG claim is implied.

### Verified checks

- Isolated `9070a0d`: **1,274 unit tests across 95 files**, **203 report/gate
  tests**, TypeScript and guarded **142-file build** pass.
- Actual e9db2545 tactical run42447602979 passes **48/48 source** and **46/46
  package**, including all four repaired Give and eight progression cases per
  job. All24 Give PNGs,2 changed progression images and18 matching prior images
  reviewed;146 package served hashes and6 protected403s verified.
- At7148ad1, source and packaged story each pass **28/28**, with canonical tower
  **4/4 +4/4**. Persisted ending/menu/tower images were inspected. A separate
  mobile Wolves ending heading overlap was found; fix60c73d7 and its layout
  assertion are now published, awaiting fresh actual screenshot acceptance.
- Exact `9135f61`, browser run 42443683451: **44/44 source tactical** and
  **42/42 immutable-package tactical** cases pass, including eight new actual-input
  progression cases. All 3 maps reach victory, carried level/EXP/WEXP and receipts
  are readable, and reload/retry/recovery/edition switching preserve saves.
  Ten source PNGs and the two differing package receipts were inspected; the
  other eight package PNGs are byte-identical. No progression defect found.
- Same head: canonical tower source/package each pass **4/4**. Actual
  desktop/touch grid, movement, commands, portraits, Journal/pause, protected-save
  recovery/menu and endings were inspected without a new defect.
- Immutable package:142 production/146 served files;152 HTTP checks
  (146×200 and6 private403), browserExit0; ZIP SHA256
  `d63d03a42a55f6957b89552859801aa16fc2c2988fe65eb75490b92d2d9b1e17`.
- Same head, mechanics run 42443683448: gate + **all eight actual observers**
  pass with no skips; compact reports independently validate complete. Executed
  merge/base/head are verified. See [reference acceptance](reference/fe7-reference-acceptance-2026-11-08.md).
- At9135f61, source story passes **28/28** and package story **27/28**.
  The remaining packaged touch trace proves Right stayed held during target
  preparation, walking off the platform before Jump. Repairb3d2db1 measures
  targets before movement and switches native chords immediately. Twenty
  rate/delay/lift simulations pass without falls; actual7148ad1 source/package story acceptance and persisted ending screenshots
  now pass. A later Wolves heading-spacing correction needs a fresh run.
- Newer Give cases and their PNGs pass at e9db2545. Its source story has a
  separate27/28 desktop grip2 observation-delay failure; package story28/28 and
  tower4/4 each pass. Repaire010826 arms read-only observation before native
  movement without physics/timeout/completion changes; actual new-head CI pending.
- New nine-observer run42449482362 at8add7c2 passes all10 jobs/125steps. All9
  compact reports and36bounded cases independently validate complete, with exact
  artifact byte boundaries, Git blob identities and merge parents verified.

### Current shared rules and limits

- Bounded Give uses exact-faction/capacity/Supply eligibility, reciprocal
  transfer and retained command before existing finish/Canto. Explicit new
  transfer history is separate from first-Trade allowance; old bytes are not
  inferred or migrated. Move/Equip can precede transfer. Committed Trade and
  ambiguous legacy committed states conservatively block Give/Take; source-legal
  Trade→transfer is withheld pending fuller command history. No post-Give Trade
  entitlement is invented. Progression Give awards no EXP/WEXP or RNG draw.
- First Trade after own-phase Take remains source/runtime-backed, with cancel
  purity, confirmed saved consumption and existing Back/Canto/end behavior.
  Repeated/multi-partner Trade remains guarded.
- Pure poison queue and HP/death-required policies do not schedule live phases,
  advance RNG or execute death. Recorded HP1 poison reaches HP0+DEAD, not a
  general Game Over/SRAM proof. Fog/weather and promotion core remain bounded.
- Canto's source affordable-step predicate and derived orthogonal geometry are
  now verified. Schema2 Give job128621742391/run42444888545 reports the bounded
  geometry boolean true with four complete exact-replay cases. The narrow live
  correction is implemented in135cd39: all six noncombat finish paths require
  an affordable orthogonal non-red neighbor. Traversable player/NPC occupancy
  qualifies without changing canStop. Old enclosed Canto saves stay loadable.
  Twenty-one source/integration tests pass; later-head browser and controlled
  enclosed-terrain reference input remain separate checks.
- Promotion eligibility/core remain isolated from live game actions. First actual
  wounded/full normal-input observations at8add7c2 prove class/stat/rank/item
  changes, level1/EXP0, unchanged current HP and ordinary ended state with exact
  replay/cancellation. Stale battle copies retain the spent item and must not
  overwrite real inventory. [Bounded evidence](reference/fe7-promotion-runtime-observations-2026-11-08.md)
  does not settle all items/classes/terrain/carry/partial-action exceptions.
- Ordered fog unit-flag refresh is an isolated source-backed helper in the
  [fog policy](reference/fe7-fog-weather-policy.md): exact phase branches,
  unsigned flags and mid-loop seal ordering have 34 new synthetic cases;
  all 114 focused fog/weather cases pass. No live fog guard, occupancy, AI,
  save or target policy changes; FE7 runtime comparison remains pending.
- Isolated hidden-path resolver42a2fcf adds99 synthetic tests and an independent
  260,096-case source-order comparison. No live importer or fog guard removal.
- Reference CI baseline is null after ninth-job wiring. Bookkeeping edits,
  gameplay differences and final acceptance force full observers. Only proved
  documentation-only changes can skip; skips never establish new acceptance.

### Remaining work and restart

Give fixture correctionaf0377f and PNG captures execute successfully at e9db2545.
The old7247f5c failures remain recorded, not erased. Current-head Wolves ending
layout and final all-suite acceptance remain pending.

The reviewed ninth observer has actual complete bounded evidence and42 report
regressions. Plan live promotion as one canonical atomic intent with explicit
trusted class/item/caps/reward metadata and end-turn behavior. Existing v2
Company Trials has no promotion paths and remains unchanged; any neutral
promotion edition needs its own catalog/save identity. No named cast is inferred.

Continue status correction1ced9c1 caches each selected edition's status/error
without save rereads/writes or replay. Thirteen fixed/progression tests pass;
new native status assertions and unobscured command images await CI.

Ordered pure fog flag refresh is implemented without live callers. The
[fog action contract](reference/fe7-fog-action-contract.md) distinguishes hidden
movement collision, irreversible bump/end, failed Drop and targeting/AI paths.
Settled process timing and normalized live integration remain open.

Independent Give review defects are repaired in90d5764. Direct Trade now honors
the explicit post-Give scope while preserving first post-Take Trade. Carried
passengers retain strict living reciprocal/bounded state without incorrectly
requiring independent carrier-terrain passability. Twenty safety cases include
fixed/progression reload, unchanged rewards/RNG and strict negative checks.
Actual e9db2545 Give cases pass; its confirmation, restored-command and donor-Canto
PNGs are reviewed. Latest-head browser acceptance is still required. Earlier
9135f61 acceptance is distinct; superseded failures remain documented.

Finish the repaired story/PNG and latest-head Give/tactics/story/tower
acceptance. Fix failures and push every update. Resolve Canto geometry, promotion
application, condition/death scheduling, visibility/weather, recruitment/campaign
persistence and AI fidelity without bypassing unsupported guards.

Tutorial story choice, private hosting/access authorization and physical
Mac/Safari/mobile checks remain separate gates. No merge/deployment, credentials,
new ROM or raw reference upload is authorized. See [progression UI](company-trials-progression-ui.md),
[Give contract](reference/fe7-give-contract.md) and [validation](got-integration-validation.md).

Working estimates: expanded playable slice 1–2 focused hours including remaining
CI/fix cycles, low-to-medium confidence; complete reusable engine 3–7 focused days,
low confidence. These are estimates, not deadlines. Earlier chronological results
below are historical, not acceptance for later code.

## Sources and integration choices
- Visual/release baseline: `8ec0674e364794ac78a356e208b103043f18a627`; source release head `c0550f89ab1fe9cfd419ab5d96484e376c1719e6`.
- Imported two later chapter sources, their tests, 53 selected runtime PNGs and source/adaptation metadata from story head `61166d2e9770228273de8074fe75c28184eb17e0`. The newer interactive prologue/tutorial/save contracts are retained, not replaced by the divergent story copy.
- Existing records do not approve named-character tactical stats/classes. Authored story cast and fixed outcomes stay separate from neutral Company Trials squads. Missing combat poses remain explicit fallbacks; no new art generation is inferred.
- User screenshots are visual references only. Their Fire Emblem pixels are not copied into runtime assets.

## Combat forecast restoration (November 7)

The owner requests the original Fire Emblem-style precombat preview. The original
`src/main.ts` paired HP/DMG/HIT/CRIT panel consumes `src/rules/combat.ts`, whose
FE7 rules include probabilistic hit/crit, weapon weight, triangle/terrain and
durability. The separate GoT release instead uses deterministic
`src/got-pov/battle.ts` exchanges; its reduced prose preview omitted numeric HIT
and paired unit/weapon stats. These are different engines, not a missing CSS skin.

The restoration now includes the original engine, not only its presentation.
New games will use the existing FE7 combat functions through a documented neutral
GoT adapter: 2RN hit, criticals, weight/constitution AS, terrain, weapon triangle,
range counters, follow-ups and durability. Existing neutral growth/equipment
mappings and explicit provisional defaults fill the data missing from the GoT
model; these are not named-cast assignments or final balance approval. Preserve
both the original FE7 baseline and old raw GoT saves. Old deterministic saves
continue only under an explicit legacy label; no silent rules migration.

The paired in-viewport preview will show actual engine-calculated HP/DMG/HIT/CRIT,
weapons/stats and counter/follow-up eligibility with explicit Confirm/Cancel.
Random forecasts are probabilities, not promised final HP; preview must not roll
or consume RNG. Parity covers shared calculations and controlled resolution.
Engine/save/event migration, preview UI and regression tests are in progress.
Local Chromium is blocked before launch by executor socket restrictions and will
not be retried. Private CI must supply browser acceptance. All three trials need
new-rules actual-input verification; previous deterministic acceptance is not a
pass for restored mechanics.

## Current status
- [x] Inspect source PRs and publish dedicated draft integration branch, preserving all three source PRs.
- [x] Import applicable story source and art without raw packs/masters in game output.
- [x] Connect chapter navigation, independent strict story checkpoints and shared main menu.
- [x] Extend allowlisted production build to five entry pages and verify 108 exact art/notice inputs.
- [x] Baseline unit/type/build/package validation and initial Chromium desktop/touch release acceptance.
- [x] Remove the mandatory tutorial Back gate. Canonical tutorial story treatment remains a separate owner decision.
- [x] Implement viewport tactical/story overlays; final chapter and device acceptance remains pending.
- [x] Implement forward-only dialogue, Journal and mapped faces/narration distinction; final chapter acceptance remains pending.
- [ ] Verify final revised code through actual-input desktop/touch browser cases, screenshot review and interruption/reload cases.
- [ ] Obtain destination/access approval and deliver a verified browser URL. No site has been deployed by this integration task.

## Verification and blockers
Baseline: 467 unit tests passed, 1 pre-existing FE7 TODO; TypeScript and 26 packaging/launcher cases passed. The full real-art build has 133 files. The seven large backgrounds were recovered from the exact private CI checkout and all hashes matched, with no placeholders. CI run [42420544028](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42420544028) at `4cf9539` passed 6 workshop and 9 release browser cases. Later chapter-specific tests are still running. None of this validates the new UX revision.

Local Chromium cannot start because the executor rejects socket creation; the managed browser cannot reach shell loopback. Private repository CI provides real browser acceptance and screenshots. Physical Mac/Safari and physical mobile remain unverified. Current results and precise pending checks are in [integration verification](got-integration-validation.md).

## Next steps and restart
Continue `codex/got-integrated-build`, draft [PR #4](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/pull/4). Read `AGENTS.md`, `MEMORY.md` and this record. Finish the three coordinated UX areas, preserve exact sheet provenance for face crops, run units/types/build and revised private CI, then inspect runtime-only output. Hosting requires concrete destination/access authorization; never deploy the checkout, sheets/masters or ROM/raw reference assets. Every code/plan/status/validation update must be committed, pushed and remotely verified; keep the draft PR current and pending/failed checks truthful.

### Restored three-trial acceptance

New-rules plan verification and actual-input release regressions are tracked in
[restored combat trial verification](got-fe7-trial-verification.md). Prior fixed
exchange plans do not establish restored-engine acceptance. Local browser startup
will not be retried; private CI supplies the remaining browser gate.

### Precombat checkpoint and canonical follow-up

The paired viewport overlay now restores HP/DMG/HIT/CRIT, equipped weapon,
attack speed/range/uses, optional full stats/terrain/triangle details and attack
order with fixed visible Cancel/Confirm controls. The display reads the original
combat forecast, does not consume RNG and does not promise final HP for random
combat. Six focused comparison/parity/purity tests and TypeScript pass. Ten
browser cases are discoverable across configured projects but have not run here.
The separate legacy save remains labeled guaranteed-hit; new mechanics save
writes do not touch those raw bytes.

This is an intermediate combat-only checkpoint. The owner's broader correction
requires the original `GameState` and `BattleController` for all implemented base
mechanics. A new canonical state/save adapter, full controller-driven viewport
and host integration are now in progress. The neutral GoT campaign's independent
movement/care/XP logic is not claimed to have original-mechanics parity.

## Complete shared engine, quality over deadline

The owner clarified that reusable mechanics must be finished now, not deferred
until another campaign, and withdrew the end-of-day deadline. Follow
[shared engine completion](shared-engine-completion.md) for the expanded inventory,
quality gates, dependencies and provisional estimates. The canonical controller
work is a foundation checkpoint; copying its TODOs is not full shared completion.

### Canonical original-controller checkpoint

The release's new-game path now uses the actual original `GameState` and
`BattleController`, not the neutral GoT reducer. GoT's host owns navigation,
viewport presentation and storage routing only. The canonical view delegates
movement, equipment, staff/items, Trade, Rescue/Drop, Canto, phases, AI and
objectives to that controller. Separate explicit menu choices retain both older
GoT editions and never migrate their raw saves. New canonical saves use
`got-original:save:v1`; uncommitted moves normalize to the original rollback
anchor while committed inventory/support/Canto and RNG survive reload.

The forecast takes `controller.previewState()` and the same original
`forecastCombat` output. Actual animation consumes the original resolver's
returned rounds once; misses, criticals, sequential HP, counters and follow-ups
remain facts from the committed action. Skip, reduced motion, Home and reload
must not re-resolve combat. The original company and all three trial plans are
covered by deterministic input-plan replay; the GoT XP/promotion experiment is
explicitly separate, not silently used as original progression.

Current local integrated checks: **578 unit tests passed, 1 existing TODO**,
TypeScript passed, guarded release build passed with **139 runtime files**,
and diff checks passed. The new actual-input forecast, cancellation, save,
interruption and landscape/touch cases are authored and discoverable. Browser
execution and screenshot review remain pending private CI because local
Chromium cannot create sockets. This checkpoint restores implemented baseline
mechanics; the broader unfinished shared-mechanics inventory and quality gates
remain open in [shared engine completion](shared-engine-completion.md).

The canonical help copy now describes original class-specific movement,
finite staff/items, inventory/support/Canto, defeat-boss/protect objectives and
rollback boundaries. Removed obsolete care-charge/beacon/XP instructions from
new-game help; those experiments remain confined to labeled legacy editions.
TypeScript and diff checks passed after this copy correction.

Secrets full-climb failure diagnosis and repair evidence is tracked in
[Secrets climb verification](got-secrets-climb-verification.md). The first
viewport CI failure remains open pending a legitimate-input repair and rerun.


### Bounded shared Take checkpoint

The original shared action/controller now supports Take, and both renderers use
that command. Existing EXT-TAKE-01/02 records are compared directly for transfer,
retained commands and rider Back-to-Canto. Rescue-based eligibility, unchanged
participant data, foot/exhausted completion and Take-to-Drop are an explicitly
approved inherited/provisional contract, not newly observed FE7 behavior.
No save fields changed; two-trial tests retain reciprocal links and committed
movement anchors through reload. Trade after Take remains a named UI/reducer
gap, while Give, repeated Trade, carrier death and additional Canto class mapping
remain unfinished. See [the support contract and evidence](shared-support-mechanics-plan.md).

Fresh local checks for this checkpoint: **664 unit tests passed**, TypeScript
passed, guarded release build passed with **139 runtime files**, and diff checks
passed. The previous Take TODO is now an exact recorded-outcome comparison, not
proof that all shared support mechanics are complete. No fresh ROM or browser
check was run; browser acceptance remains private CI work.


### Current shared-mechanics and acceptance work

The canonical trial/controller foundation is implemented. It is not completion
of the full shared engine. The first actual canonical browser run passed23/28;
forecast/Wait clipping repairs await an exact-head rerun. Chapter acceptance
also required correcting its stale pre-canonical test save key. See the current
[verification record](got-integration-validation.md) for failed, passed and
pending stages instead of treating authored tests as executed acceptance.

A bounded Take package is being finalized with explicit inherited eligibility
and action-economy limits. First Trade-after-Take, Give and remaining carrier
behavior need independent evidence and remain open. The existing pinned private
reference harness is being recovered for sanitized observation reports only.
Strict registered-scene snapshots now support canonical Seize scenes without
loosening the existing three-trial save schema.

The approved reversible Secrets replacement uses original grid movement to an
upper-window Seize, then three ordered narrative acknowledgments. It changes
neither dialogue nor the existing story outcome; the legacy physics prototype
and its saves remain separately available. Tutorial story treatment awaits the
owner's choice: fixed fate as narration with a true training encounter, or a
rules-driven duel with explicit retry/branching. Neither may force battle RNG or
silently impersonate canonical mechanics. Progression, status/fog/weather,
campaign events/recruitment and remaining AI/objective fidelity continue under
the complete shared-engine inventory. Browser hosting is still not deployed.


### November 8 recovered implementation and acceptance

Recovered the interrupted tree without discarding work. All 279 locally tracked
files and all 193 source/test files matched exact remote blob IDs at `d56b864`;
different local hashes reflect connector publication, not lost changes. Preserve
remote-only inputs and unrelated untracked art/reference material. Never stage
those indiscriminately. Latest scoped changes are committed for publication to
the same private integration branch and draft PR #4.

Implemented recovery:

- Canonical Secrets uses the existing Bran sprite and one atomic save load.
  Journal Escape does not also open the outer menu. Independent source and
  immutable-package tower gates cover actual route/Seize/exchange/reload input.
- The first tower gate revealed protected-save session progression was tied to
  skipped persistence callbacks. The live envelope now advances independently,
  while the original invalid bytes remain untouched. Source full desktop/touch
  routes passed; package touch exposed a tiny grid (about 12px cells), not a
  proven specific overlay. Tower-specific measured layout replaces the fixed
  command-area reserve. Hit assertions remain and now require 20px touch cells,
  report intercepted coordinates/elements and persist actual PNG evidence.
- Story fixtures use the shipped host, current menu/navigation/save contracts,
  hashed missing-art interception and one continuous legitimate listening hold.
  Six cadence regressions reproduce and prevent the old observation race.
- Opt-in progression profiles/sessions have 28 tests plus 18 existing snapshot
  tests across two synthetic catalogs. No live reward/growth/promotion policy
  or old-save migration is enabled by that infrastructure.
- Private Take capture now separates command/selection/confirmation/cancellation.
  Its first v2 observation succeeded but pretty JSON exceeded the unchanged
  1MiB artifact cap. Capture/publication now use the same bounded compact bytes.
  A near-limit regression protects that boundary; no raw artifact was retrieved.
  The complete v2 report now proves own-phase passenger relocation/acted changes
  happen only on confirmation. The shared Take transaction implements those
  fields, with six failing-before/passing-after comparisons and old-save purity.
  Unobserved other-phase NPC behavior remains explicitly provisional.
- An independent private progression job uses verified pinned field layouts and
  the existing authorized ROM/baseline. Four bounded melee/cancel/lethal/99-EXP
  cases require exact replay and one sanitized derived-fact report under 128 KiB.
  All four cases now pass exact replay, including +10 normal EXP, +30 lethal EXP
  and +1/+2 numeric WEXP. Source-derived pure EXP/WEXP calculators and 30 boundary
  tests are added, but not wired to live rewards. Explicit class/item/strike
  metadata is required; richer reference inputs are being captured. Growth/RNG,
  promotion, staff and exceptional-context policies remain unfinished.
- A third independent private job observes four controlled condition/phase cases
  with exact replay, table-selected healing/curing terrain and strict one-file
  output. Source findings are separate from pending actual observations; no
  poison timing/default damage or live status support is assumed.

Fresh integrated local checks: **771 unit tests**, TypeScript, **34 report tests**
and the guarded **142-file** production build pass. The existing bundle-size
warning remains. These are not actual browser or new ROM-observation passes.

Actual prior-head acceptance: `cc1bfda` passes **32/32 source tactics** and
**30/30 immutable-package tactics**. Inspected touch/landscape/scrolled-details
screenshots show HP/DMG/HIT/CRIT and both choices together. Its source story
finished **23/28** and packaged story **15/28**; repairs await rerun. At `f5bd5bf`,
source tower passes **2/4** (both complete routes) and package tower **1/4**.
The three distinct failures and repairs are documented in the
[tower record](got-canonical-tower.md). Exact updated source/package acceptance,
new PNG inspection, richer progression metadata and sanitized condition reports
remain next. The new Trade-after-Take observer is being prepared to settle exact
first-swap/cancel/second-trade boundaries before changing commitment guards.
Do not call the whole game accepted from the tactical package pass.

Next work: finish those independent evidence gates, apply only proven shared
support fixes, then complete progression policies, conditions/fog/weather,
campaign/recruitment and remaining AI/objective fidelity. Tutorial fixed-fate
narration versus rules-driven duel, private hosting approval and physical
Safari/mobile acceptance remain external dependencies. No merge, deployment,
new ROM, public artifact or local Chromium retry is authorized or claimed.

Inventory estimate: several further CI/fix cycles for the present slice, roughly
2–4 engineering hours if no further runtime issue, excluding hosting approval and
physical-device checks. Complete shared mechanics remains a rough 3–7 focused-day
range with low confidence until progression/conditions/campaign evidence closes.
These are planning ranges, not a new deadline or a completion claim.

### Company Trials progression UI work

The separately versioned neutral progression edition and its acceptance checklist
are tracked in [Company Trials progression UI](company-trials-progression-ui.md).
Older fixed/legacy editions and their raw save namespaces remain unchanged.
