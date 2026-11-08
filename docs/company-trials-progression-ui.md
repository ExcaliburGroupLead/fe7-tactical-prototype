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
