# Source-derived growth and level contract

## Scope

`src/rules/progression/growth.ts` calculates one already-earned level's seven
stat gains. It is disconnected from actions, saves, class defaults and live RNG.
It requires explicit ordered character growths, pre-growth stats, actual caps,
growth-boost status and an injected caller-owned16-bit RNG. It neither awards
EXP nor applies levels, healing, promotion or a second magic/strength axis.

Source: StanHash/fe7_us commit `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`.
- [asm/code.s](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s), blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`.
- [asm/code_1.s](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s), blob `5967caa0d4a332d30ff0f5daa096c95fc452fb00`.

## Level application and draw ownership

`BattleApplyExpGains` (0802956C) calculates both combatants' awards, updates both
battle EXP bytes, then calls `func_08029660` first for actor, then target.
That routine first checks EXP eligibility. When the eligible EXP byte exceeds99,
it subtracts100 and increments level once. If the new level equals20, it
subtracts the overflow from the displayed award and sets EXP255. This is not
a general multi-level loop. The pure growth calculator intentionally does not
replicate the eligibility or level-application stage.

The first growth pass uses character PInfo bytes0x1c..0x22 in exact order:
HP, POW, SKL, SPD, DEF, RES, LCK. Unit status bit0x2000 adds5 to each rate on
this first pass only. POW is one axis; no independent STR/MAG rolls exist here.

`GetStatIncrease` (080295E0) accumulates a guaranteed point while the rate is
strictly greater than100, subtracting100 each time. It then calls `RandRoll`
exactly once, including rate0 or100. Therefore100 and200 still consume one
draw, and their final tested rate is100, not0.

`RandRoll` (08000E60) unconditionally calls `RandNext_100` (08000E04), which
calls `NextRN` once and computes floor(random16 *100 /65536). The comparison
is rate greater than random100. This calculator accepts the canonical raw16-bit
draw rather than substituting a prototype percentage helper or its shortcuts.
It records every consumed draw, its stat, pass, effective rate and raw gain.
It does not own or reseed the RNG, and cannot undo draws if the injected RNG
returns an invalid result or throws.

All seven initial rolls occur even if early stats succeed or are capped. If
the sum of **raw** gains is zero, make up to two further ordered passes using
unboosted base rates. Each retry aborts immediately at the first positive raw
gain. No success after both retries is a valid blank level. All-zero rates
therefore consume21 draws; an initial success consumes7. A retry success in
position i (zero-based) consumes8+i or15+i draws.

## Caps and HP interaction

`func_08029970` applies caps only after initial/retry selection. A raw gain
on a capped stat counts as success and prevents a retry even if all final
gains become zero. Caps are HP60 for non-red faction,120 for red; POW/SKL/SPD/
DEF/RES from class JInfo bytes0x14..0x18; LCK30. This pure calculator requires
those explicit caps, validates HP/LCK shape, and rejects preexisting over-cap
stats rather than inventing a repair policy. Class caps are not defaults.

`UpdateUnitFromBattle` (08029C24) copies resolved current HP from the battle
unit and separately adds max-HP and other stat gains. There is no matching
current-HP increment for the max-HP gain. `UnitCheckStatOverflow` (08017C64)
checks stat caps afterward; its inspected routine does not add current HP.
The calculator returns max-HP growth only and cannot be used as healing.

## Evidence limits and confirming observation plan

These rules are **source-derived**. Runtime report42430257719 only established
one replayed level2→3, EXP99→9 case, with maxHP23→24, DEF7→8, RES0→1,
LCK3→4 and currentHP18 after the counterattack. It supports separate current
and maximum HP but does not prove draw counts, rates, retries or all caps.

The observation worker has been given this smallest confirming package:
1. Capture actual character growth bytes, class caps, boost status and RNG
   state immediately before and after the level-growth call. Distinguish
   growth draws from earlier combat draws and later presentation activity.
2. Replay a controlled zero-rate case (21 draws, blank level),100% case
   (7 draws), and all-capped successful-raw-growth case (7 draws, no final gains).
3. Verify first/second retry early exits and unboosted retry rates after a
   failed boosted first pass. Capture raw delta fields before cap application
   when instrumenting the reference, not just final stats.
4. Verify level19→20 EXP sentinel/display overflow, and injured max-HP growth
   without current-HP healing. Keep source facts separate from actual results.

No fixture should claim these observations before actual capture. Live
integration still needs canonical stat/class mapping, RNG ownership and
transactional application across combat, save/load and campaign transitions.

## Validation and restart

22 growth tests pass, including all256 base-byte rates at every integer
percentile, both with and without boost (51,200 combinations), both retry
passes at every stopping position, caps, validation and no mutation.
Combined reward/growth suites:52 passed. `npx tsc --noEmit`:passed after
correcting TypeScript's zero-array narrowing. No browser checks were required
for this disconnected package and none are claimed here.

Next: consume the richer reference capture and add actual-input fixtures;
keep growth disconnected until the exact RNG checkpoint and profile adapter
are independently established. No guessed GoT level/class configuration.

Validation hardening: shared array references cannot bypass the signed stat-cap
bounds. The same22 tests and typecheck pass with an aliasing regression case.

## Separate review of application and current HP

The no-healing finding is **not inferred from the roller API**. Directly comparing
both cases in the sanitized report gives:

- `melee`: actor before HP23/max23, after HP18/max23.
- `experience-99`: actor before HP23/max23, after HP18/max24.
- Both record the same incoming counter damage5. The second case therefore
  gained maxHP without an accompanying currentHP point in this sampled battle.

This is bounded runtime evidence for ordinary combat, not a claim about
promotion, staff effects, arena, scripted healing or every presentation path.

The separately traced source ordering is:
1. `BattleGenerateRealInternal` (08028298) initializes battle units and weapons,
   computes triangle/terrain, and calls `BattleGenerate` to resolve combat.
2. After target weapon restoration/checks, a nonzero target ID leads to
   `BattleApplyExpGains`: both EXP awards and accumulated EXP bytes are computed
   before either combatant's growth. Actor growth precedes target growth.
3. Growth and cap helpers populate delta fields0x73..0x79. They do not add those
   deltas to the saved unit's currentHP. Subsequent death/statistics routines
   inspected here do not supply a maxHP-to-currentHP growth increment.
4. `BattleApplyUnitUpdates` (08029A70) writes resolved inventory slots, then
   calls `UpdateUnitFromBattle` for actor and existing target. The latter copies
   level, EXP, battle currentHP and status; adds separate maxHP/stat deltas;
   runs stat overflow checks; then updates WEXP, inventory and EXP statistics.
   The intermediate `UpdateUnitDuringBattle` (08029D0C) likewise copies battle
   currentHP and WEXP, not growth healing.

### Smallest proposed pure level transition

Keep award calculation, level transition, growth rolling and unit application
as separate contracts. A future pure transition function should accept only
validated pre-award level1..19, EXP0..99, award0..100 and explicit ordinary
eligibility. Return a detached plan with next level, next EXP, displayed award,
and whether exactly one growth invocation is required. For an eligible unit:

- Total below100: retain level, use total EXP, no growth.
- Total at least100: increment level once, retain total minus100 and request
  one growth invocation.
- If the new level equals20: use EXP255 and displayed award equal to incoming
  award minus the overflow (equivalently100 minus pre-award EXP). Growth still
  occurs on entering20. Disabled/ineligible state must be handled explicitly,
  not passed through arithmetic that would wrap an EXP byte.

This plan should have boundary tests at totals99/100/199, levels18/19, award0,
and eligibility false. It must not silently promote, heal or consume RNG during
preview. Unit application then copies the independently resolved combat HP and
adds the proven capped maxHP/stat deltas exactly once. It must preserve rollback
and save/load ownership; no implementation or live schema change is claimed yet.

### Canonical RNG mapping remains an integration gate

The existing prototype `src/rules/random.ts` advances a single uint32 state;
the pinned reference `NextRN` uses three16-bit state words at0x03000000. These
are not interchangeable states or streams. The observer was asked to capture
all three words immediately around growth or individual growth RandRoll calls,
separating combat and later presentation consumption. The injected raw16-bit
API is ready for such evidence; it does not establish a mapping by itself.
Do not replace this with `rollPercent`, seed conversion, fabricated draws or a
whole-battle end-state match that cannot identify growth's own draw interval.

This review changes documentation only. No tests were rerun for the review;
the prior22/52-test and typecheck results remain the implementation checkpoint.

### Pure transition implementation checkpoint

The bounded proposal is now implemented in `levelTransition.ts` as
`planFe7LevelTransition({level, experience, award, eligible})`, returning
`{level, experience, displayedAward, growthRequired}` without RNG or state
mutation. It explicitly preserves disabled/ineligible units and rejects a
level20 record without EXP255. Nine tests cover all191,900 ordinary
level/EXP/award combinations plus sentinel, eligibility and invalid inputs.
The helper does not provide eligibility, healing or an automatic promotion.

Recorded v3 run42430912304, artifact13597432608, SHA256
`3c08aa50cffc15589f02cac032e46b2c28370e480ca94a9b9b2c8574aae51cb6`
now supplies actual actor and target classPower3 and unpromoted flags. Tests
predict normal round EXP10 from those recorded inputs and reproduce the
recorded level2/EXP99→level3/EXP9 using that same round award. Actual normal
and level-up currentHP18 remain independently recorded. These comparisons do
not claim the uncaptured growth RNG stream has been validated.

The pinned `NextRN` routine (08000BE0, code_1.s lines1..108) also gives a
source-derived adapter check: for original unsigned16-bit words[a,b,c], form
`t = ((b << 11) + (a >>> 5)) &65535` and
`u = ((c << 1) + (b >>> 15)) &65535`. The returned draw is `t XOR u`;
next state is[draw,a,b]. This derivation was sent to the observer for independent
direct-call comparison. It is not yet runtime-verified and no automatic
mapping from the prototype uint32 state or default FE7 seed is asserted.
