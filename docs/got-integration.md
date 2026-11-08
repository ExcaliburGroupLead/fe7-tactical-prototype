# Integrated crossover build

## Active goal
Combine PR #2 tactical gameplay, PR #1 visual overhaul and PR #3 authored story/cast sprites in one browser app. Primary entry: `got-game.html`. Optional local packaging is a reproducibility fallback, not the intended browser-access handoff. No merge/deployment is authorized by this branch.

**Current work: November 8 recovery and exact-artifact acceptance.** The owner rejected below-map menus and dialogue. Release is paused while all play controls move into the viewport: visible grid, blue player/red enemy/green NPC/yellow temporary support presentation, simple unit/destination/action selection, fast real movement with pre-commit Back rollback, turn banners and working End Turn. Dialogue advances forward on screen taps; history lives in Journal. Character speech uses a named face from existing character sheets where available; narration is visually distinct with no misattributed face. The unfinished phrase “lets also make the” supplies no additional requirement.

## Latest checkpoint: carried progression and actual-input acceptance

The separate **Company Trials: Progression** entry now runs all three existing
neutral maps through the original GameState/BattleController. Explicit authored
balance supplies levels, growth, EXP and numeric equipment ranks. A checked
shared reward adapter uses captured action facts, including per-battle weapon
availability rather than item rank. Committed progression, inventory/durability
and RNG carry between maps; existing training regroup remains explicit.
New v2 current/checkpoint saves and recovery are isolated from the preserved
fixed-v1 entry and bytes. No named-cast stats or silent migration are implied.
See [UI/save contract](company-trials-progression-ui.md).

Latest isolated code checkpoint `4922dc2`: **1,014 unit tests across 85 files**,
TypeScript, guarded **142-file production build** and **151 report/gate tests**
pass. Eight new desktop/touch browser cases cover actual progression input,
carry/reload/retry and recovery. Their execution remains pending on the newly
published head, not accepted by unit tests or discovery.

Verified older head `bd14909`: all seven private mechanics jobs passed in
[run 42435197933](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42435197933).
The exact combat/cancel, staff, growth, Trade, Take, condition and poison-boundary
reports are separate from later implementation acceptance. The controlled HP1
poison case now reaches HP0+DEAD with exact replay; this is not a Game Over/SRAM
claim. Staff evidence confirms EXP255 still earns staff WEXP and final-charge
staff use earns EXP but no WEXP from the empty post-use item.

At that older head, source/package tactical jobs passed and both story jobs
passed 27/28: the full desktop Secrets route passed, native-touch contact release
failed. The new helper ends and restarts native touch chords and checks pressed
controls. Separate CSS fixes remove obsolete package viewport overrides.
The canonical source tower's fourth case failed before page creation at the
30-second browser-fixture startup limit; only cold-start budgets are now changed.
All three repairs still require new source/package CI and screenshot review.

An eighth independent private **Give** observer is wired, with no live Give
adoption before evidence. The conservative [reference CI gate](reference/fe7-reference-ci.md)
now records the fully observed9135f61 head/base/run. The bookkeeping change
itself forces a full run; later gameplay changes fail parity and also run full.
Only later proved documentation-only changes can skip repeated observations. A final
acceptance head must force all eight actual observers; skips never count as new
acceptance. Browser/build acceptance is unchanged.

### Shared Give implementation checkpoint

`13c6493` adds bounded Give through original actions/controller and both views:
exact-faction receiver, inclusive capacity, explicit class/unit Supply metadata,
reciprocal transfer, retained command and existing finish/Canto. New transfer
history is independent of first-Trade allowance and does not infer historical
save state. Move/Equip can precede transfer; committed Trade and ambiguous
legacy committed states conservatively block Give/Take. Source-legal
Trade→transfer is withheld pending a fuller command-history contract.
No post-Give Trade entitlement is invented. Progression Give commits no reward
or RNG draw. Existing source Canto gap (remaining movement versus affordable
adjacent step) is being corrected separately; this checkpoint does not claim it.

Full **1,055 tests across88 files**, types and guarded142-file build pass.
Real-input Give cases are authored/discovered, not executed. Exact9135f61
canonical tower acceptance is now **8/8** with actual desktop/touch source and
package screenshots reviewed; no new defect found. Story and progression jobs
remain active. See [Give contract](reference/fe7-give-contract.md) and
[canonical verification](got-canonical-tower.md).

### Remaining work and restart

Code publication is verified at `9135f61`; plan-only follow-up is `003fbf8`.
Browser run42443683451 remains active. Mechanics run42443683448 passed the cheap
gate and **all eight actual observers**, including Give. Executed merge
`0e78cbb41bae8f31e7de0b80711562e327b6f655` has verified base `579d406` and
head `9135f61`. The four Give cases have exact confirm/cancel replay and support
bounded shared-action integration; repeated transfer and other edge cases are
not newly runtime-proven. Sanitized evidence review is complete.

The bounded [poison queue policy](reference/fe7-poison-queue-policy.md) is now
implemented at `d6305cf`: explicit source slots and supplied draws, nonmutating
HP results and death-required intent, without live scheduling or death effects.
Its isolated verification passes **1,044 tests across86 files**, TypeScript,
guarded142-file build and151 report/gate tests. Exact browser acceptance for
later code remains separate. Baseline bookkeeping is recorded in `9e063ea` from the
fully verified eight-observer run; publication itself must force a full run.
The poison implementation and Give plan are remotely verified at `67e2b44`.
Both source/package canonical tower jobs at9135f61 now pass; screenshot review
and the story/progression browser jobs remain pending.

- Verify this exact published head's source/package progression, touch story,
  canonical tower and rendered screenshots; fix failures and push every update.
- Inspect actual Give evidence before shared-action adoption. Continue promotion
  application, condition/death scheduling, visibility/weather, recruitment,
  campaign persistence and AI fidelity with source/runtime proof.
- Original rules/controller remain authoritative. Repeated/multi-partner Trade,
  live fog/weather and unsupported special progression paths remain guarded.
- Tutorial story treatment, private hosting/access approval and physical
  Mac/Safari/mobile checks are distinct open gates. No merge/deployment,
  credentials, new ROM input or raw reference upload is authorized.
- Estimated expanded playable slice: 2–4 focused hours including CI/fix cycles,
  low-to-medium confidence; complete shared-engine work remains roughly 3–7
  focused days, low confidence. These are working estimates, not deadlines.

Earlier chronological results below are historical and do not establish current-head
acceptance.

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
