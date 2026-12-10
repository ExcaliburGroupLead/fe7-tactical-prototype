# FE6 class functions and the shared combat stats contract

Mechanics draft #7. This is evidence and a starter class design for review, not a
campaign roster, weapon-access change, stat rebalance, promotion implementation,
or claim of full FE6 parity. The shared engine remains authoritative.

## Existing combat uses stats and gear

| Outcome | How the current engine computes it | Controlled paired check |
| --- | --- | --- |
| Damage per normal hit | Physical attacks compare Strength and weapon might against Defense; magic uses Magic and Resistance. Defense/Resistance terrain is applied, and the existing weapon-triangle and class-effectiveness multipliers still apply where eligible. | Physical 11 → 14 with +3 Strength, 11 → 9 with +2 Defense, 11 → 10 with forest cover. Magic 7 → 9 with +4 Magic and +2 Resistance. Irrelevant stat-pair controls do not change damage. |
| Displayed hit and actual miss | Skill adds two displayed HIT points per point and attacker Luck adds half rounded down. Defender attack speed, Luck, and terrain avoidance reduce hit. Weapon accuracy and the current triangle bonus apply before clamping 0–100. For intermediate chances the ordinary resolver averages two independent 0–99 rolls; displayed HIT is not literal true hit. | Skill +1 gives displayed 73% → 75%. The same 74/74 misses at 73 and hits at 75. Enumerating 10,000 pairs gives actual misses 14.31% → 12.25% in this fixture. |
| Critical | Weapon critical + floor(Skill/2) + any existing class critical bonus − defender Luck, clamped 0–100. A successful critical is three times normal damage, and a miss cannot crit. | Skill +2 and defender Luck −1 move displayed CRIT 3% → 5%; the same crit roll turns an 11-damage normal hit into 33 damage. A separate fixture confirms the existing class bonus input; no starter class gets such a bonus from this proposal. |
| Follow-up | Attack speed is Speed minus excess weapon weight above Constitution, floored at zero. An advantage of at least four permits another attack if range, survival and durability still allow it. Attack speed also affects enemy displayed HIT. | Effective speed 10 against 7 cannot follow up; 11 against 7 can. Lower Constitution by one under the same weapon weight and the attack speed returns to 10, removing the follow-up. Strike counts agree with the forecast. |

The figures are test inputs/outputs, not balance targets. Nothing changes the
current hit algorithm, damage constants, critical multiplier, weapon triangle,
ranges, RNG, or save schema. The [preceding range checkpoint](combat-range-foundation.md)
covers distance and counter eligibility separately.

## Four functional starting classes

The FE6 column describes the matching Japanese game data at the linked source
revision, not a prescription to copy its numbers. Listed ranks are base class
weapon experience, not guaranteed ranks of every recruit. FE6 checks the
specific unit's weapon experience and any relevant item restrictions at
[weapon use](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/item.c#L254-L290).

| FE6 class reference | How it functions in FE6 | Shared engine today and proposed GoT starting spec for review |
| --- | --- | --- |
| [Mercenary → Hero](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/jinfo.h#L47-L177) | A sword infantry class. Base Move 5; sword D. Ordinary foot terrain costs and no mounted or class crit flag. Hero Crest promotion points to Hero, with Move 6, a higher sword base and new axe access. | Existing mercenary definition has foot movement and stock sword equipment. Its fixed test-catalog rank table also permits lances, so it is not an FE6 sword-only definition. Proposed functional reference: unmounted sword infantry, ordinary foot terrain, no special class bonus; rank and any future Hero extension stay open. |
| [Knight → General](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/jinfo.h#L493-L625) | A lance armor class. Base Move 4; lance D. Forest still costs two, but mountains are impassable. Knight Crest promotion points to General, with Move 5, higher lance base, and new axe access; it retains the armored movement table. | Engine already supports armor movement and armor-targeting effectiveness. The current stock guard uses an axe, so leave that encounter exactly as authored. Proposed functional reference for any future player Knight: armored movement and FE6-style lance use, defense through stats rather than damage immunity, no mounted removement. No stock loadout or rank change. |
| [Cavalier → Paladin](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/jinfo.h#L1400-L1533) | Mounted sword/lance class. Base Move 7; sword E and lance D. Forest is costlier than on foot; its mountain cells are impassable. Its remaining-move behavior is conditional and excludes combat and staff actions. Knight Crest points to Paladin, which has Move 8 and a base axe rank. The promoted terrain table also changes mountain traversal; don't assume a speed boost is the only difference. | Stock Cavalier already has the mounted class and sword/lance rank entries; the current trial equips a sword. Rescue eligibility uses Aid, and certain validated support actions permit remaining movement, not a free second attack. Proposed functional reference: keep mounted terrain, access tiers and explicit removement action rules; do not expand Canto or quietly implement the FE6 Paladin branch. |
| [Archer → Sniper](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/jinfo.h#L673-L805) | Bow infantry. Base Move 5, bow D with foot terrain. Orion's Bolt points to Sniper, with Move 6 and a higher base bow rank. Both have ballista eligibility in the source; it is not reach granted to their handheld bows, which use their own item ranges. | Stock Archer has the foot table, bow rank, and range-two Iron Bow. The supported engine already handles item-specific ranges and cannot conjure an adjacent counter for that bow. Proposed functional reference: bow equipment and foot terrain; treat FE6 ballista eligibility as a separate future map/equipment spec, not approval to implement it now. |

### Reference mechanics and review boundaries

- [Original terrain tables](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/terrain_info.h#L60-L167)
  make terrain a part of each class rather than a flat Move budget: ordinary
  foot and armor both spend two on forest; ordinary foot can cross a mountain
  for four while armor cannot. [Mounted class tables](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/terrain_info.h#L555-L663)
  charge three in forest; base Cavalier cannot cross a mountain, whereas
  Paladin's promoted table charges six. These are examples, not a copied table.
- [Remaining movement](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/playerphase.c#L630-L659)
  in the source needs an eligible class/state and spendable movement, and
  explicitly excludes combat and staff. Its [Aid calculation](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/unit.c#L930-L939)
  also distinguishes foot and mounted units. Shared engine behavior is scoped
  to accepted actions; this does not certify all FE6 Canto/rescue edge cases.
- [FE6 promotion checks](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/itemuse.c#L384-L425)
  require level 10 or above and [class membership for the item](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/data/gamedata/itemuse_info.h#L66-L94);
  the [original transition](https://github.com/FireEmblemUniverse/fireemblem6j/blob/8df37fdea73817ab3fc97d2a1f79c167fe31a2c6/src/battle.c#L1009-L1054)
  follows the fixed target class, applies class-base and weapon experience
  differences and resets level/EXP. The shared engine's current Promotion
  Practice is a single bounded, separate item transition; Company Trials
  tracks progression but does not enable promotion. This is not evidence that
  these four FE6 routes are implemented.
- **Recommended for review:** If Parth wants these classes in campaign rather
  than research only, introduce a separate class catalog instead of changing
  the stock trials. Favor the reference fixed paths over original branching
  promos for the first pass, if promotions enter scope. Confirm exact weapon
  access and ranks, which classes appear in the first tactical map, and when
  promotions enter the campaign before implementation. No named-cast mapping,
  character stats, numerical ranges, or siege decisions are made here.

The reference is reverse-engineered original game data rather than a Nintendo-authored
manual or an emulator run in this task. No upstream code, character data, assets,
or ROM are included; the tests independently describe our existing rules.

## Verification

- Five new combat-stat regressions test the paired examples above without
  changing runtime code.
- TypeScript and 67 focused combat, range, FE6 arithmetic, movement and Canto
  tests pass. Eight packaged Chromium checks total passed on desktop and
  emulated touch. The new test exercises the real training encounter: Iron Sword
  shows **11 DMG / 100% HIT / 4% CRIT**; Steel Sword shows **14 / 88% / 4%**
  against the same target. Querying both forecasts does not change the save.
  Confirming the steel attack matches the existing controller's committed state.
- No hosted CI, Safari, physical-device, FE6 emulator or campaign integration
  claim. No merge, deployment or animations in this checkpoint.
