# Fog and weather: evidence inventory and isolated policy

## Scoped checkpoint

Continue the shared FE7 US Eliwood Normal engine on
`codex/got-integrated-build`, draft PR #4. This package inventories existing
behavior and checks pinned source for a narrow explicit-input helper. It does
not enable fog/weather, alter actions or saves, or invent campaign metadata.

## Existing behavior, not complete FE7 support

- `actions.ts` rejects every action when `fogOfWar` is true. Keep this guard.
- `movement.ts` treats hidden enemy occupancy as traversable during reach
  preview, and `resolveMovementPath` stops before the hidden enemy's square.
  This isolated helper does not validate adjacency, bounds, costs, total movement,
  reveal state, commitment or remaining actions. Its test is a synthetic fixture,
  not a reference observation. The existing test title says “on the occupied
  tile,” but its actual assertion correctly describes the implementation as the
  preceding tile; no FE7 collision conclusion follows from either wording.
- `movementCost` checks terrain-wide blocking and the base movement-type entry
  before weather. For rain/snow it then requires that terrain's weather table;
  an absent table throws, an absent movement-type entry returns undefined.
  This is a guarded content hook, not verified per-class FE7 weather data.
- `GameState` has a fog boolean and clear/rain/snow strings; `Unit` has a hidden
  flag. There is no canonical chapter vision, torch strength, visibility grid,
  reveal history, weather transition schedule or validated class cost table.
- The shared status phase guard is separate and remains in place. Fog visibility
  cannot be inferred from sleep/silence checks, a sprite's visibility, or the
  existing AI profile names.

## Evidence boundary and next steps

The current original/extended observations do not establish fog sight, torch
radius/expiry, hidden collision action cost or weather tables. EXT-CANTO-06
establishes only its controlled forest-arrival cost for the observed rider,
not other classes, terrain or weather. The conditions observer concerns
status/terrain timing and does not close fog/weather gaps.

Inspect StanHash/fe7_us commit
`5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`: `asm/code.s` (blob
`3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`), `include/unit.h` and `include/bm.h`.
Source-confirmed arithmetic and synthetic boundary tests must be labeled
separately from actual FE7 execution. Implement only a fully supported bounded
policy with required explicit inputs. Otherwise retain a documented open gap.

Local browser/emulator execution is not attempted: the earlier Chromium socket
startup was denied. Private CI is the authorized future reference path. Do not
publish raw source, ROMs or states with this package.

## Validation at this inventory checkpoint

Read-only inventory completed. No code, tests, live campaigns or saves changed;
no tests or FE7 runtime execution are claimed for this documentation checkpoint.
Source-derived policy review and focused boundary tests were pending at that
checkpoint; the following section records the subsequent implementation.

## Pinned source findings

Source inspected through GitHub's blob API at commit
[`5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b).
This is source review, **not an executed FE7 observation**. No source routine or
ROM table is copied into the engine or this record.

### Unit sight arithmetic

[`GetUnitVision`, 080175BC, lines 12070–12094](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L12070-L12094)
returns the unsigned chapter vision byte plus five if either character or class
attribute word has bit 3 set, plus the low nibble of Unit byte 0x31. The bonus
applies once even when both attribute words have the bit. There is no clamp or
byte store on the return path: raw maximum inputs produce 275, not 255 or 19.

[`include/unit.h`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/unit.h)
(blob `c5188e85f98e4b68c942ec41907662964a0d4e4d`) identifies bit 3 as
`UNIT_ATTR_THIEF`, PInfo/JInfo attributes at offset 0x28, and the low nibble as
`torch` (high nibble is `barrier`).
[`include/bm.h`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/bm.h)
(blob `d7653a6ddd513832b938a1c7651c11fc2500ca0b`) identifies PlayStatus vision
and weather bytes at offsets 0x0d and 0x15.

This routine does not decide whether fog is enabled. Source
[`RefreshEntityMaps`, 08019ABC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L17139-L17171)
fills the fog map with one when chapter vision is zero, otherwise zero, before
refreshing torchlight and units. `RefreshUnitsOnMaps` calls `GetUnitVision` only
when the chapter vision is nonzero. Thus a numerical result at zero chapter
vision is not permission to construct a fog map or hide units.

### Movement table selection

[`GetUnitMovementCost`, 080187D4, lines 14592–14627](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L14592-L14627)
returns a **table pointer**, not a scalar movement cost:

1. Unit flag bit 11 selects a separate ballista table, before weather checks.
2. Raw weather IDs 1 and 2 select JInfo movement table index 2, offset 0x40.
3. Raw weather ID 4 selects class table index 1, offset 0x3c.
4. Every other unsigned-byte ID selects class table index 0, offset 0x38.

`unit.h` names flag bit 11 `UNIT_FLAG_IN_BALLISTA` and declares three signed-byte
movement tables. Do not confuse that flag with a class attribute. This review
does not map raw weather IDs to engine clear/rain/snow strings or verify any
table entry, impassability sentinel, class assignment, weather duration, movement
budget, or timing exception. No generic cost multiplier follows from selection.
Even the source's default table branch cannot provide a missing content table.

### Visibility remains a larger unresolved contract

[`RefreshUnitsOnMaps`, 08019868](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L16830-L17063)
has separate faction/phase paths, map occupancy and fog-hidden/seen flags. The
header distinguishes ordinary HIDDEN bit 0, FOG_SEEN bit 8 and FOG_HIDDEN bit 9;
the engine's single hidden boolean is not a verified mapping for all three.
Source also has separate torchlight trap contributions. Neither the arithmetic
helper nor these source paths establishes what unseen-unit AI can know or choose.
No target eligibility, collision commitment, terrain occlusion, reveal lifecycle,
torch use/decay, map aggregation, flags adapter or AI policy is implemented here.

## Implemented isolated contract

`src/rules/visibilityWeather.ts` exports only:

- `calculateFe7UnitVision`: required explicit chapter byte 0..255, character and
  class attribute words 0..4294967295, and decoded torch nibble 0..15. Returns the
  source arithmetic sum with no guessed defaults or inferred chapter/class data.
- `selectFe7MovementTable`: required explicit raw weather byte and unit flags
  word. Returns class table index 0/1/2 or the distinct ballista selection, never
  a terrain cost. Names, costs and class metadata are not accepted as substitutes.

Both reject absent, out-of-range, fractional and coerced inputs, including
non-finite numbers. Rejection is this bounded API's contract, not a claim about
FE7 behavior for malformed memory. Inputs are not mutated. Even the ballista
case requires complete explicit metadata rather than silently defaulting weather.
The helpers have no GameState/controller/session imports or production callers.
Existing action/weather/status guards and all save formats stay unchanged.

## Actual validation and remaining gates

- `npx vitest run tests/rules/visibilityWeather.test.ts`: **30 passed**. These
  are synthetic source-derived cases, including all 256 weather IDs, all 4,096
  chapter/torch pairs without a thief flag, attribute OR behavior, single bonus,
  no-wrap maximum, ballista precedence, invalid input and immutability boundaries.
- Independent strict TypeScript check of the new helper and test passed:
  `npx tsc --ignoreConfig --noEmit --strict --noUnusedLocals --noUnusedParameters
  --skipLibCheck --target ES2022 --module ESNext --moduleResolution Bundler
  src/rules/visibilityWeather.ts tests/rules/visibilityWeather.test.ts`.
- Aggregate type checking was not a clean test of this scoped checkpoint: the
  shared worktree had unfinished concurrent support-action edits. Aggregate
  validation remains a separate committed-tree gate, not a helper failure claim.
- `git diff --check` passed. No browser, emulator, runtime integration, public
  gameplay, full-suite or save migration acceptance is claimed by this package.

Next: use private CI with the existing authorized reference only to compare
controlled sight and table-selection inputs with observed routine outputs, then
observe normal-input fog movement, reveal/collision/remaining action semantics,
torch changes and weather costs with source-verified metadata. Routine probes
would still not validate the normal-input flows. Keep source-derived formulas,
actual executed observations and proposed cases distinct. Any future live adapter
requires a canonical content/visibility/save contract and shared controller tests
before any current guard can be removed.

## Next scoped package: raw fog-map generation

The next bounded implementation will reconstruct only the raw byte grid written
by `RefreshEntityMaps`, `RefreshTorchlightOnFogMap`, `RefreshUnitsOnMaps` and
`MapAddInRange`, using explicit decoded inputs. It will not update unit flags,
map occupancy, action commitment, target eligibility, saves or AI behavior.

Source review confirms Manhattan-distance diamonds clipped to map bounds,
additive byte overlap, blue/green unit sight gated by nonzero chapter vision,
separate torchlight trap contributions and red/purple magic-seal subtraction.
The no-fog initial fill is one, not a generated unit-sight union. The raw final
grid alone cannot reproduce unit flag changes that occur partway through the
source refresh loop. Accepted bounds and malformed-input rejection will be
documented as this helper's limits, not inferred ROM limits.

Implementation and focused synthetic boundary checks are pending. Existing
30-case arithmetic/selector validation above is unchanged historical evidence;
no additional reference execution is claimed for this planning checkpoint.
