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
