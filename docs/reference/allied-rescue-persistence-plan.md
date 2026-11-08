# Allied Rescue browser-persistence correction

## Scope and checkpoint

Bounded package on `codex/shared-engine-continuation`, PR5, after Trade correction
`591d8c65773516781acb24e1967ff2f4b0a8ced8`. Frozen PR4 is untouched. The initial
plan/test checkpoint `b84f85b874aaabb55475896a3658edef9bf7cd99` preceded the fix.
The parent approved the relationship-only correction; promotion confirmed no
ownership conflict. Implementation changes only `battleSnapshot.ts` plus this
contract and its tests, not actions, controller, progression or serialization.

The corrected defect is specific: a trusted authored catalog may contain both
player and NPC units. `canRescue` and the action/controller allowed an eligible
allied passenger, but `validateBattleSnapshot` required linked factions to be
equal. Fixed-content Rescue committed an unsavable state; progression Rescue
failed post-action snapshot validation atomically and committed nothing.

## Evidence and limits

Pinned source: StanHash/fe7_us commit
`5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`, `asm/code.s` blob
`3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`, independently fetched and inspected.
No source, ROM, state, log or new runtime observation is added to this repository.

- [Rescue target filter 08023DD8][rescue] calls `AreUnitIdsAllied`, excludes
  Berserk and carrying/carried targets, then requires `CanUnitCarry`.
- [Alliance helper 080238B0][alliance] compares unit ID bit `0x80`. Blue and
  green are allies. The adjacent `080238C4` helper compares `0xC0` for exact
  faction; these rules must not be interchanged globally.
- [Capacity 08017DB4][capacity] accepts Aid equal to passenger Con and rejects
  lower Aid. [Take target filter 08023EF8][take] requires exact actor/donor
  faction but checks the identified passenger's capacity, not passenger faction.
- [Drop 08017E08][drop] only applies the ended bit when the passenger faction
  matches the current phase. This supports retaining the existing own-phase
  distinction, not changing allied-passenger behavior in this persistence fix.

This is a shared browser JSON snapshot compatibility correction. It is **not**
an FE7 SRAM format, suspend-save compatibility or new normal-input reference
acceptance claim. No browser/emulator run or observer/workflow change is included.
Synthetic tests establish our engine's behavior only. Full allied Rescue input
observations, source-complete coordinate/phase behavior, carrier death/combat,
recruitment and wider support sequencing remain separate work.

## Approved implementation

The fix replaces only the carrier/passenger **relationship faction** condition inside
`src/rules/battleSnapshot.ts`. A link may have:

1. the same non-neutral faction (player/player, NPC/NPC, enemy/enemy), or
2. explicitly player/NPC or NPC/player.

Do not call `!isEnemy` by itself: the current helper treats neutral as non-hostile.
Do not call `canRescue` on an already-carried passenger: its pre-action on-map and
not-carried checks intentionally fail for valid persisted links. Do not use the
current phase to determine an established link's alliance. Do not replace
`isOwnCarriedPassenger` or change Take/Trade/Give target rules.

Enemy/enemy is already accepted by current actions and snapshots and is retained,
not newly admitted. Player/enemy, NPC/enemy and reverse hostile links remain
invalid. Neutral links are not produced by a legal shared action; explicitly
reject even neutral/neutral rather than preserving that malformed old loophole.

Keep every unit's trusted-template faction identity check unchanged. A save
cannot turn a player unit into an NPC to justify a link. Preserve roster IDs,
known/non-self references, reciprocal links, no nested carrying, living units,
bounded coordinates, independent carrier terrain, overlap checks, exact content,
inventory ownership, activation, Canto and history validation. The carried
passenger remains exempt from independent terrain occupancy, and its bounded
legacy position is never silently synchronized.

Capacity boundary: **fixed snapshots currently do not recalculate Aid**. Rescue,
Take and Give actions enforce it. Progression sessions additionally recheck
capacity after validating progressed stats. Preserve both existing boundaries;
do not quietly add a stricter fixed-save rule or remove the progression guard.
Test Aid equality and action rejection below capacity, plus progressed-capacity
rejection. A new fixed-state anti-forgery capacity rule requires separate review.

No fields, schema versions, catalog IDs, storage namespaces, migrations or
history inference are added. Old supported bytes must serialize identically.
No change to `actions.ts`, `stats.ts`, controller or progression serializers is
needed for this relationship correction.

## Test and review gates

`tests/rules/allied-rescue-persistence.test.ts` is the scoped executable contract.
The before-state checkpoint marked eight known failures explicitly with
`test.fails`. The reviewed implementation converts all eight to ordinary tests
and expands malformed-link, other-phase flag and capacity coverage. There are
no remaining expected-failure or skipped cases in this package.

- Fixed direct Rescue in both player/NPC directions and controller Rescue in
  player phase; cancellation/query purity; identical direct/controller result;
  Rescue to canonical snapshot/reload with exact factions, links, flags,
  positions, inventory and RNG retained. Preserve Canto preview rollback.
- Already-supported same-faction donor Take of an allied passenger, then Drop,
  including save/reload between steps. Preserve other-phase passenger position
  and acted flag, no `postTakeTrade`, and no new Trade/Give permissions.
- Registered progression catalog: direct/controller Rescue parity, no rewards
  or RNG use, successful-operation sequence once, runtime-envelope reload and
  ordinary progression-session reload. Current failure must remain atomic until
  the contract is fixed.
- Baseline same-faction player/NPC/enemy and old marker-free bytes remain exact.
  Hostile/neutral links, identity mutation, unknown/self/one-sided/nested/dead
  links and carrier/independent-unit terrain failures remain rejected without
  input mutation. Valid carried-only terrain and bounded stale coordinates stay
  accepted. Progressed capacity cannot become invalid after a reload.

The plan/test checkpoint was committed before implementation and the parent
approved the contract. The scoped implementation is separately committed from
Trade and promotion. Exact-head isolated review and later browser acceptance
remain separate gates, not implied by a passing synthetic suite.

## Validation

The test-only checkpoint passed **31 controls with 8 expected failures** (39
cases), TypeScript and whitespace checks. The expected failures are four fixed
allied reload cases, three progression acceptance cases and the synthetic
neutral/neutral rejection. The approved implementation passes all **52/52** new
regressions and **281/281** focused tests across 13 support/fixed/progression
files, TypeScript and the guarded **142-file** release build (existing chunk-size
warning only). Parent owns remote publication and the active integration index.

The first full-suite run, concurrent with the build and promotion work, had
**1471 passing cases and one timeout** in the unchanged exhaustive level-transition
test (5-second limit). The non-build-concurrent full rerun passed **1472/1472**
tests across **99 files**. Full-worktree counts include the promotion worker's
separate changes and do not independently
accept that package or claim an isolated exact-head result. No browser/emulator,
new reference observer or FE7 SRAM validation was run.

[rescue]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38252-L38299
[alliance]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L37558-L37584
[capacity]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13213-L13238
[take]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38396-L38449
[drop]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13261-L13305
