# FE7 Give: source contract and bounded observation plan

Reviewed November 8, 2026, against integrated branch checkpoint `04cce01`.
This is a source review and prepared harness for new normal-input observations. It is
**not** a Give emulator result or an implemented shared-engine action. The
original `GameState` and `BattleController` remain authoritative; GoT supplies
content and presentation only. See the [shared completion inventory](../shared-engine-completion.md)
and [support history](../shared-support-mechanics-plan.md).

## Current implementation and evidence

- `src/rules/actions.ts` supports Rescue, Take, Drop and bounded Trade, but has
  no Give action. `src/battleController.ts` has no Give target/confirmation mode.
- `stats.ts:canTake` currently inherits Rescue-style broad alliance checks.
  Its actor/target reversal is **not** a source-faithful Give eligibility rule.
- Confirmed own-phase Take updates the passenger position/acted flag, commits
  movement and retains commands. A separately validated optional
  `activation.postTakeTrade` marker permits one first exchange after that Take.
  Neither `committed` nor this Trade allowance is a general transfer-history bit.
- Existing Take observations, first post-Take Trade evidence and browser tests
  do not establish Give selection, cancellation, continuation or chaining.
- Carrier combat/death and additional flier Canto support remain separate gaps.
  This package does not remove their guards or change historical save handling.

## Exact source provenance

The complete `structuredContent.content` returned by GitHub's blob API was
inspected, rather than a truncated file preview. No original implementation or
ROM data is copied into this repository.

- Repository commit: [StanHash/fe7_us at
  5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b).
- `asm/code.s`: blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`,
  complete decoded text length 7,094,697 characters.
- `include/unit.h`: blob `c5188e85f98e4b68c942ec41907662964a0d4e4d`.
- `include/bm.h`: blob `d7653a6ddd513832b938a1c7651c11fc2500ca0b`.
- `asm/data.s`: blob `bb3100bc4e9dfe0b2ecc22cff5de7887606aaa9d`.

The [unit header](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/unit.h#L14-L100)
names attribute `0x200` as SUPPLY, attribute `2` as CANTO, status `2` as SLEEP
and status `4` as BERSERK. Its unit-state bit `0x40` is named HAS_MOVED;
the existing observer calls that bit `canto`. Keep those naming conventions
distinct from the class/character CANTO attribute.

## Source-established eligibility

The following describes the inspected routines, not all surrounding campaign
or UI conditions. A shared implementation also needs explicit living/on-map,
valid reciprocal-link, active-phase and supported-condition invariants.

1. [Command availability, 08021900](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L33360-L33396)
   requires the active donor to be carrying, rejects state bit `0x40`, rejects
   `gBmStatus.partial_actions_taken & 1`, and requires at least one target.
   It returns availability `1` or unavailable `3`.
2. [Target construction, 08024018](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38541-L38565)
   uses [08023A74](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L37821-L37844)
   to enumerate occupied map squares at Manhattan distance exactly one.
   The origin is removed from the range. The map-unit enumeration supplies
   actual map occupants, not off-map passengers selected by stored coordinates.
3. [Receiver filter, 08023F98](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38477-L38539)
   requires **the same faction as the donor**, rejects receivers already
   carrying, rejects SLEEP/BERSERK, rejects the combined character/class SUPPLY
   attribute, and requires receiver Aid at least passenger CON.
4. The faction call is [080238C4](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L37558-L37584),
   which compares `id & 0xC0`. It is **not** the preceding `AreUnitIdsAllied`
   routine, which compares only `id & 0x80`. Blue and green allies therefore
   do not pass this receiver filter merely because they are allied.
5. [CanUnitCarry, 08017DB4](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13213-L13238)
   accepts equality. It compares receiver Aid with passenger class base CON,
   character base CON and signed unit CON bonus. It is a capacity test, not
   complete menu eligibility.

The receiver filter does **not** reject TURN_ENDED. It does not inspect the
passenger's status, faction or acted flag. These absences are local source facts,
not permission to feed malformed or otherwise unsupported state into the game.
Silence and poison are not excluded by this particular receiver-status test;
that does not authorize bypassing current live condition guards. Hidden, dead,
carried and undeployed units need the surrounding map/state contract, not an
invented extra predicate attributed to 08023F98.

## Source-established three-unit transaction

[Selection handler 080219EC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L33475-L33508)
sets action code `0x0A`, records the selected receiver, synchronizes the active
donor's carried position, starts the transfer presentation and calls
`UnitGiveRescue(active donor, selected receiver)`. The preceding Take handler
sets `0x09` and supplies its selected donor and active receiver in reverse order.

[UnitGiveRescue, 08017E5C](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13240-L13332)
obtains the donor's passenger, calls `CanUnitCarry`, then unconditionally calls
`UnitDropRescue(donor, 0, 0)` followed by `UnitRescue(receiver, passenger)`.
**The capacity return value is not branched on here.** Target validation must
precede this low-level operation; calling it in isolation cannot prove an
ineligible command is accepted.

For a valid on-map donor/receiver and reciprocal single passenger, the final
transfer effects are:

- Donor no longer carries anyone; its rescue link is zero.
- Receiver carries that same passenger; passenger points back to receiver.
- Passenger remains hidden/carried and its stored position becomes the
  receiver's position. Position assignment is unconditional, including for an
  other-phase passenger in this low-level routine.
- Passenger is ended if its faction matches the current phase. Otherwise its
  prior ended flag is preserved. An already-ended passenger is never refreshed.
- Donor and receiver ended flags are not changed by these three routines.
  Their positions, HP, stats, inventories and item uses are unchanged by the
  transfer itself. No RNG function is called in this direct transfer path.
- The donor's effective carrier penalties cease and the receiver's begin through
  the existing carrying-based stat calculation, not by editing base stats.

The intermediate Drop at `(0,0)` is internal to the synchronous source call.
The shared engine must expose one atomic validated transaction, not a visible
temporary dropped passenger or a terrain check against `(0,0)`.

[UnitSyncMovement, 08017F28](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13416-L13453)
also copies a carrier's position to its passenger. Command-menu entry and
movement rollback call it. Thus a snapshot taken before actor movement cannot
isolate a coordinate change caused specifically by Give confirmation.

## Partial-action, cancel and Canto boundary

[0801CA38 cases 9 and 10](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23253-L23398)
share the same path: set bit `1` in `partial_actions_taken`, reset action code
to zero via 0801C9A4 and go to process label `2`. Give must not be treated as
an immediately finishing Rescue/Drop simply because it transfers a passenger.
The code supports the same partial-command continuation structure as Take.

Both the Take and Give availability routines reject that same bit. This is a
source-supported once-per-activation Take/Give gate, not a general rule that
any prior committed action forbids Give. Repeated Trade and its independent
history remain a separate question. The existing implementation has no complete
representation of this transfer-specific gate; do not silently reinterpret
historical `committed` values or infer it from unrelated inventory changes.

For an action code of zero, 0801CA38 rolls movement back only when no partial
action has been recorded; otherwise it changes the code to `0x1C` and proceeds.
[Rollback 0801C9BC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23198-L23251)
restores the active movement origin and calls UnitSyncMovement. This explains
why pre-transfer movement cancellation and post-transfer Back need different
assertions.

[Canto check 0801CB98](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23400-L23485)
acts on the **active donor**, not the receiving unit. It requires CANTO in the
combined character/class attributes, no unit flags matching `0x10044`, an action
other than codes 2/3, total MOV greater than recorded movement spent, and a
positive result from [0801865C](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L14388-L14481).
That last check looks for an adjacent traversable step within the remaining
budget and without a red-side occupant. Merely having positive movement left
is not the whole source predicate. Its direction table is data-backed.

[UnitBeginReMoveAction](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13704-L13753)
anchors movement at the actor's current position and does not zero the stored
movement expenditure. Canto entry sets state bit `0x40` and clears TURN_ENDED.
These facts do not establish every flier class's CANTO attribute or authorize
changing the shared class mapping.

### What still needs normal-input confirmation

The [data source](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/data.s)
uses `incbin` for `0xB857F8..0xCF0CD0`. The command/menu descriptors, Give
map-selection descriptor `0x08B95CB8` and relevant process tables lie inside
that interval. Their actual callback bindings and process-label order are not
declared in the inspected source text. The generic
[map-selection dispatcher](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L119090-L119140)
dispatches A and B through separate descriptor callbacks; that alone does not
identify Give's cancel callback or prove a complete normal-input sequence.

Therefore confirm the actual command identity, selection/confirmation boundary,
retained menu, pre-confirm cancel, later Back and actor completion in the
verified ROM before wiring the live action. Source conclusions above remain
source-derived, not fabricated observations. No central rule/save change or
speculative transfer helper is included in this documentation package.

## Smallest next normal-input observation package

Reuse the existing private workflow, pinned mGBA build and original 23-check
baseline recreation. ROM SHA-1 is
`c735fdbb9e8abe19e0c6a44708df19acc962e204`; emulator source is
`26b7884bc25a5933960f3cdcd98bac1ae14d42e2`. Require the existing Eliwood Normal
chapter/turn/faction checks. Do not acquire another ROM or reuse an unverified
historical state. No local emulator/browser execution is part of this plan.

### Controlled setups

Use the same four observed IDs and movement destination `(14,10)` as the Take
harness, but reverse which participant is active. Log every changed field.

1. **Mounted donor, movement remaining:** Lowen (3) carries Eliwood (1);
   Marcus (2) is the empty receiver at `(14,11)`. Move Lowen normally from
   `(15,9)` to `(14,10)`, then select Give. Rebecca (4) is an unchanged control.
2. **Foot donor:** Eliwood (1) carries Rebecca (4), with Marcus (2) receiving.
   Move Eliwood normally from `(15,11)` to `(14,10)`.
3. **Mounted donor, exhausted:** repeat case 1 with logged donor MOV bonus
   producing total MOV 2. Verify actual movement spent equals 2; do not infer
   expenditure solely from the two-coordinate displacement.
4. **Already-ended receiver:** repeat case 1 with Marcus TURN_ENDED set.

These four cases are the initial gate. Once the command reader works, add
receiver Aid equal to passenger CON, receiver Aid one lower, and already-ended
passenger. In the current baseline Marcus Aid 14 and Lowen Aid 15 permit
passenger CON 14/15 without making the original donor's carry invalid; verify
those actual capacities rather than hardcoding an unchecked assumption. An
isolated Aid getter requires exact state restoration before normal input.

### Input and snapshot sequence

- Capture setup, active-unit selection, movement completion, and immediately
  before the command. Record all four units' existing allowed derived fields,
  plus narrowly decoded actor identity, movement spent and partial-action bits.
- Discover at most eight command positions from identical saved command state.
  Capture each directional/A input separately. A positive Give must identify
  action `0x0A`, the active donor, selected receiver and original passenger,
  and the reciprocal final links. Do not label a menu offset as Give or accept
  a mere disappearance of carrying as a transfer.
- Sample the action code in bounded one-frame intervals around confirmation;
  the partial-action dispatcher later resets it. If the code cannot be
  observed, stop that case as incomplete and refine the reader, rather than
  recording the expected value. Keep all reads observational and do not call
  the transfer routine or force action state to manufacture success.
- Replay the exact successful directional sequence from the same command
  state. Capture immediately before the first A, after entering target
  selection, after B cancel, and after a second B. Compare selection/cancel
  snapshots with their own immediate anchors, not with pre-movement setup.
- Replay again: command selection, receiver confirmation, stable returned
  command state, then Back. Capture the action/partial-history change and all
  participant positions/ended/carry/hidden flags after each boundary. Require
  exact repeatability for the entire successful and cancel traces.
- In the mounted-remaining case, independently inspect Take/Give availability
  after confirmation without assuming missing menu offsets prove absence.
  After Back, verify Canto belongs to the donor, movement budget is retained,
  Canto destination preview/Back keeps the transfer, and final Wait ends once.
  Foot/exhausted cases must record their actual completion state after Back.
- Require HP, base stats, inventory and item-use conservation across the
  transfer. Receiver-ended and passenger-ended variants must compare their
  own before/after flags. Do not assume the receiver ends because it received
  a passenger, or the actor ends at confirmation because Give was performed.

A missing transfer in a finite scan remains a bounded negative result, not
universal menu-ineligibility proof. Exact menu identity/target enumeration is
needed before claiming a negative capacity or repeated-transfer rule is
runtime-confirmed. Cross-faction receivers, other-phase passengers,
sleep/berserk/SUPPLY, fog, enclosed Canto terrain and flier mappings remain
separately labeled source-only or unobserved variants.

### Artifact and implementation gates

Use a new strict Give report/validator, following the existing Take/Trade
pattern: exact schema keys and case IDs, bounded normal-key sequences, exact
four-unit projections, reciprocal-link checks, explicit incomplete status,
compact size limit and replay equality. Isolated getter results and setup
writes must be distinguished from normal-input observations. Unit tests for
the validator use clearly synthetic data and do not assert ROM parity.

Retain private same-repository execution, read-only repository permissions,
non-persisted checkout credentials and one exact sanitized JSON upload. No ROM,
raw memory/state/save, captures, unfiltered logs or upstream source artifacts
may be published. Clean ephemeral reference output afterward. Existing browser
and reference artifacts must not be broadened to accommodate this probe.

After reviewing a successful sanitized report, implement one shared action
and controller path with atomic stale-target rejection and pure queries/cancel.
Do not derive Give policy by reversing `canTake`. A transfer-specific activation
marker, if needed, requires explicit versioned persistence and compatibility
tests: old raw saves load exactly as recorded, with no inferred history or silent
migration. Subsequent acceptance covers direct/controller parity, two campaign
fixtures, normal pointer/touch input, post-confirm reload, Canto anchors, stale
confirmation and repeated callbacks. Source-only cases remain visibly separate
from observed ones.

## Prepared four-case observer and sanitizer

`tools/reference/observe-fe7-give.mjs` now implements the four initial setups
above, without extending the baseline, emulator driver or workflow. Its
`give-reference.mjs` reader checks the existing four unit pointers and two
independent source literal references to the active-unit and battle-status
globals. Character/class attributes, Aid and unit/action metadata are narrowly
decoded from the pinned layout. The reader never invokes a ROM function.

All setup writes are logged. Ordinary directional/A input selects and moves the
active donor to `(14,10)`, with snapshots before selection, after unit selection
and at the command anchor. The actual movement expenditure must be 2. Each of
at most eight menu candidates begins by restoring that exact command state.
Every key has a recorded three-frame hold and bounded settling interval.

The action reader samples **every frame**, including held-key frames. The
published trace keeps the initial/final samples and changes in decoded actor,
target, action, movement, phase and partial-action metadata, capped at 24 samples
per input. It can retain transient action `0x0A` even when the final settled
action code is zero. It never fills a missing action identity with the expected
value. A sampled identity must name the active donor and intended receiver in
the player phase; all three reciprocal transfer links must independently match.

The successful candidate is replayed twice with final Back, and independently
twice as selection/B/B cancellation. Every recorded snapshot and compressed
metadata event must match on replay. Source-derived proof checks require pure
selection and target cancellation, transfer resource conservation, the own-phase
passenger update, unchanged donor/receiver acted flags at confirmation, retained
partial-action state, precommit movement rollback and transfer survival after
committed Back. The donor's actual ended/Canto result after Back is recorded,
**not prefilled or forced by the validator**. It remains a result to review.

`give-report.mjs` accepts only the four exact case identities, pinned provenance,
allowed setup fields, exact four-unit projections, bounded input paths and
typed metadata. Failure stages and interrupted prefixes remain explicit partial
reports. A complete report requires all four proof/replay checks. Unidentified
or negative candidates are never turned into successful menu observations.

The publisher writes only compact `fe7-give-observations.json`, with the existing
1 MiB limit checked against both physical input bytes and serialized output.
It rejects unknown nested fields, raw memory/capture/log additions, symlink
paths including ancestors, wrong output names, extra destination files and
republication. No report is uploaded by these tools themselves.

The future private job should run the existing baseline/build checks, then:

```sh
node --test tools/reference/give-report.test.mjs
node tools/reference/observe-fe7-give.mjs reference-roms/fe7-us.gba
node tools/reference/give-report.mjs .local-reference/fe7-us/give-observations.json give-report/fe7-give-observations.json
```

The separate workflow integration must preserve its private/same-repository
guard, explicit one-file sanitized upload, non-persisted credentials and cleanup.
Only attempt publication when an observer report exists; valid partial reports
must retain their partial status. No new job or workflow change is included here.

## Validation and remaining gates

The source-review checkpoint checked 20 links and nine exact source anchors.
The prepared harness has **14 passing synthetic Node tests**, including transient
action sampling, exact replay, role identity, bounded failure traces, pointer
checks, nested-field/path refusal and near-limit compact serialization. Those
fixtures are not ROM observations. The combined Give/Take/Trade/staff report
selection passes **35 tests**, and the full `tools/reference/*.test.mjs` run
passes **148 tests**. JavaScript syntax and whitespace checks pass.

No gameplay implementation, central type/stat/action/controller file, save
schema, reference workflow or ROM input changed. No local emulator or browser
execution occurred. Actual private CI baseline/observer execution and inspection
of its sanitized result are still required before any live Give implementation.

## Shared implementation checkpoint (November 8)

Verified normal-input run `42443683448` at merge `0e78cbb41bae8f31e7de0b80711562e327b6f655`
(head `9135f61`) now confirms the four initial cases. Sanitized report SHA-256:
`d6a46da99497e5f28a8bc0711089c76666a1c698d7bf0715e65eda789217faf1`.
Give is action `0x0A` at confirmation, then retained partial commands. Donor and
receiver acted flags remain unchanged; own-phase passenger transfers, relocates
and ends. Back retains the transfer and gives the mounted donor remaining Canto,
or ends foot/exhausted donors. Pre-confirm cancellation preserves links and
rolls movement back. Already-ended receiver stays ended.

Implementation in progress: shared Give legality/action/controller/view; optional
explicit transfer-history marker for new Take/Give activations, never inferred
from legacy committed saves; strict persistence and atomicity tests. Separate
post-Take Trade allowance stays independent. No repeated transfer permission,
other-faction expansion, enclosed-Canto correction, new cast mapping or local
browser/emulator execution is included. Source-derived boundary tests must remain
distinct from the four runtime-observed cases. Actual-input browser cases will
be authored for later private CI, not claimed passed locally.

### Implemented shared scope

Give now uses the canonical action transaction, controller target/confirm modes
and both existing UI adapters. Own-phase passenger transfers are enabled; other-
phase passenger Give remains explicitly unsupported despite the low-level source
position rule. Same-faction receiver, inclusive Aid, living/on-map reciprocity,
receiver sleep/berserk and optional authored unit/class `supply` are checked.
Supply is an explicit boolean, never inferred from names/tags; absent legacy
fields are not rewritten as false. Existing authored factories set no new flags.

New Take/Give writes optional `activation.transferUsed: true`. It is distinct
from first-post-Take Trade, clears at finish/Canto/end and rejects malformed
snapshot values. Historical saves retain their bytes and no new marker is
invented. Because an already committed activation without transfer history is
ambiguous, Take/Give are conservatively unavailable there (including after an
ordinary Trade). This may withhold a source-legal Trade-then-transfer sequence;
it does not invent repeat permission. Post-Give Trade remains conservatively
guarded in both the UI and the direct shared action when the new explicit
transfer marker is present without the observed first-post-Take allowance.

Give reuses the existing Canto completion predicate: class Canto plus positive
remaining movement. The source also requires an actually traversable adjacent
step; enclosed-Canto remains an existing unsupported edge, not validated by this
package. No broader carrier-coordinate synchronization was changed. Give itself
sets passenger coordinates to the receiver; the observed cancellation fixture
returns donor and passenger to their original position without a transfer.

Focused rule coverage includes the four reference-equivalent cases, strict
legacy/new saves, conservative repeat guards, Supply/status/faction/capacity
boundaries, resources/penalties and detached three-unit action facts. A complete
original authored-map Rescue → enemy phase → Give route is rehearsed through
ordinary controller inputs, with a separate progression-edition reward/RNG/save
check. Browser desktop/touch cases use the same real map route, including an
ended receiver, layered Back, reload, Canto cancel and Wait. They are authored
and discoverable but require actual private CI execution.

Availability detail: an ordinary fresh move or Equip does not commit transfer
history and still permits Give; an actual new Trade commits the activation and
is conservatively blocked just like an ambiguous legacy commit. A focused test
covers both, rather than treating any equipped unit as previously transferred.

Validation for this implementation: full local suite **1054/1054**, TypeScript
and guarded release build **142 production files** passed before the final
availability regression; that added regression and final full recount are
reported with the implementation handoff. Browser discovery finds **10 cases**
(two receiver states across five configured projects); no browser was launched.

Final availability regression included: **1055/1055 tests across 88 files** and
TypeScript pass. Guarded build remains the preceding tested 142-file runtime;
only tests/documentation changed after that build.

### Independent Give safety review and repairs

Review of committed `13c6493` found two reproducible integration defects. These
are authored safety regressions, not new ROM observations:

- The UI withheld post-Give Trade, but the direct action accepted it because
  it checked only `postTakeTrade`. The shared reducer now rejects an explicit
  new transfer history without the independent first-post-Take allowance.
  First post-Take Trade still succeeds once; the used allowance still rejects
  another exchange. Historical absent transfer markers retain their old direct
  behavior and are not inferred or written. This is a conservative application
  scope guard, not a source claim that FE7 prohibits Give followed by Trade.
- Give could place a carried armored passenger at a foot receiver's mountain
  square, then the fixed save validator incorrectly required the passenger to
  traverse that terrain independently. Fixed reload failed, and progression's
  post-action validation rejected the same otherwise valid transaction.
  Terrain occupancy now applies to non-carried units, including the carrier.
  Carried positions remain integer/in-bounds, and reciprocal living same-faction
  links, no nesting, strict hidden flags and ordinary non-carried passability
  remain checked. Legacy stored passenger coordinates are not synchronized or
  rewritten. Drop still independently checks passenger terrain passability.

The new `give-safety.test.ts` covers both direct/controller rejection, the
post-Take exception, legacy marker absence, fixed and progression reload, zero
support reward/RNG effects, reciprocal/death/bounds checks and blocked Drop.
Three regression tests failed before the changes and now pass. The older Take
fixture labeled historical/unmarked now removes both new optional markers,
rather than accidentally retaining `transferUsed` from a freshly executed Take.

On the combined checkout including the separate promotion-item predicate:
**1,093/1,093 unit tests across 90 files**, **154/154 report/gate tests**, TypeScript,
whitespace checks and the guarded **142-file production build** pass. The
20-case new safety suite is included. No browser/emulator was run, no artifact
boundary or reference baseline changed, and no geometry/Canto behavior was
modified by these repairs. Actual browser and full reference acceptance of the
later published head remain required; older observation results do not validate
these runtime edits.
