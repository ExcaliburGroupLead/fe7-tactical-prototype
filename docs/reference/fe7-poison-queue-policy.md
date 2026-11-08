# Bounded FE7 poison queue and HP-result policy

## Active package: November 8, 2026

`src/rules/conditions/poisonQueue.ts` now provides a pure poison queue planner
and a separate HP-result calculator. Neither connects to live
phase orchestration, GameState, BattleController, actions, UI, saves or RNG.
The existing live status guards and single-unit helper's lethal rejection stay.

Evidence is the [pinned source review](fe7-conditions-source-order-review.md)
and [accepted controlled boundaries](fe7-conditions-boundaries.md#accepted-lethal-boundary-execution).
The source establishes ascending faction-slot order, the eligibility mask,
one poison draw per eligible target during queue construction, and a later
HP commit requiring death at zero. The retained four cases establish poison
amounts one through three and one controlled blue-unit death with exact replay.
They do not establish a full scheduler or a multi-unit runtime replay.

## Implemented explicit contract

- `planFe7PoisonQueue` requires source faction 0, 64 or 128 and all 63 slot positions, with explicit nulls
  for absent units. Each occupied slot supplies character-presence, full flags
  and the packed status byte. Position identifies the slot without ambiguous
  duplicate or out-of-order IDs.
- It filters only null units/characters, mask `0x0001002c`, and low status nibble
  other than poison. Duration, HP, fog and other flag bits are not additional
  queue-builder filters.
- It requires exactly one already supplied unsigned 16-bit draw per eligible
  target; map each in ascending slot order using floor(draw × 3 / 65536) + 1.
  It returns the entire resolved queue plus the number of values allocated,
  before any separately requested HP result. Draw values remain in the result
  for audit. The planner does not advance a generator or identify its state;
  a real adapter must supply the canonical draws. No prototype RNG is called
  ROM-identical, and the function has no RNG/HP callbacks or side effects.
- `resolveFe7PoisonHp` computes an HP result from explicit living HP, effective maximum and resolved
  damage one through three. It clamps at zero and returns `deathRequired` without
  executing death, clearing support, releasing rescue, dispatching chapter
  events, deciding Game Over or writing saves/SRAM.
- Both reject missing, malformed or out-of-contract metadata and draw counts.
  They preserve input arrays/objects and make results independent of them.

The queue metadata intentionally contains no HP or terrain. Its only operation
is the pinned builder's eligibility and draw allocation. Packed status 0x01
(poison with duration zero before a separate expiry-clear stage) remains
eligible if explicitly supplied; that is not permission to schedule poison
between countdown and expiry clearing. Non-poison nibble values are filtered,
not implemented as supported status effects. Every occupied slot still needs
valid metadata, including slots excluded by character presence or flags.

The HP helper accepts living HP one through the supplied effective maximum,
itself bounded to one through 127 like the pinned signed-byte accessors. It
rejects already-zero HP and over-maximum input rather than inventing a repair
or repeated-death policy. It returns only HP before/after, actual damage and
death intent. Queue creation does not freeze later HP, predict/record defeats,
or run the source's pre-commit SRAM bookkeeping. The caller must supply current
HP at a separately verified commit boundary and handle death before live use.

## Verification and remaining gates

Actual local checks: all 30 new poison queue/HP tests and all 14 existing
single-unit tests pass (44 total). Coverage includes each faction, the first
and last slot, a full 63-target queue, every eligibility-mask bit, every other
32-bit flag bit, all 16 durations, non-poison nibble filtering, scaling
thresholds, exact draw counts, immutable inputs, invalid data, all 381 supported
HP/damage pairs and four retained numerical outcomes. The latter compare
already accepted observations, not a fresh emulator replay. All 25 existing
conditions/boundary report tests, the full 1,044-test Vitest suite (86 files),
TypeScript and diff checks pass.

No browser/emulator execution was performed; local runtime execution was denied
and was not retried. No runtime imports this helper. Full build/browser/CI
acceptance belongs to the parent integration checkpoint.

Live adoption still needs verified scheduler/process commands, multi-unit
runtime ordering, a caller-owned RNG adapter and complete death/event handling.
Countdown decrement and expiry clearing remain distinct source operations;
this package does not schedule or combine them. Parent owns the active release
record and publication. No workflow, raw reference input or visibility changes.
