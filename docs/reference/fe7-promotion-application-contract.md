# FE7 promotion application: source contract and remaining gates

Reviewed November 8, 2026. This extends the [bounded promotion core](fe7-promotion-policy.md)
without enabling live promotion. The function contracts below remain
**source-derived**. A later [actual bounded ordinary-promotion observation](fe7-promotion-runtime-observations-2026-11-08.md)
now separately confirms two HP cases for one decoded class/item pair. No local
browser/emulator run or new ROM input was used. The reference remains FE7 US,
Eliwood Normal. The shared prototype uint32 RNG edition is not a ROM-identical
stream; neither this review nor that sample changes the prototype RNG.

Source: StanHash/fe7_us commit `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`,
complete `asm/code.s` Git blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`.
The complete blob was read, not a truncated file preview. Flag names come from
`include/unit.h`, blob `c5188e85f98e4b68c942ec41907662964a0d4e4d`;
scenario offset comes from `include/bm.h`, blob
`d7653a6ddd513832b938a1c7651c11fc2500ca0b`.

## Item eligibility and fixed promotion target

[08027400](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L45226-L45378)
reads unit level at offset8 with **signed-byte** semantics and returns false
when it is at most9. Thus level10 is the first eligible normal level; raw level
bytes128..255 are negative, not high-level eligible units. It then selects a
zero-terminated list and searches for the current class ID, JInfo byte4:

| Numeric item ID | Class-list address |
| --- | --- |
| 0x63 | 0x08C97EDD |
| 0x64 | 0x08C97EE3 |
| 0x65 | 0x08C97EE8 |
| 0x66 | 0x08C97EED |
| 0x67 | 0x08C97EF1 |
| 0x87 | 0x08C97EFD |
| 0x89, scenario other than3 | 0x08C97F16 |
| 0x89, scenario3 | 0x08C97F21 |
| 0x8b | 0x08C97F29 |
| 0x96 | 0x08C97F24 |

The map-use dispatcher [08026CD0](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L44437-L44696)
routes exactly those nine item IDs to this predicate. The nonstaff preparation
predicate0802803C uses the same local promotion predicate. Do not call the
predicate with arbitrary unsupported item IDs: its default list pointer is
zero, not a safe fallback list. A reusable helper must reject unsupported IDs.

The actual class-list bytes, item names/attributes and class records are **not
declared in the public source text**. [asm/data.s](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/data.s)
(blob `bb3100bc4e9dfe0b2ecc22cff5de7887606aaa9d`) incbins the interval
0xB857F8..0xCF0CD0 containing those lists. The addresses establish selection,
not list membership. No familiar named-item or FE8 mapping is substituted.

This is only the item/class/level predicate. It does not independently test
positive HP, faction, carried/rescuing state, promoted attributes, available
inventory uses or action context. Those must not be inferred as allowed just
because this function does not test them. The item submenu availability
08022530 separately checks item effect/kind and applicable weapon usability
before calling08026CD0; the item menu entry0802217C checks HAS_MOVED and an
occupied first inventory slot. The menu/process tables needed to prove every
entry path are also incbin-only.

The target is a **single class link**, current JInfo.jid_promote at byte5 passed
to GetJobInfo by UnitPromote08029818. Neither the item predicate nor the core
offers a target choice or derives a branch from the item. Actual old/target class
records and a valid nonzero link remain required metadata.

## Ordinary item application is already a mutation

[DoItemPromoteAction0802CC68 and its caller0802CBAC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L56722-L56827)
establish this synchronous order:

1. Resolve the real unit from action.subject and the selected inventory slot.
2. Record the selected item in the two battle records' initial-item fields and
   the equipped weapon in their weapon fields.
3. Copy the pre-promotion unit into the comparison battle record with
   InitBattleUnitWithoutBonuses080286B8.
4. Call UnitPromote on the **real unit**, not an uncommitted battle copy.
5. Copy that promoted unit into the other battle record, generate comparative
   stat deltas and terrain presentation values.
6. Ordinary item use passes true for the third argument, setting real unit
   flags|=0x40. This is **UNIT_FLAG_HAS_MOVED**, not a status-nibble change and
   not itself TURN_ENDED.
7. Update the selected real inventory slot, initialize the empty battle-hit
   marker and set battle configuration0x10; then start battle animations.

[UnitUpdateUsedItem0801842C](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L14070-L14088)
calls GetItemAfterUse08016730 for a nonzero selected item. Unless item attribute
bit0x8 is set, that helper subtracts one use (0x100 from the packed item), returning
zero when depleted. UnitRemoveInvalidItems08017688 then preserves the order of
remaining nonzero entries and compacts all five slots. Attribute0x8 leaves the
packed item unchanged. Actual promotion-item attributes/uses are not captured
here; do not assume every authored promotion object is consumed identically.
The optional caller slot-1 bypasses item capture/consumption entirely.

**Do not run generic UpdateUnitFromBattle08029C24 on this already-promoted unit
without proving the scheduled path.** That function adds the battle stat deltas
to the live stats and copies battle inventory/flags back. Here the real stats
already changed, while the battle records were copied before item consumption
and the HAS_MOVED write. Blind reuse could double bonuses, restore the consumed
item and erase the new flag. Comparative animation data are not a second reward.

## HP, acted state and Canto: local proof versus scheduled proof

UnitPromote and0802CBAC do not write currentHP. They do not heal by the promotion
maxHP increase. The generic action finalizer
[080181D0](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13755-L13841)
sets TURN_ENDED except for its explicit character-ID0xcd branch, clips currentHP
only **downward** to base maxHP plus currently equipped HP bonus, and unhides a
nonzero-HP unit. It does not refill wounded HP. Player completion callback
[0801CC90](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23528-L23605)
calls that finalizer before the Canto predicate0801CB98.

The Canto predicate requires character/class CANTO attribute and rejects unit
flags&0x10044, including HAS_MOVED0x40. It also rejects action kinds2/3, requires
remaining movement and checks0801865C. Thus the ordinary promotion caller's
HAS_MOVED flag blocks this Canto predicate if retained through completion.
Do not extend this to the other promotion callers, which pass different flags.

The missing process commands prevent proving the entire ordinary-promotion
animation→completion chain from these functions alone. The later actual sample
confirms unchanged currentHP in wounded/full cases, cancellation and settled
TURN_ENDED/HAS_MOVED for class40→42/item100. Capped HP, exact instruction-level
TURN_ENDED/Canto timing, status/carry handling, other paths and interruption
remain unresolved. The source conclusion is unchanged currentHP in the
synchronous caller plus downward clipping in the separate generic finalizer;
actual sample claims are bounded separately in the linked observation record.

## Event routes are separate contracts

- [08079AF4](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L214816-L214836)
  chooses character ID1 for scenario2, otherwise ID2, and calls0802CC88 with
  item0. That wrapper promotes directly, uses InitBattleUnit rather than the
  no-bonuses variant, starts animations and sets HIDDEN. It does not consume
  a promotion inventory item or apply the ordinary level/list predicate.
- [0808F618](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L259610-L259674)
  selects character ID0x28, calls0802CBAC with slot-1 and false, then uses battle
  configuration0x110 and item0 for animation. It bypasses item consumption and
  that wrapper's HAS_MOVED write. No named-character or chapter mapping is inferred.

These are verified call sites, not evidence for an automatic promotion schedule
or user-selectable target. Chapter events/flags and their exact trigger tables
remain separate evidence. Live events must not invoke a generic item action
whose requirements/effects do not match the event route.

## Persistence is not promotion healing

The pinned source has distinct unit-record formats. The 0x24-byte path's writer
080A0810 and reader080A08EC use encoder080A0A60/decoder080A0E9C for blue units.
The decoder [080A0E9C](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L295066-L295360)
restores the class through GetJobInfo, level/EXP, stats, items and eight numeric
WEXP bytes, then sets currentHP to GetUnitMaxHp through08018C40. The saved class
field is seven bits. This load-time refill does not prove the action healed.

The 0x34-byte suspended-battle path080A1100/080A1258 includes action state and
blue/red/green records. Its decoder
[080A16C0](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L296073-L296344)
restores an eight-bit class ID, saved currentHP, state flags, level/EXP, stats,
items and WEXP directly. These format differences are source proof, not an
actual post-promotion save/reload observation or permission to rewrite the
browser save schema. The shared runtime needs its own atomic, validated
promotion event/class/history transition in the existing opt-in edition.

## Bounded eligibility implementation and acceptance

`canUseFe7PromotionItem` in `src/rules/progression/promotionEligibility.ts` now
implements only the fully established08027400 predicate. It requires a raw level
byte, positive class ID, supported numeric item ID, scenario byte, all nine
trusted decoded default item class lists and item0x89's separate scenario3 list.
The default0x89 list is used for every scenario byte other than3; the lists are
never merged or substituted. The level byte is interpreted as signed.

The explicit metadata boundary represents decoded lists as unique positive
class-ID sets (1..255), omitting the raw zero terminator. Empty sets are valid.
Missing lists, unknown item-map keys, duplicate/zero/out-of-range entries,
sparse arrays and malformed scalar values are rejected before evaluating
eligibility, even when the level is too low. These input-validation choices
are the helper's fail-closed contract, not additional source gameplay rules.
The caller must establish provenance; supplying a synthetic set cannot make
its memberships runtime-observed or source-decoded.

The helper neither chooses a promotion target nor mutates inventory, HP, flags,
RNG or campaign state. No runtime imports it. Eighteen new synthetic tests
pass: every raw level byte, threshold/signed boundaries, all nine item paths,
every scenario byte for0x89, empty/default/alternative list behavior, supplied
membership, invalid/missing metadata and frozen-input immutability. Together
with the seven existing core tests, the focused promotion suite passes25/25.
TypeScript and diff checks also pass. An initial test-file syntax failure was
corrected before this successful rerun. That helper checkpoint supplied no actual
FE7 class list or runtime capture and attempted no browser/emulator execution.
The later private CI sample retains only the selected decoded membership fact,
not the raw class lists, and does not introduce runtime defaults.

Live application still requires an explicit shared transaction and trusted
class/item/eligibility metadata. The actual two-case sample now supplies
cancellation, full/wounded final HP, item depletion/compaction and distinct
application/settled flags for one pair. Ineligible level/class/route, capped HP,
other items/classes, explicit mounted movement-mode behavior, carrying/status
restrictions, event-only routes and both actual save forms remain separate gates.
The existing core and all live promotion guards remain unchanged.
The earlier contract-only checkpoint used source/header tracing and diff
checks; the helper checkpoint adds the focused validation above. Parent owns
publication, full integration acceptance and the active integration record.
