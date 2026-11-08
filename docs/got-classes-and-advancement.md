# Classes and advancement — working draft

Status: playable design experiments, not an approved final roster or balance.
The owner chose fixed classes with defined promotion paths. This draft develops
that model for the separate GoT-inspired game, without assigning the story cast
or changing the FE7 reference rules. Character/scene work remains in the other
project chat. See the [gameplay roadmap](got-gameplay-design.md).

The [playable slice](got-pov-implementation.md) now exercises the soldier,
archer and field medic with actual battle/care rewards and post-victory
promotions. Its level-4 starters and numeric policy are demo tuning, not final
cast assignments. The remaining roles and advanced abilities below are still
design proposals.

## Six initial class paths

| Fixed path | Tactical job | Proposed equipment | Principal tradeoff |
| --- | --- | --- | --- |
| Foot Soldier → Veteran Foot Soldier | Shielded generalist; hold ground | Sword, shield | Less reach/mobility than specialists |
| Scout → Ranger | Light-foot repositioning and reconnaissance | Light blade, light bow | Weak protection in sustained frontline combat |
| Pikeman → Veteran Pikeman | Control approaches and threaten riders | Pike, sidearm | Flanks and ranged pressure punish exposed formations |
| Archer → Marksman | Focused ranged pressure | Bow, light sidearm | Close combat, cover and blocked sight |
| Rider → Veteran Rider | Mounted reserve, flanking and redeployment | Mounted spear, sword, mount | Terrain constraints, polearms and possible upkeep |
| Field Medic → Veteran Medic | Nonmagical care and company sustain | Medical kit, defensive sidearm | Low direct offense and reliance on protection |

The names denote proposed training roles. They do not grant social knighthood,
rank in a house, faction membership or a book character's canonical ability.
Do not derive a character's class from an approved sprite or costume.

Soldier versus Pikeman must ultimately differ through equipment/action
tradeoffs, not just stronger/weaker numbers. Likewise, Scout is not simply an
Archer with better movement: reconnaissance, traversal and information need
an actual design if those are to justify its roster slot. Rider value should
come with real map/counterplay constraints. Medic advancement must not require
stealing kills from fighting roles.

These jobs, equipment lists, counters, care actions and reconnaissance ideas
are **design proposals**. This slice implements promotion and a growth bench,
not their combat behavior. It does not introduce FE7's weapon triangle, Canto,
spell/staff rules, class-specific Aid or any automatic supernatural abilities.

## Current test settings

- Each base role has exactly one defined promotion in this draft.
- Eligibility is career level 5; the test curve grants one career level per
  100 XP and caps at level 10. A promotion preserves career XP/level.
- Class modifiers replace the previous class's modifiers. Repeated promotion
  cannot stack bonuses or jump to another role's path.
- Training tags are identifiers/prerequisites, not implemented combat skills.
- These thresholds, names, bonuses and the career-level/no-reset policy are
  provisional. Final class levels, promotion resets, costs/items, minimum stats
  and training requirements remain undecided.

There are no promotions or class assignments for the named story cast in this
draft. Starting test units are trusted creations, not an implemented recruitment
or save-import system.

## Growth experiment

The lab compares two options using the same starting-role profile:

1. **Fixed accumulation:** a 45% growth rate yields
   `floor(0.45 × levels gained)` total points from a fixed starting origin.
   Fractional progress is conceptually carried across levels; it is not lost
   by rounding each individual level separately.
2. **Seeded random:** each stat gets a reproducible local stream, rolling once
   per gained level at the configured percentage. Changing the comparison's
   seed changes the trajectory; rendering, XP awards and promotion do not.

Both methods respect the same stat caps. Fixed output is rounded down; it is
not a claim of the exact capped mean of a random distribution. One displayed
seed is a single trajectory, not a balance study or an estimate of variance.

The trainable axes in this experiment are **vitality, power, precision, agility,
guard and care**. Their eventual combat formulas remain open. Mobility, range,
equipment permissions, class modifiers and promotion bonuses stay separate
from growth. Do not accidentally grow movement or add promotion bonuses again
when rerunning the comparison.

The comparison shows final simulated totals from a starting profile, separately
from the current trainee's XP. It does not apply gains to the trainee, select a
final game-wide growth mode, or switch rates mid-promotion. A future integration
must define a promotion schedule and growth origins before attaching either
method to real rewards/saves. Do not restart the random stream or discard
fractional growth at each partial XP award.

The workbench accepts 0–20 level-ups; the pure model supports bounded longer
experiments. Negative, fractional, missing or overflowing input is rejected
without replacing the last successful result. Profile key order and unrelated
stats do not change an existing stat's random sequence.

### Recorded comparison

For the draft Foot Soldier, nine level-ups from the same starting profile with
seed 7 produced these actual outputs (class/promotion bonuses excluded):

| Attribute | Base | Growth per level | Fixed final | Seed 7 final |
| --- | --- | --- | --- | --- |
| Vitality | 22 | 70% | 28 | 28 |
| Power | 6 | 45% | 10 | 11 |
| Precision | 5 | 40% | 8 | 7 |
| Agility | 5 | 30% | 7 | 8 |
| Guard | 6 | 50% | 10 | 14 |
| Care | 1 | 10% | 1 | 1 |

In this seed the random guard gain is eight points over nine levels; fixed
growth gives four. This illustrates a trajectory's possible divergence, not
the typical result or a reason to approve these numbers. A cohort/quantile
comparison and actual encounters are still needed to assess variance, class
reliability and difficulty. Neither growth model is selected for real units.

## XP reward design to prototype next

XP sources are not implemented by the test award buttons. The following is a
working proposal, not an accepted reward schedule:

- Reward effective combat participation, useful care, objective interactions,
  protection/escort tasks and encounter completion.
- Give medics/supports a viable advancement route without requiring kills.
- Avoid rewards for overheal, no-op actions, repeated completion of one event
  or unlimited damage/heal loops.
- Use idempotent reward-event IDs and explicit per-target/encounter budgets
  before importing rewards into persistent character state.

Compare combat-heavy, support-heavy and objective-heavy encounter traces at
equal encounter budgets before selecting values. A simulated equal XP total
does not establish equal combat contribution or enjoyable pacing. Other
questions include catch-up, overleveled encounters, failed missions, retreat,
late recruits and promotion timing incentives.

## Iteration gates

For the roster: each role must justify deployment through decisions and
counterplay, not a larger stat budget. Test promotions at just below, exactly
at and beyond requirements, plus wrong-path and repeated requests.

For growth: check zero/full rates, caps, rounding boundaries, replay/prefix
consistency, stable stat ordering, invalid inputs, detached state and no use of
global/battle randomness. Existing FE7 tests remain a separate regression gate.

After choosing a growth policy, connect it to real progression events with
explicit origins and promotion records. Then test small neutral encounters
before stitching approved characters/scenes into the final game.

## Verification and portable review copy

This iteration passed 123 combined unit tests, with one existing FE7 Take TODO,
and all 34 combined desktop/mobile browser cases. Sixteen browser cases exercise
the mechanics lab, including all six class paths and the growth comparison;
the remaining 18 preserve FE7 interaction and reference-file protections. Both
the FE7 and separate lab production builds passed. Physical devices remain
untested.

A private review copy is available at
`/workspace/got-gameplay-lab/GoT-Gameplay-Lab.zip`, containing only standalone
`mechanics-lab.html` and `README.txt`. Two additional desktop/mobile artifact
workflows passed with networking disabled during interaction and no secondary
requests or page errors. Direct `file:` navigation is unverified because the
managed browser blocks it; the README includes an isolated-folder local-server
fallback. No public website, story/art assets or reference ROMs are included.
