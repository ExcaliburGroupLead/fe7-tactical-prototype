# Promotion core transformation, not a live promotion system

`transformFe7PromotionCore` in `src/rules/progression/promotion.ts` implements
only the independent `UnitPromote` routine (08029818), with explicit metadata.
It does not establish promotion eligibility, consume an item, animate, validate
a final campaign unit, or implement save/cancel behavior. No default level10,
character, item, class link or class bonuses are assumed.

Source is [asm/code.s](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s),
pinned commit `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`, blob
`3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`. No promotion runtime capture is
claimed by this package. All test class IDs and tables are synthetic inputs.

## Resolved core contract

- The class pointer changes to the actual target returned by GetJobInfo for
  current JInfo.jid_promote (byte5). The caller must supply that verified link;
  a class name or intended future design is not a substitute.
- Add target JInfo promotion bonuses0x22..0x27 to maxHP/POW/SKL/SPD/DEF/RES,
  clipping to corresponding target caps0x13..0x18. There is one POW axis.
- LCK and currentHP are untouched by this routine. This source fact is
  independent from the previously observed combat-level HP behavior. It is
  **not a runtime-proven final promotion healing policy**.
- In each of eight weapon categories, subtract old class base0x2c..0x33 and
  store the difference as an unsigned byte. Then add target class base and
  cap at251. The helper preserves the intermediate byte operation rather
  than clamping the difference at zero. A below-base current value can wrap;
  this source behavior is covered explicitly, not normalized silently.
- This routine does not call the ordinary combat WEXP single-S scan. It caps
  each category independently; applying a single-S restriction during this
  core transformation would invent behavior. Multiple categories can reach251
  from explicit synthetic input. This does not settle later weapon-use rules.
- Level resets to1 and EXP to0. No RNG is consumed by the transformation.

The six stat additions in assembly are stored as bytes and compared signed.
The helper deliberately supports only nonnegative signed stat/cap values and
sums at most127. It rejects overflow instead of treating invalid byte behavior
as a normal game policy. WEXP transfer, by contrast, explicitly models its
required intermediate unsigned-byte storage.

Because currentHP is not touched here, an artificial lower target maxHP cap
can produce core currentHP greater than new maxHP. The helper does not invent
healing/clipping to turn that intermediate result into a valid campaign save.
A future final-application policy must resolve that domain before any rollout.

## Caller/application evidence

The [application source contract](fe7-promotion-application-contract.md) now
traces the exact signed-level/item/class-list predicate, ordinary item
consumption, HAS_MOVED flag, fixed target link, distinct event callers, generic
HP/turn/Canto finalizer and separate save formats. Actual list contents and
process scheduling remain unavailable in public source text. It explicitly
warns against applying generic battle deltas to the already-promoted real unit.
These are source findings, not live promotion or a settled runtime HP result.
`promotionEligibility.ts` now separately exposes that source-local item
predicate with required caller-supplied decoded lists and no named defaults.
Its synthetic tests establish control flow, not actual FE7 list membership.

Callers0802CBAC and0802CC88 record before/after battle units and comparative
stat deltas; their item/status/presentation paths are not identical. Before
live integration, capture ordinary promotion before, after UnitPromote, and
after the full action settles, with:

- Verified old/target class links, bonuses, caps and base ranks.
- Full, injured and near-cap HP, LCK, POW and all ranks, including multiple
  high categories and class-innate S possibilities.
- Level/EXP reset, status changes and promotion item slot/durability.
- Eligibility/menu/item/route restrictions and failed/cancelled actions.
- Final unit application, replay, save/load and campaign-profile continuity.

Do not infer final healing, automatic promotion, normal-use single-S rules,
item consumption or eligibility from a direct core transformation comparison.

## Validation

Seven promotion-core tests pass, including all256 current WEXP bytes against
all256 old-base bytes at five target-base boundaries (327,680 cases), cap
clipping, separate LCK/currentHP, multi-S transfer, no mutation and invalid
metadata. `npx tsc --noEmit` passes. No browser, live action or reference
promotion capture was performed for this disconnected package.
