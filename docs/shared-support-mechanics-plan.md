# Shared support and action-economy completion plan

## Finding and recommended first package

The first missing support feature with positive, checked-in FE7 runtime evidence
is **Take**. Two observations prove a carrier transfer, retained commands and
mounted Back-to-Canto. They do not establish the full Take eligibility and
continuation contract. Give, repeated/multi-partner Trade, carrier combat/death
and additional class Canto mappings have no complete checked-in observation set.
Do not remove their guards or mark them complete because the existing tests pass.

The coordinator has now approved the first bounded package: **Take transfer and
committed continuation**, using original activation, carrying and Canto machinery.
Its positive transfer/Back behavior matches the two checked-in observations.
The inherited eligibility, foot/exhausted completion, unchanged participant data
and Take-to-Drop contract are explicitly provisional, not new ROM observations.
The unresolved Trade-after-Take restriction remains visible and tested.

## Evidence boundary and provenance

Read against local checkpoint `8afa020` on `codex/got-integrated-build`, November 7.
The authoritative baseline is `src/rules/*`, `src/battleController.ts`, its original
content and the shared controller renderer. GoT must not introduce a second
support reducer. The broader completion contract is
[shared-engine-completion.md](shared-engine-completion.md), and the implemented
baseline comparison is [got-original-mechanics-parity.md](got-original-mechanics-parity.md).

Available primary project records:

- [First runtime manifest](reference/fe7-us-observations.json): captured November 1,
  FE7 US Eliwood Normal, mGBA 0.10.5. Each check identifies normal input versus
  RAM setup/isolated ROM probing. Source reference is `StanHash/fe7_us` at
  `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`.
- [Extended runtime manifest](reference/fe7-us-extended-observations.json): same
  reference, with per-check methods and explicit scope limitations.
- `src/content/evidenceLedger.ts`: `trade-commit-and-back`,
  `mounted-rescue-canto`, `carrier-skill-speed-and-drop`,
  `browser-support-scope`, `take-action-flow`.
- `MEMORY.md` lines 88–96 and 121–123 summarize the later supported-action
  milestone and explicitly retain the Take/Give/death/class-mapping gaps.

The linked narrative file `docs/reference/fe7-runtime-observations-2026-11-01.md`
and `tools/reference/` are absent from this synthetic local snapshot. Both JSON
manifests and their comparison tests are present. No ROM, capture or emulator
check was rerun in this inventory. Replaying new reference cases first requires
materializing the existing private observation harness and authorized reference
inputs on an appropriate executor; absence here is not a permission denial.

## Classification by feature

### Implemented, with bounded evidence

- **Rescue eligibility and carrying:** `src/rules/stats.ts:80–107` supplies Aid,
  living/on-map/allied checks, no nested carrying and Aid ≥ passenger CON.
  `REF-RESCUE-03-aid-14/15` establishes inclusive equality with an isolated
  CanUnitCarry probe, not every menu prerequisite. `REF-RESCUE-01-carried-is-alive`
  establishes that the passenger remains alive/off-map. The action is in
  `src/rules/actions.ts:128–134`.
- **Carrier effective stats:** `getEffectiveStats` in `stats.ts:65–77` floors SKL
  and SPD halves. `REF-RESCUE-04-carrier-stat-floor` proves 15→7 and 11→5.
  This is not evidence that carrier battle/death is already supported.
- **Drop:** `actions.ts:136–146` checks adjacent empty terrain using the
  passenger's movement type, clears both links and ends the passenger only for
  its own phase. `REF-RESCUE-05-drop-phase-0/128` records the own/other-phase
  flags through an isolated function probe. `EXT-CANTO-09-drop` additionally
  observes the rider's action remaining unended and Canto starting.
- **Single Trade exchange:** `actions.ts:109–126` swaps/transfers dense slots,
  normalizes equipment and commits movement while retaining commands.
  `REF-FLOW-02-abandoned-trade` proves abandoned exchange rollback;
  `REF-FLOW-03-trade-retains-command` and `REF-FLOW-04-back-after-trade-ends-action`
  establish foot continuation/Back; `EXT-TRADE-01-command` and
  `EXT-TRADE-02-back-canto` establish rider continuation/Back.
- **Observed Canto action economy:** `finishNoncombatAction` in
  `actions.ts:36–43` and `movement.ts:50–51` preserve spent movement and use the
  explicit class Canto capability. `EXT-CANTO-01` through `09` cover committed
  Back, exact/over budget, anchor cancellation, forest cost, exhausted Rescue,
  healing-item use and Drop. `EXT-RESCUE-01-foot-ends` records foot Rescue
  ending immediately. Attack and Wait use the ordinary end-turn path.

These assertions are bounded by the manifest methods and scenarios. They do not
establish every class, status, faction or action combination.

### Implemented narrow positive comparison

**Take:** `EXT-TAKE-01-retains-command` and `EXT-TAKE-02-back-canto`, at extended
manifest lines 314–343, are marked passed. Method is
`RAM-carrier-setup-then-normal-input`, not an unmodified campaign capture.

The first expected record is exactly:

- Receiver ended = false; receiver Canto = false.
- Receiver passenger = 1; old carrier passenger = 0; passenger carrier = 3.

The second expected record is receiver ended = false; Canto = true after Back.
The ledger identifies this as Lowen taking Eliwood from Marcus. It explicitly
says Give and repeated transfers remain unresolved. The records do not report
all donor/passenger flags, inventory, coordinates or remaining movement values.

The former Take TODO in `tests/rules/reference-observations.test.ts` is now an
exact comparison of both recorded outcomes. `GameAction`, `InteractionMode`,
`beginSupport`, `alliedTargets` and `confirmSupport` use the shared Take action.
Existing carrying links represent the three-unit relationship; there is no new
parallel model or save field.

### Unresolved reference coverage and remaining guarded features

- **Take prerequisites and chains:** recipient Aid boundary; recipient already
  carrying/carried; donor/passenger faction, hidden/status/acted state; foot and
  exhausted-MOV receivers; Take→Drop, Take→Trade, Take→item, Take→another transfer;
  cancellation before/after confirmation; donor and passenger ended flags.
  The positive two-check sample cannot settle these combinations. The approved
  bounded implementation covers some via inherited rules below; those require
  new reference comparisons before they can be called confirmed FE7 behavior.
- **Give:** no Give check or GameAction exists. Do not assume Give is Take with
  actor/target reversed: the actor spends the action, Canto belongs to that
  actor, and donor/receiver/passenger phase flags need their own evidence.
- **Repeated/multi-partner Trade:** no record establishes multiple exchanges in
  one open trade menu, reopening the same partner, switching partners, equipment
  ordering between exchanges or final Back/Canto. The current controller cap is
  a deliberate prototype restriction, not a confirmed FE7 rule.
- **Carrier combat/death:** `actions.ts:103` rejects a carrying attacker or
  defender. Removing that guard alone is unsafe. `combat.ts:185–187` only marks
  a defeated unit; it neither releases a passenger nor clears reciprocal links.
  Needed: nonlethal carrier combat, lethal attacker/counter, passenger location,
  HP/status/acted flags, visibility, required-lord outcome and occupied or
  passenger-impassable carrier tiles. A flying carrier over terrain the passenger
  cannot occupy is a separate essential edge case.
- **Class/trigger Canto map:** only the cavalier reference definition opts in.
  Pegasus is mounted but not Canto-enabled (`referenceScenario.ts`, class table).
  Mounted status controls Aid, not Canto. No current record justifies enabling
  every flier/mounted/promoted class or changing staff/other trigger completion.
  Record each supported class and action trigger rather than deriving this from
  sprite type, `mounted`, or a generic understanding of later Fire Emblem games.

### Explicit baseline deviations, not evidence gaps to hide

- The UI permits one confirmed Trade exchange per activation and adds explicit
  support confirmation screens. The ledger marks these as prototype choices.
- The one-Trade restriction is currently implemented only by
  `BattleController.alliedTargets` (`battleController.ts:69–71`). The shared
  `actions.trade` reducer itself permits another legal exchange. Completion must
  settle one authoritative rule rather than silently preserving this split.
- Simple named AI profiles and the seeded 2RN source are not exact FE7 AI/RNG
  identity. Support work must not claim that completing Take resolves them.

## First package specification and ownership proposal

### S1: Take transfer and committed continuation

The shared-engine owner implemented these files; UI bindings remain separate:

1. `src/rules/stats.ts`: shared transfer eligibility query, or a new narrowly
   scoped `src/rules/support.ts` if this keeps existing stat helpers unchanged.
2. `src/rules/actions.ts`: `take` command and atomic three-unit transfer using
   existing `activation.committed`, followed by retained commands.
3. `src/battleController.ts`: Take target/confirm modes and retained-command
   handling; Back continues to use existing `finish-command`/Canto behavior.
4. `tests/rules/take.test.ts` (new), `tests/rules/reference-observations.test.ts`
   (replace the TODO only when its promised comparison is implemented), and
   `tests/rules/support-interface.test.ts`/`canto.test.ts` for continuation.
5. `src/content/evidenceLedger.ts`: separately classify confirmed positive flow
   and provisional inherited bounds. Neither reference manifest was changed;
   no capture or expected observation was invented.

Keep the original and GoT UI files with their active UI owners. Once the shared
command is stable, they wire it in `src/main.ts`,
`src/got-pov/originalViewModel.ts` and `originalControllerView.ts` and add ordinary
pointer/touch acceptance. Do not place eligibility in either renderer.

The known successful transfer changes only the reciprocal carrying relationship,
commits the activation and retains its command state. Reuse existing common
phase/controllability checks. Aid, alliances and no-nested-carrying are existing
shared safety constraints, but extending them to every Take eligibility case
are now an approved inherited contract, labeled provisional until matching
reference cases settle FE7 parity.

Do not call this broad Take parity or complete action economy. The coordinator
approved the bounded inherited contract for the shared command and both UI
bindings while missing reference checks proceed. No publication/deployment or
fresh browser acceptance is implied by local source tests.

### Acceptance matrix to close before declaring S1 complete

- Reproduce both exact EXT-TAKE records with explicit abstract unit-ID mapping.
- Receiver Aid equal to passenger CON versus one lower; empty donor, nonadjacent
  donor, receiver already carrying/carried, missing or inconsistent links.
- Confirm no mutation, RNG consumption or inventory change on failed queries,
  rejected commands or unconfirmed selection. Test stale confirmation too.
- Verify source and passenger HP, positions and acted flags, not only link IDs.
- Mounted Take retains commands, Back starts movement-only Canto, saved budget
  is retained, Canto Back preserves the transfer, Wait finishes exactly once.
- Foot Take and exhausted rider Take command/Back behavior, with no guessed
  timing from Rescue (Take demonstrably differs by retaining commands).
- Take→Drop, Take→Trade and Take→another transfer; record exactly which commands
  remain, which party acts, and when an action becomes committed/ended.
- Save/reload before confirmation, after Take while commands remain, during
  Canto preview and after Drop; repeated loads and callbacks cannot duplicate
  passengers or renew movement.
- Identical command streams against the shared controller in two content
  fixtures; original UI and GoT UI must reach identical final gameplay state.

S2 then closes Give and transfer chains with the same relationship invariants.
S3 resolves repeated Trade and removes/retains the prototype limit explicitly.
S4 validates passenger resolution on carrier death before lifting carrier combat
restrictions. S5 closes the class-by-trigger Canto table. These can research in
parallel; their shared reducer/controller writes need serialized ownership.

## Cross-cutting constraints for the broader completion effort

- **Committed is not traded.** `activation.committed` presently doubles as the
  UI's one-Trade flag, and committed help text says “Trade is committed.” After
  Take this would wrongly block an unperformed Trade and mislabel the action.
  Settle the shared action-economy contract before introducing history fields;
  any new field needs versioned persistence and truthful reload reconstruction.
- **Persistence is currently scenario-specific.**
  `originalCampaign.ts:69–130` validates exact original trial maps, stats,
  classes, item IDs, AI and empty statuses. That is correct for the current
  three-trial save, not a reusable validator for advancement, recruitment,
  newly spawned items, fog or changed factions. Add content/schema contracts for
  new campaigns; do not broadly relax old saves or silently reinterpret them.
- **Allied factions:** shared rescue uses `!isEnemy`, permitting player/NPC
  allies, but current fixed-roster save validation requires carrier/passenger
  faction equality. There are no NPCs in these current trials. A generic campaign
  validator must use its actual supported alliance rules, not copy this narrower
  stock-fixture assumption.
- **Passenger terrain:** a carried unit retains a stored position while off-map.
  Carrier-death ejection cannot simply set its tile without validating the
  defined terrain/occupancy rule. Save normalization and objective evaluation
  must use the same committed outcome, especially for a carried required lord.
- **Conditions and visibility:** current phase status, fog and weather guards
  remain. Support visibility, carrying a status-affected ally and restoration
  of hidden passengers need the eventual shared condition contract; UI filtering
  alone is not authorization to interact through fog.
- **Observation and presentation:** retained action results and animation remain
  observational. Transfer support actions currently return `kind: "none"`; add
  explicit committed support facts only if needed, never rerun the action to
  animate it. Forecast/queries/cancel/Journal must not advance RNG.

## Historical inventory validation

Fresh read-only baseline check: `vitest run` for `canto`, `support-interface`,
`reference-observations` and `original-campaign` passed **82 tests**, with the one
existing Take TODO. These are source regression/comparison tests, not fresh ROM
observations, browser tests or proof of the missing features.

That initial inventory was documentation-only. The implementation checkpoint
below supersedes its ownership decision and Take TODO, without turning these
historical tests into new reference or browser evidence.


## Minimal harness recovery and reference pass

Recover these existing files from the private repository, preserving their
committed content and following their own guide rather than reconstructing a
replacement emulator from memory:

- `tools/reference/README.md` and `tools/reference/build.mjs`.
- `tools/reference/observe-fe7.mjs` and
  `tools/reference/observe-fe7-extended.mjs`, plus their actual imported driver,
  configuration and helper files discovered from that tree.
- `docs/reference/fe7-runtime-observations-2026-11-01.md` for precise prior setup
  and interpretation; both already-present JSON manifests for comparison.
- The existing owner-authorized private `reference-roms/fe7-us.gba`, only on the
  reference runner and only if required by the recovered guide. Manifest SHA-1:
  `c735fdbb9e8abe19e0c6a44708df19acc962e204`. Verify the exact input rather than
  substituting FE6/FE8 or another FE7 region/revision. Never place it in browser
  assets, screenshots for distribution or a deployable package.
- Existing ignored local save-state/baseline inputs if the guide requires them;
  otherwise reproduce its documented baseline initialization. The manifests name
  JSONL logs and screenshot hashes, but those are references, not evidence that
  their bytes are present in this snapshot.

The repository's verified command names are `reference:build`,
`reference:observe` and `reference:observe:extended`; README examples supply
`reference-roms/fe7-us.gba`. The manifests identify pinned mGBA 0.10.5 source
`26b7884bc25a5933960f3cdcd98bac1ae14d42e2`. This inventory did not run those missing
commands, acquire dependencies or claim an executable environment exists.

For the **first Take package**, the smallest useful new reference pass answers
these six families before branching into Give/death/class expansion:

1. **Who can receive?** Adjacent empty receiver with Aid exactly passenger CON,
   then one below; already-carrying receiver; donor without a passenger; diagonal
   or distant donor. Record menu eligibility and rejected/accepted final state.
2. **What commits?** Capture receiver/donor/passenger position, HP, acted flag,
   reciprocal rescue IDs, inventories, active-unit identity and movement spent
   immediately before selection, after cancel, and after confirmed Take.
3. **What ends?** Repeat confirmed Take and Back with a foot receiver and with an
   observed rider at zero, partial and fully spent movement. Record whether
   commands remain, whether Canto starts and exactly when the receiver ends.
4. **What budget remains?** After rider Take→Back, test one exact-budget
   destination, one over-budget destination, destination Back and final Wait.
   Verify the transfer survives Back and no movement is replenished.
5. **Which follow-up commands remain?** Independently test Take→Drop,
   Take→Trade and Take→another transfer from the same baseline. Record actual
   menu choices and all three participants' flags; do not infer these from
   the first successful Take or from Rescue's different completion path.
6. **Whose ended flags change?** Repeat with an already-ended donor and an
   already-ended passenger, then compare against unended controls. Player/NPC
   alliance, status and fog variants remain explicit later shared-condition
   cases unless this initial evidence shows they are necessary to the selected
   supported contract.

Use normal command input after clearly labeled controlled setup, with before/
after snapshots and explicit expected records. Add comparison tests only from
observed results. These questions are exact enough to unblock S1 without asking
an observer to investigate all of Fire Emblem at once.


## Bounded Take implementation checkpoint

Approved November 7: reuse Rescue eligibility, preserve donor/passenger stats,
inventory, position and acted flags, retain commands, use existing Back completion
and existing Drop. These unobserved variants are inherited/provisional. The
exact EXT-TAKE-01/02 outcomes are confirmed from the existing manifest only.

- Shared `canTake` checks the existing capacity/alliance and reciprocal-link
  invariants. `actionError`/`performAction` add adjacency, phase, control and
  committed Canto guards. Rejected actions operate on a draft and are atomic.
- Confirmation transfers only the three carrying links and commits the existing
  activation. Target/confirmation Back before commitment makes no rule change;
  command Back after Take finishes or enters existing class-specific Canto.
- Existing Drop after Take uses the original passenger terrain/occupancy,
  own-phase acted flag and remaining movement rules. Give, carrier combat/death,
  repeated Trade and additional class Canto mappings remain unfinished.
- **Trade after Take remains an open gap:** the normal UI refuses it because
  `activation.committed` is also the current one-Trade guard. The Trade reducer
  still permits a legal exchange. A focused fixture records both facts, rather
  than asserting that this discrepancy is FE7 behavior or adding a save field.
- Save tests cover two canonical trials before confirmation, after committed
  Take, during Canto preview, after Take-to-Drop and on repeated reload. Original
  strict validation and committed movement anchors are reused unchanged.

Tests distinguish the two observed comparisons from provisional eligibility,
continuation and serialization fixtures. Fresh local validation: the three
focused Take/reference/save files pass **59 tests** (30 Take, 4 two-trial save,
25 reference comparisons); the integrated working tree passes **664 unit tests**,
TypeScript, guarded release build (**139 runtime files**) and diff checks.
No new ROM observation, local browser run, push, merge or deploy was performed. Next: recover the exact reference inputs above and resolve the
unobserved eligibility/transfer/Trade matrix before broadening parity claims.

## Fresh bounded reference evidence (November 8)

Private [run 42426545384](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42426545384)
at PR head `cc1bfda207853d5d12f6983db73afd3147de6735` completed the pinned reference
runner. The sanitized report records merge-test source
`31bf94707d47df5d90bb30b77302a3dd4fae87d6`, FE7 US Eliwood Normal and mGBA 0.10.5
at the existing pinned source commit. Only derived JSON artifact `13595279844`
was retrieved; no ROM, raw memory, save state or emulator capture was retrieved.
Report SHA-256: `5f1f0da29e566451d59d3e86dfb784c752e4dabc46f4d898d3f4355cc0d582b7`.
The strict report validator accepts it; all six sanitizer/harness-boundary tests
pass locally. A successful workflow is not a declaration of full mechanics parity.

Seven exploratory cases completed without probe errors. Six positive transfers
were found: mounted remaining movement, foot receiver, mounted exhausted movement,
Aid equality, ended donor and ended passenger. The Aid-below case found no transfer
among eight bounded menu candidates; this is not universal negative eligibility
proof. These are normal button-input sequences after explicitly logged controlled
carrier/stat setup, not an unmodified campaign playthrough.

The positive snapshots support these bounded facts:

- Mounted remaining-movement Take retains an unended receiver; Back starts Canto.
  Foot and exhausted mounted receivers remain unended immediately after Take,
  then end without Canto on Back.
- A subsequent Drop succeeds. The foot/exhausted receiver ends; the remaining-
  movement rider enters Canto. The passenger is no longer carried and is ended.
- Follow-up candidate inputs exchange inventory between receiver and its carried
  passenger, preserving the combined item/use multiset. The receiver remains
  unended; subsequent Back follows the same foot/exhausted/Canto distinction.
  This provides a concrete Take-to-Trade observation, but not repeated Trade,
  every trade partner, Give or arbitrary transfer-chain coverage.
- The ended donor remains ended; the unended donor remains unended. Recorded HP
  and inventory stay unchanged by the transfer itself.

**Potential rule mismatch requiring a narrower observation:** in all five
positive cases whose passenger began unended, the after-Take passenger is ended
and its stored coordinates equal the receiver's destination. The prior bounded
implementation deliberately preserves the passenger's acted flag and position.
The report's `before` snapshot is taken before receiver movement/menu entry,
not immediately before Take confirmation. Therefore it does not isolate whether
those passenger changes happen during movement/setup normalization or on Take.
Do not silently change shared rules or label the old provisional behavior as FE7
parity. Add immediate pre-command and post-confirm snapshots, cancellation and
stable menu-identity checks, then compare the smallest failing shared fixture.

Still unresolved: empty/nonadjacent donors, occupied/carried receivers, full
cancel/purity and exact remaining-budget boundaries, other alliances/conditions,
Give, repeated/multi-partner Trade, carrier death and extra class Canto mapping.
The current report remains exploratory, and the implementation remains bounded.
No runtime reducer, reference input or gameplay schema changed in this review.


## Confirmed Take passenger correction (November 8)

The successful compact v2 report comes from private
[run 42429876293](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42429876293),
Take job `128576200257`, artifact `13596534898`. Artifact workflow head is
`9a781d74ae39c61387a3abee33600a9b98d5e103`; the report's actual merge-test source
is `b026eb14e2be50f49d73bc3407fe2cae09538ad2`. It was captured
`2026-11-08T00:29:02.350Z`, is schema 2 / complete, contains seven bounded cases,
and occupies 337,636 compact bytes. Its SHA-256 is
`9b042adac417c25c81c102f9ce5fd042c64e5ecb17d64c296ec555fb4a64ddcb`.
The strict sanitizer accepts these exact bytes. Only the sanitized one-file
artifact was retrieved, not raw emulator inputs or captures.

All six positive transfers isolate the change precisely. Immediately before
selection and after the first A, all four sampled units are identical. B from
that selection preserves the same snapshots, with no transfer; further Back
returns the receiver to its original position. The second A confirms Take:
reciprocal carry links transfer, the passenger's stored position becomes the
receiver's destination, and an own-phase passenger is ended (an already-ended
passenger stays ended). Receiver and donor acted flags, their positions, base
capacity/movement, HP and inventory remain unchanged. This holds for mounted
remaining movement, foot receiver, exhausted mounted receiver, Aid equality,
ended donor and ended passenger. The below-Aid bounded candidate search still
is not universal negative menu-eligibility proof.

The shared successful Take transaction now copies the receiver position to an
own-phase passenger and ends that passenger. Both corrections are limited to
that observed faction scope. The existing Rescue reducer only establishes carry
links and finishes the actor; it supplies no general passenger-coordinate update
contract. Other-phase allied NPC passengers retain both their previous position
and acted flag. Two explicit controller/direct-action tests preserve that
provisional behavior for either initial acted flag; it is not claimed as FE7 parity. It does not mutate selection/preview,
consume gameplay RNG, alter donor action state, spend inventory, replace movement
anchors or finish the receiver's command. Existing command retention and Back
Canto/foot completion stay shared. Other-phase acted behavior, Give, repeated
Trade and carrier-death behavior are not newly established by this observation.
The old provisional preservation assertion is superseded only for these newly
proved passenger fields; unobserved eligibility remains explicitly provisional.

Six recorded-outcome tests project the exact v2 snapshots onto abstract original
fixtures and compare the original controller, detailed transaction facts and
cancellation. They failed against the previous rule and pass after the correction.
Both canonical trial fixtures check committed passenger state, unchanged RNG and
inventory, Canto save anchors and repeated loading. Two additional fixtures
reconstruct supported pre-correction v1 saves: loading/restoring them preserves
their old passenger coordinates/acted flag and never rewrites their raw bytes.
There is no silent save migration or schema relaxation. Only a future successful
Take applies the corrected state transition.

Validation for this package: 56 focused Take/confirmation/action-fact/save tests,
all **739 unit tests**, TypeScript and the guarded **142-file** release build
pass, along with diff checks. No fresh browser execution is implied by these
rule tests. The next support
package is separately evidenced Trade-after-Take/eligible partner behavior;
Give, repeated Trade and carrier combat/death still need their own contracts.


### Next bounded Trade observation contract

The same v2 report proves a successful inventory exchange between receiver and
its newly carried passenger in all six positive cases. `trade-candidate`
menu offsets 2 and 6 produce the same exchange (wrapped menu candidates, not two
sequential Trades). The recorded inputs end with B/B; mounted remaining movement
then enters Canto, while foot/exhausted receivers end. It does **not** isolate
first-Trade commitment from closing the trade screen, cancellation before the
first swap, eligible adjacent donors versus the carried passenger, or a second
Trade in the same activation. Thus it cannot establish a one-Trade limit or
justify removing the existing guard that conflates Take commitment with Trade.
No Trade gameplay or save-schema change is made from this report.

Minimum next private observation: start from the confirmed Take anchor and
record identified partner/slot choices and snapshots (including inventory,
acted/carry links and position) before entering Trade, after partner selection,
after first slot selection, after cancel without swapping, immediately after
one swap, after leaving the exchange screen, after attempting to reopen Trade,
and after Back to movement/finish. Replay independently for the carried passenger
and adjacent former donor, with mounted remaining, foot and exhausted receivers.
Verify item/uses conservation and exact exchanged identities; distinguish an
exchange within one trade screen from reopening a second Trade. Capture attempted
second partner/swap without asserting global unavailability from a menu-index
search. Use the existing authorized input and sanitizer-only artifact boundary.
Only then select a separate activation Trade marker/compatibility rule, preserving
old saves, and implement shared controller/reducer parity plus two-campaign tests.

Scope-review validation: 58 focused Take/action-fact/save tests and all 771 tests
in the current parallel integration tree pass; TypeScript and diff checks pass.
This follow-up does not claim a new production build or browser run. Publication
must include this scope correction with the preceding passenger-state checkpoint.
