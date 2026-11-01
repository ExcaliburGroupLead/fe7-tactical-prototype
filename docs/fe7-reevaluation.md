# FE7 reevaluation using ReverseEng

Reviewed: 2026-10-14. Target remains **Fire Emblem: The Blazing Blade, US release, Eliwood Normal**.

Historical audit: implementation and reference access have advanced since this review. See the [October 31 runtime findings](reference/fe7-runtime-observations-2026-10-31.md) and [current progress](implementation-progress.md). The defect counts and missing-feature statements below describe the reviewed snapshot.

## Assessment

Keep the TypeScript rules/presentation separation and the current browser stack. Treat the existing application as a technical scaffold, not a faithful playable FE7 reference. The earlier implementation summary overstated completion: there is no phase controller, enemy-phase execution, command menu, combat forecast display, confirm/cancel transaction, staff action, experience system, or scripted event system.

The user's [ReverseEng fork][rea] is a fork of `morluto/rea`, a general analysis toolkit. It is not an FE7 rules database or decompilation. Its evidence workflow improves this project's research process; installing it does not supply missing game behavior.

This pass inspected that toolkit, reviewed every existing rules module and the browser controller, ran the existing tests, and ran independent diagnostic probes. It also inspected selected routines in a separate public US-version FE7 disassembly as corroborating research. No original game was executed, no ROM was obtained, and no REA analysis session was run. No FE7 source or assets were incorporated into this implementation.

## Identity and evidence boundaries

| Evidence ID | Exact source | Authority and limitation |
| --- | --- | --- |
| REA-01 | [ReverseEng][rea], `main` at `ec67aebed02dbd20fa5c7703fcd183ad0b1c343c`; package declares `rea-agents` 6.4.0 | Toolkit source/docs inspected. This is the user's fork snapshot, not a claim that the npm package or upstream main has identical bytes. |
| REA-02 | [Investigation skill][rea-skill] and [evidence workflow][rea-evidence] at the same commit | Requires separating observations, inferences, unknowns, and finite verification scope. Applied as a research method; no REA-generated Evidence IDs exist for this pass. |
| REA-03 | [Raw import guide][rea-raw] and [language selection implementation][rea-language] | Generic ARM import uses `ARM:LE:32:v7`; not a verified GBA-specific analysis configuration. |
| FE7-01 | [StanHash/fe7_us][fe7], commit `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b` | Public research disassembly/partial decompilation. Its README identifies US ROM SHA-1 `c735fdbb9e8abe19e0c6a44708df19acc962e204`. No local ROM was available to independently reproduce that match. |
| FE7-02 | Selected `asm/code.s` routines and `include/unit.h` at FE7-01 | Static research evidence, not a record of emulator execution. Symbol names are researcher annotations; addresses, instructions, and branches support the scoped conclusions below. |
| LOCAL-01 | Existing `src/` and `tests/` in this workspace | Local source inspection. The working tree is uncommitted and has no remote; it cannot be identified by a project commit. The probe script reports SHA-256 hashes for its input modules. |
| LOCAL-02 | `node scripts/audit-reevaluation.mjs`; retained [result snapshot](audit-results-2026-10-14.json) | Executes our TypeScript engine only. 15 selected probes: 2 pass, 13 fail. The IDs below are local audit IDs, not REA Evidence IDs. |
| LOCAL-03 | `npm test` | 5 files / 19 tests pass. These tests do not establish equivalence to FE7. |
| TOOL-01 | [mGBA's official scripting API][mgba] | Documents Lua frame/input, state, screenshot and memory APIs. Installed version and API availability must be verified before use. No mGBA capture occurred here. |

Confirmed below means confirmed within the stated source or local experiment. It does not silently upgrade a source reading to observed FE7 gameplay. Eliwood Normal is a runtime route/difficulty setting; a US ROM identity alone does not establish it.

## What REA changes

REA should be research tooling outside the game's runtime dependencies. Its own skill recommends ordinary repository tools when complete source is already available. Consequently, analyzing our TypeScript with a decompiler would add little value.

For original FE7 behavior, use controlled emulator observations as the primary comparison. Use version-specific research to identify likely formulas and design discriminating experiments. If a hard question requires binary analysis, validate a GBA import before trusting any decompiler output.

The fork can open a raw image with a caller-selected mapping and generic ARM architecture, but its importer fixes that architecture to ARMv7. Its docs exclude Thumb-only and other processor variants. FE7's published startup includes ARM code and its gameplay routines are Thumb. These facts do not prove that mixed ARM/Thumb FE7 analysis is impossible, but they do mean that correct ARMv4T decoding, mode transitions, GBA memory regions, and code/data boundaries are **unverified**. A successful generic import would not establish correct game semantics. The checked raw route does not use Hopper or IDA. Do not start by modifying the REA fork or swapping the browser engine.

## Prioritized findings

All local paths below refer to the reviewed snapshot; lines may move after fixes.

| Priority | Finding and reproducible consequence | Location / evidence |
| --- | --- | --- |
| P1 | Movement has no activation budget. Mara moves from `(1,1)` to `(4,1)`, then to `(7,1)`, although total travel exceeds MOV 5. Each selection starts with a fresh allowance. | `src/main.ts:74`, `src/rules/actions.ts:57`, `src/rules/movement.ts:67`; AUD-02 |
| P1 | The rules accept commands after a unit acts and during another faction's phase. Sleep does not prevent an attack. UI checks cannot protect AI, replay, or future callers. | `src/rules/actions.ts:44`; AUD-03, AUD-11, AUD-13 |
| P1 | A rescued lord with 16 HP is reported as dead and loses the battle. `isAlive` conflates being carried with being dead; it is reused by objectives, occupancy and status effects. | `src/rules/stats.ts:11`, `src/rules/objectives.ts:9`; AUD-01 |
| P1 | Follow-ups can strike with a broken weapon or from outside weapon range. A one-use sword can produce two attacker strikes; a range-1 sword can strike at distance 10 through the follow-up branch. | `src/rules/combat.ts:149`, `src/rules/combat.ts:206`; AUD-06, AUD-07 |
| P1 | Trading leaves equipment pointing to an item now owned by the other unit. The engine still uses it. Empty-slot transfers and capacity/weapon eligibility are also not validated. | `src/rules/actions.ts:66`, `src/rules/stats.ts:32`; AUD-09 |
| P1 | There is no playable battle cycle: phase/turn never advances in the browser, AI and phase effects are never executed, and terminal outcomes do not lock commands. | Entire `src/main.ts`; static call-path inspection |
| P2 | Attack speed can be negative (`-8`), and forecast hit can be `115`. The US reference floors AS at zero and clamps final battle hit to 0..100. An existing test explicitly expects 115. | `src/rules/combat.ts:48`, `src/rules/combat.ts:111`, `tests/rules/combat.test.ts:40`; AUD-04, AUD-05; FE7 rules below |
| P2 | An ordinary physical miss always consumes durability in our engine. The FE7 hit-effect routine has a miss/weapon-attribute branch before reducing uses. | `src/rules/combat.ts:174`; AUD-08; FE7 `BattleGenerateHitEffects` |
| P2 | Drop permits a distant wall tile, checks neither occupancy nor passenger movement type, and does not update the passenger's action availability. | `src/rules/actions.ts:85`; AUD-10; FE7 `UnitDropRescue` |
| P2 | Browser combat forces `[0,0,99]` every time. Other callers default to a clock-seeded RNG per combat. Neither is a persisted, reproducible battle RNG stream. | `src/main.ts:66`, `src/rules/combat.ts:195` |
| P2 | Starting cavalry and armor share `(1,0)`. The map is seven rows but the Phaser canvas is six rows high. The end-to-end click helper divides by seven despite the six-row canvas, so its passing smoke test misses the framing error. | `src/content/referenceScenario.ts`, `src/main.ts:171`, `tests/e2e/prototype.spec.ts:17`; AUD-12 |
| P2 | Fog movement, weather and faction rules are incomplete. Hidden enemies block the preview as if visible; the collision helper is never called by move; rain/snow use an unsupported universal +1 cost; player and green NPC factions are treated as enemies. | `src/rules/movement.ts:33`, `:62`, `:124`; `src/rules/stats.ts:102` |

The diagnostics are deliberately small and expose violations of the selected contract. They are not a percentage-complete score. Some test fixtures use synthetic high defense to isolate breakage without a death interrupt; those values are diagnostic inputs, not claimed legal FE7 stats.

## Rules corroborated or corrected

The following links all pin FE7-01. No FE6, FE7J or FE8 formulas were substituted.

| Rule | Evidence and conclusion | Implementation decision / remaining question |
| --- | --- | --- |
| Attack speed | [`ComputeBattleUnitSpeed`, 0x08028B68][speed] subtracts positive weight excess and then floors the result at zero: `max(0, Spd - max(0, Wt - Con))`. | Fix missing outer clamp; separately test rescue-adjusted stats. |
| Follow-up threshold | [`func_0802903C`, 0x0802903C][followup] compares the speed gap with 3; ordinary follow-ups require at least 4. Special-effect exclusions are also present. | Retain >=4 for ordinary weapons; do not treat it as sufficient for every special weapon. |
| English effectiveness order | [`ComputeBattleUnitAttack`, 0x08028B10][attack] adds triangle might to weapon might before doubling for an effective target, then adds power. | The prototype's placement of triangle damage inside the effective multiplier is corroborated. Do not "fix" it to an FE8-style formula. Full effectiveness eligibility still needs auditing. |
| Final hit | [`func_08028D48`, 0x08028D48][hit] subtracts avoid and clamps to 0..100. | Raw accuracy can be a diagnostic field; the combat forecast's displayed hit must be clamped. |
| Durability | [`BattleGenerateHitEffects`, 0x0802939C][durability] checks miss and attribute mask `0x82` before calling `GetItemAfterUse`. [`GetItemAfterUse`][equip] handles use decrement, exhaustion and an unbreakable attribute. | Ordinary physical miss should preserve uses. Magic/special-attribute cases must be tested separately; unconditional decrement is wrong. |
| Broken weapons / brave | [`func_080290B8` and its helpers][brave] check the remaining battle weapon before a round and select strike count from the brave attribute. | Preserve the combat weapon through the exchange and gate later rounds on availability. The current `brave` data flag is unused. Verify last-use brave sub-strikes and break-time counter behavior in the game. |
| Rescue eligibility | [`CanUnitCarry`, 0x08017DB4][rescue] rejects `Aid < Con`, so equality is allowed. [`GetUnitAid`, 0x08018450][aid] supports foot CON-1 and mounted 25-CON / 20-CON branches. | Promote the numeric equality question from inference to static corroboration. Other rescue eligibility constraints remain separate. |
| Rescue vs death | [`UnitRescue` / `UnitDropRescue`][rescue] and [unit flags][unit] keep rescued, dead and turn-ended states distinct. Drop sets turn-ended for a passenger whose faction matches the current phase. | Split living, deployed, visible and targetable predicates. For an own-phase drop, the passenger cannot immediately act. |
| Equipment | [`GetUnitEquippedWeapon` / `UnitEquipItemSlot`][equip] scan usable inventory slots and reorder the selected item; eligibility is explicit. | A foreign or unusable item ID cannot remain equipped. Our representation may differ internally, but must preserve observable ownership/order behavior. |
| Weather and terrain | [`GetUnitMovementCost`, 0x080187D4][weather] selects class table pointers by weather; [`SetBattleUnitTerrainBonusesAuto`][terrain] selects class-specific terrain bonus tables. | Replace the unsupported universal weather surcharge with validated tables. Exact table values and flier exceptions are still unresolved in this pass. |
| Seize | [`UnitActionMenu_Seize_Available`][seize] checks the current main lord and a matching location event. | Use scenario-designated eligibility, not any class with `canSeize`. In an original scenario, the eligible actor and event should be explicit content. |
| Selection, statuses | [`PlayerPhase_IdleLoop`][player] has separate unit inspection and selection paths. [Unit status enums][unit] identify sleep and berserk; eligibility checks around these states exist in the player flow and item-use routines. | Model inspection independently from action selection. Sleep/control changes must participate in command availability. Exact cancellation after trade and Canto still require observations. |
| RNG probabilities | Local exhaustive enumeration accepts exactly 8,230 of 10,000 independent uniform RN pairs at displayed hit 70. FE7's battle wrapper calls `RandRoll2Rn`. | Retain the approved probability-level target. This does not prove FE7's stream, RN distribution, call consumption, seeding or cursor effects. |

## Coverage against the original requirements

| System | Confirmed in this pass | Inference / current choice | Unresolved work and discriminating observation |
| --- | --- | --- | --- |
| Turn phases and action ending | Local browser never changes phase; command state is only `hasActed`. FE7 distinguishes moved and turn-ended flags. | An activation state machine is necessary. | Record player/enemy/NPC phase transitions, automatic/manual ending, and remaining commands after each action. |
| Grid and movement | Reachability and occupancy helpers exist; move execution bypasses them. Class/weather tables are supported by static reference. | Existing five-terrain content is a placeholder subset. | Use corridors with known MOV across forest, mountain, desert, fort, wall and door; vary class and weather one at a time. Include allied pass-through and fog contact. |
| Ranges and targets | Ordinary range membership is used in forecast; follow-up bypass is reproduced. | Range unions should use all eligible weapons for the appropriate preview. | Weapon selection, melee/ranged magic swords, siege, staff range, occupied origins, no-counter and hidden targets. |
| Combat | Scoped formula and resolution findings above. | Forecast and resolution should share calculation helpers, not mutable forecast results across invalid strikes. | Reavers on both sides, brave, special weapons, lethality, support/tactician/S-rank modifiers, immunity and exact ordering. |
| Inventory and commands | Five-slot reference scan; local trade/equipment corruption. Only a healing consumable actually applies an effect. | Eligibility and ownership should be enforced by the rules engine. | Empty/full inventory transfers, free equip/discard, trade movement commitment, item-use rejection, keys, steal, take/give/drop and Canto. |
| Classes and progression | The reference has level/EXP, one power stat, growths/caps/promotion fields; prototype has no progression state or implementation. | Separate STR/MAG can serve future games, but the FE7 profile must reproduce its one-power semantics. | Exact Normal-mode EXP, hit/kill/zero-damage/staff EXP, level-up growth/cap order, promotion eligibility/gains and weapon EXP. |
| Terrain, healing and statuses | Local poison is a fixed lethal 3 HP tick after healing; other statuses mostly count down. This is not validated FE7 behavior. | The prior code's poison choice is unapproved provisional behavior, despite its ledger label. | Poison damage range, expiry timing, healing/status cure order, carried units, death from terrain/status and silence restrictions. |
| Death and persistence | Local death only marks the battle unit; carried-lord false loss reproduced. | A battle roster alone does not implement campaign permanent death. | Carrier death, passenger placement, required-character events and persistence between two original battles. |
| Enemy AI | Local selectors are invented policies; `recovery` falls through to wait; no UI execution. | Keep them explicitly labeled prototype policies. | Activation, attack/move sequencing, target scoring and ties, recovery, staff, thief/key objectives, retreat and fog knowledge. No exact FE7 AI claim yet. |
| Objectives/recruitment/events | Simple predicates exist; no general event system. Main-lord seize is corroborated. | Victory/defeat eligibility belongs in scenario data. | Defend timing/tile capture, recruitment and talk, village/chest/door, reinforcements, one-shot flags, event order and required-character loss. |
| Player interaction flow | Browser only selects/moves/directly attacks. It never displays a forecast or accepts cancellation. | Semantic states below are an implementation design, not recovered original internals. | Capture inspect/select/move/action/weapon/target/forecast/confirm/cancel; include cancel after side effects and keyboard/touch parity. |

## Revised architecture

The existing stack is sufficient for this work. Phaser is only the map/presentation adapter; changing engines would not resolve the identified rules defects. Keep TypeScript, Vite, Vitest and browser verification. Test rules without creating a Phaser scene.

1. **Battle state:** phase/turn, scenario/profile identity, unit lifecycle, ordered inventories, event flags, outcome, and persisted RNG state. Keep UI cursor/selection out of the authoritative rules state.
2. **Action session:** original position, proposed path, spent movement, command availability, and the point at which cancellation can no longer roll back. A boolean `hasActed` cannot express this.
3. **Rules boundary:** validate phase, actor status, ownership, target, range, terrain, remaining budget and terminal outcome before mutation. Return explicit rejection or normalized events. AI and player input must use this same boundary.
4. **Combat:** pure forecast; ordered strike resolution; legality rechecked at each round; weapon break and death boundaries; status/EXP effects after the appropriate resolution stage. Do not auto-equip a new weapon mid-exchange unless the reference supports it.
5. **Presentation:** inspection -> selection -> path preview -> proposed move -> command -> weapon/item -> target -> forecast -> confirmation -> resolution. Cancellation moves back through valid states; tests assert what state is preserved or restored.
6. **Content:** original scenarios and assets; FE7-US rule profile with explicit route/difficulty. Separate data for movement/weather/terrain bonuses, item restrictions, progression, objectives and event triggers.

Justified early extension points remain movement profiles, command availability/effects, status hooks, and data-driven content. Add explicit faction relationships and a declared power-stat mapping because the present FE7 slice already needs them. A simple semantic event trace is justified for validation and replay. Defer a general plugin engine, arbitrary resource systems, transformations and new progression models. GoT/DBZ games can later supply separate rule profiles; they must not alter the FE7 validation baseline.

## Revised milestones and acceptance gates

| Gate | Scope | Acceptance |
| --- | --- | --- |
| 0: evidence baseline | This assessment, source identity and rule ledger; collect reference access. | Every rule has source/version, evidence type, coverage, confidence and unresolved questions. Present pass completes the audit, not original-game validation. |
| 1: valid battle core | Action validation, lifecycle, movement budget, inventory consistency, formula/breakage corrections, deterministic state. | All 15 audit probes pass; invalid actions leave state unchanged; replace existing incorrect expectations with reference-backed ones. |
| 2: playable original encounter | Small original map with lord, melee/ranged units, healer and mounted unit; legal starting positions; complete player/enemy/NPC loop. | Select/inspect/move/command/forecast/confirm/cancel works; Wait/End Phase advances play; enemy moves then attacks legally; victory/defeat locks play; restart reproduces the same seeded state. |
| 3: interacting systems | Durability, item/staff use, inventory transfers, rescue/drop/take/give, approved Canto behavior, terrain/status and progression subset. | Boundary fixtures cover last use, full inventory, ineligible targets, poison/heal interaction, rescue penalties and death. Unresolved behaviors are absent or explicitly approved deviations. |
| 4: events and AI | Original objective/event content; recruitment/talk/visit/chest/door; scenario AI profiles. | Events fire once in tested order; no stuck phases; documented AI candidates compared with recorded reference situations. Simplified AI stays labeled. |
| 5: differential validation | Compare normalized reference and prototype traces; resolve remaining rule disputes. | Each supported feature has matched reference scenarios with input/evidence hashes. Publish covered behaviors and remaining differences, not a blanket "FE7 exact" claim. |

Under these gates the current implementation is partial work toward gates 1-2, with disconnected helpers for later gates. Earlier milestones 3-5 are not complete.

## Reference observations and expected outcomes

Each capture needs: ROM digest/header/revision; route/difficulty and chapter; emulator/build; initial save/state digest; options; frame-indexed input sequence; starting units, items, terrain/status/bonuses; displayed forecast; resolved strike/order/use/HP/action/phase trace; screenshots; and final state digest. Use normal gameplay inputs where possible. Mark diagnostic memory modifications separately from unmodified campaign observations.

| Scenario | Expected result or question to resolve |
| --- | --- |
| AS gaps 3 and 4, plus excessive weapon weight | No ordinary follow-up at 3, follow-up at 4, AS never below 0. Include a rescued carrier to test rounding and weight interaction. |
| Effective sword vs armored axe, no other bonuses | Power 10, might 8, triangle +1, effectiveness 2, defense 7 gives 21 ordinary damage. Add non-effective and disadvantage controls. |
| Accuracy beyond bounds | Raw calculated 115 displays 100; negative raw hit displays 0. Forecast/cancel must not change battle state or consume our RNG. Exact reference cursor RNG effects remain deferred. |
| Physical miss, magic miss, zero-damage hit | Ordinary physical miss retains a use; successful strike spends a use even at zero damage. Capture magic and special-attribute cases independently. |
| One-use sword with follow-up; brave with 1/2/3 uses | Exhausted weapon must not perform a later ordinary round. Record brave sub-strike termination and break-time defense/AS behavior before generalizing. |
| Bow at range 2 vs sword at range 1 | Bow attack is legal, sword counter is not. An out-of-range direct command is rejected with no mutation; confirm no phantom follow-up. |
| Move, cancel, then move/attack | Before commitment, cancellation restores the correct position and budget. Completion consumes the intended action. Repeat selection cannot manufacture extra movement. |
| Equip/discard vs trade vs rescue/item/Canto | Capture menu choices, movement origin, remaining MOV, undo availability and turn-ended state after each action. Do not assume all non-attacks share one cost. |
| Rescue at Aid=CON and Aid=CON-1 | Equality permitted, one below rejected subject to other eligibility conditions. Carrying the required lord does not cause defeat. Own-phase drop consumes passenger availability. |
| Trade equipped weapon into a full/empty partner slot | Equipment remains owned and usable; inventory contains no undefined/duplicate entries. Record resulting slot order and automatic equipment. |
| Poisoned unit on fort at 1/2/3 HP and near full HP | Damage range, lethal/nonlethal behavior, cure/heal/expiry ordering and carried-unit processing are open. Keep expected HP unset until observed. |
| Weather and fog corridor | Record reachable costs and blocking for each class/weather; visible preview must not disclose hidden occupants. Determine exact collision stop, reveal and action consequences. |
| Sleep/silence/berserk expiry | Record command availability, control/faction behavior and exact phase of recovery; staff success/miss/use/EXP included. |
| AI target matrix | Vary one factor: current HP, defense, hit, weapon range, retaliation, distance, deployment order or terrain. Record chosen destination/weapon/target; break ties with repeated save-state trials. No expected exact policy yet. |
| Recruitment, defend, seize and carrier death | Record state transitions and event order; distinguish turn number from phase boundary; test correct main-lord eligibility and rescued-passenger handling. |
| EXP threshold / promotion / cap boundary | Record pre/post EXP and stats for damage, kill, miss, staff and promoted opponents in Eliwood Normal. Growth percentages and formula constants remain unset until sourced/tested. |

For probability checks, keep the exact 10,000-pair calculation for the approved independent uniform 2RN model. Do not repeatedly reload one FE7 save state and call the identical deterministic result a random sample.

## Missing access and unresolved effort

No `.gba`, `.sav` or matching save-state file was found in the project search. No `rea`, `mgba`, `ghidraRun` or `analyzeHeadless` executable was found on PATH; that does not prove none is installed elsewhere. The active tool inventory has no REA server. The US research ROM hash is a reference identity, not a checksum of a supplied user file.

For behavioral validation we need a user-selected local FE7 US ROM, an Eliwood Normal save/state, and an identified emulator/version with input and capture access. The [mGBA API][mgba] is a practical candidate. Use copied/temporary saves so reference experiments are reproducible. A browser screenshot of the prototype alone cannot verify FE7 mechanics.

For optional native investigation we additionally need a functioning REA/Ghidra/JDK setup and a validated GBA processor/memory import. First compare a few known instructions and mixed-mode call targets against the pinned research and emulator. Installing a provider without these checks would not resolve the uncertainty. No global tool installation or configuration changes were made in this pass.

Exact RNG sequence/call-consumption fidelity remains the user's approved deferral. Full vanilla AI, hidden information behavior, campaign event ordering, and every special weapon interaction may require substantial investigation. Do not silently substitute approximate behavior when it affects the supported tactical contract. Proposed approximations require a named deviation and user decision; the existing fixed poison tick and generic weather surcharge were not independently approved as exact rules.

Pixel-perfect rendering, original campaign content, music, art and dialogue remain outside initial scope. Original placeholder presentation is still appropriate.

## Evidence ledger procedure

The original four-entry `src/content/evidenceLedger.ts` is a legacy implementation note, not a complete validated rules specification. This assessment supersedes its confidence claims: Aid equality now has static corroboration; poison ordering remains unresolved; no vanilla AI tie-break has been established.

For subsequent work, maintain separate fields for **rule status**, **implementation status**, and **deviation approval**. Suggested record:

```json
{
  "rule_id": "FE7-US-AS-001",
  "rule": "Attack speed is floored at zero after weight penalty",
  "reference": { "game": "FE7", "region": "US", "route": "Eliwood", "difficulty": "Normal", "rom_sha1": null },
  "status": "static-corroborated",
  "evidence_ids": ["FE7-01", "FE7-02", "LOCAL-02"],
  "source_locator": "asm/code.s:48096; ComputeBattleUnitSpeed; 0x08028B68",
  "coverage": "Ordinary attack speed calculation; original game not executed",
  "test_scenario": "AUD-04-attack-speed-floor",
  "implementation_status": "contradicted",
  "decision": "Add outer max(0, ...), then compare rescue/weight boundary cases",
  "deviation": null,
  "deviation_approval": "not-applicable",
  "unresolved": ["Reference capture on supplied ROM"]
}
```

Use `observed-reference` only with an actual trace; `static-corroborated` for bounded source reasoning; `inference` for a hypothesis; and `unresolved` where evidence is insufficient. Preserve contradictory evidence. A rule must not become confirmed merely because the code and its own test agree. REA Evidence IDs can be added when REA is actually run; do not fabricate them.

## Reproduce this audit

```bash
npm test
node scripts/audit-reevaluation.mjs
```

The second command currently exits 1 because 13 checks expose existing defects. It opens no browser or network listener and makes no gameplay-source changes. It is intentionally outside `npm test` so the existing baseline and the independent acceptance failures remain distinguishable. Promote each corrected case into the normal regression suite as implementation proceeds.

[rea]: https://github.com/ExcaliburGroupLead/ReverseEng/tree/ec67aebed02dbd20fa5c7703fcd183ad0b1c343c
[rea-skill]: https://github.com/ExcaliburGroupLead/ReverseEng/blob/ec67aebed02dbd20fa5c7703fcd183ad0b1c343c/.agents/skills/reverse-engineer-anything/SKILL.md
[rea-evidence]: https://github.com/ExcaliburGroupLead/ReverseEng/blob/ec67aebed02dbd20fa5c7703fcd183ad0b1c343c/.agents/skills/reverse-engineer-anything/references/evidence-workflows.md
[rea-raw]: https://github.com/ExcaliburGroupLead/ReverseEng/blob/ec67aebed02dbd20fa5c7703fcd183ad0b1c343c/docs/raw-binary.md
[rea-language]: https://github.com/ExcaliburGroupLead/ReverseEng/blob/ec67aebed02dbd20fa5c7703fcd183ad0b1c343c/src/ghidra/GhidraRawBinaryLanguage.ts
[fe7]: https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b
[speed]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L48096-L48131
[followup]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L48776-L48840
[attack]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L48051-L48094
[hit]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L48351-L48377
[durability]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L49238-L49399
[brave]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L48842-L48931
[rescue]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13213-L13319
[aid]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L14090-L14145
[unit]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/unit.h
[equip]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L10039-L10185
[weather]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L14591-L14629
[terrain]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L47536-L47582
[seize]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L34085-L34141
[player]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L22312-L22588
[mgba]: https://mgba.io/docs/scripting.html
