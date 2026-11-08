# Implement the finite condition witness model

Status: scoped P1 implementation in progress, 2026-11-08. Branch
`codex/phase-transaction-continuation`, private draft PR6. The reviewed design is
[the observation plan](fe7-condition-schedule-observation-plan.md) at
`24283957b93c27ee365c03119e426f061d493c38`; the starting implementation checkout is
`163aafd20766cfab0e181acf184d417d352ac702`.

## Scope and ownership

Only new isolated `tools/reference/condition-schedule-*` modules/tests and this
record are owned. Implement a finite normalized schema/validator and a fake-core
witness kernel with synthetic tests. No existing central, runtime, session,
driver, observer, workflow or baseline file changes. Existing untracked assets
and files are unrelated and remain untouched. The parent owns publication and
central release records; this worker makes scoped local commits only.

The kernel models source-pinned event-before-instruction, PC/mode/condition,
frame-stop, invocation and process-lifetime contracts, without linking an
emulator. Exact machine anchors are unresolved, not guessed. Shared physical
queue storage invalidates all prior owners on any build/reset. Complete model
reports require positive completion/terminal evidence, exact replay, all three
comparison equalities, actual savedata/RTC comparison flags and required nonempty
checkpoint coverage. Sibling-only agreement cannot establish equivalence.

## Checklist

- [x] Read repository instructions/memory and exact revised design.
- [x] Record scoped plan before implementation.
- [x] Add exact finite event/error unions and bounded schema/semantic validation.
- [x] Add fake-core execution, invocation/process and queue witness model.
- [x] Test negative facts/order, intervention/seed reconstruction, completion,
  loss attribution, raw/unsafe fields/paths and every independent budget.
- [x] Test pending/repeated events, IRQ/HALT/DMA/frame stops, ARM/Thumb predicates,
  nested/abnormal returns, construction, reuse and late process classification.
- [x] Run focused synthetic tests and applicable existing pure guard tests.
- [ ] Independent review and parent publication of the scoped package.

## Validation and remaining gates

The report module and its synthetic test file are implemented. Its 16 Node tests
pass, including five complete **synthetic-only** fixtures/two replays, strict
three-arm/savedata/RTC gates, independently reconstructed setup and queue order,
shared queue invalidation, wrong/omitted facts and seeds, false loss attribution,
compact input/output byte caps and read-only exact-path/symlink preflight. An
initial test pass exposed two test-expectation mistakes (34 hooks, and a
checkpoint boundary value); corrected expectations pass. No publisher or CLI
was added. A positive queue drain is the only complete required-loss model path
currently implemented; loss-attributed termination remains blocked on its
reviewed real teardown/ancestry manifest.

No emulator, browser, linked driver,
ROM/source input, reference execution or CI dispatch is permitted by this scope.
The absent `~/src/browser-harness/SKILL.md` does not block synthetic Node tests.
All nine existing observers and the three null acceptance fields remain intact.
A test result here is synthetic model evidence, never execution of FE7.

Real reader/driver/session/publisher implementation, full reviewed machine-anchor
manifest, fixture feasibility, repeat-capacity, three-arm savedata/RTC equivalence,
private pilot/deadline feasibility, separate workflow mapping and exact-head
acceptance remain explicit later gates. No live conditions or P3 authorization.

Self-review correction after the first report checkpoint: the pinned source
transition order is blue0 → red128 → green64 → blue0. The initial synthetic
fixtures had red/green reversed; the corrected validator and explicit regression
now pass. This is executed-transition modeling, not a claim that each faction
receives an actual gameplay opportunity. Seed snapshots are now reconstructed
from the preceding facts (including refresh), while HP/status/duration survival
remains checked against setup. No runtime schedule has been inferred.

Remaining: finish the fake-core kernel and its tests, inspect integration between
the normalized unions and kernel facts, run applicable existing pure guards,
then independent review. The report model cannot establish real fixture
identity, source-anchor validity or actual three-arm equality.

Restart: inspect branch/status, read this record and the linked reviewed design,
then run `node --test tools/reference/condition-schedule-*.test.mjs` once tests
exist. Do not widen caps or suppress repeats to turn partial evidence complete.

## Fake-core checkpoint

The two isolated kernel files now pass 44 synthetic Node tests. Coverage includes
ARM condition truth tables and Thumb predicates; event-before-instruction
execution and candidate invalidation; IRQ/return-bank/SP/interworking; frame and
cycle endpoints after each event service; grouped keys including zero-frame
commands; constructor-time callbacks, late classification, process reuse and
ancestry; explicit tail/abnormal exits; every independent cap; repeated unchanged
calls; and queue invalidation at builder entry/private reset before replacement
output. Cursor ownership cannot change consumer midway. `finished` describes only
a consumed fake tape, never a complete FE7 observation. No machine anchor
manifest or real core is present.

Independent review requested report corrections for finite post-build sequence
typing, stable-interval reconstruction, consumer attribution, plain nested data
and positive checkpoint coverage. Those corrections are in the working tree,
with a combined 70 synthetic tests passing, but are not part of this kernel-only
checkpoint. The next scoped commit will freeze them for re-review.

## Independent-review corrections and current validation

The report correction now passes 27 synthetic tests (71 combined with the
44 kernel tests). It closes the reported data leak by unconditionally checking
post-build sequence indices, validates plain nested records/arrays and every
assignment field, binds HP/status commits to the active queue consumer, and
binds early-death locking/child release/resumption to that same consumer.

Stable state is replayed at the beginning of the claimed interval. Phase, queue,
lock and sleep activity cannot be hidden by final labels. Harmless fully matched
same-process callbacks remain counted within the interval. Each transition has
a distinct witnessed dispatch interval; this does not establish a faction's
gameplay opportunity or settle unresolved empty-phase script behavior.

The frozen input model accounts for every requested frame and command hold,
including idle waits. Timed intervention projections require replayed phase and
continuous positive lock evidence, not an asserted waiting count. The synthetic
comparison helper compares all supplied core/savedata/RTC buffers for each of
three arms, rejects missing/empty/mismatched-length extensions, and derives the
five boolean fields and count. Serialized checkpoints contain only exact finite
`{kind, frame}` or command `{kind, frame, ordinal}` identities. Required coverage
is reconstructed from the frozen stream, including each frame, setup, seed,
command and terminal boundaries. Same-frame causal order is preserved; duplicate,
wrong, missing or reordered identities fail even when counts match. No private
comparison bytes are serialized. This models comparison, not actual driver
equivalence or named-state/extension isolation.

Actual local checks: 71/71 new synthetic Node tests; 72/72 unchanged observation
gate tests; 13/13 unchanged release-package boundary tests; syntax/whitespace
checks. Exact-cap serialization includes its newline; one extra byte fails.
No emulator/browser, real driver, build, ROM input, upstream source input or CI
dispatch occurred. All existing observer/workflow/session/baseline files and
source/package guards remain unchanged.

Pending: independent review of immutable kernel and report corrections, then
parent publication/central-record reconciliation. Real-reader/anchor manifest,
fixture feasibility, complete real command capture, source-justified empty-phase
behavior, loss-attributed termination, repeat-capacity, three-arm private runtime
comparison, publisher/wiring and exact-head acceptance remain separate gates.

## Final model-boundary corrections

Re-review found a sparse-array hole masked by an extra key, an overridable
Uint8Array comparison method, an unverified seed phase/lock label, and a
tail-transfer builder invalidation gap. All are corrected with negative tests.
Array indices must be exactly contiguous own data properties. Private comparison
bytes must be inert exact Uint8Arrays backed by non-shared, non-resizable
ArrayBuffers; subclasses, own methods and active properties are rejected, and
equality uses indexed bytes. Seed phase and known unlocked process state are
reconstructed from the same prefix as its units. A tail transfer into a builder
invalidates shared storage without inventing a new invocation.

The package deliberately contains **independent synthetic models**, not a full
five-case producer. Kernel `finished` means its finite fake instruction tape
ended; it is not report `complete`. Five-case complete report fixtures are
manually constructed validator tests. The kernel currently produces the
execution/process/queue subset, not unit/phase/RNG/loss facts or report checkpoints.
Five added full-stream integration tests validate the supported subset with
proper census, balanced invocation, spawn-linked constructor/immediate child
callback and empty builder/consumer context. Observe-only birth/build facts
remain rejected by the full-stream validator rather than being promoted into
positive ancestry/completion evidence. A full kernel-to-five-case-report producer
remains unimplemented and is not authorized by this checkpoint.

Current checks: **80/80 synthetic tests** (31 report, 49 kernel), **72/72** unchanged
observation-gate tests, **13/13** unchanged release-package boundary tests, syntax
and whitespace checks. No browser/emulator/real-driver/ROM/source execution or CI
dispatch. Await independent review of this immutable follow-up; all previously
listed real-reader/manifest/runtime/equivalence/publisher/acceptance gates remain.

Final inert-buffer hardening captures the native ArrayBuffer `resizable` getter
and rejects all own backing-buffer properties before accessing it. A shadowed
false value cannot disguise a resizable buffer, and hostile getters are never
invoked. Fixed/resizable shadow and accessor regressions pass. The combined
synthetic suite now passes **81/81** (32 report, 49 kernel); syntax/whitespace
checks pass. This correction does not expand the model or runtime scope.
