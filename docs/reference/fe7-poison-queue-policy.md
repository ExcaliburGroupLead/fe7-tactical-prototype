# Bounded FE7 poison queue and HP-result policy

## Active package: November 8, 2026

Implementation and tests are pending. The scoped package will add a pure poison
queue planner and a separate HP-result calculator. It will not connect to live
phase orchestration, GameState, BattleController, actions, UI, saves or RNG.
The existing live status guards and single-unit helper's lethal rejection stay.

Evidence is the [pinned source review](fe7-conditions-source-order-review.md)
and [accepted controlled boundaries](fe7-conditions-boundaries.md#accepted-lethal-boundary-execution).
The source establishes ascending faction-slot order, the eligibility mask,
one poison draw per eligible target during queue construction, and a later
HP commit requiring death at zero. The retained four cases establish poison
amounts one through three and one controlled blue-unit death with exact replay.
They do not establish a full scheduler or a multi-unit runtime replay.

## Planned explicit contract

- Require the source faction and all 63 slot positions, with explicit nulls
  for absent units. Each occupied slot supplies character-presence, full flags
  and the packed status byte. Position identifies the slot without ambiguous
  duplicate or out-of-order IDs.
- Filter only null units/characters, mask `0x0001002c`, and low status nibble
  other than poison. Duration, HP, fog and other flag bits are not additional
  queue-builder filters.
- Require exactly one already supplied unsigned 16-bit draw per eligible
  target; map each in ascending slot order using floor(draw × 3 / 65536) + 1.
  Return the entire resolved queue before any separately requested HP result.
  Do not advance a generator or call the prototype RNG ROM-identical.
- Compute an HP result from explicit living HP, effective maximum and resolved
  damage one through three. Clamp at zero and return `deathRequired` without
  executing death, clearing support, releasing rescue, dispatching chapter
  events, deciding Game Over or writing saves/SRAM.
- Reject missing, malformed or out-of-contract metadata and draw counts.
  Preserve input arrays/objects and make the result independent of them.

## Verification and remaining gates

Planned tests cover eligibility bits, each faction and slot bounds, status
nibble handling, exact draw allocation/scaling, no mutation, malformed inputs,
all supported HP/damage pairs and the retained four boundary outcomes.
Focused unit checks, existing evidence sanitizers, TypeScript and diff checks
will be recorded here. No browser/emulator execution is planned; local runtime
execution was denied and will not be retried.

Live adoption still needs verified scheduler/process commands, multi-unit
runtime ordering, a caller-owned RNG adapter and complete death/event handling.
Countdown decrement and expiry clearing remain distinct source operations;
this package will not schedule or combine them. Parent owns the active release
record and publication. No workflow, raw reference input or visibility changes.
