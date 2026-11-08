# Secrets climb browser repair

## Active diagnosis

The first revised viewport CI run `42422884202` at `f622bd5` failed the full
Secrets climb on both desktop and touch: the route reached balcony 1 but did not
reach balcony 2. The existing route unit assumes uninterrupted 60 Hz input;
the browser script splits its run, jump and grip inputs across separate awaited
operations. Investigate that timing boundary against the unchanged tower model
before attributing the failure to the physics.

Scope: the full-climb input helper/case, tower-specific model regressions and, only
if required by evidence, tower scene/rules. Preserve actual held keyboard/touch
input, authored physics, save isolation, listening retry and full ending gates.
Do not set checkpoints, seed climb state, force input or change outcomes to pass.

Local Chromium startup is already blocked by executor socket restrictions and
will not be retried. Model tests, type checks and test discovery are available;
actual desktop/touch acceptance must rerun in private CI. This diagnosis is not
a browser pass. The chapter scenery-tap repair belongs to a separate worker.

## Prepared repair and reproduced cause

The old route walks right for 550 ms, jumps right for 400 ms, releases both,
then separately starts Climb. At uninterrupted 60 Hz it stops at x361: just five
pixels inside the second grip's x356 catch boundary. The unchanged model
reproduces balcony-1 fallback with either 5% less simulated movement (x352.45)
or a 500 ms idle gap before Climb. The scene caps each rendered frame's physics
advance at 50 ms, so wall-clock waits are not a simulation-time guarantee.
These experiments establish a brittle scripted path. The original CI trace's
exact frame timings have not been inspected; no authored physics defect is
claimed from that failure alone.

The replacement route observes the painted x coordinate while walking toward
the first jump, then holds direction, Jump and Climb together until the next
safe balcony. Subsequent direction/Climb chords catch the authored grips. Each
release occurs on solid support; the last short leftward adjustment reaches the
window. A shared input-plan helper drives both model regression and browser
steps. The scene exposes only the rendered sprite's x/y as read-only canvas
metadata. No gameplay constants, collision rules, checkpoints or clocks change.

Seven new regressions include both old failures and successful ground-to-window
input at 12, 20, 30, 60 and 144 Hz, with 200 ms delayed observation and 500 ms
idle gaps between actions. They earn all five checkpoints with no fall and no
invented listening completion. The browser case retains actual keyboard or
native Chromium multitouch input, listening failure/retry, all three exchanges,
fixed surviving ending, reload/repeated completion and exact tactical-save
preservation. No valid climb state is injected and no force-click is used.

Validation: new seven route tests and four tracked chapter-model tests pass;
all 21 local Secrets tests also pass, including the ten pre-existing untracked
tower tests, which are not added by this repair. Integrated-story discovery
finds 16 desktop/touch cases. Diff checks pass. Global TypeScript currently
reports unrelated in-progress Take-mode label additions in `originalViewModel`
and `src/main.ts`; their owner is notified. Browser execution remains pending
private CI, and no local launch was attempted.

## Canonical tactical sentinel correction

The later canonical CI run `42424142084` at `aa11456` exposed a separate stale
fixture key before any integrated chapter test could execute. The real Start
training encounter flow now saves to `got-original:save:v1`, but the shared
story sentinel still read `got-pov:release:v1`. It therefore failed on null in
all 16 desktop/touch story cases, not on a chapter gameplay assertion.

The sentinel now imports the runtime's `ORIGINAL_SAVE_KEY`, verifies the actual
original-mode battle and game identity, and compares its exact earned save
bytes after chapter actions. It independently preserves all three historical
keys (demo, deterministic release and interim FE7 combat edition), including
null when never created. No valid save or checkpoint is fabricated. Focused
TypeScript may still await concurrent Take edits; test discovery/diff checks
are run for this correction. Actual browser acceptance still requires CI.


## Legacy listening retry and stale navigation gates (November 8)

Immutable package story run `42426545367`, head `cc1bfda`, failed the desktop
full-climb case after the deliberate danger hold: `#heard-lines li` was 2 rather
than 1. The source story job reported the same failure; touch passed. This is
not a duplicated canvas or evidence that one acknowledgment executes twice.

A new deterministic regression earns the complete route through input, hears
exchange 1, observes the last fraction of the footsteps interval, then incurs a
200 ms control-preparation delay. The unchanged rules correctly enter quiet,
earn exchange 2, then produce the expected retry notice. Thus the old assertion
could legitimately see 2: its separate danger hold started after the observed
cue had already changed. No physics, dialogue, timing or retry rules are changed.

The repaired browser input holds Listen continuously after exchange 1 until the
real danger/retry notice, releases, and still requires exactly one heard exchange
and disabled Next. The remaining exchanges start in fresh quiet intervals. Six
new model cases include the old failure and successful uninterrupted input at
12, 20, 30, 60 and 144 Hz with delayed count/notice observation. They earn all
three exchanges, exactly one retry and no falls, without assigning game state.

The same CI run exposed stale navigation assumptions. Canonical briefing has no
old `Continue story: Wolves of Winterfell` CTA; the test now uses the shipped
Main menu followed by Wolves of Winterfell. Standalone Secrets deliberately
loads the preserved legacy route, and Back/Forward checks match both pathname
and its `tower=legacy` query instead of comparing pathname to a query-bearing
string. The real chapter-save and live-canvas assertions remain unchanged.

Actual validation: 13 focused climb/listening tests pass; TypeScript, 16-case
integrated-story discovery and diff checks pass. Browser execution remains a
private CI gate. No local browser was launched, no runtime rule changed, and no
remote publication is claimed by this local checkpoint.

## Source-only late-route failure (November 8, head a6e6ed0)

Source story job [128584794818](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42432545046/job/128584794818)
failed both full legacy Secrets climb cases at the window assertion; the other
26 source story/tutorial cases and the separate packaged-story job passed. This
is not evidence of a canonical grid-tower or authored-story regression.

The small screenshot artifact contained only prologue images, so the full
private evidence archive was inspected instead. Its SHA256 is
`4ebfd643fa18a785ef192c740ca0adabb83ae259fede64a4b7dc20d8d0e670d9`.
Both failure trace images were viewed, and their last canvas snapshots show:

- Desktop: painted `(392,310)`, left of the listening region's x410–520.
  The final Left hold sampled x429, then awaited a separate checkpoint read
  before releasing the key. Movement continued through those awaited calls.
- Touch: painted `(432,410)`, on the lower balcony despite retained checkpoint5.
  Right stayed held after the upper landing; the subsequent Left goal accepted
  x480 without checking height. A checkpoint records the highest earned safe
  balcony, not necessarily the current occupied balcony.

The scripted route now acquires each real grip, releases horizontal movement,
and keeps Climb held until the actual upper landing. It observes painted x/y
and the checkpoint together in one read-only snapshot. Balcony goals require
current height and supported x, not only the historical checkpoint. The final
unnecessary Left adjustment is removed: the last grip lands at x500, already
inside the window. Keyboard release stops horizontal motion first; native CDP
touch events preserve the existing Climb contact while updating the active
contacts. No synthetic DOM event, clock substitution, state injection, runtime
physics change, save change or weakened listening/ending assertion is used.

Two deterministic normal-input regressions reproduce both observed failure
positions and expose the old predicates. The revised route earns all five
balconies and reaches the window at 12/20/30/60/144 Hz with 350 ms delayed
observations and 700 ms preparation pauses retaining Climb. Successful-window
and failure PNGs are written directly into the small CI screenshot artifact,
so future inspection does not require the large trace archive.

Validation: all 44 local Secrets tests across six files pass (including ten
pre-existing untracked tower tests, which are not staged). TypeScript passes;
16 integrated-story desktop/touch cases are discovered without launching a
browser; diff checks pass. Actual source and immutable-package desktop/touch
acceptance remains pending on the published repair. No local browser/emulator
was launched, and this local checkpoint does not claim remote publication.

## Native-touch gesture correction (November 8, head bd14909)

The first published grip-route repair passed the complete desktop Secrets flow
in both [source story](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42435197945/job/128593180099)
and [immutable-package story](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42435197945/job/128593180112).
Both jobs finished **27/28**, with only mobile-touch Secrets failing (source at
grip3, package at grip2). The new small failure/window PNGs were inspected:
desktop occupies the correct listening window; touch remains below it.

The source trace identifies a helper contact-transition mistake, not a proven
runtime touch-handler defect. After the helper's partial `touchMove` at trace
time872755, Right still has `aria-pressed=true` at873283/873313. Jump becomes
pressed, then Left is added while Right/Jump/Climb remain pressed. All clear
only after the final native `touchEnd`. Omitting contacts from `touchMove`
did not release them in this actual Chromium execution. The earlier statement
that this helper preserved only Climb was an unaccepted implementation claim;
it is superseded by these observed results.

Touch transitions now end the complete native gesture and start the next real
chord, using current visible button bounds gathered in parallel. Desktop keeps
its accepted keyboard releases. Every chord and release verifies the actual
pressed-control DOM, preventing a stale input combination from silently
continuing to a later route assertion. Grip targets require40 pixels of ascent
before release/repress. Ten route cases cover12/20/30/60/144Hz with delayed
observation, both retained keyboard Climb and a200ms whole-gesture lift gap.
The deterministic controller still earns every balcony and window without
assigning state, forcing events or changing physics.

A read-only observer records native pointer/key events, their target controls,
pointer IDs and trusted status in a small test attachment. It never changes
controls, state, clocks, propagation or defaults. Future failures can therefore
separate native event delivery from runtime handlers and route observations.
The full listening/retry/ending/save-preservation gates remain unchanged.

Validation: **49 Secrets tests across six files pass**, including the same ten
pre-existing untracked tests which are not staged. TypeScript,16-case browser
discovery and diff checks pass. The revised native-touch gestures and final
source/package acceptance require another private CI run. No local browser was
launched and no runtime or save format was changed by this correction.

## Source/package viewport parity follow-up

Comparing the actual `bd14909` successful desktop window PNGs exposed a
separate presentation defect: the source fills its iframe, but the immutable
package retains the old 550 px Secrets playfield cap. Package touch controls
also wrap into the earlier multi-row grid while source controls use one row.
The generated HTML confirms that the Secrets stylesheet loads after the shared
story stylesheet; obsolete equal-specificity rules therefore override the
intended viewport presentation in production.

Removed only the obsolete Secrets playfield cap and mobile column spans. The
shared story stylesheet now owns viewport height and the five-column controls
without depending on chunk order. Existing browser layout checks now require
an active tower to fill the actual iframe height and keep all five control
buttons on one visible row. This changes no mechanics or input semantics.

TypeScript, the guarded 142-file release build, 16-case story discovery and
diff checks pass. The actual generated Secrets CSS no longer contains the old
height cap or column spans. Visual/source/package acceptance of this narrower
presentation correction remains pending private CI; previous PNGs establish
the defect, not acceptance of the fix.

## Source completion and packaged touch preparation gap (November 8)

At `9135f61cfd9d818cca9b34cd4344b5fe47c0ac81`, [source story job
128618291873](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42443683451/job/128618291873)
passed all 28 cases, including desktop and native-touch full climb, listening
retry, all three exchanges, authored ending and repeated save-preserving
completion. [Packaged story job 128618291902](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42443683451/job/128618291902)
passed 27/28; only native-touch Secrets failed, at grip 2. The separate canonical
source/package routes passed all eight cases and do not replace this failed gate.

Reviewed actual desktop/touch window PNGs from source artifact `13603206327`,
and the desktop window/mobile failure PNGs from package artifact `13603345666`.
The corrected playfield fills the iframe and all five controls occupy one row
in source and package; the package no longer has the old 550 px cap. The failed
mobile image shows Bran below the window with only balcony 1 earned. The prior
in-memory ending captures were not persisted by successful tests, so these
artifacts do not support a new visual ending-review claim. Ending/menu PNGs and
timestamped native input JSON now write actual files for the next review.

Private package trace artifact `13603151817` (SHA-256
`c59073e6123c823d359cee6d5791b78bef48c3601693dfc75adba660c4c7a4cf`)
proves the whole-gesture correction delivers matching trusted pointer-down,
pointer-up and capture-loss events for all six contacts; pressed assertions
pass. The remaining failure is the helper preparing the next chord while still
walking. The x-goal completes at trace time 748016 ms; Bran is painted at
x273/y920 just before it. Three parallel button-bound queries take 300 ms, with
Right still held. He reaches x326/y921 during that work; native touchEnd and
touchStart then take about 70 ms and 60 ms. Jump arrives after he has walked off
balcony 1 and lost the coyote window. Holding Jump thereafter cannot create a
new jump edge after the fall. No runtime touch-handler defect was established.

The helper now measures all real control targets before the first hold, ends
one native gesture and starts the next without querying bounds while moving.
Explicit release invalidates those targets before the later listening UI.
The initial jump approach starts at x225 rather than x240, retaining platform
margin for observed input latency while still reaching the real grip. All
pressed, balcony, window, listening, ending and save assertions remain intact.
A deterministic regression reproduces the observed x273 preparation delay and
proves the same controller catches grip 2 when preparation precedes movement.
Twenty rate/delay/lift cases cover 12/20/30/60/144 Hz, zero or 420 ms combined
observation/release delay, and zero or 200 ms native lift gaps, without the old
extra 700 ms Climb-only preparation step. They earn all five balconies with no
falls and no controller-state writes.

Validation: 60 Secrets tests across six files pass (including ten pre-existing
untracked tests, not staged); TypeScript, 16-case browser discovery and diff
checks pass. Source/package browser execution and persisted ending pixels for
this new helper remain pending CI. No runtime, physics, authored story or save
format changed, and no local browser was launched. Publication is coordinated
separately; this local checkpoint does not claim a push or deployment.

## Repaired native-touch route accepted; ending pixel follow-up (November 8)

At `7148ad1b0b1d6be2c3572ec467554aa952eb78e1`, [run 42446282361](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42446282361)
passed all 28 source story cases (job `128626184252`, 13.9 minutes) and all
28 immutable-package story cases (job `128626184382`, 16.5 minutes). Both desktop
and native-touch completed the real climb, earned all exchanges with the retry,
reached the authored ending, reloaded it and preserved the tactical checkpoint
through repeated completion. This closes the earlier packaged-touch grip gate
for this head; no runtime input handler or physics change was needed.

Reviewed source evidence artifact `13604266661` and package evidence artifact
`13604805169`, including the newly persisted Wolves/Secrets desktop and mobile
endings, mobile Menu and earned-window PNGs. Secrets fills the viewport and all
five controls remain on one row in both builds. Both native-touch logs contain
20 trusted pointer-downs, 20 matching ups and 20 capture losses, with no remaining
contact; each desktop log contains 11 trusted key-down/up pairs. The package
report has browser exit 0, 146 successful runtime routes and six protected 403
routes. Archive SHA-256:
`677f4c974447bbacd4babe9dd56d3667aaac35d30fd2efec417aa56def648480`.

The new Wolves ending PNGs revealed a separate production-only presentation
issue despite green tests: on mobile, “CHAPTER I COMPLETE” overlaps the routine
save-status banner. The source version has the intended separation. Generated
HTML puts the chapter stylesheet after the shared story stylesheet, allowing
obsolete 15 px/20 px ending padding to override the intended 58 px mobile top
padding. An old start-alignment rule also shifts the desktop ending upward.
Removed only those obsolete Wolves ending alignment/padding declarations; the
shared story stylesheet now owns this layout in either order. Existing chapter
layout checks additionally require the ending heading to sit at least 8 px
below the save banner. No story text, mechanics, save rules or completion gates
changed. This is a separate visual follow-up, not a failed native-touch route.

TypeScript, guarded 142-file release build, 16-case story discovery and diff
checks pass for the ending follow-up. The new production Wolves stylesheet no
longer overrides ending padding/alignment. Actual updated source/package
execution and fresh ending PNG review remain pending CI. No local browser,
physical Safari test or deployment was performed.

## Later desktop observation gap reproduced (November 8, head e9db2545)

[Source story job 128631006447](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42447602979/job/128631006447)
at `e9db2545c390d3f1dfebcaedc71fb8bb9b73fc03` reports 27/28: desktop Secrets
fails grip 2 while native-touch completes. This is not the Wolves ending overlap.
The source failure PNG and private trace artifact `13605130795` were inspected
(SHA-256 `3f34949a23bd79d27a6d229c92936830e995eeffd0f76499619697cf3a4747a5`).
The failed image has only balcony 1 earned and Bran below the next grip.

Timestamped trusted keyboard events and DOM snapshots identify a distinct
observation-order problem. After Right starts, the pressed-control assertion
and first locator read run sequentially while movement continues. The x225
predicate returns at trace time 414704 ms with x320/y920 already painted.
Right-up is delivered at x339/y932; Right-down then Space arrive separately,
with x354/y968 painted at the jump action. Bran has already left support and
lost the coyote window. Key-up/down pairs are delivered; no stuck runtime key
handler or physics defect was established.

Each moving chord now starts a read-only DOM observer before native input. The
observer resolves only when the same painted snapshot satisfies the unchanged
route rectangle/checkpoint and exact requested pressed controls. Shared target
bounds preserve all prior grip/balcony predicates. On resolution, the helper
stops horizontal movement and holds real Climb before disposing the observer
or preparing the next step. Touch continues to send complete native end/start
gestures; desktop continues real key events. The observer only reads public
canvas attributes, checkpoint text and pressed-control attributes, and removes
itself on completion or the unchanged 10-second timeout. It cannot mutate game
state, alter clocks or manufacture input. Listening/ending/save assertions and
failure/native-event artifacts remain intact.

A deterministic regression reproduces the x320 late observation plus recorded
170 ms release, 100 ms transition and 110 ms Right-before-Jump delay. The old
ordering falls; observing the target before later preparation reaches grip 2
and balcony 2 without a fall. The 20 existing rate/delay/lift combinations now
also exercise the keyboard's 110 ms chord stagger and a 1.2-second real Climb
preparation hold. All five balconies and the window remain earned.

Validation: 61 Secrets tests across six files pass, including the ten prior
untracked tests not staged; TypeScript, 16-case browser discovery and diff checks
pass. This is test-helper/verification work only. Actual acceptance of the new
observer requires a later containing CI head. The active `bf25acdc` run contains
the Wolves CSS correction but the older sequential route queries, so its story
result must be read independently. No local browser or emulator was launched.

## Wolves ending correction accepted (November 8, head bf25acdc)

At `bf25acdc19b744ac22d61fe5afb5365aeaa90dfd`, [run 42449138786](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42449138786)
passed 28/28 source story cases (job `128634956644`, 11.0 minutes) and 28/28
package cases (job `128634956682`, 11.5 minutes). Reviewed actual source/package
Wolves desktop and mobile endings from artifacts `13604899337` and `13604929248`:
the ending heading now sits visibly below the save banner, and the new 8 px gap
assertion passes. The production desktop ending is centered as intended. Also
reviewed current package Secrets window/ending PNGs; viewport/controls and the
authored ending remain correct. Both touch logs have 20 matched trusted
pointer-down/up/capture-loss triples; both desktop logs have 11 trusted key pairs.
The package's 146 served hashes match its manifest, with six protected 403s and
browser exit 0. Package SHA-256:
`b6bca06a8acafdd2801539130f541f766a2debc942e64a8dde083d54e67e7349`.

This accepts the Wolves layout correction for this head. It neither erases the
recorded `e9db2545` desktop failure nor validates the subsequent read-only
observer repair: `bf25acdc` still used sequential route queries. The observer
is present in `bb2dc573f2d479958621b79f087a75634fd4afef` (story test blob
`40874f438ff55df4dc867d61413d7ee85ea8a447`), whose browser run `42449994459`
is active and requires independent source/package results and pixel review.
