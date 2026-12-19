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

The development-only comparison opens **D5** (zero-based x=3, y=4), the single marked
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

## Save compatibility if Handhold is approved

The default integrated chapter validates every tile in a saved map against
the trusted template for its content ID. The frozen and D5 Handhold maps
passed their own equality checks; both cross-layout checks failed. This
isolated check does not run the complete loader, but the map guard does not
depend on Bran's position or whether he ever reaches D5.

Do not replace the existing template in place. If Handhold is approved,
retain the original trusted layout for existing saves and assign Handhold a
new trusted content ID for fresh runs. Keep strict matching for both. Before
adoption, test old packaged checkpoints before the climb, after committing a
move, after acknowledging an exchange, and at completion. Check new starts,
both mismatch directions, preservation of invalid saves, and the legacy
climb separately. Neither comparison route writes saves today.

## Reproduce and scope

```sh
npm test -- tests/level-design/winterfellTowerPacing.test.ts
```

Five focused tests passed with Vitest 5.0.3 on exact frozen source for the
tower and controller dependency closure. Focused TypeScript passed. The
variant is also playable through a standalone development preview, but
does not change existing save data or the integrated chapter.

## Try both layouts

Run `npm run dev`, then open
`http://127.0.0.1:5173/dev/level-design/winterfell.html`. A · Original
reproduces the frozen level. B · Handhold adds a visible and labeled ＋ at
D5. Switching layouts resets position, turn and exchanges; Reset keeps
the selected layout; refresh starts Original. Neither writes progress.
Select Bran, move, Wait, and choose Listen at the marked window. Read
through the three original exchanges in sequence.

```sh
node scripts/level-design/winterfell-browser.mjs
```

The script starts loopback Vite on port 5194 and launches Chromium. Set
`CHROME_BIN` for an existing executable if necessary. Chromium
158.0.8127.0 completed both routes by desktop keyboard (1100×850) and
emulated narrow touch (390×650), including the distinct reachable D5
cue, Back, explicit Listen, all three acknowledgments, reset/switch,
reload, and no local/session storage writes. The keyboard run checked
initial Tab order and automatic focus on Wait, Listen, the first
exchange action, and Reset; route destinations were focused directly
before Enter in automation. An isolated forced production compile
produced an inert preview page, verified in Chromium. The ordinary release input list is
unchanged. Full packaged acceptance, physical devices and first-time
player timing remain unverified here.

No live level, host, narrative, mechanics, package or art changed. The
comparison is for review, not adoption.
