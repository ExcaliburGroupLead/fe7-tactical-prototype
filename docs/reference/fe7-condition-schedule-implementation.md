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
- [ ] Add exact finite event/error unions and bounded schema/semantic validation.
- [ ] Add fake-core execution, invocation/process and queue witness model.
- [ ] Test negative facts/order, intervention/seed reconstruction, completion,
  loss attribution, raw/unsafe fields/paths and every independent budget.
- [ ] Test pending/repeated events, IRQ/HALT/DMA/frame stops, ARM/Thumb predicates,
  nested/abnormal returns, construction, reuse and late process classification.
- [ ] Run focused synthetic tests and applicable existing pure guard tests.
- [ ] Independent review and parent publication of the scoped package.

## Validation and remaining gates

No code tests have run for this package yet. No emulator, browser, linked driver,
ROM/source input, reference execution or CI dispatch is permitted by this scope.
The absent `~/src/browser-harness/SKILL.md` does not block synthetic Node tests.
All nine existing observers and the three null acceptance fields remain intact.
A test result here is synthetic model evidence, never execution of FE7.

Real reader/driver/session/publisher implementation, full reviewed machine-anchor
manifest, fixture feasibility, repeat-capacity, three-arm savedata/RTC equivalence,
private pilot/deadline feasibility, separate workflow mapping and exact-head
acceptance remain explicit later gates. No live conditions or P3 authorization.

Restart: inspect branch/status, read this record and the linked reviewed design,
then run `node --test tools/reference/condition-schedule-*.test.mjs` once tests
exist. Do not widen caps or suppress repeats to turn partial evidence complete.
