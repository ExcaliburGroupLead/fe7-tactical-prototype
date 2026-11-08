# Integrated crossover build

## Active goal
Combine PR #2 tactical gameplay, PR #1 visual overhaul and PR #3 authored story/cast sprites in one browser app. Primary entry: `got-game.html`. Optional local packaging is a reproducibility fallback, not the intended browser-access handoff. No merge/deployment is authorized by this branch.

**Current work: November 8 recovery and exact-artifact acceptance.** The owner rejected below-map menus and dialogue. Release is paused while all play controls move into the viewport: visible grid, blue player/red enemy/green NPC/yellow temporary support presentation, simple unit/destination/action selection, fast real movement with pre-commit Back rollback, turn banners and working End Turn. Dialogue advances forward on screen taps; history lives in Journal. Character speech uses a named face from existing character sheets where available; narration is visually distinct with no misattributed face. The unfinished phrase “lets also make the” supplies no additional requirement.

## Latest checkpoint: shared support and progression

Support/reference acceptance: exact `cc0d734` now passes **36 source / 34 immutable-package tactical browser cases**, including first Trade passenger/donor flows on desktop/touch. Reviewed Take screenshots show the enabled action; subsequent help-text clarification and targeted inventory PNG assertions await rerun. Latest source/UI checks at `f1ee2c8`: **969 units**, types and guarded **142-file build** pass. Ordinary combat/cancellation reference capture is now **4/4 complete** with exact settled/replay proof at `121cd7d`. Poison damage1/2/3 cases pass paired RNG/HP replay; HP1 remains in a precommit wait, so no floor/death claim. One bounded continuation is authored. Seventh private staff-observation job is wired; **71 report tests pass**, but no staff runtime observation is claimed yet.

Legacy-climb acceptance repair: exact isolated `a7ae345` passes **969/969 units across82 files**, TypeScript and guarded **142-file build**; latest report suite remains **63/63**. Actual failed trace frames showed desktop at(392,310), outside the window, and touch at(432,410), one balcony below despite a retained checkpoint. The test helper now observes x/y/checkpoint together, releases horizontal input before other waits, catches real grips and checks live landing. Two reproductions pass; runtime physics, authored story, saves and completion assertions are unchanged. The source/package browser rerun of this repair is pending. A source-backed independent ordinary staff observation plan is recorded, not yet an executed staff claim.

Bounded fog/boundary checkpoint: exact isolated `bb791f5` passes **967/967 units across82 files**, **62/62 report tests**, TypeScript and guarded **142-file build**. Raw source-derived fog cells now cover clipped range diamonds, overlapping byte counts, torch traps and magic-seal subtraction, but cannot substitute for mid-loop unit visibility flags, AI or collision behavior. Live fog remains guarded. A sixth independent private job is wired for deterministic poison damage1/2/3 and HP1 lethality probes, with a separate HP0+DEAD terminal, not a Game Over claim; runtime execution remains pending. Private/same-repo guards, pinned inputs, exact sanitized artifact boundaries, cleanup and active-run preservation remain intact.

Reference/acceptance follow-up: `5ef9cc8` retains the actual enriched conditions report and cancellation-reader diagnostics; **56 report tests pass**. In this paired sample, effective maxHP18 with zero equipment HP bonus gives exactly1 terrain healing, and control/expiry/curing terrain use zero RNG steps while surviving plain poison uses exactly one verified NextRN for1damage. This resolves the earlier sample ambiguity, not general ordering/lethality. New boundary probes remain planned. The `a6e6ed0` browser run ended6/7 jobs green: source story is26/28, with desktop/touch optional legacy Secrets climb failing to unlock listening after its route. Canonical Secrets source/package tower remain4/4 each. Exact failure repair is underway; full current-head browser acceptance is not claimed.

This summary supersedes older chronological check results below. Original
`GameState`/`BattleController` still owns play. GoT remains content and presentation.

- Exact isolated source `383e495`: **917/917 unit tests across 81 files**, **54/54 report tests**, TypeScript and guarded **142-file build** pass. New actual-input acceptance remains required for later shared-rule changes.
- Canonical recovery layout is accepted at `a6e6ed0`: source and immutable-package tower each pass **4/4**, with desktop/touch PNGs inspected. Protected-save notice no longer covers the upper grid, the route reaches G2 at turn5, and old invalid bytes survive until confirmed replacement. Full source/package tactics/story/build acceptance at earlier `8500551` is green; newer story gates remain separate.
- Reference-backed first Trade after own-phase Take is now implemented through the original controller. The carried passenger or existing adjacent ally can exchange once; selection/cancel is pure, confirmation consumes a strictly validated saved allowance, and Back follows existing Canto/end rules. Legacy saves without the marker remain unchanged. Repeated/multi-partner Trade remains unresolved and guarded. Two authored normal-input passenger/donor browser cases now cover cancel, confirmation, available/used reload and Canto/end; discovery passes, execution is pending.
- Opt-in shared progression is atomic through original actions/controller/AI, with detached final-state facts/events, per-unit numeric equipment validation and distinct v2 persistence. Source-derived EXP/WEXP/growth/level/staff helpers and bounded promotion core require explicit metadata. Five actual isolated growth probes and three complete combat reward inputs match pure policy tests. Existing campaigns/fixed-v1 saves do not silently gain progression; prototype RNG is not claimed ROM-identical.
- Conditions now have exact replayed unlocked phase observations and isolated explicit-step helpers. The report proves countdown, expiry and net HP/cure transitions; equipment max-HP bonus and RNG were absent, so terrain suppression/gross-heal claims are withdrawn. Further capture must resolve them before live scheduling. [Fog/weather policy](reference/fe7-fog-weather-policy.md) adds only source-derived vision arithmetic/table selection; all unsupported live guards remain.

Continue exact-head browser/PNG checks, repaired cancellation and richer staff/status
observations, remaining support, promotion application, visibility/weather, campaign
persistence/recruitment and AI fidelity. Tutorial story treatment, hosting/access
approval and physical Mac/Safari/mobile acceptance remain distinct open gates.

The condition observer now has a schema-4 equipment-adjusted HP and exact three-word RNG reader, preserving the original base-HP field and normal-input route. Fifteen focused conditions/equipment tests pass; actual enriched capture and RNG attribution remain pending. No live ordering rule is inferred from its unexecuted reader.

No merge, deployment, new ROM or raw reference upload is authorized.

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
