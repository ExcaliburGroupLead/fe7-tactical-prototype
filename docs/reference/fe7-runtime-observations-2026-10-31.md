# FE7 Runtime Observations: 2026-10-31

The project now has a repeatable runtime pass against FE7 US in mGBA. It checks 23 assertions, including two setup checks. This is an initial mechanics sample, not exhaustive FE7 or prototype validation.

## Reference and Setup

- FE7 / The Blazing Blade, US GBA release; SHA-1 `c735fdbb9e8abe19e0c6a44708df19acc962e204`.
- Header `FIREEMBLEME`, product code `AGB-AE7E`.
- Eliwood Normal, Chapter 11: Taking Leave, turn one, no tactician or support bonuses.
- mGBA 0.10.5, commit `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`, local C driver, software renderer and built-in BIOS.
- Address reference: StanHash/fe7_us at `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`.

The installed mGBA app booted this ROM. macOS accessibility blocked automated UI input, so repeatable captures use a library built from the same release. Physical hardware and the installed distribution binary's exact build options have not been compared.

The ROM bytes remain unchanged. A fresh isolated save's progression metadata at `0x0E` is set to `3` and its checksum recomputed. The ROM accepts that metadata. Its own `SaveNewGame` at `0x080A06C4`, with arguments `[0, 0, 2]`, initializes slot zero in Eliwood Normal. The save menu shows Chapter 11; RAM confirms route `2`, internal chapter `12`, Hard clear and player phase on turn one.

This is instrumented setup rather than a completed Lyn playthrough. Some probes also change Speed, durability, rescue capacity or phase to isolate boundaries. Those operations are logged and labeled separately from ordinary button input.

ROMs, saves, states, screenshots and upstream builds stay in ignored local storage. The [result manifest](fe7-us-observations.json) records methods, values and hashes. The [tool guide](../../tools/reference/README.md) describes rebuilding and replaying.

## Observations

| System | Result | Scope |
| --- | --- | --- |
| Movement cancellation | Before commitment, Back returns from commands to movement; cancelling selection restores position and availability. | `REF-FLOW-01`; normal input to a legal adjacent tile. |
| Abandoned Trade | Opening Trade without exchanging an item preserves movement cancellation. | `REF-FLOW-02`; normal input. |
| Committed Trade | Commands remain available after an exchange. Back then ends Eliwood's action and preserves the exchange. | `REF-FLOW-03/04`; foot unit. Other following actions and mounted Trade remain untested. |
| Mounted Rescue | Marcus remains active after Rescue, moves another tile and then gets a Wait-only menu. | `REF-RESCUE-01/02`; normal input. Exact remaining-budget boundaries and other Canto triggers remain untested. |
| Rescued passenger | Eliwood becomes hidden and rescued, retains 18 HP and is not dead. | `REF-RESCUE-01`; normal Rescue. |
| Melee forecast | Sword versus axe on plains: attacker 10 damage/100 hit/2 crit; defender 5 damage/45 hit/0 crit. AS 7 versus 5; triangle +/-1 might and +/-15 hit. | `REF-COMBAT-01`; pixels and battle working-copy values agree. |
| Forecast cancellation | Real-unit HP and inventory remain unchanged. | `REF-COMBAT-02`. Simulation working copies may already contain simulated durability loss. |
| Combat resolution | The captured ordinary hits change attacker HP 23 to 18, target HP 20 to 10, and uses 46 to 45 / 45 to 44. Attacking ends the mounted attacker's action. | `REF-COMBAT-03`; does not establish every strike-order edge case. |
| Replay | Identical state and inputs reproduce unit state and RGBA screenshot hash. | `REF-COMBAT-04`; not a probability-distribution test. |
| Range two | Javelin forecasts 9 damage/51 hit/2 crit; the axe cannot counter. The attacker retains lance disadvantage against the axe. | `REF-COMBAT-05`; normal input. |
| Physical miss | The Javelin misses and retains 20 uses. Both HP values and the axe's 45 uses remain unchanged. Javelin becomes inventory slot one. The attack still ends the action. | `REF-COMBAT-06`; a naturally occurring miss, without forced accuracy or RNG. |
| Follow-up boundary | AS 8 versus 5 gives one ordinary strike; AS 9 versus 5 gives two. | `REF-COMBAT-07-as-gap-3/4`; controlled Speed, then normal input. |
| Last weapon use | Despite a four-point AS lead, a one-use sword breaks after the first hit and gives no follow-up. The spare Javelin remains; target HP is 10. | `REF-COMBAT-08`; controlled durability. Brave weapons are untested. |
| Rescue capacity | Aid 14 accepts Con 14 and rejects Con 15. | `REF-RESCUE-03`; isolated `CanUnitCarry` probes, not the entire menu workflow. |
| Carrier stats | Skill 15 and Speed 11 become effective Skill 7 and Speed 5. | `REF-RESCUE-04`; ROM getters on a captured carrier. |
| Drop availability | Drop clears carried/hidden flags and ends the passenger's action if its faction owns the phase. It does not set ended in the tested other-faction phase. | `REF-RESCUE-05`; isolated routine with controlled phase; terrain eligibility untested. |
| AS floor | Speed 1, Con 0 and weight-5 sword give AS 0. | `REF-STATS-01`; controlled battle working copy. |

## Prototype Comparison

The [comparison tests](../../tests/rules/reference-observations.test.ts) apply observed parameters to an original fixture. They cover ordinary forecasts, damage/durability, range-two misses, AS thresholds, last-use breaks, Aid equality and stat rounding. Successful-hit tests explicitly choose random outcomes; they do not match FE7's PRNG stream.

Two known gaps have explicit pending tests:

1. Back after committed Trade should finish the action; the prototype currently rejects cancellation with an exception.
2. Mounted Rescue should enter Canto; the prototype currently ends the action immediately.

These are implementation gaps, not approved substitute mechanics. Other Canto triggers and movement-budget interactions need more observations before generalization.

The old fixed three-point poison ledger entry was stale. The implementation rejects unvalidated status timing, and the ledger now records that unresolved state.

## Remaining Questions

- Poison, terrain healing and status expiry order; damage amounts; carried-unit treatment.
- Canto after Trade, Drop, item use and Take/Give; exhausted movement and terrain-dependent budgets.
- AI activation, target preference/ties, recovery, thief/staff behavior and fog knowledge.
- Complete class/terrain/weather tables, occupancy and hidden collision behavior.
- Special weapons, reavers, magic swords, Brave last-use cases, critical resolution and support/tactician/S-rank interactions.
- EXP, weapon EXP, growths, promotion, caps and persistent death across chapters.
- Recruitment, talk, chest/door/village events, reinforcements and objective/event timing.
- Exact PRNG state, seeding and consumption. Identical-state replay does not establish prototype sequence fidelity.

The October 14 reevaluation remains a historical audit. This report supersedes its lack of runtime access without promoting untested systems to confirmed.

## Sources

- [Pinned FE7 US reference and ROM identity](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b).
- [Unit layout and flags](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/unit.h) and [play state](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/bm.h).
- [Assembly used to identify routine addresses](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s): `SaveNewGame`, `CanUnitCarry`, `GetUnitAid`, `GetUnitSkill`, `GetUnitSpeed`, `UnitDropRescue`, `ComputeBattleUnitSpeed`, and item-stat getters. No routines were copied into our rules engine.
- [Pinned mGBA core API](https://github.com/mgba-emu/mgba/blob/26b7884bc25a5933960f3cdcd98bac1ae14d42e2/include/mgba/core/core.h).
