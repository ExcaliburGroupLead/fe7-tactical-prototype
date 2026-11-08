# Observe the bounded FE7 condition schedule

Status: **design for parent review, not implemented or executed**, November 8,
2026. This is the next evidence package for
[P1 of the shared-condition plan](../shared-condition-phase-implementation-plan.md#p1-close-the-minimum-reference-schedule-live-dependency).
It does not enable conditions, change phase receipts, select authored mechanics,
or establish final acceptance. The initial checkout was
`71c4906b0522ebf9e0ba81e9794ff48aca3dd4e5` on
`codex/phase-transaction-continuation`, private draft PR6. Concurrent P0b changes
are outside this document's ownership.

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

Implement only after review of this plan. First review the reader, driver
semantics and sanitizer with synthetic tests; then let the parent review exact
CI wiring. No local browser/emulator execution, new reference inputs, direct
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

Use a sibling `condition-schedule-driver.c` and build helper, leaving existing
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

A naïve `PC before core->step` is **not** an executed-instruction witness: a
due event can redirect execution first. The sibling must reproduce the pinned
event-service boundary before observing the next instruction, then execute that
instruction exactly once through the normal step API. Verify ARM/Thumb pipeline
PC normalization against the pinned prefetch/refill implementation; do not guess
`PC-2`/`PC-4`, execute prefetched data as code, or sample before a pending IRQ.
If this cannot be established without changing emulator semantics, stop and
return a driver blocker. Do not switch to a software breakpoint that patches ROM.

The driver must also preserve the original key-hold and frame-stop semantics.
Service a frame-boundary event before deciding whether the requested frame count
has finished; avoid the extra instruction that a plain `core->step` loop can
execute after the boundary. Test no-trace and trace paths at the same emulated
boundary. Wall-clock timing, IPC requests and diagnostic reads must not advance
game time. A C loop collects facts in memory; do not send one IPC request per
instruction or log every instruction.

Review requirements before accepting any runtime trace:

- Fake-core tests cover due events, IRQ redirection, ARM/Thumb switch, halt,
  same-frame multiple callbacks, nested calls, return-stack ambiguity, process
  slot reuse, frame counters and budget exhaustion. No emulator is needed.
- Entry and completion must be distinct. Use reviewed post-call/epilogue anchors
  or a bounded invocation stack with original stack-pointer/return checks.
  Entry alone never means the callback or blocking child completed.
- Run one private CI equivalence check from the same baseline/input stream with
  trace enabled and disabled, comparing internal full-state digests at identical
  canonical boundaries as well as exported unit/RNG/phase projections. Exclude
  only identified nondeterministic host metadata, never game memory. Publish
  only equality/count facts, not savestate data. If exact boundary equivalence
  fails, the probe is partial; numerical agreement alone does not cure it.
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
| `080327FC`, `KillUnit` | Target slot, actual HP/status/dead/hidden/presence changes, invocation/completion, no death-intent substitution. |
| `08079624`, `SetFlag`, `0802C1CC`, `08079704`, `0800AF5C` | Death-record selection category, actual flag65 change and recognized loss-event request, with their true order relative to HP and later targets. |
| `SpawnProc`, `SpawnProcLocking`, teardown `08004528`, relevant proc dispatch/wait boundaries | Only tracked condition/phase processes, their relevant children/ancestors, creation/end, lock/sleep changes and actual parent resumption. |

Do not record all process dispatches, flags, event scripts or RNG draws. Resolve
`SetFlag` and process-dispatch handler addresses from the same pinned source and
review the finite constant table before implementation. Classify a process as
expiry/terrain/poison from its actual callback and verified argument/header,
not from an unreviewed script name. Known recovery/map-animation/blue/non-blue
script pointers may map to fixed enums. An unknown relevant child may get a
bounded opaque token, but an unexplained blocking edge leaves that gate open.

Assign process-instance tokens1..64 and invocation tokens1..256 in deterministic
first-observed order. A reused pool slot gets a new token; a process existing at
trace start is explicitly `preexisting`, not a witnessed spawn. Script identity
can have a separate ordinal, but never carries pointer bits or a pointer hash.
Verify pool alignment/range, parent/tree distinctions and at most64 live nodes.
Export only relationships needed for the selected stages, with at most16 relevant
instances per replay. Unknown/malformed/cyclic ancestry fails closed.

The normalized fact has monotonic `sequence`, relative `frame`, finite `kind`
and a kind-specific exact payload. Same-frame facts are ordered by sequence.
Payloads use slot IDs, phase/turn, queue generation/index, condition nibble/
duration, bounded HP, booleans, three u16 RNG words, small tokens and bounded
amounts. No free text, arbitrary arrays/objects, raw flags, addresses, names,
error strings, filenames, screenshots, source snippets or encoded byte blobs.
Keep full unit/terrain/equipment anchors only at setup and terminal checkpoints;
intermediate facts are typed deltas, not repeated whole-world snapshots.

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

Reconstruct setup and all queue expectations independently in the validator.
For wounded cases use effective maximum minus5, requiring sufficient HP and a
positive distinguishable gross heal. Full HP means equipped-effective maximum.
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
  with the per-unit queue, including full HP, clamp and no poison on cured slots.
  A queue snapshot proves allocation, not that its entries were all applied.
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
Per run: at most10,000 relative frames, 256 normalized facts,16 relevant process
instances, four selected units, eight derived queue entries per generation,
eight nested tracked invocations, and an independently bounded instruction
budget initially500,000,000. No budget is increased automatically. The final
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

1. Review this document, especially the instruction-event boundary, five-case
   scope, extra derived process facts and proposed additive job. No production
   observer/workflow change accompanies this plan.
2. In new files only, implement the finite reference reader, sibling driver,
   driver/session adapter, report schema/publisher and synthetic tests. Record
   all hook addresses/semantics against pinned source. Test malformed pointers,
   raw/extra fields, changed case/seed, reversed/same-frame order, missing child
   completion, reused process IDs, unrelated RNG attribution, partial reports,
   future schemas, oversize input/output and symlink/path attacks.
3. Independent review must reject any remaining execution-coverage ambiguity.
   An unexplained observer limitation is not a reason to relax a gameplay gate.
4. Parent separately owns workflow/gate mapping and private pilot execution.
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
