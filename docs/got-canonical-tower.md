# Canonical Winterfell tower contract

## Status and ownership

The coordinator approved this bounded reversible design. This is the contract for replacing the integrated Secrets
platforming gate with a scenario running the original `GameState` and
`BattleController`. The scenario, persistence, shell and view are implemented. Dedicated browser
acceptance and screenshot review remain pending. The existing
`tower.ts`, `scene.ts`, legacy model tests and actual-input climb route remain a
preserved prototype. No shared movement, action, phase, combat or AI formula is
changed for this chapter.

- Tactical presentation worker: this document, new
  `src/got-secrets/tacticalTower*` scenario/event/view adapters and focused tests;
  coordinated Secrets shell routing after the interfaces below are settled.
- Forecast/integration worker: shared canonical snapshot normalization,
  validation/controller restoration contract. Do not copy the trial-specific
  persistence validator into another campaign.
- Original-rules worker: the only writer of shared mechanical rules. The tower
  requires no rule extension.
- Browser verifier: actual-input canonical tower route and interruption checks,
  separate from the preserved legacy climb acceptance.
- Coordinator: approve the documented content choice, publish each scoped
  checkpoint and decide the canonical-versus-legacy entry routing.

## Exact boundary

The chapter has 23 existing passages and three existing overheard exchanges in
`src/got-secrets/story.ts`. Its fixed ending is unchanged: Bran hears the secret,
is seen, slips, is pulled up and pushed, and survives unconscious. The later
loss of the use of his legs remains authored aftermath text, not a combat injury
calculation. The canonical tower never rolls to decide that outcome and never
modifies Bran's tactical HP to simulate the authored fall.

The proposed gameplay replacement is explicit: move through a tower route on
the ordinary grid, commit each activation normally, and use the existing Seize
objective action on the upper-window tile. Then acknowledge the three authored
exchanges one at a time, forward only, with Journal access. This replaces timed
jump/grip physics and real-time wind/listening input. It does not pretend those
old reflex mechanics are original-grid mechanics. The coordinator approved
this listening-content choice. A future turn-based listening challenge would
need a separate authored event contract, not an invented change to movement or
action economy.

## Scenario data, not a second engine

A proposed 8-by-7 schematic route uses only the original plains and wall terrain
definitions. `.` is a walkable stone route; `#` is blocked stone. The route starts
at B7 and ends at G1. It is a floor-plan schematic, not simulated climbing height.

```
######.#
#......#
#.######
#......#
######.#
#......#
#.######
```

The route is 21 ordinary movement-cost-one steps. Range, occupancy, path search,
move preview, Back, Wait, turn reset and exact-tile Seize all come from the
original controller/rules. No teleport, velocity, jump/grip rule, automatic
movement, timer-based victory or scripted successful input is added. With no
enemy/NPC actors, the original phase code skips their empty phases; the chapter
must not invent meaningless enemy turns.

The single blue player unit is displayed as Bran but uses a clearly labeled,
**provisional scenario profile** copied from an existing original foot-unit
profile. That is not approval of a final Bran class, stat spread, weapon or
promotion. Keep the inherited mechanical fields unchanged, provide no inventory
or opponents, and disclose the provisional profile in the scenario briefing and
unit details. Any original class label must be described as a borrowed prototype
profile, not a cast assignment. No yellow support actor is needed or claimed.
Do not alter the shared original roster to create this scenario.

A scene factory returns a normal `GameState` with one required player unit,
`objective: { type: "seize", tile: { x: 6, y: 0 } }`, and that unit as
`seizeUnitId`. Static content identity/version, terrain, classes, map, roster and
objective are registered with the shared validator. There is no combat, XP,
promotion, temporary-support mechanic, new status effect or new enemy AI.

## Authored event state

The minimal external event record is `{ heard: 0 | 1 | 2 | 3 }` beside the
canonical battle snapshot. Derive the displayed mode rather than saving a second
mechanical phase:

- No canonical Seize victory: climbing. `heard` must be zero.
- Canonical Seize victory and `heard < 3`: listening to the next fixed exchange.
- Canonical Seize victory and `heard === 3`: story gate complete.

An explicit listening acknowledgment increments `heard` by one. It cannot move a
unit, change HP, consume RNG, spend an action, skip a missing exchange, or advance
the parent chapter before all three are acknowledged. Repeated rendering, saves,
reduced motion, Journal, page visibility and route animations do not acknowledge
an exchange. Journal lists canonical action history plus exactly the acknowledged
exchanges. No Previous action is added.

The display may label the existing objective command “Listen at window” if it
still invokes the original Seize action and makes the exact-tile requirement
clear. Hiding unavailable buttons is presentation only. No special click handler
may directly set `victoryAchieved`, teleport to the window or call
`completeClimb()` before the derived event gate is complete.

## Shared save and controller interface

The existing `got-story:secrets:save:v1` and trial/legacy battle namespaces are
read-only to the new tower edition. A new versioned canonical Secrets namespace
holds the chapter checkpoint, registered tower identity, normalized canonical
battle and authored event record atomically. A separate unrelated campaign save
must never be written as a side effect of this chapter.

The forecast/integration worker owns new `src/rules/battleSnapshot.ts` with
`validateBattleSnapshot(value, template)` and `committedBattleSnapshot(state)`,
plus a controller restoration helper outside the pure rules module. The APIs
will support:

1. Validate a canonical snapshot against an explicit trusted scenario factory.
   Accept the matching Seize terminal flag; retain strict roster/content,
   inventory, carry, activation and RNG validation.
2. Produce a committed snapshot with the original Cancel operation on a clone.
   Uncommitted movement reloads at its original anchor. Committed inventory,
   support or Canto data remains committed. Never replace the live controller
   with this save projection on each render.
3. Restore a controller from the validated snapshot, including existing
   committed Trade/Canto semantics where the registered scenario supports them.
4. Validate/save the tiny authored event envelope without a second battle
   reducer. No arbitrary scenario callbacks, URLs or executable data come from
   storage.

Bad, oversized, inaccessible or incompatible data is preserved and reported.
Replacing it requires an explicit restart decision, not a silent reset. Reload
must preserve committed route progress and acknowledged exchanges; it must not
replay a Seize or auto-acknowledge text. This persistence change from the legacy
“reload restarts the climb” prototype must be stated in the new UI.

## Presentation and lifecycle

Use the existing canonical viewport renderer and ordinary controller commands.
Keep the solid blue range grid, immediate fast path animation, Back rollback,
phase label, End Turn, unit/profile inspection and Journal. The tower's narration,
commands and listening dialogue stay within the playfield. Narrative Next taps
remain gated while tactical actions are active; pressing a tactical command
cannot also skip a passage.

The legacy Phaser tower simulation must not run concurrently and overwrite the
new event state. The preferred shell integration destroys that scene when the
canonical tower mounts, and recreates the existing story scene after the gate,
without editing the preserved physics or legacy scene logic. Pause/menu and
visibility transitions must suspend input and timers; navigation destroys the
canonical view and cancels presentation callbacks. Recreating the scene cannot
reset the canonical save or replay the authored outcome.

## Acceptance and next steps

Before calling this complete:

- Unit proofs compare identical command streams against direct original
  controller use; blocked tiles, over-budget movement and off-window Seize fail
  unchanged. Back restores the original square; committed Wait stays committed.
- The entire route is solved through public commands at the original movement
  budget. No fixture grants victory or injects a completed checkpoint.
- Event proofs cover exact exchange order, duplicate acknowledgment prevention,
  pre-objective refusal, canceled movement, replay-safe mount, Journal and RNG.
- Persistence proofs cover reload before/after a movement commit, at the window,
  after each exchange, corrupted data, mismatched content and storage failure.
  Existing prototype and other campaign raw saves remain unchanged.
- Actual-input desktop/touch tests complete the route and three exchanges, reload
  mid-route/listening, cancel movement and navigate away. All controls, Journal
  and dialogue fit the viewport. Capture real pixels in private CI.
- The 23-passage story, existing exchange wording and final outcome are unchanged.
  The canonical chapter gate cannot be bypassed by scene taps or old platforming
  controls.

Current next action: publish the recovered canonical tower checkpoint, run its
independent source and immutable-package browser gates, then inspect their real
desktop/touch screenshots and fix any failed behavior.
Local Chromium remains unavailable after the recorded socket denial; no launch
retry or local browser pass is claimed. Physical mobile/Safari and deployment
remain separate gates. Every checkpoint is committed for central publication;
no merge, public hosting, visibility change or new dependency is authorized here.

### Scenario/event checkpoint

`src/got-secrets/tacticalTower.ts` now provides the approved content factory and
minimal authored exchange state. Five new unit cases pass, including the entire
21-step route through public controller commands in five turns, exact-tile Seize,
blocked/budget refusal, Back, committed Wait, ordered acknowledgments and unchanged
battle/RNG/story text. TypeScript passes. This is not shell, persistence or browser
completion; those adapters are the next package.

### Persistence checkpoint

`tacticalTowerPersistence.ts` now uses the shared snapshot validator and original
Cancel projection, with one separate atomic canonical Secrets namespace. Seven
new tests pass: legacy/trial isolation, uncommitted rollback without live-state
mutation, committed route reload, Seize and each exchange reload, gate rejection,
invalid/oversized/content-tampered preservation and read/write/verification failure.
TypeScript passes. Shell/view and actual-input acceptance remain pending.

### View adapter checkpoint

`tacticalTowerView.ts/.css` mounts the existing canonical renderer with
presentation-only labels and hidden unavailable commands, then replaces it with
forward-only exchanges and the exact existing-sheet faces. The shared renderer
now supports optional scenario labels/profile notes/Journal delegation without
altering command legality. Unarmed figures no longer paint a nonexistent sword.
One tap recognizer survives exchange rerenders, so the compatibility click cannot
skip a second line. These modules typecheck and the 22 related model/persistence/
command tests pass; they are not yet routed from the chapter shell or pixel-tested.

### Shell integration checkpoint

The default Secrets entry now uses the canonical gate and new namespace.
`?tower=legacy` preserves the old platforming version and original save. The
shared story adapter has an optional persistence injection; Wolves/legacy defaults
are unchanged. The canonical shell destroys the old Phaser scene at the tower
and recreates it afterward, without editing legacy physics/scene logic. The
existing integrated-story suite now explicitly requests the legacy route; its
tower input helper and earned tactical save sentinel are unchanged.

The gate, Journal, pause, keyboard handling, provisional-profile explanation and
legacy help link are wired. An initially unreadable or invalid save remains a
latched write barrier even if later reads succeed; only reload or explicit restart
resolves it. Eight persistence cases and TypeScript pass. The guarded production
build passes with 142 runtime files. Dedicated actual-input canonical acceptance
and real pixel inspection remain pending; no browser pass is claimed.


### Recovered canonical tower acceptance checkpoint (November 8)

Recovered the pending view/art/save/test changes without replacing unrelated art,
reference inputs or progression work. Restoring a chapter now projects its passage
from the same validated atomic snapshot as battle/events, rather than performing
a second potentially different storage read. A focused regression changes stored
bytes between reads and verifies the original coherent snapshot remains in use.
The original unreadable/invalid-save write barrier is retained.

The tower uses Bran's four existing, already allowlisted 64-by-64 walking frames
through a presentation-only unit-token callback. The first frame was visually
inspected; no new cast image, class, stats or rule was introduced. Missing frames
retain a labeled fallback. The blue team marker remains visible. Escape from the
native tower Journal now closes that dialog without opening the outer pause menu.
The preserved legacy history-navigation case explicitly selects `tower=legacy`.

Four dedicated normal-input browser cases (two desktop, two emulated touch) are
now discoverable. They earn the complete route, commit/cancel/reload movement,
pause, inspect Journal, acknowledge each exchange exactly once, resume listening,
finish every unchanged story line and preserve independently earned legacy and
tactical saves. Invalid-save play, canceled replacement and explicit confirmed
restart have their own case. Tests assert viewport bounds, unobstructed tile
centers, the actual Bran sprite, exact portrait identity and no runtime errors.
No valid progress is injected into storage.

The workflow runs canonical tower acceptance in an independent source job and an
independent immutable-package matrix job (`tower`). The package argument test
checks that this target runs the actual canonical suite. This prevents an earlier
legacy story failure from hiding the canonical result.

Actual local validation: 15 focused tower/persistence/package tests pass;
TypeScript, runner syntax and diff checks pass; the guarded release build passes
with 142 production files and verified existing runtime artwork. Playwright lists
all four cases. Browser execution, screenshot review, physical Safari/mobile and
hosting remain pending; discovery and local build are not a browser pass. The
prior local Chromium socket denial was not retried. The coordinator publishes
this scoped commit through the existing private PR #4 before further acceptance.


### First dedicated browser results and repair (November 8)

Run `42428988837` at `f5bd5bf` exercised the new dedicated gates. The immutable
package's desktop full route passed, including earned movement, reload, all
three exchanges and the unchanged ending. Three cases failed: both malformed
save cases lost their specific preservation warning, and mobile initial-board
hit testing failed. This is not a complete tower acceptance pass.

The malformed-save failure exposed a real session-state bug. The chapter adapter
intentionally does not invoke its save callback when protecting invalid data;
that callback had also been the only place to advance the live canonical passage.
The tower then tried to update a still-title envelope and rejected it before the
writer. The shell now advances the validated in-memory passage before presentation,
independent of persistence. A regression suppresses writer calls throughout the
story, earns the entire route/exchanges, and checks the raw invalid save remains
unchanged while live story progression continues. The write barrier is retained.

Actual failing mobile trace pixels show an approximately 95-by-83px board with
roughly 12px cells inside a 374-by-613px embedded viewport. The generic tactical
layout reserved a fixed 302px below the map even though this one-unit scenario
has far fewer commands. The tower-specific narrow layout now puts the measured
command/footer rows below the remaining map row. No rule, movement or hit-test
assertion was removed. The test additionally requires touch cells of at least
20px and reports failing coordinates plus the intercepting element's tag/ID.
The old boolean-only assertion did not record which element intercepted the tap;
new exact-head browser evidence must confirm the layout correction.

Screenshots now write actual PNG files before attaching them, including the
initial grid and protected-save recovery. Failure screenshots are also enabled.
The first small artifact was empty because prior captures used in-memory bodies
only; failed trace pixels were inspected from the private full evidence artifact.

Fresh local validation: 16 focused tower/persistence/package tests, TypeScript,
142-file guarded build, four-case browser discovery and diff checks pass. Source
and immutable-package reruns plus new real-pixel review remain pending. The local
browser socket denial was not retried. No deployment or publication is claimed
by this local checkpoint.

The matching source tower job also closed: 2/4 passed (desktop and touch full
routes), with only the two malformed-save cases failing at the same preservation
warning. The mobile tile-center failure was specific to the immutable-package
run; source success does not erase that package failure or the visibly tiny grid.

### Exact-head acceptance and visual recovery follow-up (November 8)

At `f683558634c4d634cbe38b8ab2e60c7ee650f404`, integrated run `42430257707`
passed all four canonical source cases (job `128577778009`) and all four
immutable-package cases (job `128577778049`). Package SHA-256 was
`c5ed0153c68cc701a4631c4db035055cc98cb828382cd24ee7e8ff6fb3ceebb7`.
The small packaged tower screenshot artifact `13597183834` contains persisted
PNG captures. Reviewed desktop/mobile idle, mobile movement commands, portrait
dialogue, protected-save recovery and the unchanged ending. The normal mobile
board now has readable, distinct cells and the controls and dialogue fit.

Pixel review nevertheless found that the malformed-save recovery banner covered
upper map rows. The prior recovery test only exercised lower rows before reset,
so those green gates did not establish that a protected-save session could finish
the route. During the canonical climb the checkpoint controls now live in Menu,
with an explicit recovery direction in the visible save warning. They return to
the story playfield outside the climb. No invalid save is replaced implicitly.
The regression now checks all tile centers during protected-save play, earns the
upper route with real movement, verifies unchanged invalid bytes, and captures
the recovery menu before testing cancel and explicit confirmed replacement.

For this follow-up, 16 focused tests, TypeScript, the guarded 142-file build,
four-case browser discovery and diff checks pass locally. Updated source/package
browser execution and fresh recovery pixels remain pending. No local browser
retry, deployment, physical Safari verification or wider-engine completion is
claimed by this checkpoint.

### Recovery follow-up accepted on the exact published head (November 8)

Run `42432545046` at `a6e6ed05ecb9da4dff34a859c185c24af8d194e5`
passed all four source tower cases (job `128584794899`, 2.7 minutes) and
all four immutable-package tower cases (job `128584794854`, 2.6 minutes).
This head includes the Menu recovery correction. Package SHA-256:
`bc13e7f08421c6b47586044b219afe2ea58b539bed6ae69f7a67812bb82707cd`.
The updated malformed-save cases verify all tile-center hit targets, earn the
upper route to G2 on turn five, preserve the original invalid bytes, and test
both cancel and explicit confirmed replacement.

Reviewed the actual desktop/touch recovery and recovery-menu PNGs in small
artifact `13597822852` (`integrated-packaged-tower-screenshots`, SHA-256
`4ef35536b9ff9b4efa5a708f925ce880d245129e07c4d1d425ebb3e3f940590e`).
The warning is below the tactical controls rather than over upper map rows.
Recovery controls are reachable in Menu; on mobile the bounded dialog scrolls
internally to the visible replacement button. No new tower defect was found.
This closes the source/package recovery follow-up for the named head, not
physical-device Safari testing, deployment, or completion of unrelated engine
systems. Later code changes require their own exact-head validation.

### Later source gate failure diagnosed before application startup (November 8)

At `bd14909`, run `42435197945`, source job `128593180114` reports three
passes and one failure. The desktop full-route case never created a page:
its trace shows only `Launch browser` at `tests/e2e/localChrome.ts:17`, then
`Fixture "browser" timeout of 30000ms exceeded during setup`. The failure
artifact `13599122364` contains that trace/error context and no screenshot
for this case. This is a browser-worker startup failure, not evidence of a
tower hit-test, save or gameplay failure. Canonical source/UI and acceptance
files have not changed since the accepted recovery fix.

The independent immutable-package tower job `128593180127` passed all four
cases in 4.3 minutes. Its package SHA-256 is
`cb77a876c2114491a2aa5fe626d240451b0e94b8e9813370d7108c750fd69ebb`.
This package pass does not erase the failed source gate. A later exact-head
source run is still required; no canonical assertions or runtime behavior
were changed to accommodate the setup failure, and local browser execution
was not retried.

The shared browser worker now has a 60-second fixture setup/teardown budget.
Installed Playwright 1.64 defaults browser launch to 180 seconds, so the prior
30-second fixture budget was the observed limiter. The default isolated launch
is now explicitly bounded at 55 seconds, allowing five seconds of fixture
cleanup margin; an explicitly configured launch timeout remains respected,
while the fixture still caps setup at 60 seconds. CDP connection behavior is
unchanged. Gameplay/test/assertion budgets and retries are unchanged. TypeScript,
four-case canonical discovery and diff checks pass. This is an infrastructure
budget correction, not a recovered source acceptance pass: exact-head CI must
still execute the previously unstarted desktop flow. No local browser ran.

### Source startup recovery and exact-head visual acceptance (November 8)

At `9135f61cfd9d818cca9b34cd4344b5fe47c0ac81`, [integrated run
42443683451](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42443683451)
passed all four source canonical cases (job `128618291899`, 3.7 minutes) and
all four immutable-package cases (job `128618291933`, 3.0 minutes). The source
desktop route actually executed, closing the earlier browser-startup gate for
this head. No gameplay budget, assertion, retry or runtime rule was weakened.
The verified package has 142 production files and 149 packaged files; SHA-256:
`d63d03a42a55f6957b89552859801aa16fc2c2988fe65eb75490b92d2d9b1e17`.

Reviewed actual desktop and native-touch PNGs from small source artifact
`13602103598` and package artifact `13602543831`: initial grid, movement preview,
window command, portrait exchange, completed listening, journal, pause,
protected-save warning/recovery menu and unchanged ending. The board and controls
fit, the save warning stays below the tactical controls, and recovery remains
reachable in the bounded Menu. Twenty-three of the 24 corresponding source and
package PNG files are byte-identical; both versions of the remaining mobile
ending were inspected and show the same correct layout. No canonical defect was
found. This does not establish physical-device Safari acceptance, deployment,
completion of the separate legacy climb, or later-head acceptance. At this
checkpoint the source/package story jobs in the same run are still active.

### Rechecked alongside the repaired native-touch story route (November 8)

At `7148ad1b0b1d6be2c3572ec467554aa952eb78e1`, [run 42446282361](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42446282361)
passed all four source cases (job `128626184283`, 2.9 minutes) and four package
cases (job `128626184353`, 4.4 minutes). Package SHA-256:
`677f4c974447bbacd4babe9dd56d3667aaac35d30fd2efec417aa56def648480`.
All 24 source PNGs in artifact `13602949733` are byte-identical to the reviewed
`9135f61` source set. In package artifact `13604230127`, 23 of 24 are identical
to that head's package set. Viewed the changed desktop initial grid: the same
correct layout is captured after the transient turn banner has cleared. Also
re-viewed the current mobile grid and ending. No new canonical issue was found.
The separate legacy story passes 28/28 in source and package at this head; its
new Wolves ending screenshot uncovered an unrelated CSS-order overlap recorded
in the climb verification document. That follow-up still needs later-head CI.

### Rechecked with the Wolves layout correction (November 8)

At `bf25acdc19b744ac22d61fe5afb5365aeaa90dfd`, run `42449138786` passes
4/4 source canonical cases (job `128634956694`, 5.5 minutes) and 4/4 package
cases (job `128634956673`, 3.8 minutes). Package SHA-256 is
`b6bca06a8acafdd2801539130f541f766a2debc942e64a8dde083d54e67e7349`.
All 24 source PNGs in artifact `13604878959` and all 24 package PNGs in artifact
`13604813916` are byte-identical to their respective fully reviewed `9135f61`
sets. Re-viewed both current mobile endings. No new canonical issue was found;
this remains exact-head automated Chromium evidence, not physical Safari or
deployment acceptance.
