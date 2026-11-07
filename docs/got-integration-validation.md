# Integration verification

## Current checkpoint

The primary browser entry `got-game.html` now opens the tactical release, a chapter menu, both imported authored chapters, and the visual workshop. Story scenes remain isolated in same-origin frames with source/content validation. Wolves continues to Secrets; Secrets returns to the existing tactical checkpoint. The tutorial also offers a story continuation from the first briefing. Named cast is used in authored scenes and visual review, not silently assigned tactical stats.

Story chapters have separate versioned passage saves, corruption preservation and explicit reset. Reloading the unfinished Secrets climb restarts uncommitted climbing/listening. New tactical game deliberately leaves chapter saves intact; UI explains the distinction.

## Actual checks

- Fresh dependency installation with a writable temporary npm cache passed (47 packages).
- Chapter/bridge/persistence focused suite: 43 passed, including 18 new adapter tests.
- Packaging/launcher suite: 26 passed.
- TypeScript passed after chapter integration and after main-menu integration.
- Temporary five-entry Vite compatibility probe passed the strict input/output guards. This is not the game build.
- Full unit suite after shell integration: 467 passed, 1 pre-existing FE7 TODO.
- Full production build: passed locally with 133 runtime files after private CI supplied the seven original backgrounds. All seven SHA-256 hashes matched the pinned allowlist, resolving the connector materialization blocker. Package and browser acceptance are now running; no placeholder assets were used.
- Private CI at `4cf9539` passed dependency install, unit tests, TypeScript, full production build and workshop browser cases. Release-browser cases were still running at this checkpoint; later head navigation refinements require their own check.

## Private CI

A proposed `Integrated browser game` workflow checks the private checkout with read-only contents permission and no persisted credentials. It runs units/types/build/browser tests and retains a private runtime-only build artifact. A short-lived artifact of the seven existing runtime backgrounds enables exact local visual verification. There is no deployment, public release, checkout/source artifact, credential generation or visibility change.

Independent review also identified and fixed chapter-transition scrolling and nested workshop navigation. The standalone visual-only build retains its no-game-link production behavior. The workshop now stays in its frame when embedded; standalone links target the explicit game page. Browser regressions are being added.

Physical Mac/Safari and physical mobile remain untested. A successful Linux Chromium run will not establish those gates.

## Browser and package checkpoint

- Full immutable package generation passed: 133 production files, 137 served files, 140 packaged files. Browser play remains the primary delivery; the package is a verification fallback.
- Added 10 integrated desktop/touch cases using actual input for menus, chapter checkpoints, Wolves completion/replay/next, bridge rejection and Secrets climb reentry. TypeScript and test discovery pass.
- Both normal and approved escalated local Chromium attempts failed before page interaction because this executor rejects Chromium local socket creation. The existing CUA browser could not reach the shell loopback server either. These are not game-test failures or passes. Private CI runs browser acceptance with real assets.
- Full Secrets tower/listening-to-ending browser acceptance remains outstanding beyond checkpoint/reentry coverage.

## November 7 viewport revision in progress

The owner requested on-screen dialogue/actions, direct selection/movement,
forward-only dialogue and Journal, visible grid/team colors and working turns.
Tutorial, chapter and tactical implementation checkpoints are committed.
The mandatory tutorial Back-before-Wait gate was removed; Back now restores
the uncommitted movement when requested. Character speech/narration is explicit.
Detailed existing-sheet face crops are being prepared; the prologue currently
has only correctly identified map-sprite face fallbacks.

After the coordinated runtime edits: full unit suite **476 passed, 1 existing
TODO** and TypeScript pass. The guarded production build remains 133 files
before portrait outputs. Added actual-input desktop/touch viewport, animation,
rollback, turn, dialogue and Journal tests. Their browser execution and screen
inspection remain pending private CI; discovery is not an acceptance pass.
The CI job includes the complete prologue suite. The later authoritative-mechanics
checkpoint below supersedes the initial cancel-on-push concurrency setting.

## Authoritative mechanics packaging checkpoint

The latest user direction makes the original grid controller/rules authoritative
for all battle behavior. The release boundary now records `src/rules` and the
exact controller/reference-scenario/playable-scenario modules. It still refuses
unrelated entry code, evidence catalogs, raw imports, ROMs and source output.
Portrait extraction is now verified in CI against all ten original source sheets.
The active browser run is allowed to finish while newer updates queue, so frequent
required pushes do not repeatedly cancel acceptance before screenshots are saved.

## First revised viewport browser results

CI run42422884202 at f622bd5 passed24 of28 story/tutorial/workshop cases.
Four failures remain: Secrets full-climb path stalls before balcony2 on desktop
and touch, and scenery taps do not advance on mobile in prologue/Wolves. These
are active repair tasks, not accepted behavior. Tactical cases were skipped
because the old sequential story step failed.

The workflow now runs story/tutorial and canonical tactics as independent jobs
after units/types/build/provenance. Either can report its failures and screenshots
without hiding the other. Active immutable acceptance finishes while the newest
checkpoint queues. A separate small screenshot artifact avoids forcing review
of a228MB trace archive. No browser retry or forced input bypass is used locally.

Fresh coordinated canonical checks:581 tests passed,1 original Take TODO,
TypeScript and guarded139-file production build passed. Original support-browser
cases are authored but not yet run. Full shared-engine unfinished systems remain
open per the completion inventory.

## Canonical browser failures and repairs

Run [42424531761](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42424531761)
at `04571a2` passed units, exact portrait provenance, types and the guarded build.
Its independent tactical job passed **23 of 28** actual-input cases. Five viewport
checks failed: forecast clipping on desktop/touch and short landscape, plus the
touch Wait button. The subsequent fixed forecast footer and compact action menu
have unit/type/build checks but still require browser rerun on their exact head.

The same run's story job passed **11 of 28**. Sixteen failures stopped before
chapter interaction because the test sentinel still read the retired release
save key after a canonical new game. The sentinel now imports the canonical key
and independently verifies all three legacy save namespaces remain unchanged.
The remaining mobile prologue tap failure predates the pointer-release repair.
Earlier Secrets climb timing failures have a rendered-position, continuous-input
repair with seven frame-cadence/observation-delay regressions. These repairs do
not erase failed-run evidence and do not establish browser acceptance by themselves.

Actual CI screenshots from run42424142084 were inspected: desktop visible grid,
on-screen lesson/Wait/Back, portrait-free narration and mobile named-speaker face
layout are present. This is limited screenshot review of the old tutorial, not
canonical tutorial acceptance, complete mobile usability or physical-device QA.
The separate small screenshot artifact is usable; no raw reference material is
included. New strict snapshot-controller packaging allowance passed13 tests.

## Immutable artifact acceptance gate

The integrated workflow now has independent story/tactics package jobs after
units/types/build. Each builds and freezes its own allowlisted production output,
serves it with the shipped loopback-only launcher, checks every served file's
HTTP SHA-256 and refuses private/source/ROM/master paths, then runs the actual
input desktop/touch cases against that origin instead of Vite. Browser completion
rechecks file hashes and the immutable archive. Only evidence/hash reports are
retained; this is internal verification, not a user ZIP delivery or deployment.
The runner's argument regression and Node syntax checks pass. Actual package
browser execution remains pending CI; source passes do not substitute for it.

## Canonical tactical browser pass

The tactical job in [run42425207837](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42425207837)
at immutable `3abcf15` passed **28/28** Chromium desktop/touch cases in7.3minutes.
This closes the earlier forecast/Wait clipping failures and checks the three-trial
completion, forecast confirmation/cancellation, short-landscape controls,
reversible movement, phase flow, committed playback interruption and original
support/save behavior covered by that suite. The same run's story job is distinct.

This pass predates bounded Take, canonical tower shell and save-read-failure
hardening. Those changes, the complete shared-mechanics inventory, exact-package
acceptance and physical Mac/Safari/mobile remain open. A prior-head pass is not a
claim that all current code or the whole requested game is finished.

Screenshot review after the28/28 tactical pass found a usability gap that the
initial bounds tests missed: mobile and short-landscape forecasts kept buttons
visible but placed DMG/HIT/CRIT below the scroll. Essential HP/DMG/HIT/CRIT must be
visible together without scrolling; only secondary details may scroll. Layout
and assertions are being tightened before accepting the forecast visually.
The same3abcf15 run's story job passed12/28;16 stale-save-key failures are already
repaired in later commits. The mobile prologue tap repair passed in that run.

Canonical tower shell/default routing and explicit legacy access are now
implemented. New tower input/reload/ending acceptance is being prepared. Local
coordinated action-facts checkpoint905ec30 passed694 units, TypeScript and the
142-file guarded release build. These are local checks, not browser acceptance
of the new tower or complete shared progression.
