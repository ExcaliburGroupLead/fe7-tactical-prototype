# Audit the FE7 condition witness anchors

Status: **static source audit only; the real machine-anchor manifest remains
incomplete**, November 8, 2026. Owned path: this document only. Starting branch
`codex/phase-transaction-continuation`, PR6, HEAD
`a089dae043b9fd07d0bbde9d171019357e582fcf`. The parent owns publication and the
central implementation record. No reader, driver, producer, workflow, publisher,
reference execution or live condition change is made or authorized here.

Read with the [observation plan](fe7-condition-schedule-observation-plan.md) at
`24283957b93c27ee365c03119e426f061d493c38`, the
[synthetic implementation record](fe7-condition-schedule-implementation.md), and
[earlier source-order review](fe7-conditions-source-order-review.md). The synthetic
package is independently cleared within its model-only scope. This audit does
not turn its manually supplied effects or five-case report fixtures into a real
producer. Current CI is blocked before runner allocation; no retry or account
investigation was performed.

## Findings that change the next implementation step

Independent read-only review of immutable `67ba979cad4b56728d9c3ed95ad2632e9463113a`
(document blob `cf1c14be6845d8afc4e7e794c034ecbbea632434`) found no must-fix
within this static audit's scope. All 34 entry/return rows and the cited
constructor, teardown, queue, selected-record and flag-store addresses were
checked against the pinned sources. Both proposed synthetic corrections below
are supported, subject to their coordinated model/test plan and independent
implementation review. This is not clearance for a real reader or runtime proof.

1. Function entries and ordinary return instructions below are source-verified.
   They are not a complete execution witness. Literal opcode checks, dynamic
   dispatch/trampoline edges, selected command bindings and relevant exception
   paths still need review. No unknown branch is approved instrumentation.
2. A process is linked **before** its constructor runs the interpreter. A locking
   spawn increments its parent's lock **after** that interpreter returns, and
   does not increment it if the new process already ended. Birth, configured
   callback, executed callback and acquired lock are four different facts.
3. A callback can call `Proc_End` on itself and then return normally. Actual
   lifetime end can therefore precede return of still-open callback/interpreter
   invocations. The current synthetic prohibition on that sequence is a model
   restriction, not a supported real FE7 path.
4. Expiry clears the **action slot**, while its recovery call uses the selected
   **queue slot**. Poison's HP commit uses the queue slot, but its later chapter
   checks use the action slot. Equality and its executed binding must be proven.
5. `08004A84` decrements sleep; it does not install sleep. Setup is `08004AA0`.
   Lock zero, sleep zero and traversal entry do not establish parent resumption.
6. The death-event argument is a **character ID**, not a unit slot. Primary and
   fallback selected records have different layouts. A later global loss check
   has no unit argument; coincidence with a prior death cannot supply attribution.
7. mGBA raw CPU cycles are not a monotonic clock, and `earlyExit` is cleared
   before event service returns. The fake fields are not a direct real adapter.
   Original frame/watchdog endpoints must remain separate from instruction caps.

## Evidence identities and the meaning of VERIFIED

FE7 source commit: `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`.
The existing baseline remains FE7 US Eliwood Normal, ROM SHA-1
`c735fdbb9e8abe19e0c6a44708df19acc962e204`; no ROM was opened for this audit.
These existing pinned files were read through the connected GitHub read tools.
Full blob text, rather than an empty/truncated file preview, supplied the assembly
line citations. Commit-path metadata confirmed the FE7 blob identities.

| Citation | Existing pinned file | Git blob |
| --- | --- | --- |
| C | [asm/code.s][C] | `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3` |
| C1 | [asm/code_1.s][C1] | `5967caa0d4a332d30ff0f5daa096c95fc452fb00` |
| P | [include/proc.h][P] | `d6405d19e6e4a89b743f15c4f1a70041fc9cdd4f` |
| D | [asm/data.s][D] | `bb3100bc4e9dfe0b2ecc22cff5de7887606aaa9d` |
| MC | [mGBA src/gba/core.c][MC] | `5401c1205d899a358eb65245f491fb96484abf00` |
| MA | [mGBA src/arm/arm.c][MA] | `37dfe726cf1de98ab66802c0588702d9ee7e5330` |
| MH | [mGBA include/mgba/internal/arm/arm.h][MH] | `f9eeafdb6dbfbf22b92b5bf3dc481597738512b2` |
| MI | [mGBA include/mgba/internal/arm/isa-inlines.h][MI] | `ebda28e411f627c6cd1570aff6f29a3b79a60840` |
| MG | [mGBA src/gba/gba.c][MG] | `26c2058ae7b00bc2c79ef83d346fb1aff2ab795c` |

All mGBA references use commit `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`
(0.10.5), not a moving branch. Serialization pins/requirements remain those in
the observation plan; serialization was not re-audited here.

**VERIFIED** below means an instruction, argument use or control edge is visible
in these pinned sources. It does not mean that the instruction executed in FE7,
that a runtime address/opcode was matched, or that a containing incbin script was
reconstructed. **UNRESOLVED** means a future reader must fail that proof until
the specified binding is established. No raw source file, ROM/script bytes,
register vector, process dump or state file is included in this change.

D:3–5 contains an incbin covering ROM offsets `B857F8..CF0CD0`. It includes the
relevant process scripts, interpreter handler table and event/flag-mask records.
Their names/pointers do not supply their contents. Numeric `gProcs` resolution
and `_call_via_r1`/`_call_via_r2` trampoline definitions are not established by
the audited files. Do not fill those gaps with conventional addresses.

## Source-verified entries and ordinary returns

Every entry in this table is declared `thumb_func_start`; all listed return
instructions are Thumb `BX`. Addresses are normalized instruction addresses,
without a function-pointer Thumb bit. Interior addresses were checked against
the source's address labels, counting Thumb instructions as 2 bytes and `BL` as
4 bytes, including literal-pool alignment. This is a source-address check, not
an assembled-image or ROM-byte comparison.

Entry shorthand: `P0` = `push {lr}`; `P4` = `push {r4,lr}`;
`P45` = `push {r4,r5,lr}`; `P456` = `push {r4,r5,r6,lr}`;
`P4567` = `push {r4,r5,r6,r7,lr}`; `P7` = `push {r7,lr}`.
These are expected source instructions, **not** an approved literal-opcode
manifest. A future manifest must supply and independently verify every exact
encoding, predicate and transfer operand before using it.

| Symbolic hook | Entry / instruction | Actual ordinary return instruction | Source lines |
| --- | --- | --- | --- |
| phase-finalize | `0801539C` P0 | `080153C2` BX r1 | C:7339–7357 |
| refresh | `08018268` P456 | `080182EE` BX r0 | C:13833–13912 |
| phase-transition | `08015334` P0 | `08015374` BX r0 | C:7278–7319 |
| phase-dispatch | `080153E0` P4 | `0801542E` BX r0 | C:7378–7421 |
| countdown | `08018300` P4567 | `080183E6` BX r0 | C:13915–14035 |
| expiry-init | `08033084` P4 | `080330A4` BX r0 | C:69566–69584 |
| expiry-clear | `080330A8` P4567 | `080330EE` BX r0 | C:69587–69621 |
| expiry-advance | `080330F4` P4 | `08033112` BX r0 | C:69624–69641 |
| terrain-init | `08032E18` P4 | `08032E44` BX r0 | C:69258–69281 |
| terrain-build | `080242E8` P4567 | `080243B2` BX r0 | C:38912–39010 |
| terrain-commit | `08032F64` P45 | `08032FAE` BX r0 | C:69425–69462 |
| poison-init | `08032FB0` P4 | `08032FE4` BX r0 | C:69465–69490 |
| poison-build | `080243BC` P4567 | `0802442C` BX r0 | C:39013–39071 |
| death-predict | `08024A88` P4567 | `08024ADC` BX r0 | C:39908–39949 |
| poison-commit | `08033014` P456 | `0803307C` BX r0 | C:69515–69563 |
| next-rn | `NextRN`, `08000BE0` P7 | `08000CA6` BX r1 | C1:4–107 |
| condition-hp | `080327FC` P456 | `08032834` BX r0 | C:68451–68478 |
| kill-unit | `KillUnit`, `08017E90` P0 | `08017EB4` BX r0 | C:13335–13356 |
| death-event | `08079624` P456 | `08079700` BX r0 | C:214051–214154 |
| set-loss-flag | `SetFlag`, `080798E4` P0 | `080798F6` BX r0 | C:214476–214487 |
| loss-check | `0802C1CC` P0 | `0802C1E2` BX r0 | C:55526–55540 |
| loss-trigger | `08079704` P0 | `08079728` BX r0 | C:214157–214177 |
| request-event | `0800AF5C` P0 | `0800AF66` BX r1 | C1:21872–21878 |
| spawn | `SpawnProc`, `08004494` P456 | `080044F6` BX r1 | C1:7586–7635 |
| spawn-linked | `080044DE`, adds r0,r5,#0 | **Interior observation**, no independent return | C1:7622–7624 |
| spawn-locking | `SpawnProcLocking`, `080044F8` P0 | `08004524` BX r1 | C1:7638–7663 |
| teardown | `08004528` P456 | `08004582` BX r0 | C1:7666–7713 |
| proc-traverse | `08004634` P45 | `0800468E` BX r0 | C1:7831–7879 |
| proc-dispatch | `08004B84` P45 | `08004BCA` BX r0 | C1:8687–8725 |
| proc-call | `080048F8` P0 | `0800490A` BX r1 | C1:8285–8295 |
| proc-repeat | `08004970`, ldr r1,[r0,#4] | `0800497C` BX lr | C1:8357–8365 |
| proc-child-block | `080049B8` P4 | `080049D2` BX r1 | C1:8402–8416 |
| proc-wait-existing | `080049F4` P4 | `08004A18` BX r1 | C1:8437–8458 |
| proc-sleep | `08004A84` P0 | `08004A9C` BX r0 | C1:8525–8539 |

The table does not assign successful completion to arrival at an epilogue or
to an observed PC value. Completion requires the return instruction to execute,
restore the expected continuation/mode and original SP in the correct bank and
privilege context, and match the unique active invocation. In particular,
`spawn-linked` must not create a synthetic function invocation using stale LR.

### Invocation, transfer and exception boundaries

**VERIFIED:** Normal returns above pop the saved LR into the named register
(or use LR for the leaf `proc-repeat`). Capture the entry SP/LR before the entry
push; capture the actual BX operand and post-execution boundary at return.
`NextRN` preserves its numeric result in r0 through BX r1. Many other functions
pop their return address into r0, so r0 at their return is not a semantic result.

**UNRESOLVED:** No tail-transfer edge is approved by this audit. A `B` to a local
epilogue is not a tail call, nor is every indirect `BX` a return. CALL dispatch
at `08004902`, repeat dispatch at `08004672`, interpreter dispatch at `08004BBC`
and end-callback dispatch at `08004556` call `_call_via_r2`/`_call_via_r1` with
dynamic targets. Their call sites and loaded target registers are verified;
the trampoline machine bodies and complete admissible target sets are not.
The interpreter's signed command index selects an incbin table at `08B858A4`
(C1:8701–8720). P:18–45's enum does not independently prove that table's mapping.
Unknown relevant targets, unmatched tail edges or ambiguous returns must stop
proof, not become generic successful callbacks.

The private invocation record needs only hook/token, relevant process lifetime,
entry SP, original continuation/mode, bank/privilege and bounded exception
context. Retain only the scalar operands needed at the reviewed edge. Do not
export these addresses, registers or the call stack. Ended process lifetime and
still-returning invocation identity must not be conflated or reused.

## mGBA pre-step and actual execution contract

**VERIFIED:** MC:732–734,1405–1407 bind `core->step` to `ARMRun`. MI:73–90's
refill leaves `prefetch[0]` at the target and PC one instruction width ahead;
MA:200–225 consumes it and advances PC before dispatch. Thus, after event
service and before the next instruction, use unsigned **PC−2 for Thumb or PC−4
for ARM**. MI:121–127's `_ARMPCAddress` subtracts two widths and is an
in-instruction helper, not this boundary. Mode and CPSR.T must agree; MI:97–113
updates both and makes events immediately due when changing mode.

MA:228–237 services all due events before dispatching one instruction. It is a
void API, without an executed-instruction receipt. Capture only at a stable
no-due-event boundary; establish no intervening mutation/service, then require
exactly one returning step before emitting a candidate. PC movement alone is
not retirement evidence. A nonreturning call remains bounded by the external
task/process deadline. An invalidated candidate is discarded, never published.

MA:181–216 checks ARM conditions before handler execution. Condition F never
executes there; MI:129–161's `ARMTestCondition` default alone is not a safe test
for that case. A branch-taken observation additionally needs its actual
predicate and successor. The FE7 table's Thumb entries do not permit ignoring
ARM mode elsewhere, IRQ transitions or conditional edges.

MC:719–725's original `runFrame` compares video frame counter and **unsigned
elapsed `mTimingCurrentTime`** against `VIDEO_TOTAL_LENGTH +
VIDEO_HORIZONTAL_LENGTH`, between calls to `ARMRunLoop`. MA:239–249 runs an
instruction burst until an event is due, then services it. Check the original
endpoint after every returning service, before another service or instruction.
Stopping successfully at an instruction-time watchdog crossing can be earlier
than the original event-return boundary; until equivalence is proven that is a
failure, not a replacement endpoint. Keep frame semantics distinct from safety
instruction/event/deadline caps.

MG:293–339 resets raw CPU cycles during timing service, handles DMA/HALT and
clears `earlyExit` before returning. The kernel's monotonic `cycles` and exposed
`earlyExit` are synthetic fields, not those raw fields. A real adapter must
derive the reviewed time/end boundary without forcing HALT/DMA progress or
assuming all due events can be drained past a frame stop.

MG:950–961 and MA:123–142 show IRQ request/entry: switch bank/privilege, save
CPSR to SPSR, establish exception LR, enter ARM at the IRQ vector, mask IRQ and
clear halt. MI:164–183 and MA:12–44 distinguish privilege from bank: user and
system share a bank, while IRQ and other exception contexts do not. Keep outer
invocations suspended across an exception. **UNRESOLVED:** the complete concrete
FE7/BIOS exception-return path and all permitted non-IRQ exceptions are not
established here. A fake `irq: return` annotation does not verify them.

Minimum private execution scalars: PC, selected prefetch word, mode/T/NZCV,
cycles/next-event relation, timing clock/frame counter, HALT/block state,
SP/LR, privilege/bank and the selected exception return state where required.
Only finite derived facts/equality results may leave the private reader.

## Constructor birth, teardown and parent resumption

### Birth before callbacks

**VERIFIED:** `InitProcs` uses 64 slots at stride `0x6c` (C1:7524–7583; P:6).
`SpawnProc` allocates at `0800449A`, initializes the header, then links root or
child at `080044D0`/`080044DA`. The shared `080044DE` boundary is after linkage
and before interpreter call `080044E0`. At that boundary r5 identifies the new
slot, r6 its requested parent/tree; header+0/+4 holds script/script-PC and +0x14
holds parent/tree. Root indices are 0..7, not process pointers. P:79–104 and
C1:7753–7786 establish these fields and link writes.

Capture the birth at this linked boundary after its instruction executes and
before the next interpreter instruction, retaining an unresolved classification
until a real callback identifies relevance. A spawn-return hook misses immediate
callbacks and possible immediate death. The constructor clears flag8 only at
`080044EE`, after interpreter return. The regular traversal checks this flag,
but the constructor calls the interpreter directly.

**VERIFIED:** locking spawn calls ordinary spawn first (`080044FA`). It checks
the returned slot's script pointer; if zero, `08004504` takes the branch to
`08004520` and returns null without taking a lock. Otherwise it sets child
flag2 at `08004510` and increments parent+0x28 at `0800451A`. Parent locking
therefore follows any immediate constructor callbacks. Do not publish a lock
at locking-spawn entry or infer one solely from requested spawn type.

**UNRESOLVED:** initial census numeric pool-base binding, allocator exhaustion,
slot reuse during construction/end callbacks and all relevant dynamic child
identities. Validate pool bounds/alignment, current lifetime and ancestry at
each selected read. Keep the plan's 64 retained/16 relevant bounds; do not
backdate first recognition as a witnessed birth.

### Actual end is not teardown entry or callback completion

**VERIFIED:** `Proc_End` (`08004584`, C1:7716–7728) unlinks via `080045F0` then
calls recursive teardown `08004528`. Teardown visits +0x20 and +0x18 first,
skips an already-ended flag1 path at `0800454C`, and may invoke the dynamic
end callback at `08004556` before freeing. It returns the slot to allocation
at `0800455C`, clears script at `08004560` and repeat at `08004562`, sets
ended flag1 at `0800456A`, and only for flag2 decrements the retained parent's
lock at `0800457C`. Entry and even a normal teardown return can be no-ops for
an already-ended node. End-callback side effects occur before these stores.

The reader must witness the selected stores/branch and the same lifetime,
retain that lifetime while its CPU frames unwind, and separately observe the
parent lock change. It cannot publish process end on entry, infer one from
zero repeat pointer, or relabel process teardown as normal callback completion.
The exact public placement of `ended` versus these several stores must be
specified in the future manifest; flag1 completion is a source-grounded
candidate, not an implemented mapping.

Empty terrain/poison/expiry initializers call `Proc_End` at
`08032E2E`/`08032FCC`/`08033092`, respectively, then reach their ordinary BX
returns. The consumer selector `08032E48` also calls `Proc_End` at `08032E78`
when index equals count. These are positive, source-proven **self-end while
invocations remain open** paths. A future producer must represent them without
inventing an abnormal CPU return or delaying lifecycle order until after the
callback. The current kernel/report reject ended processes with open invocations;
their fail-closed behavior is not support for these real paths.

### Resume needs a dispatched continuation

**VERIFIED:** traversal `08004634` first visits +0x20, then skips its own work
if lock is nonzero (`0800464A`) or constructor flag8 is set (`0800465A`). It
calls the interpreter at `08004664` if no repeat callback exists, then may call
repeat at `08004672`; afterward it may visit a child (C1:7831–7879).
Interpreter entry itself returns without dispatch for null script, nonzero lock
or configured repeat (C1:8687–8700). Neither entry alone proves resumed work.

CALL `080048F8` advances script-PC by8 at `08004900` **before** its indirect
callback call; return value1 asks the interpreter to continue. REPEAT `08004970`
stores the callback and advances script-PC but returns0; that setup is not
execution of the repeat. Blocking child `080049B8` spawns, advances script-PC
at `080049CA`, returns0, and does not itself prove later resumption. Wait-existing
`080049F4` returns0 without advancing if `Proc_Find` succeeds (`08004A06` taken);
otherwise it advances script-PC at `08004A0C` and returns1. Capture each
unchanged wait occurrence under the existing budgets.

Sleep setup `08004AA0` (C1:8542–8561), **outside the current hook table**, stores
a nonzero signed duration to +0x24 and `08004A84` to repeat, advances script-PC
and returns0. The `proc-sleep` callback decrements +0x24, and only at zero calls
`Proc_Break`; `Proc_Break` merely clears +0x0c (C1:7893–7897). Zero sleep is not
execution of the next command. `Proc_Goto` scans for a label and changes
script-PC/repeat (C1:7979–8011); its missing selected script still matters.

A resume proof needs the same live parent lifetime, observed lock release,
valid sleep/repeat state and a subsequently **executed reviewed command or
callback** bound to that parent. Carry only parent/child tokens, selected
script-PC/target privately and lock/sleep scalars. Unknown relevant waits,
end callbacks or label destinations remain blockers, even if locks reach zero.

## Shared queue reset, build completion and consumer binding

**VERIFIED:** `BeginTargetList` (`0804ACE4`, C:118714–118725) zeros the shared
count at `0804ACEE`; it does not erase target records. `EnlistTarget`
(`0804ACFC`, C:118728–118770) writes slot byte2 and signed amount byte3 in
12-byte records beginning `0203DCF8`, then increments count at `0203DFF8`.
`GetTarget` (`0804B180`, C:119360–119370) only computes base+12*index: it has
**no bounds check**. `CountTargets` is `0804B174` (C:119351–119357).

Builder entry invalidates the previous owner immediately; bind the eventual
actual reset to that same generation rather than incrementing twice. Reset
calls are countdown `0801830C`, terrain `080242F4`, poison `080243C8`. Mark
output built only on their reviewed completed build path, not on entry or the
first append. Any intervening shared reset/build invalidates all old owners.
An unknown caller of the common reset during the protected interval must fail
queue proof, not silently preserve old records or create an approved owner.

The expiry duration store is `0801839C`, followed by conditional enqueue at
`080183B2`. Terrain appends heal at `0802436E` and cure at `0802439C` per unit.
Poison calls `RandNext(3)` at `08024408` and appends at `08024416`.
`RandNext`, C1:318–343, calls `NextRN` and scales its returned u16 before the
builder adds1. Capture the three RNG words/returned scalar only within that
verified builder/call ancestry. A NextRN elsewhere while a builder is suspended
is not an allocation merely because the builder invocation remains open.

Poison build returns to `08032FBC`, then prediction is called at `08032FBE`
with reason4. Prediction iterates already-built targets and may call bookkeeping
routines for HP<=amount (C:39908–39949); it does not set DEAD or commit poison
HP. Empty-queue self-end versus nonempty index-zero paths must remain distinct.

All three consumers use signed halfword process+0x4c. At a commit, require
`0 <= index < count <= 8`, verified generation/process and matching selected
record. End cursor may equal count; never read it as an extra valid target.
In particular, `08032E48` fetches a target and writes action-slot **before**
its index==count branch, so that terminal iteration's byte is not evidence of
another queued unit (C:69284–69347).

| Consumer | Source-verified operation | Binding still required |
| --- | --- | --- |
| expiry-clear | `080330D0` calls SetUnitStatus(0) on action-slot; if previous status1..4, `080330E6` calls recovery on queue-slot | Same selected slot at both uses, current generation, real recovery-child ancestry |
| expiry-advance | `08033102` clears action-slot; `0803310C` increments index | Actual clear on current selected slot, then witnessed cursor change |
| terrain-commit | Signed amount branch `08032F84`; negative calls condition-hp at `08032F8C` with delta0/status0; nonnegative calls at `08032F9C` with delta amount/status−1; `08032FA8` advances index | r1 target unit must resolve to queue slot, amount/kind and generation must agree |
| poison-commit | `0803303C` calls condition-hp with queue-unit, negative amount/status−1; `08033044` advances index; later checks read action-slot | Actual HP/death target and later chapter-check target must agree, not be inferred from adjacency |

The source-visible action-slot writer is `08032E68`, storing selected record
byte2 to `0203A85C+0x0c`. This selector is not among the plan's 34 hook names,
and its invocation by the relevant incbin scripts is **UNRESOLVED**. Do not
assume a common selector runs before expiry/poison merely because it is nearby.
The future manifest must either establish the executed writer-to-consumer
relation or leave the affected attribution incomplete. Fog/zero-HP branches in
that selector call `Proc_Goto(1)` at `08032EAA`/`08032EC6`; the destination and
skipped work are not established by the branch label alone.

Within condition-hp, status change precedes HP adjustment call `08032814`;
after return, the HP check branches at `08032820`, calls KillUnit at `08032824`
only on nonpositive HP, and then calls rescue cleanup at `0803282C`.
KillUnit's blue path stores flags|5 before support cleanup; non-blue clears the
character pointer instead (C:13335–13356). Rescue cleanup can spawn a blocking
child for HP0+RESCUING (C:62238–62319), outside the permitted no-rescue fixtures.
Capture the selected scalar stores/subcall completion in their real sequence,
not a single end-of-callback difference that reorders HP, death and events.

Minimum private queue captures: owner/generation/build invocation, count, at
most8 selected slot/amount pairs, consumer lifetime/index, action-slot and the
specific unit identity/HP/status/flag predicates involved in that operation.
Do not capture coordinates, whole records, all flag bits or target-buffer dumps.

## Selected death record, actual SetFlag and loss request

**VERIFIED:** death-event `08079624` truncates r0 to a character ID. It selects
primary table `08C9F22C`, or `08C9F16C` for scenario1, then calls `080793B0` at
`08079638`. Selector C:213735–213776 visits 12-byte records, skips already-set
flags, and matches character plus chapter or wildcard `0x43`. The returned
record is copied to r4 at `0807963C`; branch `08079640` distinguishes null.

For a nonnull primary record, +4 is an optional event pointer requested at
`08079648`, **before** SetFlag at `08079652` using record+8. After that call,
`0807965A` branches away when the flag is not `0x65`. The selected flag65
branch changes music/play-status state; it is not itself a loss-event request.
The optional event request precedes flag setting and must not be reordered by a
reader that waits for the death-event callback to finish. Its later execution
and completion remain separate observations.

For null primary selection, the function tries `08C9F2EC` through `08079368`
at `0807969E`. That selector uses **16-byte** records and flag+0x0c
(C:213691–213732). Fallback may use +4 for `0800ED78`, or +8 for request-event
at `080796BE`, then SetFlag(+0x0c) at `080796C8`. Therefore a null primary record
is not proof of no death record/event. The mapping of these alternatives to
the finite `none/flag65/other` categories requires explicit review; do not read
primary offsets from a fallback record or emit `none` before both selections.

**VERIFIED:** `SetFlag` chooses a writer based on its argument. For `0x65` it
calls `08079820`; C:214358–214387 computes flag index `argument−0x65`, loads
one mask byte from `08C9EAEC`, ORs into the selected byte beginning `03004AD0`,
and stores at `0807984A`. The exact mask table is incbin-only. Capture the
actual argument, selected mask/destination and before/after boolean privately
on this reviewed path; no hardcoded assumed mask is approved here. A call to
SetFlag with another argument cannot emit loss-flag. Entry/intent is not the
store, and an already-set flag is not a false→true transition.

Loss-check `0802C1CC` tests flag65; only its nonzero path loads `08CA749C` and
calls request-event. `08079704` independently sets flag65, changes music/state
and requests that event. The wrapper `0800AF5C` calls `StartEvent` with r1=3
(C1:21872–21878). `StartEvent` may queue the request behind an existing event
or construct a new process (C1:21889–21934); neither means settled Game Over.
Only actual executed request with r0 exactly `08CA749C` may emit the recognized
loss-request enum; another selected record's event pointer does not qualify.

**UNRESOLVED:** slot attribution. Map-animation callback `0806E6B0`
(C:190996–191076) derives the character ID from a selected unit pointer in
`0203E0FC` and can call death-event. Another direct caller exists in
`0804E0F0` (C:125383–125423). Neither the name of the caller nor the character
ID alone proves queue slot or consumer ancestry. The existing finite hook set
does not yet establish those selected-unit/caller bindings or the incbin
schedule. Verify the specific selected unit pointer/slot and executed caller
relationship, or leave attribution unresolved. Do not assign a lord's slot by
name, infer it from recent HP0, or cast the argument to a slot.

A later `loss-check` has no selected-unit argument. The synthetic validator's
record-category/flag checks are necessary logical consistency checks, not proof
of causal connection from a particular record to that global request. Use null
slot where attribution is absent; that cannot close the required-slot fixture.
Likewise loss request plus a process end is not loss-caused queue termination.
The actual teardown/caller route and completed remaining work are still open.

Minimum private death captures: bound unit/slot and invocation; primary versus
fallback selection path; null/non-null selected record and only its relevant
flag/event fields; SetFlag argument and selected bit before/after; exact
recognized event-argument comparison; verified caller/process ancestry. Export
only approved finite category, slot-or-null and booleans, never record contents,
script pointers, character names or masks.

## Model coverage and remaining approval gates

Reviewed local package at the starting HEAD:

| File | Git blob | What its tests establish, and what they assume |
| --- | --- | --- |
| condition-schedule-kernel.mjs | `38d7aaedef2f91d0f0aa6e1a7f8544a1f7796d0d` | Symbolic anchor matching, fake retirement/exception receipts, budgets, invocation matching, supplied lifetime/queue effects; no real source reader |
| condition-schedule-kernel.test.mjs | `31428e0414e51a2b178a11b7c71c9e7037a729d1` | 49 recorded synthetic tests, including event boundaries, IRQ, constructor callbacks, reuse, resets and five supported subset integrations |
| condition-schedule-report.mjs | `3debb8844b3bb2cd87d5bcf87a313331f8c81e6c` | Closed facts, reconstructed model consistency, frozen streams and supplied checkpoint-byte comparison; not real acquisition or provenance |
| condition-schedule-report.test.mjs | `5672b3cb2e22341b6eea5535a300721016b1722b` | 32 recorded synthetic tests; manually constructed complete five-case fixtures, not kernel-produced FE7 traces |

Counts are the implementation record's prior validation, not tests rerun for
this documentation change. In particular:

- Kernel `finished` is fake tape completion. Its caller supplies opcodes,
  executed counts, process identities, exception annotations and queue effects.
  It emits only the execution/process/queue subset, not a complete five-case
  producer, unit/phase/RNG/loss acquisition or comparison checkpoints.
- Monotonic fake cycle/early-exit state, fake IRQ-only transitions, absence of
  unknown dispatch targets, and end-after-closed-invocations are model
  assumptions needing real-adapter reconciliation, not claims about the pinned
  emulator/FE7. Rejecting unsupported real paths remains correct until reviewed.
- Builder invalidation/generation tests protect against stale supplied queues;
  they do not observe common reset callers, queue writes or action-slot binding.
- `loss-record` inside death-event and flag65 before an attributed request are
  consistency conditions, not selected-record, character-to-slot or causal-route
  evidence. Full producer validation cannot obtain those facts from a label.
- No test establishes the incbin scripts' complete branch schedule, empty-phase
  policy, fixture survival/seed windows, repeated-callback capacity, loss-caused
  termination, three-arm runtime equivalence, SRAM/RTC isolation or final gates.

### Source-supported next synthetic corrections, subject to separate review

Two isolated contract corrections now have concrete source support without any
real reader or new reference input:

1. **Separate process lifetime end from invocation return.** Kernel:412–415 and
   report:178–180 currently reject end with an open invocation. The empty-queue
   calls/returns and C1:7666–7728 above show why a model needs an ended lifetime
   retained by already-open CPU frames. A bounded tombstone/continuation model
   can preserve actual end order, then allow only the already-matched returns
   to unwind. It must not permit new callbacks, resume or unit/queue mutations
   attributed to the ended process, recycle its token, infer a successful
   return at teardown, or confuse a reused slot with the old invocation.
   Define exceptional end-callback/reuse paths separately; unknown ones still
   fail closed. Add balanced constructor/self-end and nested teardown tests plus
   stale/reused-token, false-return and budget negatives. Both kernel and report
   contracts need reconciliation, not just removal of a rejection.
2. **Separate emulator timing coordinates from fake stop reasons.** Kernel:114
   enforces monotonic fake cycles; kernel:474–477 treats those cycles and exposed
   earlyExit as frame endpoints. MG:293–339 and MC:719–725 establish different
   raw-field behavior. A revised fake adapter can model unsigned timing-clock
   elapsed values separately from resettable CPU cycles, event-return endpoint
   checks, and safety failures. Test cycle reset/wrap, earlyExit clearing,
   repeated service at a frame edge and watchdog crossing inside an instruction
   burst. Do not count a synthetic stop flag as a durable mGBA early-exit result
   or an instruction-cap stop as successful original-runFrame completion.

These are proposals for a later isolated model package, **not implemented
fixes or real-adapter approval**. They do not resolve retirement acquisition,
machine opcodes/trampolines, script/selector scheduling, physical reads,
exception returns, loss attribution or three-arm runtime equivalence. The
cleared package at a089dae remains truthful as a deliberately restricted
synthetic model; a real reader cannot inherit its assumptions unexamined.

Before a real reader is approved, supply one finite reviewed manifest resolving
each chosen source site to exact mode/opcode, branch predicate, private scalar
reads and post-execution result. It must resolve dynamic call/return/trampoline
and relevant exception paths, constructor/end-under-open-frame lifetimes,
actual parent dispatch, every relevant shared reset and consumer slot binding,
and selected loss attribution. Any unresolved dynamic path must yield partial
evidence under existing finite errors and caps. Do not expand to arbitrary
tracing, new hooks/effects, byte dumps or new inputs by implication.

Then separately review the full producer and real reader, original/untraced/
traced equivalence with named-state savedata/RTC handling, bounded private pilot,
exact workflow/publisher wiring and final acceptance. This document supplies
source facts and concrete missing contracts; it closes none of those execution
gates and does not enable P1-dependent live conditions.

Validation for this change: pinned read-only source inspection, source-address
and citation checks, owned-path diff/whitespace checks. Repository instructions
and relevant MEMORY sections were read. Referenced browser-harness skill is
absent; no browser work was needed. No tests, application build, emulator,
browser, CI run or account-setting operation was performed.

[C]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s
[C1]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s
[P]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/proc.h
[D]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/data.s
[MC]: https://github.com/mgba-emu/mgba/blob/26b7884bc25a5933960f3cdcd98bac1ae14d42e2/src/gba/core.c
[MA]: https://github.com/mgba-emu/mgba/blob/26b7884bc25a5933960f3cdcd98bac1ae14d42e2/src/arm/arm.c
[MH]: https://github.com/mgba-emu/mgba/blob/26b7884bc25a5933960f3cdcd98bac1ae14d42e2/include/mgba/internal/arm/arm.h
[MI]: https://github.com/mgba-emu/mgba/blob/26b7884bc25a5933960f3cdcd98bac1ae14d42e2/include/mgba/internal/arm/isa-inlines.h
[MG]: https://github.com/mgba-emu/mgba/blob/26b7884bc25a5933960f3cdcd98bac1ae14d42e2/src/gba/gba.c
