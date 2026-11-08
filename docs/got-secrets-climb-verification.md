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
