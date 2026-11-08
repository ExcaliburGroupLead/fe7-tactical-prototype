# Combat animation revision

Status: **demo-ready combat checkpoint verified November 2, 2026**. This revision follows the
owner's request to continue toward a playable demo by **Tuesday, November 3,
2026 at 6:00 PM America/Chicago**. It adds actual fight presentation to the
existing tutorial and tactical slice; earlier tutorial acceptance does not
establish acceptance of this new playback layer.

## Result before presentation

The campaign remains the authority for movement, damage, effective care,
supplies, action commitment, phase changes, outcome and XP. A command resolves
once and produces one canonical state plus its newly emitted ordered facts.
That state is saved before the animation starts. Animation frames never call
the battle reducer, grant XP, consume supplies or apply damage again.

`src/got-pov/campaign.ts` exposes `CampaignTransition { state, events }` through
`commitActivationWithEvents`, `endPlayerPhaseWithEvents` and
`runEnemyTurnWithEvents`. The existing state-only helper names remain compatible
wrappers. Events are detached, transient values; the tactical save format and
keys are unchanged.

`combatPresentation.ts` turns a before/after battle and those exact events into
detached attack/care clips. It checks encounter identity, event order, effective
amounts, kill association and final HP/positions. Multiple enemy attacks retain
their actual reducer order and intermediate target HP. A killing strike owns
its defeat presentation; its separate kill record is not another strike.
Movement facts supply a participant's committed position, not a guessed path.
Wait, objective, phase and outcome records do not manufacture extra combat.

## Fight sequence

The implemented playback is a persistent, responsive combat scene with original
neutral prototype figures, weapon/support gestures, hit feedback, HP bars and
defeat. Those figures are functional presentation assets; they are not approved
story-character designs. The other workstream's characters, scenery and source
art remain untouched. The [art handoff contract](got-combat-art-handoff.md)
describes a future frame adapter rather than claiming finished character frames
already exist.

Normal attack timing:

| Phase | Time | Visible result |
| --- | --- | --- |
| Prepare | 0–180 ms | Ready and wind-up |
| Strike | 180–430 ms | Melee lunge/swing or bow projectile |
| Impact | 430–620 ms | Hit reaction, effective amount and displayed HP change |
| Recover | 620–900 ms | Return or defeated pose |

Care takes 650 ms, with its displayed HP change at 280 ms. Reduced motion uses
a short 180 ms result view without actor translation or a projectile. Skip
finishes presentation of the committed result; it does not undo or reapply it.

The tactical rules currently resolve deterministic single strikes with no
misses, critical rolls, retaliation or weapon durability. This revision must
not imply those mechanics merely by displaying animation. The prologue's
authored parry, deaths and escape remain their separate fixed story/tutorial
sequence; they do not assign numeric combat stats to Waymar or the Other.

## Integration and lifecycle requirements

- Keep the playback host outside the replaceable tactical view. Each new queue
  cancels earlier frame work and uses a generation guard against stale callbacks.
- Keep the displayed map unavailable for commands during playback. Begin the
  next enemy resolution only after the current visual queue completes or is
  explicitly skipped/canceled into the canonical state.
- Bring a new fight into the visible viewport; a scene rendered above a scrolled
  mobile command panel is not sufficient player feedback.
- Save during playback saves the already committed result. Load/new campaign,
  prologue navigation and teardown cancel the old queue before changing views.
  A loaded save resumes canonical play without rebuilding old combat events.
- Cancel/skip/completion must not release a second damage/XP transaction or a
  second enemy turn. Completion fires once; cancellation does not complete an
  obsolete queue.
- Storage failure remains explicit. A visual failure must leave the committed
  run usable, with input unlocked and a truthful message rather than a soft lock.
- Keep names/status as text. Saved strings are not HTML, script or asset URLs.

Independent source review caught a completion error-path hazard: retrying a
failed final-frame paint could prevent the old player from releasing input.
The renderer now catches that paint separately, clears its busy state and
releases completion without reapplying gameplay. This is reviewed source
behavior; real browser acceptance remains part of the checklist below.

## Verification record

The prior tutorial baseline had 315 passing unit tests plus the existing FE7
Take TODO, 48 source browser cases and two packaged flows. Those are historical
baseline counts, not combat-playback acceptance.

Current focused evidence reported during implementation: seven new campaign
event regressions plus the existing nine campaign tests passed, along with
TypeScript. The combined combat-revision suite now passes **338 unit tests plus
the existing FE7 Take TODO**, TypeScript and all three production builds.
The launcher adds twelve focused tests, bringing the final full unit suite to
**350 passed plus the existing FE7 Take TODO**. TypeScript and all three builds
pass. The frozen-source browser suite passed **56/56** (28 desktop, 28 mobile
touch), including eight new combat cases and all earlier tutorial/FE7/lab flows.

- [x] Detailed campaign event APIs preserve state-only callers and save format.
- [x] Pure clip/frame regression suite passes for intermediate HP, kill/care,
  movement endpoints, reduced motion, inconsistent events and nonmutation.
- [x] Actual desktop and mobile-touch inputs verify visible melee, projectile,
  care, impact/HP, defeat and sequential enemy playback.
- [x] Skip, reduced motion, command locking and save/load/restart during playback
  retain the same canonical state, rewards and turn count.
- [x] Full browser regressions pass; full unit suite, TypeScript and all three
  production builds already pass.
- [x] The exact private packaged demo passes real desktop/mobile workflows;
  notices are preserved and ROMs/raw source packs are excluded.
- [x] Final running server, artifact URL, counts and material limits are recorded.

**Four exact-package workflows passed** through `node play-demo.mjs --no-open`:
normal-motion care/melee/projectile/defeat and the complete four-lesson
prologue-to-victory/save/XP/promotion/replay on both desktop and emulated mobile
touch. All 62 production and 69 packaged files stayed unchanged during play.
Launcher smoke verified 66 hash-matched files plus HEAD (67 HTTP200), eleven
HTTP403 denials and POST405; browser flows had no external app requests,
asset failures or page errors. There were no skipped/flaky/failing cases.
Reports/screenshots are under
`/workspace/got-combat-demo/verification/browser/`, with the Playwright summary
at `verification/playwright-report.json`. Source artifacts remain in `test-results/`.
The cloud-local dev server is left running at
`http://127.0.0.1:5173/got-pov.html`; it is not an externally hosted site.

Mobile viewport/touch emulation is separate from physical-device testing. No
physical-device or direct-file-opening result is claimed. No push, deployment,
publication or visibility change is authorized by this revision.

The new private playable demo is
`/workspace/got-combat-demo/GoT-Playable-Demo.zip`, built from the dedicated
`dist/got-pov/` output only, plus README/credits and required runtime notices.
Packaging verifies 62 production files, 53 unchanged source PNGs and 66
runtime/docs/license files. The ZIP now has **69 entries** after adding
`play-demo.mjs`, executable `Start-Demo.command` and `demo-files.json`; those
three launcher files are excluded from HTTP serving. Its packaging manifest is
`/workspace/got-combat-demo/verification/package-manifest.json`. Browser and
exact packaged acceptance passed through the launcher; earlier tutorial-only
archives remain preserved separately.

## Private local launch

The package includes a Node standard-library launcher so the owner can run the
extracted demo without serving the repository. `node play-demo.mjs` verifies
the adjacent `demo-files.json`, binds only `127.0.0.1`, prints the local game URL
and opens the platform browser. `--no-open` leaves browser opening to the user.
The Mac command changes to its own folder and invokes that same file; it does
not install software or change OS settings. Node must already be installed.

The server snapshots hash-verified runtime bytes, serves only the 66 listed
runtime/docs/license files, and rejects its own launcher/manifest, source,
reference, traversal and foreign-Host paths. It tries ports 5173–5183; continuing
a save requires the same browser/profile/origin/port. Close an earlier demo
process before relaunching if the same port is needed.

The launcher has 12 passing focused unit checks and separately reported real
loopback HTTP checks. The exact packaged launcher/hash preflight verifies all
66 listed files. Combined final unit and packaged launcher/browser acceptance
are recorded above. Executable ZIP metadata is checked;
Finder double-click/Gatekeeper behavior on a physical Mac remains untested.

This is a verified playable checkpoint toward the November 3 evening goal.
Owner feedback/refinement, final character animation art, class/balance choices
and later chapters remain active follow-up scope. The current SVG figures are
functional prototypes, and this milestone does not claim a finished campaign.
