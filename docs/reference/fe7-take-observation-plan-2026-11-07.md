# Fresh FE7 Take reference evidence

## Scope and current blocker

Prepare a repeatable probe using the project's existing pinned mGBA driver and
its private, already supplied FE7 US reference copy. The ROM SHA-1 must equal
`c735fdbb9e8abe19e0c6a44708df19acc962e204`; mGBA must remain pinned to
`26b7884bc25a5933960f3cdcd98bac1ae14d42e2` unless a separately documented reason
requires a change. Keep Eliwood Normal and normal-input action observations
separate from deliberate setup instrumentation and isolated function probes.

The local integration checkout currently has no `tools/reference` tree, CMake,
mGBA build or reference ROM. The coordinator is materializing the existing text
harness. Inspect it before selecting commands, memory addresses or a setup route.
Do not infer fresh results from historical manifests or guess missing mechanics.

## Requested observations

- Normal-input Take eligibility and passenger/carrier identity transfer.
- Commands and cancellation after Take for foot receivers, mounted receivers
  with remaining movement, and mounted receivers with exhausted movement.
- Legal Drop after Take, including passenger action state and Canto boundaries.
- First Trade after Take: availability, actual inventory exchange, commitment,
  subsequent Back and remaining movement/action state.
- Failed/ineligible cases and repeated/alternate recipient transfers only where
  the existing setup supports a controlled, documented comparison.

The historical manifest confirms only a mounted Take retaining commands and
Back entering Canto. It does not establish the complete eligibility rules or
Trade-after-Take behavior. Any temporary implementation guard remains an open
parity gap until evidence is captured and reviewed.

## Safe execution and publication

Prefer a separate manually dispatched private CI workflow when local reference
execution is unavailable. It must use read-only repository permission and no
persisted checkout credentials, verify the ROM hash before execution, use
only the existing private reference copy and pinned official emulator source,
and keep emulation saves/state/captures in ignored temporary storage.

Publish only a narrowly allowlisted sanitized observation JSON/report: named
inputs, logged setup changes, derived game facts, versions, checksums and
explicit unresolved/failure status. Do not upload ROMs, archives containing them,
raw save/state/memory, artwork, screenshots, or unfiltered driver logs. The
browser release workflow and production inputs are outside this package.

Before any run: inspect build/install requirements and sanitization; report
exact dependencies, setup/state prerequisites and failure paths. Local syntax,
fixture and safety-boundary tests must distinguish preparation from actual
emulator acceptance. The coordinator publishes all scoped local commits. No
merge, deployment, new ROM acquisition or ROM redistribution is authorized.

## Harness inspected and first executable probe prepared

The recovered first observer can recreate its baseline without historical save
or state transfer: it boots the verified ROM, prepares isolated progression
metadata, calls the original new-game routine, then performs normal chapter
inputs. Its existing 23 assertions must pass before the new probe starts. The
old observer's report is regenerated only in the ephemeral CI checkout. Its
captures, raw driver logs and states are never selected for publication.

The new `tools/reference/observe-fe7-take.mjs` reads that baseline and verifies
the existing unit pointers/chapter profile. Seven independent setups cover the
historical mounted receiver, a foot receiver, exhausted mounted movement, Aid
exactly equal to passenger CON, Aid one below CON, ended donor and ended
passenger. Carrier flags, reciprocal IDs, CON/MOV bonuses and ended flags are
explicit setup changes in the report. The Aid getter is an isolated probe;
the exact pre-call state is restored before any normal input resumes.

Each case opens the command menu by ordinary directional/A input. A bounded
scan of eight menu candidates searches for an actual reciprocal Take transfer.
After a found transfer, independent baseline reloads test Back and bounded
Drop/first-Trade input candidates. Reports contain derived before/after facts,
normal key inputs and inventory-conservation changes, not guessed menu labels.
A missing transfer in this finite scan is **not** proof of universal
ineligibility. A report marked `complete` means the bounded exploratory run
finished, not that all mechanics questions are answered or FE7 parity passed.
The first actual output requires review before comparison assertions or runtime
rule changes; Give, further transfers and the full eligibility matrix remain
open.

The separate `.github/workflows/reference-mechanics.yml` is limited to changes
under `tools/reference/**` or that workflow. It also permits manual dispatch,
uses read-only contents permission/no persisted credentials, and runs only on
private same-repository PRs or private manual runs. It requires the Ubuntu
runner's CMake, Git, C compiler and Node 22; no new ROM source is used. The build
retains the pinned official mGBA revision and adds Linux `libdl` linkage beside
the existing pthread/math linkage. Actual Linux compilation is pending CI.

Artifact protection is fail-closed: a strict recursive numeric-fact schema
rejects unknown keys, raw byte/state/capture/log fields, unexpected pins, arbitrary
commands, oversized arrays and reports over 1 MiB. A dedicated empty output
directory can contain exactly `fe7-take-observations.json`; symlink inputs and
extra files are refused. The upload action names that one file explicitly and
runs only after sanitization succeeds. Raw emulator data is removed afterward.
Partial probe facts can be retained with explicit failure status; missing or
invalid reports do not become an artifact.

Local validation: all five Node safety-boundary tests pass; syntax checks pass
for the new observer/report and modified build script; diff checks pass. No
emulator build, ROM read, reference gameplay or CI run happened locally. The
local absence of CMake/mGBA/ROM remains the exact execution blocker, not a
failed reference-mechanics assertion. The coordinator owns publication and CI
review.

## First actual private CI build result

Run `42426056694` at feature head `6974bfa` verified the private ROM SHA-1,
passed all five sanitizer tests and built the pinned mGBA static library on
Ubuntu 24.04. Driver compilation then failed in `mgba/core/directories.h`:
`PATH_MAX` was unavailable under strict C11/glibc feature selection. This is a
Linux driver portability failure, not evidence about Take. The baseline and
Take observation steps never ran; the artifact step was skipped.

The narrow repair defines `_POSIX_C_SOURCE=200809L` for Linux driver compilation
only. A Linux C11 compiler regression checks the required path-limit declaration;
all six local Node tests pass and the build script passes syntax checking.
The sanitizer now skips cleanly when an earlier stage produced no report, while
still refusing invalid existing reports and retaining partial valid facts. The
next actual CI run must validate the complete driver build and baseline before
any reference conclusions are made. No ROM was fetched or copied locally.
