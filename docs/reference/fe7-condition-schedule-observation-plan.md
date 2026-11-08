# Observe the bounded FE7 condition schedule

Status: **design for parent review, not implemented or executed**, November 8,
2026. This is the next evidence package for
[P1 of the shared-condition plan](../shared-condition-phase-implementation-plan.md#p1-close-the-minimum-reference-schedule-live-dependency).
It does not enable conditions, change phase receipts, select authored mechanics,
or establish final acceptance. The initial checkout was
`71c4906b0522ebf9e0ba81e9794ff48aca3dd4e5` on
`codex/phase-transaction-continuation`, private draft PR6. Concurrent P0b changes
are outside this document's ownership.

Independent review requires the corrections below before any real driver or CI
work. The original local design commit `ae3eb9659e176874ca8fb3fa7d0a1741b759a315`
was published by the parent as `eb8ba518c8b536fbe5dbeb954a4c3faf867575a8`.
The unchanged original driver is pinned by Git blob
`9c08ae6421dbf576212fe9a7ad76a5c0f33b5f69`. The next proposed implementation
is **only a finite schema/validator and fake-core witness kernel in new files**.
A linked emulator driver, reference execution and workflow wiring remain later
review gates, not authorization granted by this revision.

## Recommendation and the exact boundary

Add one separate, bounded **execution witness**, not more four-frame snapshots.
Its five controlled player-faction cases use the existing baseline, normal phase
inputs and exact replay. Observe only named condition/phase/death callbacks,
their queue facts and their relevant blocking-process relationships. Export
numeric unit IDs, small locally assigned process tokens and finite event kinds,
never ROM addresses, scripts, machine instructions, registers or process dumps.

The present driver exposes frame stepping, bounded reads and setup writes; it
does not expose instruction breakpoints. The pinned build disables debuggers.
Even one-frame samples cannot establish that a transient callback did not run,
that two mutations occurred in a particular order inside a frame, or that a
missing faction value means a phase was skipped. Existing reports remain valid
at their documented, narrower resolution.

The smallest extension capable of closing those gaps is a research-only sibling
driver using the **same unmodified pinned mGBA library's instruction step API**.
It records a finite allowlist of executed callbacks and derived transitions
inside the private runner. Do not modify the existing driver/session semantics
or nine observer jobs. A frame-only alternative can collect useful positive
facts, but must leave the unresolved instruction-order gates open.

Implement only after review of this plan. First review the finite schema,
source-anchor manifest and fake-core kernel with synthetic tests; separately
review any real reader/driver, then exact CI wiring. No local browser/emulator
execution, new reference inputs, direct
push, merge, deployment, credential creation or source/state upload is proposed.

## Evidence already available

Preserve the [source-order review](fe7-conditions-source-order-review.md),
[accepted lethal boundary](fe7-conditions-boundaries.md#accepted-lethal-boundary-execution),
[condition report](fe7-conditions-observation.md) and
[poison queue contract](fe7-poison-queue-policy.md) without upgrading their claims.

- Source proves ascending eligible faction slots, separate decrement and expiry
  clear, heal then cure **per unit**, complete poison draw allocation during
  queue construction, HP clamping to zero, and the local death call.
- Retained runtime reports prove selected single-player outcomes and one
  phase-locked HP0+DEAD result. They do not prove multi-target continuation,
  complete process scheduling, required-loss timing or settled Game Over.
- Synthetic queue tests prove helper behavior, not an emulator execution.
- Setup writes are recorded interventions. A seeded draw or table-decoded
  property is not naturally acquired poison or normal-input eligibility proof.

### Pins and additional source facts checked for this design

Keep ROM SHA-1 `c735fdbb9e8abe19e0c6a44708df19acc962e204`, FE7 US Eliwood
Normal, and the original 23-check regenerated `observed-baseline`. Keep mGBA
0.10.5 commit `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`.

FE7 source remains
[`5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b):

- `asm/code.s` blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`.
- `asm/code_1.s` blob `5967caa0d4a332d30ff0f5daa096c95fc452fb00`.
- `include/proc.h` blob `d6405d19e6e4a89b743f15c4f1a70041fc9cdd4f`.
- Retain the established unit/bm/data pins in the linked source review.

The complete code blob and relevant process/header text were read through the
connected repository for this design. No upstream file was added to this
checkout. New useful local facts are:

1. `0801539C` calls `08018268`, then sprite refresh, then transition `08015334`.
   `08018268` clears unit flags with `0xFFFFFBBD` on the **current/exiting**
   faction, including TURN_ENDED and HAS_MOVED. It also has separate blue-unit
   bookkeeping. This proves that local call order, not the containing script's
   schedule or equivalence to the engine's entering-faction refresh policy.
2. Expiry, terrain and poison consumers use a signed halfword index at
   process+`0x4c`. The target-list count is at `0x0203DFF8`; records start at
   `0x0203DCF8`, stride12, with slot byte2 and signed amount byte3. Read only
   count and the selected fields; do not export target buffers or coordinates.
   Lists are shared and reset, so a list is meaningful only with its observed
   builder/consumer generation, never merely because old entries remain.
3. The process header exposes script pointer, script PC, repeat callback,
   parent, sleep and lock count. The pool has64 records, stride`0x6c`.
   Spawn/teardown semantics support deriving child-lock relationships. A
   nonzero repeat pointer means a configured callback, not proof it executed.
4. Required-loss evidence can be narrowed to the selected death record's flag
   being `0x65`, its actual setting, and an actual request for event `08CA749C`.
   Observe these at `08079624`/its selected-record branch, `SetFlag`, and
   `0800AF5C`; do not infer them from a lord/class/name. The loss-event request
   is still not settled Game Over or return to a title screen.

The incbin-only process/event data remain incbin-only. This design avoids
exporting or reconstructing all their commands by observing execution directly.

## Driver correctness is the first hard gate

The eventual candidate is a sibling `condition-schedule-driver.c` and build helper, leaving existing
`build.mjs`, driver, session and observer paths unchanged. Link the same library,
with no debugger enablement, ROM patch, injected function call, register write,
forced return, changed event/phase state or changed RNG implementation.

The [pinned mGBA source](https://github.com/mgba-emu/mgba/tree/26b7884bc25a5933960f3cdcd98bac1ae14d42e2)
was checked:

- `src/gba/core.c`, blob `5401c1205d899a358eb65245f491fb96484abf00`, maps
  `core->step` to `ARMRun`.
- `src/arm/arm.c`, blob `37dfe726cf1de98ab66802c0588702d9ee7e5330`, shows
  `ARMRun` services due events before its instruction and then executes the
  prefetched ARM/Thumb instruction. `runFrame` uses a different loop boundary.
- `include/mgba/internal/arm/arm.h`, blob
  `f9eeafdb6dbfbf22b92b5bf3dc481597738512b2`, exposes the CPU state used by the
  existing isolated-call driver, including execution mode and event counters.
- `include/mgba/internal/arm/isa-inlines.h`, blob
  `ebda28e411f627c6cd1570aff6f29a3b79a60840`, defines PC refill and the
  **in-instruction** `_ARMPCAddress` helper.
- `src/gba/gba.c`, blob `26c2058ae7b00bc2c79ef83d346fb1aff2ab795c`, shows
  HALT, DMA blocking and early-exit behavior inside event service.
- `src/core/serialize.c`, blob `19b322503d2a8af37d57fdf72f490a876f8ab8b9`,
  and `src/gba/serialize.c`, blob `1079932be843d494181f804bfa291aee121706ea`,
  distinguish core-state serialization from named-state savedata/RTC extensions.

A naïve `PC before core->step` is **not** an executed-instruction witness: a
due event can redirect execution first. After service has returned and before
the next instruction, the pinned refill/step code places `prefetch[0]` at
**unsigned PC minus one instruction width**: Thumb2 bytes, ARM4 bytes. Execution
mode and CPSR.T must agree. `_ARMPCAddress` subtracts two widths and is for
in-instruction use after PC advancement; it must not be used at this boundary.
Match the mode, normalized address, prefetched opcode and reviewed anchor
predicate, including condition flags. Never treat a condition-failed ARM anchor,
or an untaken branch whose taken edge is required, as the intended execution.

Capture a candidate fact before stepping, but emit it **only after** the actual
instruction executes exactly once. If another due event, IRQ, early exit or
mode transition invalidates the candidate before execution, discard the
candidate and re-establish the boundary; never emit it speculatively. An
unmatched condition/anchor or uncertain execution fails proof. No ROM patch,
forced return or fake opcode may make the anchor match.

The driver must also preserve the original key-hold and frame-stop semantics.
For each requested frame, mirror the original `core->runFrame` frame-counter
and cycle-watchdog endpoints. Check those endpoints **after every returning
event-service call**, before servicing another event or executing an instruction.
Checking only after all pending events are drained can already overshoot. Match
HALT/DMA/early-exit handling rather than forcing instruction progress; compare
actual frame counters as well as requested counts. The event-service loop has a
separate 10,000,000-call per-run budget, not the instruction budget. Bound a
non-returning library call by the task-owned process/job deadline. Any stalled,
exhausted or uncertain path fails; no forced unhalt or timeout-success fallback.

The exact original command is keys once → `n` calls to `core->runFrame` → keys
released once. Preserve command grouping, zero-frame calls, key holds, release
points and setup/seed timing. Do not turn a held three-frame command into three
one-frame commands with release/repress edges. Reads/checkpoints do not advance
game time. A C loop collects facts in memory, not one IPC request per instruction.

### Three independent execution arms and state isolation

Every mandatory case must replay one frozen command/intervention stream in:

1. The **unchanged original driver**, using its existing `core->runFrame` path.
2. The sibling with observation disabled.
3. The sibling with observation enabled, including its required exact replay.

Agreement between arms2/3 alone cannot detect a shared stepping bug. Compare all
three at identical command/frame boundaries, before/after setup and seed writes,
and the terminal/control witnesses. Freeze the stream; a different observation
must fail rather than move the seed, insert keys or independently adapt an arm.
Match `idleOptimization=detect`, `audioSync=0`, `videoSync=0`, renderer/pixel-buffer
setup, pinned library/build options and original configuration-loading behavior.

The original driver already uses `mCoreSaveStateNamed`/`mCoreLoadStateNamed` with
`SAVESTATE_SAVEDATA | SAVESTATE_RTC`. **This is not a baseline-reset defect.**
Preserve that exact named-state path and flags. Do not substitute bare
`core->saveState`/`core->loadState`, whose core record is not the actual savedata
bytes. Start each arm/replay with the identical baseline and isolated, identical
savedata backing; no prior arm's SRAM effects may leak into the next arm. Loading
the authorized baseline between runs is not permission to restore or rewrite
savedata, RTC, flags or any game state mid-trace.

Internally compare core state **and the actual savedata bytes and RTC extension**,
including CPU registers/modes, prefetch, cycles, next events, pending interrupts,
DMA/HALT, video/audio and memory, rather than only unit/RNG/phase projections.
Use zero-initialized serialization buffers/new zero-filled output files in all
comparison paths. Named-state extension presence and length must also match.
Begin with exact byte equality. Any exceptional treatment of a source-proven
reserved/padding range needs a separate finite, versioned review with exact
offsets and proof that no guest-visible field is removed. There is no broad
host-metadata/nondeterminism exclusion, no ignoring RTC or SRAM differences and
no clock-changing intervention to manufacture equality. Unknown differences
block proof. Publish only equality booleans/checkpoint counts, never state/save
bytes, register vectors or their private comparison files.

Review requirements before accepting any runtime trace:

- Fake-core tests cover due events, IRQ redirection, ARM/Thumb switch, halt,
  same-frame multiple callbacks, nested calls, return-stack ambiguity, process
  slot reuse, callbacks during construction, frame counters, event-service
  exhaustion and a library call that does not return. No emulator is needed.
- Entry, normal return, tail transfer, abnormal exit and process teardown are
  distinct. Match invocations using source-reviewed anchors and stack-bank,
  privilege/exception context, original SP and return mode/address. Preserve
  suspended invocations across IRQ entry/return and ARM/Thumb interworking;
  address equality alone is not a return. Tail calls need an explicit reviewed
  transfer edge, not an invented new call/return. Teardown or an abnormal exit
  cannot be relabeled successful callback completion. Ambiguity fails closed.
- Eventual private execution must pass the three-arm comparison above for every
  mandatory case. Exact replay and numerical agreement alone do not cure a
  baseline/original-driver mismatch. This is not executed in the next fake-core
  package, and no equivalence success is presently claimed.
- Every complete trace declares continuous coverage from before the End Turn
  confirmation through its defined endpoint, with zero dropped facts, no fast
  forward through that interval, and no ignored unknown relevant blockers.

## Finite observation vocabulary

All addresses below are reader implementation constants/source links, **not
artifact fields**. Never expose general read ranges, breakpoint lists or a
register/ROM-dump command to the new observer.

| Executed boundary | Minimal derived fact |
| --- | --- |
| `0801539C`, `08018268`, `08015334`, `080153E0` | Current phase/turn, selected-unit ended/moved changes, transition/dispatcher entry and completion. |
| `08018300` entry/completion | Each selected packed status before/after; expiry queue slot IDs; barrier/torch must be zero in this package. |
| `08033084`, `080330A8`, `080330F4` | Expiry consumer token/index, selected action slot and actual clear/completion. Validate action-slot/queue-slot agreement rather than assuming it. |
| `08032E18`, `080242E8`, `08032F64` | Terrain queue generation, ordered slot/kind/amount records and each actual heal/cure commit. |
| `08032FB0`, `080243BC`, `08024A88`, `08033014` | Poison queue generation, allocated amounts, pre-commit bookkeeping boundary, consumer index and each HP result. Bookkeeping entry is not death. |
| `08000BE0` only while the observed poison builder is active | Three-word RNG before/after, raw returned u16 and allocation ordinal. No unrelated RNG history. |
| `080327FC`, `KillUnit` (`08017E90`) | Target slot, actual HP/status/dead/hidden/presence changes, invocation/completion, no death-intent substitution. |
| `08079624`, `SetFlag` (`080798E4`), `0802C1CC`, `08079704`, `0800AF5C` | Death-record selection category, actual flag65 change and recognized loss-event request, with their true order relative to HP and later targets. |
| Spawn `08004494`, linked-constructor boundary `080044DE`, locking spawn `080044F8`, teardown `08004528` | Only relevant process creation/end, verified parent/child relationships and lock changes. The linked-constructor boundary precedes its immediate callback dispatch. |
| Traversal `08004634`, interpreter `08004B84`, CALL `080048F8`, REPEAT setup `08004970`, blocking child `080049B8`, wait-existing `080049F4`, sleep `08004A84` | Relevant actual dispatch, wait and resumption boundaries, not all unrelated process activity. |

Do not record all process dispatches, flags, event scripts or RNG draws. The
table fixes the candidate source entry points; it is **not yet a complete hook
manifest**. Before a real driver is implemented, resolve every selected entry,
post-call/return, branch and constructor/teardown anchor to an exact pinned
address, expected execution mode/opcode, precondition, argument interpretation
and allowed effect/return relation. No wildcard function range or guessed
epilogue is allowed. Review that finite manifest together with the exact event
and error unions; an unresolved anchor blocks the linked driver, not permission
to add arbitrary tracing. Classify a process as
expiry/terrain/poison from its actual callback and verified argument/header,
not from an unreviewed script name. Known recovery/map-animation/blue/non-blue
script pointers may map to fixed enums. An unknown relevant child may get a
bounded opaque token, but an unexplained blocking edge leaves that gate open.

Assign process-instance tokens1..64 and invocation tokens1..256 in deterministic
observed chronological order. A reused pool slot gets a new lifetime/token.
Take a bounded pool census at trace start; only a lifetime positively present
there has origin `initial-census`. A process first recognized later is **not**
therefore preexisting: require a witnessed creation/parent linkage or mark its
origin `unresolved`. The pinned `SpawnProc` can execute the first callback before
returning, so a spawn-return-only hook misses this case. Retain bounded private
creation/lifetime ancestry until relevance is resolved, including such immediate
callbacks, or fail the required ancestry proof. Do not backdate a birth to its
first recognized callback. Late classification must preserve the witnessed
creation's real order. Script ordinals contain no pointer bits or pointer hash.
Verify pool alignment/range, parent/tree distinctions and at most64 live nodes;
keep at most64 retained lifetime records and16 relevant exported instances per
replay. Exhaustion, unresolved required origin, malformed/cyclic ancestry or
unprovable slot reuse makes the run partial, without widening those bounds.

The normalized fact has monotonic `sequence`, relative `frame`, finite `kind`
and a kind-specific exact payload. Same-frame facts are ordered by sequence.
Payloads use slot IDs, phase/turn, queue generation/index, condition nibble/
duration, bounded HP, booleans, three u16 RNG words, small tokens and bounded
amounts. No free text, arbitrary arrays/objects, raw flags, addresses, names,
error strings, filenames, screenshots, source snippets or encoded byte blobs.
Keep full unit/terrain/equipment anchors only at setup and terminal checkpoints;
intermediate facts are typed deltas, not repeated whole-world snapshots.

### Exact finite unions before a driver

The schema package must encode a closed tagged union, with exact keys for each
variant. No generic `data`, optional arbitrary metadata, caller-selected field
name, raw-address hook or fallback string is permitted. Its initial variant set
is:

- `invoke`: hook enum from the reviewed manifest, invocation token, process
  token or null, and edge `enter`, `return`, `tail-transfer` or `abnormal-exit`.
  Tail transfer names a second manifest hook; it is not normal completion.
- `queue-built`: owner `expiry`, `terrain` or `poison`, generation, and at most8
  ordered `{slot, kind, amount}` entries. Kind is `expiry`, `heal`, `cure` or
  `poison`; expiry amount0, cure amount-1, heal amount0..127 and poison amount1..3.
  Expiry/poison owners accept only their own kind; terrain accepts heal/cure.
- `queue-cursor`: owner, generation, process token and index0..8. Generation is
  per-owner1..8, advances only on a witnessed build/reset, and cursor/entries
  must refer to the same generation; index cannot exceed its actual count.
- `unit-change`: slot, field and before/after. Field is exactly `hp`, `status`,
  `duration`, `ended`, `moved`, `dead`, `hidden` or `present`; numeric and boolean
  fields have separate exact schemas. No raw unit flags.
- `phase-change`: before/after faction and before/after turn.
- `poison-rng`: invocation, allocation ordinal, three-u16 before/after states
  and actual returned u16. The associated active poison builder is required.
- `process-origin`: token, origin `initial-census`, `witnessed` or `unresolved`,
  and parent discriminated as root-tree0..7, another token or unresolved.
- `process-change`: token and one exact subtype: `ended`; `lock` with byte
  before/after; `sleep` with signed-halfword before/after; or `resumed` with the
  executed manifest hook. An endpoint alone cannot manufacture a resume.
- `loss-record`: slot and selection `none`, `flag65` or `other`; `loss-flag`:
  boolean before/after for flag65 only; `loss-request`: the single recognized
  loss-event enum and selected slot or null when source attribution is absent.
- `census`: faction, character-present count and builder-eligible count0..63.

Each fact also has only the common `sequence`, `frame` and `kind` keys. An
invocation carries no extra payload; queue/unit/phase changes are their own
typed variants. The hook enum, corresponding in order to the source table, is
`phase-finalize`, `refresh`, `phase-transition`, `phase-dispatch`, `countdown`,
`expiry-init`, `expiry-clear`, `expiry-advance`, `terrain-init`, `terrain-build`,
`terrain-commit`, `poison-init`, `poison-build`, `death-predict`, `poison-commit`,
`next-rn`, `condition-hp`, `kill-unit`, `death-event`, `set-loss-flag`, `loss-check`,
`loss-trigger`, `request-event`, `spawn`, `spawn-linked`, `spawn-locking`,
`teardown`, `proc-traverse`, `proc-dispatch`, `proc-call`, `proc-repeat`,
`proc-child-block`, `proc-wait-existing`, `proc-sleep`. The schema/kernel can
test these symbolic hooks without a real emulator. Their exact machine-anchor
manifest, including return/branch sites, still requires review before a driver.

The sole per-run failure-code union is `pin-mismatch`, `fixture-invalid`,
`phase-survival`, `seed-window`, `source-anchor`, `anchor-condition`,
`step-uncertain`, `invocation-mismatch`, `origin-unresolved`, `unknown-blocker`,
`invalid-read`, `queue-mismatch`, `rng-mismatch`, `terminal-incomplete`,
`replay-mismatch`, `equivalence-mismatch`, `savedata-mismatch`, `rtc-mismatch`,
`padding-unsupported`, `event-budget`, `instruction-budget`, `frame-budget`,
`fact-budget`, `process-budget`, `invocation-budget`, `byte-budget`,
`deadline`, `schema-invalid` or `path-invalid`. Publication failures use only
the last two or `byte-budget`; never echo an exception's text or path.

The equivalence result has exact boolean fields `originalEqualsUntraced`,
`originalEqualsTraced`, `untracedEqualsTraced`, `savedataCompared`, `rtcCompared`,
plus bounded `checkpointCount`; it is null until the comparison is completed.
Complete status requires every equality true and the prescribed checkpoints,
not a caller-provided success label. No padding-exclusion profile is approved.

**Repeated no-change callbacks still count.** Every relevant invocation/return,
including a wait with no changed scalar, consumes the same fact/invocation budget
as any other occurrence. Counting only state changes would invent coverage.
A 240-frame wait can exceed256 facts or tokens, especially with several related
processes. The initial kernel must detect that and return partial/nonzero; no
silent coalescing, dropped repeats, token reuse or raised cap is allowed. No
summary encoding is approved by this plan. A later lossless summary needs its
own finite reviewed schema that reconstructs every occurrence/order/frame and
invocation identity, plus an explicit bounds decision. Until then, fake-core
budget-failure tests are valid progress, not readiness for a real trace.

## Five mandatory cases, no adaptive substitute mechanics

Use baseline player slots1..4, whose identities and plain equipment are retained
in the accepted promotion report. Revalidate them on the runner. Require four
living, present, deployed, on-map units, no rescue links/carrying, no fog,
barrier/torch or unsupported statuses, ordinary effective HP and distinct cells.
Inventory/class/character/coordinates/flags remain untouched. Read all63 slots
per faction only to validate occupancy/eligibility and absence of extra affected
targets; export aggregate census counts and the four selected unit projections.

Allowed setup writes are only selected current HP, packed poison status and
their existing terrain cells. Record every before/after field, including no-op
assignments separately from actual writes. Use the same table-selected positive
healing/cure terrain rule as the existing observer, checking all selected cells
are distinct. Use plain terrain1 elsewhere. Do not alter class, equipped item,
stats, deployment/faction, event records, flags, turn or phase to make a case fit.

| Case | Controlled setup and mandatory distinguishing proof |
| --- | --- |
| `control-phase-cycle` | No setup writes and no seed. Trace the baseline's actual phase cycle, refresh callbacks and empty-green boundary. Capture eligible/present counts separately. |
| `mixed-order` | Slots1/2: plain poison duration3, HP at least4; slot3: plain poison duration1; slot4: wounded poison duration3 on heal/cure terrain. Require distinct countdown/clear facts, per-slot terrain commits, exactly two poison allocations in slot order and both amounts allocated before the first poison HP commit. |
| `terrain-per-unit` | Slots1/2: wounded poison duration3 on heal/cure terrain; slot3: full effective HP with poison duration3 on the same terrain kind; slot4: wounded plain no status. Require queue `[1 heal, 1 cure, 2 heal, 2 cure, 3 cure]`, not heal-all/cure-all; no heal target for full-HP slot3 and no poison allocations. |
| `early-lethal-later-survivor` | Slots2/3: plain poison duration3, HP1/HP4; slots1/4 unchanged plain/no status. Require two preallocated amounts, actual early HP0+DEAD, later target commit and positive queue completion followed by stable unlocked player control. Select slot2 only if the actual death route is not required-loss; otherwise the fixture is unsuitable, not permission to change flags or choose an arbitrary replacement. |
| `required-lethal-later-target` | Slots1/2: plain poison duration3, HP1/HP4; slots3/4 unchanged plain/no status. Treat slot1 as a **candidate** required unit until the actual selected death record/flag65/event request proves it. Determine whether the later target commits before/after a loss request, the queue drains, or the queue is positively terminated. Do not prescribe the answer. |

These are plausible fixtures, not already verified routes. Survival of the
intervening enemy/green phases with the exact selected HP/status/terrain state,
the untouched countdown/seed window and slot2's actual non-required death route
are positive runtime prerequisites. The historical single-slot success does
not prove any of them. A changed HP/status, missing window, unexpected target
or required-loss classification makes that case partial. Do not relocate units,
change flags or substitute another unit to rescue it without separate review.

Reconstruct setup and all queue expectations independently in the validator.
For wounded cases use effective maximum minus5, requiring sufficient HP and a
positive distinguishable gross heal. Full HP means equipped-effective maximum.
The reviewed maxHP-minus5 setup on the retained10% terrain produces heals1/3
at the relevant baseline maxima; it does **not** reach the HP ceiling. This
package therefore makes no runtime clamp-boundary claim. Clamping remains a
source/pure-helper fact; no near-full HP case is silently substituted.
Current retained equipment has zero HP bonus. These cases validate arithmetic at
that boundary only. A nonzero equipped-HP-bonus runtime case is **not** silently
added by injecting equipment; keep it source-only and guard it out of the first
live condition profile until a separately reviewed fixture exists.

### Seeding and phase inputs

Prefer the existing proven map-menu route: cursor(0,0), A, Down four times, A.
Keep the existing bounded precondition continuation sequence of at most12 A
candidates then one START, each after240 continuously locked frames in player
turn2. All keys, holds and pre-input projections must be recorded and replayed.
Do not silently rediscover another route or call the phase function.

For each poison-allocation case, allow one six-byte RNG seed at the existing
first unlocked-player-turn2 window **only if** every selected unit still has
its exact supplied HP/status/duration and no selected player countdown/build
entry has occurred. Require same-frame before/after projections and no other
mutation. If that window is absent, fail rather than seed after allocation.
Use seed `[32, 0, 21846]`: the pinned recurrence gives successive u16 returns
`43693, 1365`, amounts3 then1, and states `[43693,32,0]` then
`[1365,43693,32]`. This distinguishes slot allocation. No seed is needed in
the control or all-cured terrain case. Unexpected additional RNG use during the
poison builder, or mismatched caller/allocation facts, fails proof.

There are no setup writes after that isolated seed. In either lethal case,
permit at most one separately recorded START after240 sustained locked frames
with the predicted-lethal target still alive at original HP, duration2, and the
complete expected post-build RNG state. This extends the already accepted
normal-input hypothesis to the bounded two-target fixture; it is not proof of
which dialogue waited. No repeated post-build button search or forced event end.
Trace every held-key frame, not only its final sample.

Each run reloads the original baseline independently. Replay the complete setup,
route, intervention, trace and terminal witness exactly. Do not replay a saved
post-allocation state in place of the scheduling interval.

## What closes each gate

- **Decrement/expiry:** a completed decrement invocation observes active poison
  with duration0 and a corresponding expiry target, followed by an executed
  clear on that slot. Source already proves the operations are distinct; the
  trace supplies their actual schedule and any recovery child completion.
- **Per-unit terrain:** actual builder output and ordered consumer commits agree
  with the per-unit queue, including full-HP omission and no poison on cured slots.
  A queue snapshot proves allocation, not that its entries were all applied.
  These wounded fixtures do not independently test healing clamping.
- **Allocate before HP:** poison-builder entry/completion, its two exact NextRN
  invocations and resulting whole queue precede both damage commits in sequence.
  Queue amounts and current HP are separate facts. A later target's HP must not
  be frozen at builder time or replaced with a forecast result.
- **Early death:** retain later allocation even while the early target's child
  blocks. Require early death, later survivor commit, consumer index completion,
  child release and parent resumption. HP0 alone is insufficient. A timeout does
  not prove an abort, and a missing later commit is not an accepted stop policy.
- **Required death:** record actual loss flag/event and HP/death/queue order,
  allowing the event to occur before HP commit if that is what executes. Accept
  only positive queue drain or positive queue-process termination attributable
  to the observed loss route through an executed parent/caller relationship or
  a reviewed teardown path. Co-occurrence of an event request and process end
  does not prove causality. If the queue remains locked/unresolved at the bound,
  retain a partial report and keep required-condition-death integration blocked.
  Event request, queue termination, stable death and settled Game Over remain
  separate claims; this package does not require or claim title-screen proof.
- **Faction/empty boundary:** continuous executed transition/dispatcher facts
  distinguish brief red/green phases from absent ones. Zero green character
  presence proves only that natural empty-green case. Nonempty red with no
  conditions is not red-condition evidence. No green units, empty-red fixture,
  all-empty encounter or turn999 mutation is fabricated.
- **Refresh:** actual `08018268` entry/completion and selected action-bit changes
  are located relative to transition and conditions. Absence of a changed bit
  on an already-ready unit is not absence of a refresh invocation.

The first eligible live profile, if later reviewed, must match the proven scope:
player conditions, no fog/carriers/away/unmodeled deployment, no equipped HP
bonus, and only the faction occupancy combinations actually accepted. Red/green
condition schedules, non-blue deletion, other empty-phase patterns and required
deaths remain guarded unless their own gates close. Source-local support cleanup
does not become complete support/death/event support through this probe.

## Bounds, partial results and private CI

Proposed new report: `fe7-condition-schedule-observations.json`, kind
`fe7-condition-schedule`, schema1, **192 KiB including newline**, five exact case
IDs, two runs each. Preserve all existing report caps and paths unchanged.
Those are the two recorded traced replays; the original and untraced comparison
arms additionally execute the same frozen stream without additional trace
artifacts. All arms/replays count toward the unchanged job deadline and must
start from isolated identical named-state/savedata/RTC inputs.
Per run: at most10,000 relative frames, 256 normalized facts,16 relevant process
instances, four selected units, eight derived queue entries per generation,
eight nested tracked invocations, and an independently bounded instruction
budget initially500,000,000, plus the separate 10,000,000 event-service-call cap.
Process lifetime records are capped at64 and invocation identities at256;
no-change repeated calls consume these budgets. No budget is increased
automatically. The final
report byte limit is independently enforced; hitting it produces failure, not
truncation, compression tricks, another file or a raw fallback. A private pilot
must establish that the sibling fits the existing30-minute job limit.

Use exact-key validation, safe integer/enum domains, replay equality, contiguous
sequences, ordered generations/indices, intervention reconstruction and positive
claim-specific gates. `complete` requires all five requested cases and every
mandatory witness, including driver equivalence and terminal evidence. No
optional/skipped case can make the package complete. A valid `partial` report
can preserve bounded positive facts with a finite failure stage; observer exit
remains nonzero. Do not print arbitrary exceptions, raw IPC or read results to
CI logs. The new driver must emit only allowlisted facts/error codes; private
temporary logs must never become an upload alternative.

The eventual publisher must bound **both input bytes and serialized output** to
192 KiB including the sole trailing newline. Accept only the exact reviewed
input/output paths and ordinary files; reject symlink files or directory
components, unexpected existing output entries and a nonempty output directory.
Create the single output exclusively, never overwrite or append, then verify
that it is the directory's only file. Malformed/oversize reports cannot fall
back to another path, extension, archive, log or partial raw copy.

Keep living cases stable for at least120 frames on the settled player turn2
with full expected state, no active condition queue/blocker, and an actual
normal-input select/cancel control witness on a living ally. It must restore
the same state and RNG, using the existing promotion witness's genuine fresh
HIDDEN selection rule. For the required-lethal case, use its distinct positive
queue/loss endpoint and stable120-frame death proof; never substitute that gate
for the original conditions observer's unlocked completion requirement.

Proposed wiring, **subject to separate parent review**, is an independent tenth
job `observe-condition-schedule`, depending only on `validate-reports`. Keep all
nine existing jobs byte-for-byte unchanged. Add exactly one new sanitizer/name/
path mapping, not a broader existing glob or second file in an existing job:

- Input: `.local-reference/fe7-us/condition-schedule-observations.json`.
- Output: `condition-schedule-report/fe7-condition-schedule-observations.json`.
- Artifact name: `fe7-condition-schedule-sanitized-observations`.
- Private/same-repository gate, `contents: read`, nonpersisted credentials,
  Ubuntu24.04/Node22, no new cache/permissions, original ROM/library pins,
  original baseline checks,30-minute timeout, three-day retention and no active
  run cancellation remain identical to the existing contract.
- Sanitizer runs conditionally under `always()` if the exact input exists;
  upload requires sanitizer success and the single exact file, missing-file
  error enabled. Partial evidence never masks a failed observer.
- Unconditional cleanup removes the ephemeral reference directory, sibling
  driver outputs and its output directory. No ROM, source, log, state, save,
  screenshot, register buffer or process data is uploaded.

If an additive tenth exact mapping is not approved, stop at the reviewed package;
do not repurpose another job's accepted artifact. Extend the conservative gate
and its exact job-count tests together only after review. Keep all three
`ci-observation-baseline.json` acceptance fields **null**. Existing nine-job
acceptance is not ten-job acceptance; complete exact-head execution, sanitized
report review and head/base/merge verification belong to the parent.

## Implementation sequence and handoff

1. Review this corrected document and finite contracts, especially the three
   execution arms, event endpoints, savedata/RTC isolation, repeated-callback
   accounting and five-case prerequisites. No production/observer/workflow
   change accompanies this plan.
2. The **first future implementation is only new finite schema/validator and
   fake-core witness-kernel files with synthetic tests**, after parent approval.
   No linked driver, session adapter, ROM reader, emulator build, reference
   execution or workflow wiring is in that package. Test exact unions, raw/extra
   fields, same-frame order, condition-failed anchors, IRQ/interworking returns,
   constructor-time callbacks, false ancestry, partial reports, lossless counting
   of repeats, every independent cap and frame-end checks after each service
   call. Fake cases must show that a 256-fact cap fails rather than hiding a
   longer wait. Schema tests also cover input/output byte limits and exact-path/
   symlink rejection before any eventual publisher is allowed.
3. Independently review that package and the complete finite machine-anchor
   manifest. Only a later explicitly assigned package may implement the actual
   reader/sibling driver/session adapter/publisher. Repeat-capacity or anchor
   ambiguity remains a blocker; do not weaken coverage or change caps to get a
   green result. No unknown observer behavior selects gameplay mechanics.
4. Parent separately reviews workflow/gate mapping and private pilot execution.
   Inspect only the bounded report. A partial pilot identifies the next exact
   blocker; it does not authorize new setup writes, more inputs or raw uploads.
5. After full exact replay, write an acceptance schedule listing **observed
   ordered stages and blocking edges**, their source-local rationale, scope and
   unresolved gates. Update P1 only to that depth. Do not implement P3 merely
   because the new observer job is green.

Validation for this design: repository/reference/source inspection, relative
link existence, whitespace checks and pure arithmetic verification of the two
documented seed transitions only. No gameplay, observer or CI code was
modified; no tests, emulator/browser execution, CI dispatch or push was performed
by this worker. The referenced browser-harness skill is absent in this image;
that does not authorize retrying local execution. Parent owns publication of
this one-file documentation commit and all central release records.
