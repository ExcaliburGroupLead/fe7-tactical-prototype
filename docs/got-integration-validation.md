# Integration verification

## Latest validation checkpoint

Promotion-core and metadata follow-up: exact isolated source `3174198` passes **857/857 unit tests across 77 files**, **50/50 report tests**, TypeScript and guarded **142-file production build**. Added source-derived promotion core only: explicit linked class/bonuses/caps, byte rank transfer, level/EXP reset, no invented eligibility or single-S rule. It is not a live promotion transaction; final application/HP/item/cancel/save evidence remains open. Combat observation v4 now captures explicit post-use item WEXP, signed attempt count, class-base ranks and eligibility/EXP flags rather than deriving inputs from rewards. Actual v4 execution remains pending CI. Numeric-rank repair and recorded growth comparisons are remotely verified at `ba6ec58`.

Numeric-rank and reference follow-up: isolated source `aa7d9b6` passes **850/850 units across 76 files**, **47/47 report tests**, TypeScript and the guarded **142-file build**. An independent four-case regression exposed dynamic weapon ranks being validated as fixed class letters on save/next action; the fix keeps per-unit numeric context in runtime v2 while preserving historical raw-v1 defaults and every strict snapshot invariant. Independent review passes 70 focused tests. Five recorded actual growth probes now match pure policy gains, draw counts and three-word RNG states. First Trade swaps are verified; second Trade remains unresolved, with a clean-anchor replay observer queued. Conditions remain locked/unproven after A candidates; one recorded START candidate is queued. All seven browser/build jobs at `8500551` now pass; the newer `a6e6ed0` browser run is active and must finish separately.

Staff policy follow-up: source checkpoint `6d50f72` adds explicit ordinary staff EXP and WEXP helpers, keeping pre-use cost separate from post-use item WEXP. No staff metadata or live rewards are inferred. Exact isolated checks pass **837/837 unit tests across 74 files**, TypeScript and the guarded **142-file build**. The preceding progression/UI/probe checkpoint is remotely verified at `6b44632`; exact-head browser CI remains pending behind the active prior run. Promotion is still an evidence inventory, not an implemented system.

Earlier chronological results below remain historical, not current-head acceptance.

- All seven jobs at `f683558` succeeded in [run 42430257707](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42430257707). Tower source/package each passed 4/4; actual PNG review identified an additional recovery-banner obstruction. Its layout fix and full upper-grid hit assertions are committed but not yet browser-validated.
- At `8500551`, [run 42430912519](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42430912519) has passed validation, source tactics and both tower jobs. Source story and packaged tactics/story are still running at this checkpoint.
- Exact isolated committed code through `cf2656c`: **822/822 units across 73 files**, TypeScript, **45/45 report tests**, guarded production build **142 files**, all pass. This includes atomic opt-in progression, final-state action facts, cancel/forecast purity, enemy-counter rewards, Rescue/Canto snapshots, detached events and rollback after growth validation failure. Bundle-size warnings remain non-failing.
- [Mechanics run 42430912304](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42430912304) at `8500551`: Take and progression succeed; conditions observation fails its next-unlocked-phase condition and publishes only validated partial facts. Exact replay of unchanged status/duration under a lock is not status implementation evidence. A bounded input-continuation repair awaits a new run.
- Added independent Trade and isolated growth jobs keep private same-repository execution, pinned existing inputs, no persistent credentials, exact one-file sanitized outputs, cleanup and non-cancelling active runs. Five-job YAML and artifact-boundary tests pass locally. New Trade/growth probes have **not executed** at this checkpoint.

Fixed legacy/canonical save bytes are preserved. Live progression requires verified catalog/reward inputs and a deliberate RNG edition; no existing game silently gains new progression. Physical Mac/Safari and physical mobile, tutorial story choice and hosting/access authorization remain open. Local Chromium was not retried.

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

## Exact-head tactical and immutable package acceptance (November 8)

At remote `cc1bfda207853d5d12f6983db73afd3147de6735`, private
[run 42426545367](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42426545367)
passes **695 unit tests**, exact original-sheet portrait provenance, TypeScript
and the **142-file** guarded production build. The source tactical job passes
**32/32** Chromium desktop/touch cases; the immutable packaged tactical job passes
**30/30**. The two-case difference is deliberate: package configuration excludes
the old demo/save bridge, whose entry is not shipped, while source checks it.

The package contains **146 served / 149 packaged files**. Its downloaded
`browser-tactics.json` reports exit 0, all 146 runtime HTTP hashes verified and
six protected source/reference/master/manifest routes returning 403. The archive
hash remains `af5fbac4d9da189e3b9dc4123551ce2dd28c20fbbd73e05d40a107ae61353eed`
after the browser run. This verifies the exact package rather than substituting
source-server evidence.

Actual screenshots from private artifact `13595849691` were inspected at touch
portrait and 844-by-390 landscape, including expanded/scrolled secondary details.
Both units' HP/DMG/HIT/CRIT, weapons and Cancel/Confirm remain visible together.
This closes the previously recorded essential-value visual gap for this head.
Screenshot artifact SHA-256:
`6b1452a7eeb194590074459c7540b55581fc71385167f817294aaf9530112e46`.

At this review, the same run's source and immutable-package **story jobs remain
in progress**. Dedicated canonical tower tests are not in this head's workflow;
their new independent gate is being prepared. Later tower/profile changes require
new acceptance. Physical Mac/Safari/mobile, complete shared mechanics, tutorial
story choice and hosting approval remain separate open gates. No deployment or
local browser execution occurred in this evidence review.

### Story package result and actionable failures

The same immutable story job completed afterward: **15/28 passed, 13 failed**
([job 128569729294](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42426545367/job/128569729294)).
This prevents calling the complete package accepted. The source story job is
still running at this checkpoint. The failure log identifies these groups:

- Six tutorial cases navigate `/got-pov.html`, an intentionally unshipped old
  demo entry, then fail to find `data-pov-screen="prologue"`. Adapt the package
  fixture to the shipped host/tutorial route without weakening gameplay checks.
- Two integrated-menu cases wait for the unavailable briefing button
  `Continue story: Wolves of Winterfell`; reconcile the test with canonical
  menu navigation and keep the cross-chapter/save-isolation assertions.
- The desktop legacy Secrets danger/retry case sees two acknowledged lines
  rather than one at `integrated-story.spec.ts:433`. Investigate actual input
  timing and release; do not force event state or discard its retry assertion.
- Two standalone Back/Forward cases read a null legacy Secrets save after
  navigating to the new canonical default. The pending explicit legacy query
  repair addresses the test edition mismatch; browser rerun is still required.
- Both workshop missing-art cases keep `data-sprite="true"`. Their abort glob
  targets `**/waymar_royce.png`; check production-hashed asset interception before
  attributing this to runtime fallback logic.

These are diagnoses from exact job logs and local source inspection, not fixes
or rerun passes. No runtime code changed in this report. The accepted tactical
screenshots were additionally inspected at 1280-by-1000 desktop, with the same
complete essentials and choices visible.

### Final source story result and artifact-aware fixture repair

The source story job at the same `cc1bfda` head subsequently finished
**23/28 passed, 5 failed**
([job 128569729217](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42426545367/job/128569729217)).
Failures are the two stale integrated-menu actions, two legacy-save edition
mismatches and the desktop legacy listening count. Its tutorial and missing-art
cases pass on source. This distinguishes source compatibility from the package's
additional omitted-entry and hashed-resource fixture failures. The listening
failure specifically concerns `#heard-lines li` (expected 1, observed 2), not
canvas count; tutorial startup asserts `data-pov-screen`, not `data-stage`.

The tutorial fixture now selects the shipped `got-game.html` host for package
acceptance and enters/resumes the tutorial through its actual menu button.
Source still exercises the old `got-pov.html` migration behavior. Each path reads
its real separate tutorial/tactical namespace. Package checks explicitly verify
that a legacy story checkpoint cannot unlock tutorial progress, while retaining
all corrupt-save preservation, unsaved-play, retry, cancel/replacement, movement,
Journal and reload assertions. The canonical tactical save is earned by real
buttons and remains byte-equal throughout. No lesson-completion fixture or host
state injection was added. Legacy fixed-XP assertions remain only with the old
demo; the package checks the actual canonical battle/save instead.

The workshop fault interceptor now matches the exact standing-art source name
and its production-hashed form, and asserts at least one real request was
aborted before accepting fallback. It does not intercept other poses or all
art. Fallback visibility, unlocked playback and exact final HP checks remain.
A direct matcher check passes for the actual built `waymar_royce-CXYDNLaZ.png`,
the source name and four unrelated-name exclusions.

Fresh local validation: TypeScript passes; both source and package modes discover
all **12 tutorial/workshop desktop/touch cases**; **92 focused tutorial-save,
tutorial-rule and packaged-runner unit tests pass**. No browser launch was
retried. Actual input acceptance of these fixture repairs remains pending CI.
The integrated-menu and legacy listening repairs belong to their separate
coordinated test checkpoint; neither is claimed fixed by this change.
