# Integrated crossover build

## Active goal
Combine PR #2 tactical gameplay, PR #1 visual overhaul and PR #3 authored story/cast sprites in one browser app. Primary entry: `got-game.html`. Optional local packaging is a reproducibility fallback, not the intended browser-access handoff. No merge/deployment is authorized by this branch.

**Current work: November 8 recovery and exact-artifact acceptance.** The owner rejected below-map menus and dialogue. Release is paused while all play controls move into the viewport: visible grid, blue player/red enemy/green NPC/yellow temporary support presentation, simple unit/destination/action selection, fast real movement with pre-commit Back rollback, turn banners and working End Turn. Dialogue advances forward on screen taps; history lives in Journal. Character speech uses a named face from existing character sheets where available; narration is visually distinct with no misattributed face. The unfinished phrase “lets also make the” supplies no additional requirement.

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


### November 8 recovery and next checkpoint

Recovered the interrupted local working tree without discarding pending work.
All 271 locally tracked HEAD files match their exact blob IDs at remote
`cc1bfda207853d5d12f6983db73afd3147de6735`; different local commit hashes reflect
connector publication, not divergent file content. Remote-only source/art stays
preserved. Pending tower save/art/input tests and progression infrastructure are
being reviewed before publication; untracked art/reference inputs are not new
approved changes and must not be indiscriminately staged.

At that exact remote head, run
[42426545367](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42426545367)
passes units/types/provenance/build, **32/32 source tactical** cases and **30/30
immutable packaged tactical** cases. The latter verifies 142 production, 146
served and 149 packaged files. Both story jobs were still running at this
checkpoint. New canonical tower cases are not yet in those gates. Actual latest
forecast screenshots and the successful sanitized Take observation report are
under independent review; job success alone is not a fidelity conclusion.

Active parallel packages are: finish canonical tower save/art and normal-input
acceptance, validate the opt-in progression profile/session foundation, inspect
exact-head browser/reference evidence, and publish scoped verified checkpoints.
Progression scaffolding does not enable EXP/WEXP/growth/promotion yet. Shared
conditions, campaign/recruitment and remaining support/AI fidelity remain open.
Tutorial choice, private hosting approval and physical Safari/mobile acceptance
remain external dependencies; no local Chromium retry, merge or deployment is
being attempted. Resume from this record and the precise validation record,
not the earlier 28/28 prior-head tactical checkpoint.


Canonical tower recovery checkpoint: the existing Bran sprite adapter and atomic
single-load save projection are finished; Journal Escape no longer opens the
outer pause menu behind it. Fifteen focused tests, TypeScript and the guarded
142-file build pass. Four desktop/touch cases are discoverable, not yet executed.
Independent source and immutable-package tower CI gates now exercise the route,
rollback, reload, three exchanges, unchanged ending and corrupted-save restart.
See [tower contract and validation](got-canonical-tower.md). Hosting and the
canonical tutorial decision remain separate. The old platforming route is still
explicitly available and its unrelated save remains preserved.


Progression foundation checkpoint: strict opt-in profile/session serialization
now has 28 new tests plus 18 existing snapshot tests passing. Two synthetic
catalogs cover detached data, dynamic class bounds, rollback and committed
Rescue/Canto. No live EXP/WEXP/growth/promotion policy is enabled or claimed;
existing canonical save namespaces and battle rules are unchanged.

Exact immutable story acceptance at `cc1bfda` finished **15/28**. Remaining
failures involve the test-only legacy entry missing from production, stale menu
and save assertions, production-hashed missing-art interception and a legacy
listening timing assumption. These need diagnosis and fresh acceptance rather
than weakened assertions. The tactical package pass is not a whole-game pass.
The sanitized Take report adds useful real input evidence but differs from our
provisional passenger-position/ended invariant; immediate command-state
observations are being added before any rules change. See the validation and
support evidence records for precise limits and next checks.


### Recovered tree verified and published

All 279 tracked local files and all 193 local source/test files match their
remote blob IDs at `d56b86491a6f0e07530e55e173842e29d4d36f24`. Fresh full local
validation passes **730 unit tests**, TypeScript and the guarded **142-file**
production build. The existing large-bundle warning remains; it is not a failed
build. Scoped story repairs now use the shipped host, real menu navigation,
production-hashed art interception and a continuous legitimate listening hold.
Six timing regressions reproduce the old observation race and verify the repair
at differing update rates. These checks do not replace actual browser execution.

Source story at `cc1bfda` ended **23/28** and package story **15/28**; repaired
exact-head CI is queued behind already-running acceptance. Canonical tower
source/package jobs at `f5bd5bf` are running. The narrowed private Take observer
is running at `d56b864`; only its sanitized report will be consumed. Progression
reference work now verifies state layouts from the pinned upstream before
writing bounded combat/level-threshold observations. No formula is inferred
from a field offset or from synthetic progression fixtures.

Inventory estimate: the present slice needs several further CI/fix cycles,
roughly 2–4 engineering hours if no new runtime issue is uncovered, excluding
hosting approval and physical-device checks. Completing the shared-mechanics
inventory remains a rough 3–7 focused-day range with low confidence until the
progression/condition/campaign evidence closes. These are planning ranges,
not a new deadline or a claim that the unfinished shared layer is complete.
