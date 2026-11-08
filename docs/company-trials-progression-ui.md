# Company Trials progression edition

Active work, November 8, 2026. Add an explicitly labeled neutral progression
edition to the existing release shell. The original GameState/BattleController
owns battle actions and rewards. UI code only selects a trusted stage context,
presents committed facts and persists an independently versioned campaign.

## Planned acceptance

- [x] Separate v2 campaign/save identity; never reinterpret or overwrite older saves.
- [x] Carry earned advancement, stats, items/durability and RNG across all three trials.
- [x] Restore the actual carried checkpoint for Retry, not a fresh level-one roster.
- [x] Menu, Continue, recovery/session-only, replacement and edition switching.
- [x] Display committed level/EXP, numeric rank and level/rank results.
- [x] Actual-controller plans, malformed saves and interruption/unit checks.
- [x] Author source/package browser input acceptance and obtain private CI results.

Authored class/growth balance and prototype RNG must remain labeled; no named GoT
cast assignment, tutorial fate change, ROM-identical RNG claim or deployment.
Local browser launch was previously denied. Browser cases will be authored and
listed locally but actual input/screenshots must be supplied by private CI.

## Implementation checkpoint

The explicit progression menu now uses `got-company-trials:progression:v2` and
runtime-v2 battle/checkpoint envelopes. It selects the matching trusted stage
catalog for every controller and restore. The shared host is parameterized by
campaign persistence; fixed-v1 retains its own unchanged schema and namespace.
Continue, save/load, protected-save recovery, session-only play and explicit
replacement are edition-specific. Failed writes retain the live committed run.

Level/EXP and numeric ranks appear in unit details, with detached committed
EXP/WEXP, level, growth and rank receipts in the action view/Journal. Rendering,
animation, Skip and reload never apply awards. Results display the company’s
current advancement. Authored growth/class balance, prototype RNG and disabled
promotions are stated in the progression menu/briefing.

Actual local validation: TypeScript, diff checks and **21 new campaign/UI-model
unit tests pass**. All three maps complete using the actual progression-enabled
controller, with unchanged shipped RNG and legal forecast-ranked player inputs.
Each next-map checkpoint retains earned advancement/stats/supplies/durability,
RNG and operation sequence; Retry restores that carried checkpoint. Negative
cases preserve unknown/corrupt raw bytes, reject mismatched versions/contexts,
and preserve single-commit behavior through cancellation, repeated save/load,
Home/disposal, Canto and quota failure. **16 existing fixed host/view-model tests
also pass.** These results do not establish browser input or viewport acceptance.

Next: replay the captured legal plans through browser controls in source and
immutable package, including reload, checkpoint replay, protected saves and
animation interruption. Local browser execution remains unavailable/denied.

## Acceptance candidate after availability correction

Core dependency `47babf1` captures the per-action availability flag from the
original resolver. The three legal input plans were regenerated against it and
replayed with serialization/controller restoration after every command, then
repeated from each carried checkpoint. No browser state/seed injection is used.
The release source allowlist adds only `src/content/companyTrials.ts`; existing
source/asset/package guards remain in force.

Actual final local checks: **1,009 unit tests across 85 files pass**, including
**22 progression-wrapper/presentation/route tests**. TypeScript, diff checks and
the guarded **142-file** release build pass. The pre-existing large-chunk warning
remains. No browser was launched locally.

`tests/e2e/release-progression.spec.ts` adds **eight listed, not executed** Chromium
desktop/touch cases (four workflows per project): all three carried trials plus
Continue/reload/replay, forecast/cancel/repeated-confirm/Skip, byte-preserving
unknown-save recovery/session-only/replacement, and animation reload/edition
switching. The legal plans are in `tests/e2e/companyTrialsPlans.ts`. Both existing
source tactics and immutable-package tactics jobs include this release spec;
no workflow or provider change is required. PNG evidence is saved per trial,
committed receipt and recovery screen for inspection after CI.

Remaining: obtain exact-head private CI results and inspect desktop/touch PNGs,
fix any input/layout issue, then rerun affected source/package gates. Eight test
list entries are not eight browser passes. Physical Safari/mobile and hosting
permission remain separate gates. Full shared-engine completion, promotion and
the pending tutorial fate choice are not claimed by this UI checkpoint.


## Exact-head browser acceptance and visual review

Private run [42443683451](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42443683451)
at `9135f61cfd9d818cca9b34cd4344b5fe47c0ac81` passes **44/44 source tactics** and
**42/42 immutable-package tactics**. Each includes all eight new progression
cases on Chromium desktop and emulated touch. These are actual input runs, not
discovery counts. No failures, skips or flaky results appear in either summary.

The progression cases complete all three trials with carried advancement,
item uses, RNG and operation sequence; reload/Continue and carried checkpoint
replay remain exact. Forecast/cancel, repeated native confirmation, Skip,
animation reload, edition switching and corrupt-save session-only/replacement
flows pass. Older save bytes remain unchanged under the tested flows.

Inspected ten source PNGs and the two differing package receipt PNGs. The other
eight package PNGs match source bytes exactly. Results show each victory and
carried levels/EXP, including Mara and Alder at level 3 after Beacon Road.
Desktop/touch receipts show committed EXP/WEXP and growth without replaying
awards. Neutral authored balance and disabled promotions remain labeled. The
battle grid and controls remain usable; longer briefing text uses the existing
scrolling panel on touch. No new progression UI defect was found.

The immutable package has 142 production files, 146 served files and 149 total
packaged files. All 146 successful HTTP hashes match its manifest; six protected
routes return 403. Browser exit is zero. The 13,124,058-byte runtime ZIP hash is
`d63d03a42a55f6957b89552859801aa16fc2c2988fe65eb75490b92d2d9b1e17`.
Artifact ZIP digests, job IDs and reviewed PNG hashes are retained in the
[sanitized validation report](reference/company-trials-ui-validation-2026-11-08.json).
No raw logs, game saves, reference inputs or artifact archives are committed.

This documentation update does not rerun or extend the accepted revision.
Later shared-engine/UI changes need their affected gates again. Physical devices,
Safari, complete shared-engine scope, promotion, the tutorial fate choice and
hosting permission remain outside this progression acceptance.


## Give visual-evidence follow-up

Run `42444572214` at `7247f5cae7eb98cc75d483b6ab13e5304431a128` is being reviewed
separately from the progression checkpoint above. Its new Give cases exercise
the fixed-v1 save/controller, not the progression-v2 wrapper. They previously
emitted no successful Give-specific PNGs. A narrow test-only addition now
captures Give confirmation, reloaded remaining commands and donor Canto for
both ready/ended receivers, on both desktop and touch. This does not alter
runtime behavior or claim those newly captured images exist in the older run.

Give direct-API Trade/carried-terrain fixes and the subsequent Canto correction
belong to later revisions. A passing older Give job cannot accept them. Local
TypeScript and test discovery validate this screenshot addition; actual source
and immutable-package visual proof awaits a run containing it. No local browser
or emulator was launched.

### Give fixture Canto input correction

Source review found two missing native selections in the Give browser fixture:
it tried to click Wait immediately in `canto` mode after Rescue, and again after
cancelling a donor Canto preview. The canonical view exposes Wait only after a
destination selection reaches `canto-command`. Existing accepted Rescue cases
already follow that input sequence.

The fixture now selects the current tile before both Wait actions. Two new
view-model/controller regressions reproduce the absent Wait command at both
old steps and execute the complete repaired route, including ready/ended
receivers, Give confirmation, saved command restore and Canto cancellation.
Both pass, along with TypeScript and four-case browser discovery. This is a
fixture repair, not a runtime rule change or a browser acceptance claim. The
older actual CI run remains under review; a newer run must execute the fix and
produce its Give-specific screenshots.


### Actual older Give-head results

Run [42444572214](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42444572214)
at `7247f5cae7eb98cc75d483b6ab13e5304431a128` finishes **44 passed / 4 failed** in
source tactics and **42 passed / 4 failed** in immutable-package tactics. All
four Give cases in each job time out at the initial `#original-wait` lookup in
`canto` mode, before Give is reached. Both desktop/touch and ready/ended receiver
fixtures fail at the same old line 18. The retrieved error contexts show the
Canto destination-selection screen with Back and “Move, then Wait,” confirming
the fixture diagnosis repaired in `af0377f`. Give is not browser-accepted here.

All eight independent progression-v2 cases pass in each job. Nineteen of their
twenty source/package PNGs match the previously inspected `9135f61` images;
the remaining source touch final-results PNG was inspected and remains readable.
There are no Give PNGs in the older archives. Screenshot capture commit `916e923`
and fixture correction `af0377f` still require a newer actual run.

The package's 146 successful HTTP hashes match its manifest and all six protected
routes return 403, but browser exit is **1**, so this is not a passing complete
package gate. The [sanitized failure report](reference/give-ui-validation-2026-11-08.json)
retains exact job/artifact IDs, archive hashes, counts and the bounded diagnosis.
No raw logs, traces, game snapshots or artifact ZIPs were committed. This older
head cannot accept the later Trade/carried-terrain fixes or Canto correction.

### Corrected Give input acceptance at e9db254

Run [42447602979](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42447602979)
at `e9db2545c390d3f1dfebcaedc71fb8bb9b73fc03` includes the native Canto fixture
correction and new captures. **48/48 source tactics** and **46/46 immutable-package
tactics** pass, with no failures, skips or flaky results. Each job executes all
four Give cases and all eight independent progression-v2 cases.

Give now reaches confirmation, reversible preview cancellation, committed
transfer, reload/Continue, remaining commands, donor Canto, cancellation and
Wait. Both ready and already-ended receiver states are retained. The fixtures
use fixed-v1 saves; the independent progression cases do not imply a separately
tested progression-v2 Give interaction. All three progression trials and their
carried checkpoint/reload/reward lifecycle cases remain passing.

All 24 Give PNGs were inspected across source/package and desktop/touch. Give
confirmation and Canto controls are readable, and ready/ended receiver styling
and carried-unit markers agree with the assertions. Some post-reload captures
catch the brief Player Turn banner, overlapping desktop commands or the touch
board. The command panel retains its existing touch scrolling behavior. A
test-only follow-up now waits for that banner to hide before taking each Give
screenshot; later actual captures of that change remain pending. It changes no
runtime behavior and does not replace the exact-head evidence above.
Local follow-up validation passes TypeScript, both Give route unit cases and
ten-case test discovery (four Chromium cases plus six newly configured
Firefox/WebKit cases). Discovery does not execute those additional browsers.

Eighteen of twenty progression PNGs match the previously inspected `9135f61`
baseline. The two differing touch receipt/final-results PNGs were inspected and
remain readable. Package browser exit is zero; all 146 successful HTTP hashes
match the manifest and all six protected routes return 403. The package contains
142 production, 146 served and 149 packaged files. Its 13,126,740-byte runtime
ZIP has SHA-256 `677f4c974447bbacd4babe9dd56d3667aaac35d30fd2efec417aa56def648480`.

The [sanitized acceptance record](reference/give-ui-acceptance-e9db254-2026-11-08.json)
contains exact jobs, artifact digests, reviewed image hashes and bounded scope.
The older failed run remains separately recorded. No raw logs, archives, traces
or game saves were committed. Later Wolves CSS, reference/tool changes and
other untested branches are not accepted by this run. Physical devices, Safari,
full shared-engine completion and deployment remain outside this gate.

### Selected-edition Continue status correction

The accepted Give reload PNGs exposed a presentation bug: Continue restored the
exact committed state, but the shell still said “No committed action has been
saved yet.” This was not save corruption. The host now retains its own latest
status/error and announces it when that edition is selected. Inactive host
construction stays silent. Continue does not reread or write storage, resolve
actions, migrate saves, consume RNG or award progression. Session-only/quota
failures and unreadable-save warnings are retained instead of being relabeled
as saved; a successful explicit Load or replacement updates that edition alone.

Thirteen new unit cases cover both fixed-v1 and progression-v2 fresh/loaded
campaigns, repeated Continue with committed state, failed writes, unreadable
recovery/replacement, unavailable reads, missing saves and switching editions.
The 43 focused lifecycle/route/wrapper tests and TypeScript pass. Native browser
assertions now check new/loaded fixed-v1 status, progression reload, session-only
Continue, explicit replacement and edition switching. Actual execution of the
new assertions and unobscured screenshots is pending a newer exact-head CI run.

The first full parallel run reports 1,173 passes and one pre-existing exhaustive
level-transition case timing out at its five-second limit under 94 workers.
A bounded-worker rerun (`npm test -- --maxWorkers=2`) passes 1,273 cases in 95
files, including 99 concurrently authored fog-movement tests outside this UI
scope. Rerunning with `--maxWorkers=2 --exclude tests/rules/fogMovement.test.ts`
passes all 1,174 cases in 94 files, without that concurrent untracked work.
These are shared-checkout results, not an isolated publication receipt.
The guarded release build/type check passes with 142 production files;
the existing large-chunk warning remains. Twelve Chromium Give/progression cases
are discovered, not executed locally. No unrelated rule, test timeout or
workflow configuration was changed.
