# FE7 condition ordering and death: source review

Reviewed November 8, 2026. This is read-only source analysis, not another emulator
execution. It supplements the [paired condition observations](fe7-conditions-observation.md)
and [explicit-stage helper](fe7-conditions-phase-steps.md). It does not establish
a complete automatic condition scheduler or authorize removing live guards.

## Source pins and the missing process data

Repository: [StanHash/fe7_us, commit
5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b).
The complete pinned `asm/code.s` was inspected through GitHub's blob API;
truncated file previews were not used as evidence of missing references.

- `asm/code.s`: `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`.
- `asm/code_1.s`: `5967caa0d4a332d30ff0f5daa096c95fc452fb00`.
- `include/unit.h`: `c5188e85f98e4b68c942ec41907662964a0d4e4d`.
- `include/bm.h`: `d7653a6ddd513832b938a1c7651c11fc2500ca0b`.
- `include/proc.h`: `d6405d19e6e4a89b743f15c4f1a70041fc9cdd4f`.
- `asm/data.s`: `bb3100bc4e9dfe0b2ecc22cff5de7887606aaa9d`.

The pinned [data file](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/data.s)
includes the base ROM interval `0xB857F8..0xCF0CD0` instead of declaring the
process commands and event records in that interval. The relevant data are
therefore absent from the public source text. No ROM bytes, process-command
dump or upstream source copy is included here.

The [process header](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/proc.h)
defines CALL, REPEAT, blocking-child, label/goto and wait operations.
`SpawnProcLocking` (080044F8) increments the parent's lock count; child teardown
08004528 decrements it. Blocking-child command handler 080049B8 advances the
parent script and returns without continuing it. These implementations are in
[code_1.s](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s#L7638-L7713).
They explain why ordinary function order cannot substitute for the missing
process commands, branches and waits.

## Phase and unit iteration that the source establishes

- [08015334](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L7278-L7319)
  advances faction **blue 0 → red 128 → green 64 → blue 0**. The green-to-blue
  transition increments the turn, capped at 999. This is the transition
  function, not proof that the surrounding script never skips an empty phase.
- `gPlayStatus+0x0f` is the current faction. Countdown 08018300 and the terrain
  and poison builders use that faction. All visit slots **faction+1 through
  faction+0x3f in ascending order**, ignoring null unit and character pointers.
- All three reject flags matching **0x0001002c**:
  DEAD, NOT_DEPLOYED, RESCUED or AWAY, as named by the pinned unit header.
  HIDDEN, TURN_ENDED, RESCUING and fog flags are not in that mask. The builders
  do not independently require positive HP; a living-unit invariant remains
  necessary for a restricted model.
- `BeginTargetList` (0804ACE4) resets the list. `EnlistTarget` (0804ACFC) appends
  at its current count, then increments the count. `GetTarget` (0804B180)
  retrieves by index. Thus builder order is actual queue order, not a sorting
  assumption.

## Local stages and their exact limits

### Countdown and expiry

[08018300](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13915-L14035)
first decrements nonzero barrier and torch counters for each eligible unit,
then decrements a nonzero status-duration nibble at unit+0x30. If duration
becomes zero, it appends that unit to the expiry target list.

**The duration updater does not itself clear the status nibble.** The expiry
consumer's 08033084 initializes index zero; 080330A8 clears the selected status
and can start its recovery effect; 080330F4 clears status and advances the
index. The intermediate active-status/zero-duration representation is therefore
source-visible, even though a higher-level expiry step may combine the work.

### Terrain healing and cure

[080242E8](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38912-L39010)
builds the terrain queue. For each eligible unit it appends healing first when
the terrain percentage is nonzero and current HP differs from effective max
HP. The amount is integer division of effective max HP times the signed
terrain percentage by 100. For the accepted positive percentages this is floor
division. `GetUnitMaxHp` includes the equipped item's HP bonus.

It then separately appends a cure target with amount -1 when the terrain's
cure flag and the unit's status are both nonzero. This is **heal then cure per
unit in the constructed list**, not a global heal-all-then-cure-all pass.
08032E18 builds this list and initializes index zero. 08032F64 applies a
negative cure target as status zero/HP change zero, or a nonnegative target as
an HP change with status preserved, then increments the index.

08032E48 branches to process label 1 for an unseen tile in fog or zero HP.
Without its process script, this branch does not prove which presentation or
commit operations are skipped. Do not turn its fog check into a new builder
eligibility rule.

### Poison RNG and damage

[080243BC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L39013-L39071)
appends a target only when the low status nibble equals poison (1). For every
such eligible unit it calls `RandNext(3)+1` once while building the list, in
ascending faction-slot order. **The entire queue's amounts are resolved before
individual damage commits**, not one draw immediately before each HP update.

[08032FB0](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L69465-L69563)
builds that list, calls 08024A88 with reason 4, then initializes the consumer
index. 08024A88 checks queued HP <= damage and calls 0809FEE8/0809FDFC for
predicted deaths. The latter has guarded defeat-counter/SRAM writes. This is
separate pre-commit bookkeeping, not evidence that the death flag is already
set. The boundary observations do not establish general persistent-save or
SRAM restoration behavior.

08033014 takes the current queued amount, negates it, calls 080327FC with
status-preservation argument -1, then increments the index. Its additional
zero-HP checks can dispatch chapter events and refresh sprites.

## HP zero, death and Game Over are different claims

[080327FC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L68451-L68478)
applies the requested status change, if any, then calls HP adjustment 08018C7C.
That adjustment clamps to zero and the equipped-item-adjusted maximum.
The commit calls `KillUnit` when resulting HP is nonpositive. **There is no
one-HP poison floor in this path.**

[KillUnit, 08017E90](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13335-L13356)
sets blue-unit flags |= 5 (HIDDEN | DEAD) and clears supports. For non-blue
units it clears the character pointer instead. 080327FC additionally calls
0802F754, whose zero-HP/rescuing path handles dropping a carried unit through
a blocking child.

**HP 0 plus DEAD, stable for a bounded interval, is a death observation. It is
not a settled Game Over observation and must not replace the original four
trials' unlocked-player-turn-2 completion requirement.**

The distinct terminal/event candidates are:

- 08033014 calls 08079140 and, conditionally, 08079180 on zero HP. These inspect
  the chapter event-list pointer at record+0x0c using the active unit's position.
  They are not intrinsically named or unconditional Game Over operations.
- The poison presentation routine 080328A0 starts map-animation setup 0806EFC4,
  which spawns script **08C9D48C**. Map-animation callback 0806E6B0 can call the
  death-event routine 08079624. The missing script prevents proving the full
  scheduled chain and timing from these routines alone.
- [08079624](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L214051-L214177)
  selects records from **08C9F22C**, or **08C9F16C** when scenario equals 1.
  Selection 080793B0 checks character ID, chapter or wildcard 0x43, and the
  record's flag. The selected record's flag is set. A selected flag **0x65**
  also changes the BGM. The actual Eliwood record is not declared in the
  public pinned source, so character ID or lord attributes alone do not prove
  its selected terminal behavior.
- 0802C1CC checks flag **0x65** and starts event **08CA749C** if set. 08079704
  independently sets this flag and starts the same event. The event contents
  and their later presentation/return-to-menu state are also incbin-only.

Other verified script addresses: dispatcher 080153E0 starts **08B93374** for
blue and **08B96E80** for red/green as blocking children; status recovery
08032DD4 starts **08B96B74**. These are pointer identities verified in source,
not reconstructed scripts. The terrain, poison and expiry callback names do
not by themselves identify their containing process scripts.

## Accepted conclusion and remaining gate

The paired runtime evidence supports the sampled player's countdown before
damage, expiry without damage/RNG advancement, and the selected terrain's
healing before cure without poison damage/RNG advancement. The source proves
the local arithmetic, eligibility, queue construction, RNG draw order and
lethal commit described above. Neither evidence establishes the complete
multi-unit process schedule, all visibility branches, or settled Game Over.

Closing the scheduler gap requires independently verified process commands,
child blocking/waits and relevant death/event records, or a narrowly scoped
read-only runtime trace of equivalent stages. Any such reference work must
retain the existing private-input and sanitized-output restrictions. In the
meantime, keep the original completion gate and live condition guards intact;
report bounded low-HP death separately from game completion.

Validation for this note: pinned source/header inspection and whitespace/diff
checks only. No application code changed and no unit tests, browser or emulator
execution was performed for this documentation review.
