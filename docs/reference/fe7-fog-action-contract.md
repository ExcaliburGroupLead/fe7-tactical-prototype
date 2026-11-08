# Fog action, collision and targeting contract

## Scope and evidence

Documentation-only review for the original shared `GameState`/`BattleController`
on `codex/got-integrated-build`, private PR #4. Continue
[the ordered fog policy](fe7-fog-weather-policy.md), not a separate GoT engine.
Existing guards remain. No live implementation, class/cast assignment, save
migration, observer/workflow change or browser/emulator execution is included.

All source links pin StanHash/fe7_us commit
`5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`. Assembly `asm/code.s` blob is
`3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`; `src/armfunc.s` blob is
`5c5fa421e5365195d1bceae042ec5a4581498cfb`. **These are source findings and a
proposed integration contract, not executed FE7 observations.** No raw source,
ROM, state or table artifact is added to this repository.

The pin's [data section](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/data.s#L1-L13)
includes process scripts from `baserom.gba` rather than decoding them. Individual
routine branches below are directly proved. The complete player process order,
animation timing and settled normal-input behavior still require the existing
authorized private reference or a reviewed decoded process-table description.
No new ROM is needed or authorized by this document.

## 1. Occupancy is a phase-dependent view, not physical truth

[`RefreshEntityMaps`, 08019ABC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L17139-L17171)
clears unit occupancy and the hidden map, fills the fog grid, applies torchlight,
runs the ordered unit pass and then adds mines. In
[`RefreshUnitsOnMaps`, 08019868](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L16830-L17063):

- Processed blue/green entries always write their lookup slot to `gMapUnit`.
- In phases other than exactly `0x80`, a red/purple entry whose current fog cell
  is zero under nonzero chapter vision sets hidden-map **bit 0** and does not
  write occupancy. Otherwise it writes occupancy.
- In phase `0x80`, every processed red/purple entry writes occupancy, including
  units with `FOG_HIDDEN`; it does not add hidden-unit bit 0. The light grid is
  still blue/green-oriented, not a newly computed enemy vision grid.
- Ordinary `HIDDEN` bit 0 skips a unit entirely. Source unit `FOG_HIDDEN` bit 9
  and hidden-map cell bit 0 are different storage/semantics. Final fog cells,
  ordinary hidden, fog-hidden and physical occupancy are not interchangeable.

Use the ordered decisions, not a second filter over final fog bytes: later seal
subtractions can change a cell after an earlier unit was classified. Unit writes
are ordered; artificial overlaps can overwrite occupancy or leave both a hidden
bit and a visible occupant. A live adapter should reject unexplained overlapping
physical units rather than silently choosing one.

[`RefreshMinesOnHiddenMap`, 08019A68](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L17092-L17137)
adds hidden-map **bit 1** for trap type `0x0b` only when `gMapUnit` is empty.
That is not a concealed unit. A non-red-phase concealed occupant can coexist
with a mine bit because it is absent from `gMapUnit`.

## 2. Preview allows unseen enemies; execution is irreversible on collision

### Movement preview

[`MapFloodUnitMovement` and `BeginMapFlood`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L17287-L17501)
pass the actor slot and movement table/budget into the flood.
[`MapFloodCoreStep`, 08000760](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/src/armfunc.s#L446-L502)
blocks nonzero occupants on the opposite side of slot bit `0x80`; it does not
read `gMapHidden` or `gMapFog`. Allied occupancy permits traversal.
[`func_0801CEF4`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23820-L23883)
requires empty `gMapUnit` and a reachable movement cell for a normal destination
(with a separate ballista restriction). Consequently concealed enemies do not
block preview traversal or destination selection. Do not leak their presence
by preview costs, path rejection, tile labels or a disabled destination.

### Actual path and bump

The player path launcher [`func_0801CF70`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23885-L23903)
runs [`func_0801A044`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L17891-L17990)
before movement animation. That routine records the current coordinate, advances
one scripted orthogonal step, and checks the hidden map:

1. A susceptible mine is checked first. It preserves entry into the mine square,
   terminates after that step, stores that square as the action destination and
   writes action type `0x1b`. Attribute mask `0x02001808` bypasses this mine check,
   **not** the concealed-unit check. Do not infer class assignments from names.
2. Hidden-unit bit 0 replaces the entering step with bump opcode `0x0a`, appends
   terminator `0x04`, writes action type `0x1b`, and leaves the destination at the
   **preceding** square. First-step collision therefore leaves the origin.
3. It does not reveal the blocker, modify fog flags, refresh maps, refund an
   activation, or ask for a different path. It does not identify a unit from
   the hidden-map byte. Any presentation ID must come from authoritative state,
   without leaking units beyond those actually revealed.

The bump is a committed outcome, not a failed validation or cancellable movement
preview. [`func_0801CDBC` / `func_0801CD80`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23630-L23741)
install the resolved destination and skip the normal command menu for `0x1b`.
[`DoAction`, 0802F218](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L61612-L61722)
routes action `0x1b` to the same branch as Wait: set unit `HAS_MOVED` bit 6.
The shared finish routine [`func_080181D0`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13755-L13830)
sets `TURN_ENDED` for ordinary actors, clears ordinary `HIDDEN` for a surviving
actor and synchronizes a passenger. Its explicit character-ID `0xcd` exception
is not permission to assign that behavior to a campaign cast member.

[`func_0801CC90`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23528-L23605)
finishes at the resolved coordinate, then refreshes maps and rendering; with fog
it also starts the map fade. Its Canto check,
[`func_0801CB98`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23400-L23485),
rejects `HAS_MOVED`. Thus the composed ordinary-actor contract is: keep the
truncated position, spend the action, no command, no Canto, no Back-to-origin.
Refresh/reveal follows the committed location, not every traversed tile. A bump
does **not** unconditionally reveal its blocker: ordinary sight, seal order and
phase rules still decide. Normal-input timing and the process sequence remain
an acceptance gate, not a runtime claim.

By contrast, [`func_0801C9BC`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23198-L23251)
restores the movement origin, synchronizes, unhides and refreshes before restarting
an ordinary/re-move activation. [`func_0801CA38`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23253-L23398)
routes action zero to that cancel behavior, but `0x1b` to the committed branch.
Do not use this rollback after collision. The reviewed provisional movement/menu
routines do not themselves refresh sight; intervening process-table steps remain
to be verified. Do not add per-step scouting or exploration history because the
browser makes movement reversible.

## 3. Targets depend on the action and its enumeration source

[`func_080239B0`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L37713-L37769)
enumerates nonzero `gMapUnit` cells within the range map. It does not scan every
unit and apply `!fogHidden`. Therefore on player/NPC phase a concealed red unit
cannot be chosen by these map-based commands; on enemy phase occupancy includes
fog-hidden red units. A fabricated stale bit 9 on a blue/green unit does not by
itself exclude that unit from this enumerator.

- **Attack:** [`ListAttackTargetsForWeapon` / 08023C20](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38035-L38111)
  builds weapon range and rejects allied slots. Alliance compares bit `0x80`,
  whereas exact faction compares `0xc0`
  ([080238B0/080238C4](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L37558-L37584)).
  Hidden-from-player does not mean invulnerable to every actor or unable to act.
- **Trade, Rescue, Take, Give:** adjacent-unit enumeration goes through the same
  occupancy lookup ([08023A74](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L37821-L37844)).
  Existing command-specific faction/status/capacity restrictions still apply
  ([callbacks](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38113-L38564)).
  Trade additionally resolves carried passengers directly; absence from map
  occupancy is not a universal prohibition on interacting with a passenger.
- **Healing and Restore:** allied, non-rescued candidates use the occupancy
  enumerator, plus missing HP or an eligible status
  ([08024538–0802465C](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L39209-L39379)).
  The ranged hostile-status target callbacks also use map occupancy and their
  own alliance/status gates
  ([08024774–080248A8](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L39499-L39677)).
  This review does not establish every staff's item mapping or all AI staff code.

### Drop is a separate preview/execution split

The Drop destination callback [`08023E6C`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38327-L38394)
checks empty `gMapUnit` and passenger terrain traversability, not fog or hidden
cells. An apparently empty concealed-enemy square can be offered. At execution,
[`DoRescueDropAction`, 0802F3A4](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L61785-L61849)
checks hidden-map **bit 0 only**:

- Clear: invoke `UnitDropRescue` and start the normal drop process.
- Set: run the two-command bump animation `[0x0a, 0x04]`; do not invoke
  `UnitDropRescue`, move the passenger or clear the carrier/passenger relation.
  No direct reveal/refresh occurs in this branch, and it does not set `0x1b`.
- Both paths return zero to the same action-processing caller. Zero is the
  asynchronous-action return convention here, **not** a validation rejection or
  permission to reopen the command menu. The already chosen Drop action remains.

The composed completion contract is an attempted Drop that retains its passenger
and proceeds through ordinary action finish, not rollback. Unlike movement bump,
it does not force `HAS_MOVED`: normal noncombat Canto eligibility can remain.
The finish refresh uses the carrier's settled location; there is no special
forced reveal at the attempted drop square. **Settled action cost, remaining
Canto, Back and reveal timing for this failure need a dedicated normal-input
case** because the player's process script is not decoded in this source pin.
Keep Drop-in-fog guarded until that gate closes; do not silently grant a free
failed attempt or incorrectly reuse movement-bump forced-end behavior.

## 4. Enemy/NPC AI does not share the player target filter

The ordinary hostile candidate predicate [`08037914`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L79155-L79180)
checks alliance, not fog. One attack-selection entry
([08037B00](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L79419-L79458))
passes it to [`08038558`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L80787-L81075).
The weapon candidate loop directly scans lookup slots 1..0xbf, excluding mask
`0x00010025` (ordinary HIDDEN, DEAD, RESCUED, AWAY), then checks the supplied
predicate and reach/combat evaluation. **FOG_HIDDEN is not in that mask.**
The distance precheck [`08035D50`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L75429-L75475)
also uses no vision radius.

This proves that this AI candidate path is not restricted to player-visible
units, including when a green actor uses that path. It does not prove that every
AI script attacks every unseen unit: script predicates, path occupancy, ranges,
special items and scoring remain separate. Other AI searches really do enumerate
`gMapUnit`, e.g. [`08035A38`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L75030-L75171),
and [`AiGetUnitClosestValidPosition`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L77767-L77944)
also rejects hidden-map cells. Neither symmetric faction vision nor a universal
"AI sees everything" boolean reproduces these different paths.

AI movement also calls the same hidden-path routine and adopts its truncated
destination ([080351C4](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L73951-L74001)).
The action dispatcher suppresses the planned follow-up for `0x1b`
([08035634](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L74496-L74549)).
Green-phase occupancy can therefore permit a preview path into concealed red
occupancy but its actual movement still bumps. Red-phase occupancy includes red
units and all normal blue/green units, so fog alone does not cause that same
hidden-unit map collision on red phase.

The fog checks in [`08035124`](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L73870-L73949)
control camera/movement presentation using the actor's origin and planned
destination. They do not restrict AI target knowledge. Keep presentation and
action eligibility separate.

## 5. Refresh boundaries and rendering

The source establishes these concrete boundaries; this is not an exhaustive
event-script scheduler:

- `UnitBeginAction`/`UnitBeginReMoveAction` save the origin, set ordinary HIDDEN
  and remove the actor's occupancy without rebuilding fog
  ([080180EC–08018164](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13647-L13753)).
  Rendering a moving actor separately is not logical fog-hidden state.
- Cancel, ordinary post-action finish and player-phase cleanup refresh at their
  restored/settled locations (0801C9BC, 0801CC90, 0801CD50 above).
- Before each selected AI decision, `08034D30` refreshes maps/sprites before
  invoking AI ([lines 73340–73410](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L73340-L73410)).
  `AiEndMuAndRefreshUnits` finishes, refreshes, starts a fade, ends movement
  sprites and refreshes again ([0803523C](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L74003-L74035)).
- `SetVision` refreshes immediately after writing the chapter vision byte
  ([0801DB94](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L25484-L25506)).
  The phase-duration routine decreases a positive torch nibble for eligible
  units of the current faction and refreshes if one changed
  ([08018300](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13914-L14035));
  its broader ordering with phase effects remains a separate scheduler contract.
- `RefreshUnitSprites` excludes mask `0x201` and requires a nonempty occupancy
  cell; bit 8 affects the sprite's presentation code
  ([08025724](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L41553-L41656)).
  Map-fade cleanup calls the bit-8 clear routine
  ([0801D5EC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L24744-L24759)).
  Newly revealed is transient, not explored terrain or permanent knowledge.

## 6. Smallest safe normalized integration proposal

This is a review proposal, not approval to wire live fog or remove guards.

1. **One authoritative shared state.** Add an explicit versioned fog metadata
   contract to `GameState`: chapter vision, ordered light/trap records, stable
   source ordering/slots, character/class sight attributes and unit torch.
   Keep ordinary map presence, fog-hidden and transient newly-revealed state
   distinct. Choose one canonical representation, not raw flags plus independently
   mutable duplicate booleans. Do not reinterpret historical `Unit.hidden` or
   infer slots, thief/seal flags or vision from class/cast names.
2. **One ordered refresh.** Extend the isolated refresh to return fog bytes,
   phase occupancy and hidden cells from the same pass, including the final
   mine step. A normalized adapter feeds source inputs from canonical state;
   the grids are derived caches. Stable phase mapping and an activation's map
   presence must be explicit. Never run a mutating refresh inside rendering,
   hover, `actionError` or forecast, and never derive unit flags from final cells.
3. **Separate queries.** Provide action-specific map-target enumeration, true
   occupancy/collision queries and player presentation queries. Keep existing
   support constraints. AI's candidate source must be explicit per supported
   policy; do not pass the player's `!hidden` filter to all AI. Reject unsupported
   script/item variants rather than inventing their knowledge model.
4. **Transactional movement outcome.** Validate geometry, bounds, terrain,
   budget and preview eligibility first, then resolve the exact selected path
   against the committed pre-move hidden map. A concealed-unit encounter is a
   successful committed `movement-interrupted` outcome with executed prefix,
   settled coordinate and ended activation. It is not an exception rolled back
   by `performAction`. Clear command/Canto allowance atomically before returning;
   `BattleController.clickTile` must not unconditionally enter command mode.
   Back/reload/retry cannot undo or repeat an already committed bump. Refresh
   only at the reviewed settle/phase boundaries. Avoid mid-path reveal that
   would change the collision map while resolving the same script.
5. **Drop and saves are separate gates.** Keep fog Drop unsupported until its
   normal-input failure/Canto case is verified. Once verified, distinguish
   preview eligibility from committed blocked-drop outcome; do not let
   `actionError` leak the hidden square or share forced movement-bump finish.
   Add strict versioned snapshot validation and private save namespaces without
   migration of old bytes. Preserve transient reveal lifecycle across supported
   saves or save only at an explicit settled boundary; do not recompute stale
   enemy-phase zero-vision flags away on load.

Current gaps are real: `movement.ts` uses the one `hidden` boolean and its path
helper has no route/budget validation; `actions.ts` rejects fog globally;
`BattleController` always opens commands after a move and filters many targets
by `hidden`; `ai.ts` removes hidden candidates globally. The shared phase loop
has no reviewed fog/torch refresh schedule. None is fixed by merely calling the
raw visibility helper or adding a renderer overlay.

## 7. Required tests, metadata and next package

Before live integration, review the proposal and supply canonical chapter/unit/
trap metadata, explicit slot ordering/faction mapping, source-valid ordinary
presence rules, supported item/AI scope and a save boundary/schema. Mine immunity,
trap timing, ballista behavior and the character `0xcd` exception need explicit
content support or an explicit unsupported gate, not guessed cast/class maps.

Minimum source-derived unit/transaction tests:

- All phase branches and no-fog stale flags; ordered seals; occupancy omitted
  versus fog-hidden-but-present; hidden bit 0 versus mine bit 1; trap termination.
- Hidden enemy in the first/middle/final step is preview-reachable but movement
  settles before it and ends exactly once. Reject malformed routes without state
  change. No command, attack, Trade, Canto, Back, reload or duplicate confirmation
  can undo the bump. No RNG/progression/item-use effect is invented for the bump.
  The routine does not search backwards for a different empty square: any case
  where the preceding square is allied-occupied needs its own invariant/evidence,
  not a guessed last-empty-tile fallback or silently overlapping live units.
- Mine entry differs from unit collision; mine-first precedence when both bits
  exist; immune attributes bypass only the mine branch. Keep these synthetic
  until normal-input trap handling is independently accepted.
- Attack/healing/support use action-specific occupancy and faction gates;
  passengers remain a supported exception. Hidden targets never leak through
  forecasts, hover labels, inspection, threat range or disabled destinations.
- AI direct candidate scans and occupancy-based searches remain distinct.
  Green movement collision cancels its planned follow-up; red-phase concealed
  sprites still occupy their squares. No new source-identical AI scoring claim.
- Blocked Drop retains reciprocal passenger relation, commits through its
  verified finish/Canto path and reveals only through the normal refresh.
- Selection/provisional move/cancel/settle/phase-change/torch-change boundaries,
  transient bit-8 clearing, state purity of query/render calls and new-version
  save round-trips. Existing no-fog campaigns/saves remain unchanged.

Normal-input private-reference gates must separately record preview path,
resolved position, action type/flags, remaining commands/Canto, visibility before
and after settlement, plus a Back attempt. Include first-step and mounted bumps,
blocked Drop with and without remaining movement, green/enemy-phase AI and a
no-collision move followed by command cancellation. Controlled helper probes
alone cannot establish these user-visible transaction boundaries. No workflow
or observer is added by this document.

Validation for this checkpoint: pinned source and current shared callers were
read, source anchors checked, and `git diff --check` passed. This documentation
change runs no unit suite, browser or emulator and claims no runtime acceptance.
Next safe package is an independently reviewed pure occupancy/hidden-map helper
and synthetic cases, followed by the private normal-input evidence plan. Live
controller/action/save changes stay gated until those contracts are accepted.

## Appendix A. Implemented isolated movement resolver

`src/rules/fogMovement.ts` implements the independently reviewed pure
`resolveFe7HiddenMovement` package, not live fog integration. Its explicit input
is map width/height, origin, orthogonal direction array, decoded hidden-map byte
rows, both unsigned attribute words and the prior action-type byte. The typed
result contains only a clear/hidden-unit/mine outcome, destination, entered-step
count, rewritten animation script and resulting action type. It never returns
the grid, unit identity, blocker metadata or reveal state. Clear movement retains
the prior action type; either interruption returns `0x1b` without finalizing it.

The bounded input contract accepts dimensions 1..128, on-map signed-byte origin
coordinates, hidden bytes 0..255, attribute words 0..`0xffffffff`, action bytes
0..255 and at most 256 explicit directions. The direction limit is a helper
safety bound, **not** the source's path-buffer capacity or movement budget.
Empty arrays are supported. The helper rejects missing, sparse or malformed
arrays, off-map paths and signed/oversized values where unsigned bytes/words are
required, without coercion or byte wrapping. It validates the whole path and
grid before resolving, including a bad suffix beyond an early potential bump.
That validation is our normalization boundary, not an FE7 runtime behavior.

The source [path-script builder, 0802FD64](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L63027-L63115)
establishes direction opcodes left/right/down/up = 0/1/2/3 and terminator 4.
The helper accepts those normalized directions; it does not claim authentic
FE7 route generation from arbitrary caller paths. Rewritten output retains the
prefix through the final terminator write, not irrelevant bytes after it.

One additional source boundary matters: [0801A044 lines 17908–17985](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L17908-L17985)
checks the hidden byte before recognizing terminator `4`. Thus an empty path
checks its origin: mine or hidden-unit interruption is possible with no entered
step in explicit synthetic input. Do not claim normal gameplay produces that
input. Hidden-unit interruption rewrites `[4]` to `[10, 4]`; susceptible mine
interruption preserves the current terminator and writes the next one, giving
`[4, 4]`. Both retain the origin and report zero entered steps. Mine-first
precedence and its attribute bypass still apply. A nonempty path does not check
the origin before its first step, but can check it on a later returning step.
The routine does not read signed terrain costs; that validation remains the
future caller's separate responsibility, not guessed behavior in this helper.

`tests/rules/fogMovement.test.ts` passes **99 synthetic tests**, covering all 256
hidden bytes with and without mine bypass (including zero-step cases), each bit
of both attribute words, all prior action bytes on clear paths, directional and
first/middle/final collisions, mine precedence, exact scripts/destinations,
bounded/signed/malformed inputs and full-suffix rejection. Frozen-input tests,
independent returned objects and structural-superset input checks establish no
mutation or accidental input-metadata copying. Changing cells after the first
encounter or off the route cannot expose those cells in a valid result. These
tests establish pure resolver behavior, not a safe player-preview API: collision
results themselves are internal action data and must not be queried to reject a
preview or reveal concealed tiles.

Actual checks on this shared checkout: focused 99/99, repository unit suite
**1,273/1,273 across 95 files**, `npx tsc --noEmit`, `npm run build` and
`git diff --check` pass. The default Vite build retains its existing large-chunk
warning. The full suite includes the shared checkout's concurrent work and is
not isolated exact-artifact acceptance. Import audit finds no live caller: only
the new test imports this helper, and the global fog-action guard is unchanged.

No GameState adapter, occupancy refresh, terrain/cost/budget validation, preview
query, action finish, reveal, RNG, controller, save or AI behavior is added.
Local browser/emulator execution, new reference inputs and workflow wiring were
not attempted. Live process order and normal-input acceptance, including Drop,
remain unresolved. Next safe work is the separately reviewed ordered occupancy/
hidden-map package and private evidence plan, not live guard removal. Parent
owns publication and the active shared integration record; this package owns
only the new helper/tests and this appendix.
