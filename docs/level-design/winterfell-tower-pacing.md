# Winterfell Secrets: test one visible handhold

The existing tactical tower is a short unarmed climb, not a battle. This
comparison uses the [unchanged tactical scenario and exchange handlers](../../src/got-secrets/tacticalTower.ts)
from frozen integration PR #4 (`28af47530bc3b921ba22fe38a77e4953808d0eec`),
and runs the actual shared BattleController. It does not describe the
separate native platforming climb.

## Current pacing and proposed change

Bran starts alone at B7 with movement 5 and no equipment. Walls bend one
walkable path back and forth across three bands. The window is G1. Merely
stepping there doesn't complete the objective: commit **Listen at window**,
then acknowledge all three exchanges in order. There is no enemy phase to
solve: the one-unit Wait advances immediately to the next player turn.

The test-only variant opens **D5** (zero-based x=3, y=4), the single marked
connection between the lower and middle bands. Treat it as a visible
handhold, not a new move or action. All other terrain, placement, inventory,
objective and exchange code stay unchanged. The long route remains available.

```text
       A B C D E F G H        A B C D E F G H
       ---- current ---       --- handhold ---
1      # # # # # # W #        # # # # # # W #
2      # . . . . . . #        # . . . . . . #
3      # . # # # # # #        # . # # # # # #
4      # . . . . . . #        # . . . . . . #
5      # # # # # # . #        # # # + # # . #
6      # . . . . . . #        # . . . . . . #
7      # B # # # # # #        # B # # # # # #
```

| Layout | Example stopping tiles, including window | Minimum turns | Move points |
| --- | --- | ---: | ---: |
| Current | F6 → E4 → B2 → G2 → G1 | 5 | 21 |
| Visible handhold | D4 → C2 → G1 | 3 | 15 |
| Long route retained in variant | F6 → E4 → B2 → G2 → G1 | 5 | 21 |

The short route removes two otherwise uneventful Wait/player-turn cycles
and six movement points. It does not delete any window interactions.
Minimum turns and movement cost are calculated with the frozen engine's
actual reachable-tile output; specific routes are then played using the
controller's selection, movement, Wait and seize commands. Tests check
that early or repeated acknowledgments are rejected and that listening
does not change the completed tactical state.

**Recommendation:** Preview both layouts, not an automatic replacement.
Use the handhold only if the art makes it obvious where G1 is and why D5
is climbable. In a later browser test, compare time to first committed
window action, wrong turns, and Back presses on desktop and touch; make
sure the lower/middle/upper bands and the three exchanges are still
legible. Keep the physical and narrative intent of the original climb.
Only Parth decides whether to adopt either version.

## Reproduce and scope

```sh
npm test -- tests/level-design/winterfellTowerPacing.test.ts
```

Five focused tests passed with Vitest 5.0.3 on exact frozen source for the
tower and controller dependency closure. Focused TypeScript passed. The
variant is executable as a test fixture, not a browser route or a proposed
change to existing save data. No live level, host, narrative, mechanics,
package or art changed. Browser/package/physical-device evidence for the
tower belongs to separate release acceptance; no such claim is made here.
