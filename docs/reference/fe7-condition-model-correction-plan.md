# Plan the two condition model corrections

Status: **both packages are implemented, independently verified and
review-cleared within their synthetic scope. No real-reader gate is closed.**
November 8, 2026, private PR6, `codex/phase-transaction-continuation`.
Current goal: correct two source-incompatible assumptions in the isolated
synthetic witness, without turning it into a real reader or full producer.
This task owns this document only; the parent owns publication and central
records. No implementation or runtime check is performed by this plan.

Independent read-only plan review cleared immutable
`70d43b37f2d170b4a530d83dba4705e02944b634` (plan blob
`43eed73424989bf69eba7413f24f7702b8e228c5`) with no must-fix. In particular,
effect authorization must use the invocation responsible for the executed
edge before it is popped, including effect-bearing returns. Exposing a live
outer frame cannot authorize effects from an ended frame's closing receipt.
Package A has completed its separate tests and independent implementation
review. Package B subsequently passed its separate review and combined checks.
At immutable `197356c`, independent verification passed **340 Node tests**,
**1,786 unit tests / 113 files**, TypeScript and the **142-file release build**.
The timing reviewer additionally ran 62 independent pure Node boundary probes;
all passed. Both report files and all Package A guards are preserved.

At implementation `da2b909`, independent isolated checks passed 313 Node tests,
1,786 unit tests, types and the guarded build. Subsequent source review found
a rejected-receipt ordering defect: an invalid interrupt return can leave a
normal invocation-completion fact before the same receipt's exception validation
fails. Four failing regressions preserved that defect. Correction `18b027e`
validates the prospective exception transition before publishing receipt facts.
Independent re-review reproduced both original leaks as fixed, checked six
additional malformed/context cases and compatibility paths, and found no
remaining must-fix. Independent isolated verification on that exact correction
passed **319 Node tests**, **1,786 unit tests / 113 files**, TypeScript and the
guarded **142-file release build**. These checks clear Package A's synthetic
scope only, not any real reader, observer or live gameplay.

## Starting evidence and scope

- Inspected kernel, report validator, their exact runtime-validated field types,
  and both test files at HEAD `b548cd1ce01664dba76dba7cfc21c8b4f82a02cb`.
  Their blobs are unchanged from implementation
  `a089dae043b9fd07d0bbde9d171019357e582fcf`. There is no separate TypeScript
  declaration for this `.mjs` model; gameplay types are not its contract.
- Source basis: [anchor audit](fe7-condition-anchor-audit.md) at immutable
  `67ba979cad4b56728d9c3ed95ad2632e9463113a`, blob
  `cf1c14be6845d8afc4e7e794c034ecbbea632434`. The parent reports independent
  review found no must-fix in that static audit. This is **not** approval of
  this plan, machine anchors, runtime execution or an adapter.
- Preserve the [original design](fe7-condition-schedule-observation-plan.md)
  and [implementation record](fe7-condition-schedule-implementation.md).
  Their recorded 81 new / 284 total Node tests, 1,786 unit tests, TypeScript
  and 142-file build are prior validation, not tests rerun for this document.
- Read `AGENTS.md` and relevant `MEMORY.md` guidance. The linked browser-harness
  skill is absent; it is not needed for this document/source inspection.
  Existing untracked artwork, scenes and session files are outside this task.

## Package A: end a lifetime without fabricating CPU completion

### Contract and compatibility

Current `ConditionScheduleKernel.#effect` rejects `ended` while any invocation
uses the process. `#invoke` resolves every return through `#live`, so even
removing that rejection would lose the returning lifetime or confuse a reused
slot. `validateFactStream` likewise rejects every invocation edge for an ended
process and uses open hooks to authorize semantic facts.

Keep the public shapes exactly as they are: `process-change` with `change:
'ended'` changes lifecycle state only; `invoke` independently records `enter`,
`return`, `tail-transfer` or `abnormal-exit`. No new hook, public field, implicit
return, synthetic birth or renumbering is needed. `schemaVersion: 1`,
`evidence: 'synthetic-only'`, `SOURCE_MODEL` pins and result/counter keys remain
unchanged. The original design pin records ancestry, not correction approval.
Older validators reject the newly permitted unwind order, so kernel and report
must ship together; there is no silent backward-validator fallback.

1. Keep `#records` and unique lifetime identity/token through the whole bounded
   run. `ended` removes only the matching occupant from `#live`; it does not
   pop, complete, reassign or recycle any invocation. Model states are live,
   ended-with-open-invocations, and ended-without-open-invocations, derived from
   the retained record and stack. All records still count toward 64 lifetimes
   and all relevant records toward 16, even after their last return.
2. Entry, classification, new child-parent binding, queue work and ordinary
   process effects use a **live** lookup. Return/abnormal-exit instead resolve
   the existing top invocation's retained record and compare the supplied
   `{address, identity}` to that record. They must not look up the current slot
   occupant or manufacture an unresolved record. A new occupant has a new
   identity/token; its activity cannot finish the old occupant's invocation.
3. Permit an actual `ended` event while matching callback, interpreter and
   teardown invocations remain open. Preserve event order: end first, then
   separately witnessed returns. Each ordinary return must still match its
   hook, token, LIFO position, unique continuation, original SP, bank, privilege
   and mode. Existing exception-depth constraints remain. Explicit abnormal
   exits remain abnormal and cannot satisfy normal-completion requirements.
4. After end, allow only the already-open lifetime's matched closing edges,
   not new entry, tail transfer, resume, reclassification, duplicate end,
   child creation under it, queue cursor/build/reset or semantic effects.
   An unwinding-only frame cannot authorize new work through an open outer
   hook, a null-process attribution or a different lifetime in the same slot.
   New nested calls while that ended frame is current remain unsupported;
   this package does not expand exception or dispatch permissions.
5. In the report, split existence/retained-identity checks from liveness checks
   in the `invoke` branch, retain the ended record and let only matching
   closing edges consume existing stack entries. Semantic hook lookup must
   exclude ended/unwinding-only support, including queue-build, unit, phase,
   RNG and loss facts whose current checks merely ask whether a hook is open.
   Do not mark an undrained queue drained when its consumer ends. Complete
   streams, seed boundaries and stable/terminal boundaries still require
   their existing closed scopes and positive queue/completion evidence.

### Narrow unwind bookkeeping

- CPU-only instructions between end and return may update existing private
  fake machine fields and have `effects: []`. This represents continued
  execution, not condition work or a successful callback until its return.
- Constructor flag8 clearing after the immediate interpreter returns is
  allowed only as this private bookkeeping. Do not add a public flag field,
  revive the ended child, acquire a lock for it, or claim the real store was
  witnessed. The actual flag-store anchor remains a future manifest matter.
- Teardown's ended flag store precedes its parent-lock decrement (audit source
  sites `0800456A` then `0800457C`). Under the **already-open teardown invocation
  of that ended child only**, allow a separately supplied delta on its retained
  live parent. Require the already-witnessed child/parent relationship, exact
  parent identity and continuous decrement by one, at most once per child.
  Never infer unlock, increase or resume. Kernel and report must retain this
  narrow exception while rejecting other effects authorized by ended frames.
  The fact remains the existing parent's `process-change/lock`; private/model
  bookkeeping rejects duplicate release. This check does not prove real flag2
  ownership or approve the machine-store mapping.
- After child frames close, live parent work may continue under its own
  invocation. A positive resume still needs its own executed supported hook
  and cleared blockers, not merely child end, lock zero or constructor return.
  A child ending during construction takes no lock solely because its spawn
  was requested as locking. Do not force an acquire/release pair into that case.

### Required focused tests

Positive kernel-to-`validateFactStream(..., {complete: true})` cases must include
empty terrain, poison and expiry initializers ending before their normal
returns; constructor birth followed by immediate child self-end, interpreter
and callback unwind, private constructor bookkeeping and outer spawn return;
and nested recursive teardown closing in order, with a separate live-parent
lock release. Assert exact fact order, distinct invocation/lifetime counters,
retained ancestry, no invented lock or completion, and no outstanding stack.

Negative cases must cover missing/duplicate/reordered returns; wrong SP,
mode/bank/context, continuation, process identity or token; stale old-slot
lookup and return misattributed to a fresh reused occupant; end without its
remaining unwind at `finish`; and every prohibited post-end work path above.
Test reuse plus an old matching return without attributing that return to the
new occupant. Construct it with an already-open live nested frame exposed after
the ended teardown frame closes; only that live frame may supply the separate
synthetic birth, before the older ended frame returns. This is retained-identity
isolation, not approval of a real allocator or exception path. If acquisition
cannot fit the supported stream, keep it partial and test identity isolation
separately rather than allow new calls under a current ended frame. Preserve
abnormal-exit, ambiguous-return and IRQ regressions.
Test both report prefixes and complete streams, effect-bearing ended hooks,
null-process disguises, duplicate/wrong-parent lock release and attempts to
turn end into queue drain or loss-caused termination. Ended records must not
free either budget; exact-limit and one-over tests remain.

## Package B: separate raw cycles from elapsed timing and frame endpoints

### Private fields and state-machine contract

Current `FakeConditionCore.#apply` requires `cycles` to increase; `#endpoint`
uses their difference and treats `earlyExit` as completion, including after an
instruction. These are synthetic conveniences, not the audited mGBA contract.

- Retain `cycles` as an explicitly **raw, resettable private counter**. Its
  model domain becomes signed 32-bit integer, not a nonnegative safe-integer
  elapsed clock. Permit event-service resets; do not derive elapsed progress,
  success, frame counts or safety time from it. This is a synthetic type
  decision, not a real memory-reader or ABI binding.
- Add required private `timingClock: uint32` to the exact fake-state schema.
  Compute frame-attempt elapsed with unsigned subtraction:
  `(current.timingClock - start.timingClock) >>> 0`. Do not require numeric
  monotonicity across wrap. Use the existing `cycleWatchdog` option solely as
  a timing-clock elapsed threshold, restrict it to `1..0xffffffff`, and keep
  its existing synthetic default. It is not a claim that the default equals
  the source's video constants. No fallback from a missing clock to `cycles`.
- Keep `time` as the existing monotonic, nonnegative safe-integer **synthetic
  deadline clock**, separate from both CPU counters. Keep `deadline` and all
  event/instruction/frame/fact/process/invocation limits independent. A real
  nonreturning-call deadline or ambiguous clock history is still unimplemented;
  the fake receipt cannot prove that external bound.
- Keep `frame` as the existing monotonic fake video-frame counter and keep
  public fact frames/counters relative to it. Do not infer a frame from clock
  elapsed or a requested call. Only event service may change the video frame;
  a jump larger than one per attempt remains `step-uncertain`.
- Retain private boolean `earlyExit` only to model a transient event-entry
  condition. A returning service must have cleared it; a true value at a
  supposed executable boundary or service return fails `step-uncertain`.
  It is never a durable success or completion reason. An initial true value
  with a due event that clears it must not stop the next instruction by itself.

Start each `runFrame` attempt with the video frame and timing clock. Service
events before capture. After **each returning service**, validate its receipt,
exception state and safety bounds, then test frame change or unsigned elapsed
watchdog, before another event or instruction. Do not drain all due events
first. A mid-instruction-burst watchdog crossing is not a successful endpoint:
continue to the matching service-return boundary within existing limits, or
fail if that boundary cannot be established. Safety-cap/deadline exhaustion,
uncertain execution or a nonreturning service never turns into success.

Keep private endpoint bookkeeping separate from `finished`: exhaustion of a
fake instruction tape can still be synthetic tape completion, never proof of a
requested frame. `runCommands` retains its strict one-video-frame-per-requested
call check and grouped press/hold/release semantics. A service-return watchdog
stop with no video-frame advance therefore remains `step-uncertain` for that
command path, even though it is a valid lower-level stopping boundary. Do not
relax report command coverage or invent a video frame to accept it. Supporting
watchdog-only command schedules is separate producer/schema work.

### Compatibility, tests and failures

Migrate all fake-state fixtures atomically to the required `timingClock` field.
Old fixtures missing it fail `invalid-read`, rather than receiving an implicit
clock. `cycles`, `time` and `earlyExit` retain their names but have the precise
roles above. Public report facts and counters acquire **no timing fields**;
report replay, checkpoint/equivalence requirements and byte limit stay intact.

Positive tests: raw cycles reset while timing progresses; unsigned clock wrap;
several consecutive event services with immediate stop at the first matching
service return; earlyExit true at event entry and cleared on return without
frame/clock success; and a watchdog crossed during instructions that stops only
at the later event return. Assert untouched next operations and exact counts.
Recheck HALT/DMA, invalidated candidates, IRQ and grouped/zero-frame commands.

Negative tests: missing/out-of-domain clock or raw counter; transient flag left
true on return; instruction-time crossing falsely counted as frame success;
a requested frame without a service boundary before tape end or cap/deadline;
nonreturning service;
video frame changed by instruction or skipped by service; watchdog-only grouped
command; and each independent budget exhaustion. Preserve fact-redaction tests:
no raw clock, cycles, register, address, flag or hostile error text may serialize.
Use existing finite errors: `invalid-read` for bad scalar/schema reads,
`step-uncertain` for unsupported execution/endpoints, `deadline` for the fake
nonreturning/deadline path, and each existing `*-budget` code for its own cap.
Package A keeps `origin-unresolved`, `invocation-mismatch`, `unknown-blocker`
and `queue-mismatch` for their existing identity, return, blocker and queue
failures. No new free-text failure or fallback-success path is allowed.

## Ownership, acceptance and restart checklist

Proposed implementation ownership is confined to
`tools/reference/condition-schedule-kernel.mjs`, its `.test.mjs`,
`tools/reference/condition-schedule-report.mjs` and its `.test.mjs`.
Use separate scoped implementation commits: Package A changes both validators
together and is tested/reviewed before Package B changes the fake core, endpoint
logic and fixtures. Report integration tests prove the combined compatibility.
The parent updates central records, handles every push, and obtains independent
review before implementation and again before accepting the result.

- [x] Inspect current guidance, source model, exact schemas and regression tests.
- [x] Record the two bounded corrections, compatibility and focused acceptance.
- [x] Parent obtained independent review of this plan before implementation.
- [x] Implement Package A with failing-then-passing focused tests; review it.
- [x] Commit/test/review Package B separately without weakening Package A or
      report guarantees, then obtain combined independent checks.
- [x] Run `node --test tools/reference/condition-schedule-*.test.mjs`, then the
      existing broader Node report/gate suite, unit suite, TypeScript and
      guarded release build. Record actual results and exact revision; do not
      copy the earlier counts as new validation or run emulator/browser/CI.
- [x] Review the combined source and diff for only approved paths, unchanged
      caps, public unions, source pins, redaction and existing protections.
- [x] Parent publishes the reviewed local commits and verifies remote identity.

Minimum acceptance is both models agreeing on these positive and negative
streams, all existing unaffected synthetic regressions retained, and no
regression in the existing broader checks. This plan itself received a scoped whitespace check, verified audit blob
identity and verified four-file parity with `a089dae`; tests were not rerun.
The parent's concurrent `aa9c02d` changed central documentation only and does
not change that model inspection base.

Still unresolved: literal opcode manifest; dynamic dispatch/trampolines and
selected command tables; actual end-store placement and allocator/reuse edges;
concrete exception-return paths; action-slot/queue-slot bindings; sleep setup
and resumed dispatch; incbin schedule/empty-phase behavior; selected death-record
and required-loss attribution/teardown; real timing acquisition and three-arm
equivalence. None becomes approved merely because these two fake models improve.
No new hooks or larger caps, full producer, real adapter, driver, observer,
session/workflow, baseline/input/dependency, emulator/browser/CI or settings
change belongs to either package. No live FE7 condition or P3 proof is claimed.

Restart by checking branch/status and this document, verifying the four model
blobs against the reviewed base, then resolving independent plan-review comments.
Stop at the first unproved identity, endpoint or attribution rather than widen
scope, silently drop facts, force progress or substitute synthetic FE7 evidence.
