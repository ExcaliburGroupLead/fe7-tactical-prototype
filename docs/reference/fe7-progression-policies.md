# Source-derived progression arithmetic

## Scope and status

The pure calculators in `src/rules/progression/experience.ts` and
`weaponExperience.ts` are **not wired to actions, profiles, saves or RNG**.
They describe the explicitly supported ordinary FE7 US Eliwood Normal arithmetic,
not a completed progression system. No campaign-specific reward defaults were added.

The source is StanHash/fe7_us at commit
`5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`:
[asm/code.s](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s)
(blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`) and
[include/unit.h](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/unit.h)
(blob `c5188e85f98e4b68c942ec41907662964a0d4e4d`).
Functions below identify exact source addresses; no source routine or ROM data
is redistributed with the calculators.

## Combat EXP: source-derived

- `GetUnitExpLevel` (08029D7C): effective level is level plus20 when promoted.
- `GetUnitRoundExp` (08029D9C): truncate(max(0,31 + target effective level
  minus actor effective level) / actor class power). Class power comes from
  signed JInfo byte0x1a, not a guessed class-name multiplier.
- `func_08029DCC`: kill value is level times class power, plus20 times the
  linked class power for promoted units. Resolve the actual JInfo.jid_promote
  link; the calculator deliberately does not infer what that link means.
- `GetUnitKillExpBonus` (08029E74): zero for a surviving target. In the normal
  branch, start with20 plus target kill value. Deduct half actor kill value,
  truncated, if target value is no greater than actor value; otherwise deduct
  the full actor value. Add20 for thief and40 for boss, then multiply by2
  for an assassin with the recorded silencer flag. Clamp the result at zero.
  Other scenario/hard-mode branches are deliberately unsupported.
- `GetBattleUnitExpGain` (08029F10), `CanBattleUnitGainExp` (08029634) and
  `BattleApplyExpGains` (0802956C): ordinary eligible living player units with
  EXP other than255 gain1 when the resolver positive-damage flag is absent;
  otherwise clamp round plus kill award to0..100. Friendly-only battles and
  final-boss targets do not award ordinary combat EXP.
- The damage marker is the resolver's field0x7c, set before HP-loss clamping
  in `func_08029264`. It cannot safely be derived from the rendered strike,
  weapon durability or final HP difference.

Inputs require explicit promotion, linked-class, faction, alive, boss/thief,
assassin and silencer facts. The calculator supports levels1..20 and positive
class powers1..127 only. It rejects incomplete metadata and EXP outside0..99
or the disabled sentinel255. Arena/link/special flags, staff rewards, applying
levels, stat growths, growth RNG ordering and promotion remain outside scope.

## Numeric WEXP: source-derived

`GetWeaponLevelFromExp` (08016948):0 is no rank;1..30 E;31..70 D;
71..120 C;121..180 B;181..250 A;251..255 S.

`GetBattleUnitUpdatedWeaponExp` (08029AFC) adds item WEXP times the recorded
battle counter to the current category. The item getter `func_08017494`
reads item-table byte0x20 from the **post-resolution** weapon at battle offset0x48.
A broken/changed weapon must not silently reuse its initial identity.

`BattleGenerateHitEffects` (0802939C) increments the counter before the miss
check. `func_080294D8` adds an extra terminal count when either combatant has
zero HP. Thus this counter is neither successful hits nor durability spent.

Another category above250 caps the candidate at250 unless that other category's
class base is exactly251. Final cap is181 for unpromoted units,251 for promoted.
The raw arithmetic can reduce an already over-cap value; tests preserve that
behavior rather than silently normalizing corrupted/incompatible state.

The pure arithmetic accepts eight explicit current and class-base numeric slots,
a category index0..7, explicit item WEXP and counter0..127, promotion and eligibility.
It does not assign names to numeric slots. Ineligible results stay unchanged.
Eligibility must come from a future canonical adapter: ordinary source checks
include player faction, positive HP, play/battle flags, usable-weapon metadata
and weapon attributes. The source returns-1 for ineligibility; this API instead
returns unchanged values with `eligible:false`. It never infers eligibility
from current rank or treats a pending observation as a fallback.

## Runtime evidence versus synthetic tests

Actual sanitized run42430257719, artifact head f683558, replayed all four cases
exactly. Report SHA256:
`8d6ef9daebb8df33356e5d7fcd095e98db3baa08572a4b918b21e3b970560160`.

- Normal melee: player EXP0→10 and numeric WEXP slot0 31→32.
- Cancellation: unchanged progression.
- Starting EXP99: level2→3 and EXP9, with observed stat growth.
- Lethal target HP1: one recorded hit for1 damage, EXP0→30, slot0 31→33,
  and the defeated target slot cleared.

These are actual observations, not complete validation of all formulas. In
particular the report did not yet capture class power/attribute inputs. The
unit tests' classPower3 example produces10/30 but is explicitly synthetic,
not an assertion that the runtime class table was observed as3. Thresholds,
linked-class modifiers, caps, thief/boss/silencer and special cases remain
source-derived and covered by synthetic boundary tests, not runtime-proven.

## Validation and restart

Local `npx vitest run tests/progression/rewardPolicies.test.ts`:30 passed.
Local `npx tsc --noEmit`:passed. No browser or live progression integration was
claimed by these checks.

Next: consume the richer sanitized class/attribute observation; verify all
inputs rather than reverse-solving from an EXP result; establish canonical
item/category and strike-counter adapters; add runtime boundary cases for
misses, multiple strikes, breakage and rank caps. Keep growth/RNG and promotion
unimplemented until their complete policy and application order are verified.

## Richer recorded-input checkpoint

Actual sanitized v3 run42430912304, artifact13597432608, SHA256
`3c08aa50cffc15589f02cac032e46b2c28370e480ca94a9b9b2c8574aae51cb6`
records actor/target classPower3, both unpromoted and not thief/boss/assassin.
`recordedProgression.test.ts` now calculates normal round EXP10 from the
recorded values, replacing inference for that specific comparison. It also
compares the matching level crossing and numeric WEXP rank mapping of the
actual31→32/33 samples.

Full WEXP award inputs (post-resolution item WEXP, counter and class-base
ranks) are not in v3; no synthetic substitute was used to call the award
calculator. Likewise uncaptured final-boss/resolver flags are not silently
fabricated to label a full combat-EXP comparison runtime-proven. The observed
lethal total30 remains evidence, with its complete input comparison pending.
The observer has the precise additional capture request.

## Ordinary staff rewards: source-derived, not runtime-observed

New `staffRewards.ts` stays disconnected from live actions and catalog defaults.
Source routines in the same pinned asm/code.s:

- `func_08029FF8` (08029FF8) checks `CanBattleUnitGainExp`; ordinary player
  EXP255 is disabled. A first battle-hit flag bit2 yields1. Otherwise it uses
  `GetItemCostPerUse` (08017454), truncates cost/20 and adds10; promoted units
  halve that result with truncation; final cap100. Halving precedes the cap.
  The item cost is an unsigned16-bit table field at item offset0x1a.
- `func_08029F7C` (08029F7C) suppresses processing when play flag0x80 is set.
  Its staff-attribute branch increments the player's WEXP counter exactly
  once before computing staff EXP, updating the EXP byte and invoking the
  same level-growth routine. The counter increment does not depend on staff
  success or non-disabled EXP. Its separate category12 non-staff20EXP branch
  is not covered by these helpers.
- `InitBattleUnit` (080285D4) zeroes both battle WEXP counters. Thus an ordinary
  initialized staff branch contributes one count, not a successful-hit count
  and not the terminal combat-hit extra count.
- `func_0802A5EC` (0802A5EC) calls the staff reward routine **before** invoking
  `GetItemAfterUse` and writing the depleted item to battle offset0x48 and
  inventory. Later `GetBattleUnitUpdatedWeaponExp` reads the post-use item.
  Consequently pre-use staff cost and post-use WEXP item value are different
  metadata stages. A broken staff must not be silently assigned its former
  item's WEXP value. Final-use behavior needs an actual reference capture.

`calculateFe7StaffExperience` requires player status, committed EXP, promotion,
recorded miss flag, explicit play suppression and pre-use cost. Special bm
flag0x40 behavior is excluded, not guessed from mode labels. The function does
not validate staff usability, targets, remaining uses, effect or category.
`calculateFe7StaffWeaponExperience` reuses the common rank arithmetic with
one source-derived staff count; callers must separately establish ordinary
staff processing and WEXP eligibility and provide post-use item WEXP and
class/current ranks. EXP255 does not itself disable this WEXP branch.

15 tests pass, including every65536 unsigned cost for promoted/unpromoted
inputs, ordering at cap thresholds, miss precedence, separate eligibility,
explicit post-use WEXP, validation and no mutation. Typecheck passes. These
are source-derived synthetic checks, **not runtime staff validation**.

Smallest actual capture: ordinary successful staff with multiple uses, miss,
EXP255 actor, promoted actor, and last-use staff. Capture pre-use cost/identity,
post-use identity/WEXP, actor/class flags, class-base/current ranks, counter,
miss and suppression flags, EXP/display award and resulting level. Keep
ordinary interaction captures separate from any isolated direct-call tests.
No guessed named staff costs or character classes are fixtures.

## Promotion inventory: not an implemented policy

Inspection identifies `UnitPromote` (08029818) and callers `func_0802CBAC`
(0802CBAC) and `func_0802CC88` (0802CC88). These establish a starting contract,
not authority to enable promotion or infer its eligibility:

- Resolve the actual class link JInfo.jid_promote through GetJobInfo. A missing
  link, inferred class-name relationship or arbitrary GoT class is insufficient.
- The core routine adds promoted-class bonuses to HP/POW/SKL/SPD/DEF/RES from
  JInfo0x22..0x27 and clips against the promoted-class corresponding caps.
  LCK is not among those bonus additions. No separate STR/MAG axis exists.
- Each weapon slot subtracts old class base, switches class, then adds new
  class base and caps at251. The subtraction is stored as a byte before the
  addition, so malformed below-base inputs must not be normalized silently.
- Level becomes1 and EXP0. This routine itself does not add an equivalent
  currentHP increment. That is not yet a verified final promotion HP policy.
- Caller0802CBAC takes an optional inventory slot, records before/after battle
  units and comparative deltas, optionally sets status0x40, and consumes the
  selected promotion item. Caller0802CC88 follows another presentation path.
  These paths must be reconciled with final unit application before rollout.

Remaining evidence: ordinary item/menu eligibility and required-level rules;
class/item/route-specific restrictions; actual old/new class tables, bonuses,
caps and base ranks; single-S behavior across promotion; final currentHP and
status/inventory effects for injured/full/capped units; level/EXP reset;
failed/cancelled action atomicity; save/load and campaign profile mapping.
No default level10 rule, promotion choice, item consumption, healing or class
transition has been implemented from this inventory.

### Promotion core checkpoint

The independent source-defined `UnitPromote` transformation is now isolated
in `promotion.ts`, with seven tests and explicit metadata only. It includes
six capped stat bonuses, unchanged core LCK/currentHP, byte-precise class-base
rank transfer and level1/EXP0 reset. There is no combat single-S scan in this
routine. See `fe7-promotion-policy.md` for strict input bounds and outstanding
final-action/HP/eligibility/item/cancel/save gates. This is not live promotion.

Later [promotion application source review](fe7-promotion-application-contract.md)
establishes signed level>=10 plus item/route-specific class-list membership,
ordinary one-use update/compaction, HAS_MOVED (not a status effect), separate
event callers and differing save-load HP behavior. Class-list contents and
process scheduling remain incbin-only. Promotion already mutates the real unit
before presentation, so generic battle application must not double its bonuses
or restore stale pre-consumption inventory. No live promotion is enabled.

## Correction: battle offset0x52 is not an item rank

Direct write-site tracing in the pinned source establishes this as a per-battle
weapon availability/real-inventory flag. Historical observation fields named
`usableWeaponLevel` retain their actual numeric bytes; that label must not be
interpreted as the item's required rank or rewritten into invented values.

`SetBattleUnitWeapon` (0802877C) initially writes1 and preserves it for ordinary
inventory slots0..4. Missing/special slots, failed range and sleep checks clear
it and the active battle weapon. `BattleInitTargetCanCounter` (0802A1F4) can
clear the defender flag/weapon for counter restrictions. A usable defender
killed before its response can have zero attempts but still retain this flag.
`SetBattleUnitWeaponBallista` (0802896C) explicitly clears it, reinforcing that
special weapon contexts require their own policy. `BattleInitItemEffect`
(0802A4B4) explicitly writes1 for the selected staff/item action.

`GetBattleUnitUpdatedWeaponExp` tests this signed byte for nonzero; it does not
compare a numeric weapon rank. Item rank requirements live separately at item
record offset0x1c. Ordinary availability must be recorded by the canonical
resolver at setup, separately from item catalog data, and retained through
breakage. A final-use staff can have availability1 and post-use item0/WEXP0.
Never infer availability solely from attempt count or original item identity.

The standard adapter owner received this correction before live activation.
Observer schema naming needs explicit versioned clarification while preserving
all already captured bytes. This source review adds no runtime implementation
or new test claim; cached exact routines are review aids, not repository assets.
