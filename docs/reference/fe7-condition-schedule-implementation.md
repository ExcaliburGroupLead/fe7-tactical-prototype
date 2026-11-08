# Implement the finite condition witness model

Status: **both lifetime and timing corrections independently verified and
review-cleared within their synthetic scope**. Branch `codex/phase-transaction-continuation`,
private draft PR6. The reviewed design is the
[observation plan](fe7-condition-schedule-observation-plan.md) at
`24283957b93c27ee365c03119e426f061d493c38`.

The original baseline implementation is local commit
`a089dae043b9fd07d0bbde9d171019357e582fcf`, published by the parent as
`0124115397b4d4cc69735cfcef51fcfbc1bb6051`. The parent verified all 445 tracked
blobs and modes between those revisions. This document finalizes the record;
it does not change code or establish real FE7 acceptance.

## Current combined verification

Immutable implementation `197356c2822a991683c74f181cf8b5ec6d3ea39f` is published
as `491638f31c623ca12a411c73ea4eddff74a8bf05`. All 448 tracked blobs and intended
modes were verified. Independent isolated checks passed **340/340 Node
report/gate tests**, **1,786/1,786 unit tests across 113 files**, TypeScript and
the guarded **142-file release build**. Logs are
`/tmp/fe7-package-b-197-reports.log`, `/tmp/fe7-package-b-197-units.log` and
`/tmp/fe7-package-b-197-build.log`. The focused synthetic suite is **137/137**.
The existing large-chunk warning remains.

Independent Package B review found no must-fix and passed 62 additional pure
Node probes of exact thresholds/wrap, attempt reset, HALT/DMA/IRQ, transient
flags, service-return stopping, safety caps, tape exhaustion and grouped input.
Changed older expectations were required private-contract migrations, not
weakened assertions. Package A's exception preflight and lifetime guards remain
unchanged; both report files are byte-identical to cleared `18b027e`.

These are synthetic model checks, not actual FE7 execution, real timing
acquisition or a complete producer. Next is a bounded static-source pass for
the audit's unresolved process-pool and trampoline bindings. Real reader,
manifest, fixture feasibility, runtime equivalence, publisher/workflow and
full exact-head browser/reference acceptance remain separate gates.

## Package B timing correction (November 8, 2026)

Starting from `0e62bff7c58283b4e3912b44857775405d757679`, implement only
Package B of the independently cleared [correction plan](fe7-condition-model-correction-plan.md).
Keep signed resettable raw CPU `cycles`, required private uint32 `timingClock`
and monotonic synthetic deadline `time` distinct. Successful frame/watchdog
endpoints belong only after each returning event service. Transient `earlyExit`
must clear and never proves completion. Preserve strict grouped-command frame
coverage, every Package A receipt/return guard, public schema, finite errors and
all caps. Migrate fake fixtures together; missing timing clocks fail closed.

This checkpoint records intent only. Next: failing-first timing regressions,
scoped implementation, focused/broader Node checks and guarded build, followed
by independent exact-head verification/review owned by the parent. No new
validation is claimed. The linked browser harness is unavailable and unnecessary
for these pure models. No real adapter, producer, new hook, live runtime,
browser/emulator/CI, dependencies, settings or reference inputs are in scope.
The parent owns central records and publication; existing untracked artwork,
scene/session and tower inputs remain untouched. Stop at Package B review handoff.

Failing-first Package B tests were added without changing either model or the
existing fixtures. All **116 existing tests passed**; **21 new timing tests
failed**, 137 total, at `/tmp/fe7-package-b-before-fix.log`. Most new paths
stop at the intentionally unsupported `timingClock` schema; the missing-clock
negative also confirms that the old schema accepts the legacy fixture. These
are contract failures, not yet isolated timing-behavior reproductions. The
next checkpoint migrates every shared fake-state fixture with the schema and
rechecks behavioral expectations, including the two old source-incompatible
watchdog/early-exit tests. No report fields or coverage checks change.

Behavioral isolation against the unchanged Package A implementation
`18b027e90b81dbb9954d11e7d5a249f9df45693a` used three legacy-shape probes in
`/tmp/fe7-package-b-legacy-behavior.test.mjs`. All three intentionally failed:
raw-cycle reset yields `step-uncertain`; uncleared `earlyExit` returns without
error; instruction-time watchdog crossing stops before the remaining burst and
event service. Log: `/tmp/fe7-package-b-legacy-behavior.log`. These reproduce
old behavior independently of the new field's schema rejection.

The scoped implementation now passes **137/137 focused synthetic tests** at
`/tmp/fe7-package-b-first-implementation.log`: the 116 existing tests plus 21
new timing tests. Every fake-state fixture now requires private `timingClock`;
the old cycle-watchdog/early-exit success test and grouped-command watchdog
fixture intentionally use timing-clock endpoints instead. Uncleared transient
flags now have explicit negative coverage. Report implementation/fixtures
needed no change, and Package A invocation, effect and exception preflight
logic is unchanged.

Implemented: signed raw counters may reset; unsigned clock subtraction handles
wrap; only each validated event return checks successful frame/watchdog stops.
Instruction crossings wait for a service and fail if only tape end or a safety
limit follows. Ordinary below-threshold tape completion remains synthetic only.
Grouped commands still require exactly one actual video-frame advance per call
and release keys on failure. Deadline time, all budgets, public result/counter
keys, redaction, source pins and report coverage remain distinct and unchanged.
Implementation checkpoint: `197356c2822a991683c74f181cf8b5ec6d3ea39f`.
At that exact code checkpoint, **340/340 broader Node report/gate tests** passed
at `/tmp/fe7-package-b-node.log`; the final focused run is **137/137** at
`/tmp/fe7-package-b-focused.log`. Scoped syntax and whitespace checks passed.
`npm run build:release` passed TypeScript and the guarded **142-file release
build**, including selected runtime-art verification, at
`/tmp/fe7-package-b-build.log`. The existing large-chunk warning remains.
No tracked build/runtime file changed; this worker did not rerun the full unit
suite or run any browser/emulator/reference/CI checks.

At the author handoff, Package B awaited the independent checks now recorded
above. Restart from the implementation
checkpoint above and its following docs-only validation record, inspect the
three owned changed paths, and retain both historical failing logs. No real
capture/manifest/dispatch/exception coverage, full producer, real adapter or
three-arm runtime equivalence has been proved. No P3/live-condition gate closes.

## Latest Package A acceptance within the synthetic scope

Corrected local implementation `18b027e90b81dbb9954d11e7d5a249f9df45693a` is
published as `9ec8914a4c9467b7e5a003e4be1836ab8a980189`. Independent re-review
found no remaining must-fix. Both rejected-return reproductions preserve the
open invocation and prior parent lock; six additional malformed/context cases
publish no invalid receipt facts. Compatibility checks preserve existing valid
IRQ/unwind behavior without approving new exception paths.

Independent isolated checks at that exact implementation passed **319/319 Node
report/gate tests**, **1,786/1,786 unit tests across 113 files**, TypeScript and
the guarded **142-file release build**. Logs are
`/tmp/fe7-package-a-18b-reports.log`, `/tmp/fe7-package-a-18b-units.log` and
`/tmp/fe7-package-a-18b-build.log`. The focused synthetic suite is **116/116**.
The existing large-chunk warning remains. Historical failures and earlier
checks below are retained, not promoted to current acceptance.

Package B timing implementation is also independently verified and reviewed,
as recorded above. No real reader, full producer, native/browser/reference
execution or live FE7 proof is accepted.

## Package A lifetime correction (November 8, 2026)

The independently cleared [correction plan](fe7-condition-model-correction-plan.md)
now authorizes **Package A only**. Starting model blobs match `a089dae`; the
working branch advanced to `844d61c3021c72d883cb077970352027c7ecfe6c` through
parent-owned documentation. This checkpoint records intent, not new validation.

Owned changes are limited to the four model/test files below and this record.
Retain ended process identities until witnessed invocation returns; separate
live work from retained unwind; guard effect authorization using the executed
frame before pop; allow only the witnessed one-time child-teardown decrement
against its retained living parent. Kernel and report change together. Preserve
all bounds, schemas, source pins, redaction, queue and completion guards.

Next: hand the immutable scoped implementation to independent review, then
record any review fixes and the parent's isolated exact-head validation. The
parent owns publication, central records and isolated full exact-head checks.
Package B timing, real readers/drivers/producers, new hooks, runtime/browser/
emulator/CI, settings and reference inputs remain outside this package. Existing
untracked assets, session and tower files stay untouched.

Failing-first evidence: `node --test tools/reference/condition-schedule-*.test.mjs`
ran against unchanged model implementations with nine new Package A tests:
**81 passed, 9 failed, 90 total**, all nine new regressions fail at the old
open-invocation end rejection. Log: `/tmp/fe7-package-a-before-fix.log`.
The pre-existing 81 synthetic tests passed. Failing test checkpoint:
`55eb6271245379b91d8b6f3f70a6a1130106867f`. The subsequent first implementation
run passed 89/90; its remaining assertion expected the identity error for an
invalid lock release. It now correctly expects the existing `unknown-blocker`
code for that prohibited lock effect; no guard was relaxed. That intermediate
log remains `/tmp/fe7-package-a-first-implementation.log`.

Implemented behavior:
- End removes only the live slot occupant. Retained records, ancestry, budgets
  and invocation identities survive all separately matched closing edges.
- Return effects are authorized and emitted before their responsible frame's
  closing fact/pop. Ended frames cannot borrow an exposed live outer frame.
- Only the already-open ended child's teardown may release its known living
  parent's continuous lock by exactly one, at most once. Resume still requires
  its own living current hook and cleared lock/sleep blockers.
- A reused-slot integration fixture creates the replacement from an already-open
  living nested spawn frame and later returns the old identity correctly. This
  is synthetic identity isolation, not a real allocator/exception permission.
- Kernel and report preserve prefix versus closed-stream distinctions, normal
  versus abnormal exits, queue drain requirements and all original bounded
  schemas. Complete five-case report fixtures now include an ended child with
  teardown return and separate parent decrement.

Actual checks on this scoped implementation before its code checkpoint:
**110/110 focused synthetic tests** (81 retained + 29 new) passed at
`/tmp/fe7-package-a-focused.log`; **313/313 broader Node report/gate tests**
passed at `/tmp/fe7-package-a-node.log`. Scoped syntax and whitespace checks
passed. All original IRQ, ambiguous-return, budget, replay, redaction, terminal
and equivalence regressions remain. Code checkpoint:
`da2b909bceedb388be1f6ffccfd8b46fb2e80c7f`.

On that exact code checkpoint, `npm run build:release` passed TypeScript and
the guarded 142-file release build, including selected runtime-art verification.
Log: `/tmp/fe7-package-a-build.log`. The existing large-chunk warning remains.
No tracked build/runtime file changed. Independent source review and the
parent's isolated full exact-head checks remain pending; no full unit or runtime
checks were run by this worker. Package A stops at review handoff. Package B
has not started. Validation in the historical section below is not new evidence.

### Package A review correction: rejected receipt publication

Independent review of `da2b909` found a must-fix: an ended teardown's return
fact, and its otherwise eligible parent-lock decrement, could publish before
that same receipt's invalid IRQ annotation was rejected. The kernel correctly
returned partial, but the leaked facts could independently validate as a
normally completed stream. Package A is not accepted while this remains open.

Resumed from documentation-only `464b0ded9e2f5feca901439c8277f5034493dc46`.
Four failing-first regressions cover the exact end-return with/without parent
release, malformed/unmarked exception closings, and entry/observe publication.
Before fixing code, **110 passed and 4 failed, 114 total** at
`/tmp/fe7-package-a-irq-before-fix.log`. Preserve already accepted prefix facts;
reject facts and effects from the invalid receipt before publication. Planned
IRQ preflight uses the projected invocation depth while retaining the original
exception stack during identity/return checks, then commits exception state
only after the validated invocation/effects. No Package B or runtime expansion.
The correction now prevalidates IRQ/context against the exact projected depth
before any candidate invocation, relevance, semantic effect or closing fact.
A validated exception transition commits only after invocation/effect checks;
the original exception stack still protects suspended frames during matching.
Rejected receipts leave the earlier valid prefix and its open invocations intact.

**116/116 focused tests** passed at `/tmp/fe7-package-a-irq-focused.log`;
**319/319 broader Node report/gate tests** passed at
`/tmp/fe7-package-a-irq-node.log`. Syntax and scoped whitespace checks passed.
Six added regressions include normal versus abnormal completion and the
already-supported synthetic simultaneous abnormal-exit/IRQ-return path. That
positive alone also passed against immutable `da2b909`, confirming this is not
a new exception permission (`/tmp/fe7-package-a-irq-compat.log`). The earlier
combined compatibility probe failed on the intentionally failing negative
case; its evidence remains `/tmp/fe7-package-a-irq-compat-with-negatives.log`.
Correction code checkpoint: `18b027e90b81dbb9954d11e7d5a249f9df45693a`.
On that exact code, `npm run build:release` passed TypeScript and the guarded
142-file build with selected runtime-art verification. The existing large-chunk
warning remains; log `/tmp/fe7-package-a-irq-build.log`. No tracked runtime/build
files changed. Independent re-review and parent-owned isolated exact-head checks
remain pending. No report schema, timing, caps, real exception manifest or
runtime scope changed. Package B is still unstarted.

## Implemented scope

The package owns only these four new isolated files and this record:

- `tools/reference/condition-schedule-report.mjs`
- `tools/reference/condition-schedule-report.test.mjs`
- `tools/reference/condition-schedule-kernel.mjs`
- `tools/reference/condition-schedule-kernel.test.mjs`

It contains **independent synthetic models plus supported-stream integration**,
not a full five-case producer. Kernel `finished` means a finite fake instruction
tape ended; it is not report `complete`. The five complete report fixtures are
manually constructed validator tests. The kernel produces the execution,
process and queue subset, not unit/phase/RNG/loss facts or report checkpoints.
Full-stream tests accept properly enclosed census, balanced calls, spawn-linked
construction/immediate child callbacks and empty builder/consumer evidence.
Observe-only birth/build facts remain rejected by the full-stream validator.

The report validator enforces closed event/error unions, plain records and dense
arrays, bounded tokens/facts/frames, exact replay, reconstructed setup/queue/input
expectations and positive completion/terminal evidence. Shared physical queue
storage invalidates prior owners at witnessed build/reset boundaries, including
builder entry and tail transfer. Commits and early-death blocking/resumption
must belong to the actual consumer. Repeated unchanged callbacks still count;
overflow fails rather than coalescing evidence or raising caps.

The fake core exercises event-before-instruction and PC/mode/condition rules,
exactly-once execution, frame endpoints after each event service, IRQ/interworking,
normal/tail/abnormal returns, grouped keys, construction, process reuse and late
classification. Its cycle, early-exit and process-end assumptions are **not a
direct real-core adapter**. Exact machine anchors remain unresolved.

The synthetic comparator derives three-arm equality from supplied private
core/savedata/RTC byte fixtures. Complete model reports require all three
comparison equalities, both extension-comparison flags and exact nonempty
checkpoint coverage reconstructed from the frozen command stream. Missing,
empty, unequal-length, duplicated, wrong or reordered evidence fails. Same-frame
causal order is retained. Only finite checkpoint identities and derived results
serialize; byte fixtures never do. Inert byte checks reject subclasses, active
properties and shared/resizable backing buffers using captured native getters.

Compact reports are capped at **192 KiB including the final newline**. Exact-cap
and one-extra-byte tests pass. Path checks are read-only exact-path/symlink
preflight, not a race-safe publisher. No publisher or CLI was added.

## Validation and review

Independent source review of immutable `a089dae` found no remaining must-fix
within this narrowed scope. The reviewer did not execute tests and did not
clear a full producer, real driver or runtime proof.

The parent independently validated immutable `a089dae` in the isolated checkout
`/tmp/fe7-verify-9cc829b`:

- **284/284 Node report/gate tests passed**, including all **81 new synthetic
  tests**: 32 report tests and 49 kernel tests.
- **1,786/1,786 Vitest tests passed** across 113 files.
- **TypeScript and the guarded release build passed**: 142 production files,
  with selected runtime art verified. The existing large-chunk warning remains.
- Scoped syntax and whitespace checks passed during implementation.

Validation logs are `/tmp/fe7-model-a089-reports.log`,
`/tmp/fe7-model-a089-units.log` and `/tmp/fe7-model-a089-build.log`.
These are local development/build checks, not emulator/browser execution or
exact-head reference CI acceptance. No real driver was built or run, no new
ROM/upstream-source input was introduced, and this worker dispatched no CI.
All nine existing observers, workflow/session paths, source/package guards and
the three null baseline-acceptance fields remain unchanged by this package.
The parent owns publication and central release records.

## Corrections retained for continuation

The initial synthetic fixture reversed red/green numeric values. It now uses
the pinned source order blue0 → red128 → green64 → blue0, with regression
coverage. Executed transition/dispatch facts do not establish a gameplay
opportunity for each faction or resolve empty-phase script behavior.

Independent review also found and closed: arbitrary post-build sequence payloads;
stability inferred only from final labels; unrelated-consumer commits/locks;
sparse arrays concealed by extra keys; asserted checkpoint counts without
coverage; overridable byte-comparison methods/backing-buffer properties; seed
phase/lock labels not reconstructed from facts; and stale queues after a tail
transfer into a builder. Negative tests preserve these failures. Seed and stable
state now replay their prefixes, while harmless completed same-process callbacks
remain counted. Full-stream integration tests also preserve the rejection of
observe-only evidence rather than weakening ancestry or completion rules.

## Remaining gates and restart

The machine-anchor audit is published and independently source-reviewed. It
identifies supported entries/returns and concrete unresolved acquisition,
dispatch, queue and loss bindings. A complete manifest and real adapter are
still unapproved; no guessed runtime schedule is accepted here.

Still unimplemented or unaccepted: the full five-case kernel-to-report producer;
real reader/driver/session integration; fixture identity and feasibility; complete
real command capture; source-justified empty-phase behavior; repeat-capacity and
job-deadline feasibility; actual isolated three-arm named-state/savedata/RTC
comparison; publisher and separately reviewed workflow wiring; private pilot and
exact-head acceptance. Required-loss model completion currently accepts positive
queue drain only. Loss-attributed termination requires its own reviewed
teardown/ancestry proof. No live conditions or P3 authorization follows.

Restart by inspecting branch/status and this record, then the linked design and
current anchor-audit findings. The focused synthetic command is
`node --test tools/reference/condition-schedule-*.test.mjs`.
Do not widen caps, suppress repeated facts or treat model completion as real FE7
evidence. Any next implementation package needs its own explicit reviewed scope.

## Independent Package A checkpoint verification

The immutable implementation `da2b909bceedb388be1f6ffccfd8b46fb2e80c7f`, published
as `304dd680d5b0b9e4ea79bb0e8c004003a130ab32`, was independently rerun in the
isolated verifier. All **313 Node report/gate tests**, **1,786 unit tests across
113 files**, TypeScript and the guarded **142-file release build** passed.
Logs: `/tmp/fe7-package-a-da2-reports.log`, `/tmp/fe7-package-a-da2-units.log`
and `/tmp/fe7-package-a-da2-build.log`. The existing large-chunk warning remains.
The implementation and subsequent docs-only validation record are published;
all 448 tracked blobs and intended modes were verified. Source review at this
earlier checkpoint subsequently found the rejected-receipt defect. The current
corrected acceptance is recorded at the top; these earlier checks are not
native/browser/reference execution or actual FE7 proof.
