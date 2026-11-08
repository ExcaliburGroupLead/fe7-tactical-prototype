# Integrated crossover build

## Active goal
Combine PR #2 tactical gameplay, PR #1 visual overhaul and PR #3 authored story/cast sprites in one browser app. Primary entry: `got-game.html`. Optional local packaging is a reproducibility fallback, not the intended browser-access handoff. No merge/deployment is authorized by this branch.

**Current work: November 8 recovery and exact-artifact acceptance.** The owner rejected below-map menus and dialogue. Release is paused while all play controls move into the viewport: visible grid, blue player/red enemy/green NPC/yellow temporary support presentation, simple unit/destination/action selection, fast real movement with pre-commit Back rollback, turn banners and working End Turn. Dialogue advances forward on screen taps; history lives in Journal. Character speech uses a named face from existing character sheets where available; narration is visually distinct with no misattributed face. The unfinished phrase “lets also make the” supplies no additional requirement.

## Latest checkpoint: shared progression and acceptance

Promotion-core and metadata follow-up: exact isolated source `3174198` passes **857/857 unit tests across 77 files**, **50/50 report tests**, TypeScript and guarded **142-file production build**. Added source-derived promotion core only: explicit linked class/bonuses/caps, byte rank transfer, level/EXP reset, no invented eligibility or single-S rule. It is not a live promotion transaction; final application/HP/item/cancel/save evidence remains open. Combat observation v4 now captures explicit post-use item WEXP, signed attempt count, class-base ranks and eligibility/EXP flags rather than deriving inputs from rewards. Actual v4 execution remains pending CI. Numeric-rank repair and recorded growth comparisons are remotely verified at `ba6ec58`.

Numeric-rank and reference follow-up: isolated source `aa7d9b6` passes **850/850 units across 76 files**, **47/47 report tests**, TypeScript and the guarded **142-file build**. An independent four-case regression exposed dynamic weapon ranks being validated as fixed class letters on save/next action; the fix keeps per-unit numeric context in runtime v2 while preserving historical raw-v1 defaults and every strict snapshot invariant. Independent review passes 70 focused tests. Five recorded actual growth probes now match pure policy gains, draw counts and three-word RNG states. First Trade swaps are verified; second Trade remains unresolved, with a clean-anchor replay observer queued. Conditions remain locked/unproven after A candidates; one recorded START candidate is queued. All seven browser/build jobs at `8500551` now pass; the newer `a6e6ed0` browser run is active and must finish separately.

Staff policy follow-up: source checkpoint `6d50f72` adds explicit ordinary staff EXP and WEXP helpers, keeping pre-use cost separate from post-use item WEXP. No staff metadata or live rewards are inferred. Exact isolated checks pass **837/837 unit tests across 74 files**, TypeScript and the guarded **142-file build**. The preceding progression/UI/probe checkpoint is remotely verified at `6b44632`; exact-head browser CI remains pending behind the active prior run. Promotion is still an evidence inventory, not an implemented system.

This summary supersedes the older chronological check results below.

- `f683558` passed all seven private browser/build jobs: source and immutable-package tactics, story/tutorial and canonical tower, plus validation. Actual tower PNG review then found a corrupt-save recovery notice overlapping the upper grid despite green tests. The notice now participates in measured layout; strengthened upper-route hit tests require a new browser run.
- `8500551` passed validation, source tactics, source tower and packaged tower. Story and the remaining package jobs are still running at this checkpoint. Do not apply that older head's results to the code below.
- Shared opt-in progression now commits through the original action/controller/AI transaction, with explicit catalog metadata, source-derived EXP/WEXP/growth/level policies, distinct v2 persistence and detached committed events. Final action facts describe the actual post-growth state/RNG. Existing campaigns and fixed v1 saves are unchanged. The explicit prototype RNG edition is not a claim of ROM-identical randomness or a live campaign rollout.
- Exact committed code through `cf2656c` passes 822 unit tests, TypeScript, 45 report tests and the guarded 142-file build. Independent private jobs now cover Take, combat progression, conditions, Trade-after-Take and isolated growth probes. New probe execution and browser/PNG acceptance of this checkpoint remain pending publication/CI.
- Actual combat reference cases replay exactly (+10 normal EXP, +30 lethal EXP, +1/+2 WEXP and a level transition). Complete growth edge-case probes are authored, not executed. The initial condition timelines did not reach an unlocked next phase, so they prove no status timing; a bounded recorded-input continuation is prepared. No unsupported condition guard was removed.

Continue the new exact-head browser and sanitized reference runs, inspect PNGs, fix failures, then complete staff/progression metadata, promotion, status/fog/weather, campaign/recruitment and remaining AI fidelity. The tutorial story choice, hosting/access approval and physical-device acceptance remain distinct open gates. No merge, deployment, new ROM or raw reference upload is authorized.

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
