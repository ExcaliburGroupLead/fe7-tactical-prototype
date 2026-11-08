# Private reference CI: observation gate

## Goal and initial state

Reduce repeated emulator work for documentation-only synchronization events in
draft PR #4 without weakening exact-head final acceptance. GitHub's PR `paths`
filter sees the cumulative PR diff, so it cannot identify an individual docs-only
push in this long-lived branch.

The reference workflow now starts for every opened, synchronized, reopened or
ready-for-review PR event, and manual dispatch. Its cheap `validate-reports` job
runs all nine report-boundary suites and the gate regression suite. All nine
observation jobs remain independent. The integrated source/browser and
immutable-package workflow is unchanged. Active runs are still never canceled
by a new push.

The committed baseline started **disabled** (`null` fields). The new workflow and
gate had to receive their own successful full observation run. An older
successful run cannot enable skips when the gate, workflow or any other relevant
input differs from that run. No local emulator or browser run is part of this CI
change. The first all-eight run is preserved below as historical evidence. The
reviewed promotion extension adds a ninth observer, so every baseline field is
now reset to `null` until a complete nine-observer run is verified. No actual
promotion result or nine-observer acceptance is claimed by this wiring.

## Historical first verified eight-observer baseline

[Run 42443683448](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42443683448)
completed successfully on November 8, 2026, with the cheap gate and all eight
actual observation jobs completed-success, none skipped. Its PR head is
`9135f61cfd9d818cca9b34cd4344b5fe47c0ac81`, its base is
`579d406960709f89bf8f4e47cb9ba03dbf2212e7`, and the executed synthetic merge
`0e78cbb41bae8f31e7de0b80711562e327b6f655` has exactly those two parents.
All eight single-file sanitized reports are complete and independently validate;
the new Give report records four exact confirmation/cancellation replay cases.
See the [acceptance record](fe7-reference-acceptance-2026-11-08.md) for job IDs,
artifact checksums, findings and explicit observation limits.

This head/base/run was the accepted eight-job baseline. The ninth-observer
extension disables it rather than treating an eight-job pass as nine-job
acceptance. Final acceptance requires all nine actual observers on the chosen
final head and the independent browser/package gates.

## Conditions required for a documentation-only skip

Every condition must be proved; otherwise all nine observations run:

1. First attempt of a same-repository private `pull_request` `synchronize` event,
   with valid full head/base/before SHA-1 values. The checked-out synthetic merge
   must equal `GITHUB_SHA` and have exactly the event's base and head as parents.
2. `tools/reference/ci-observation-baseline.json` records a previously verified
   all-nine successful run, its exact PR head, and its exact PR base. The current
   PR base must equal that accepted base. A base change, including an independent
   base-branch update, prevents a skip even when the head-only diff contains docs.
3. The accepted head is an ancestor of the event's `before` commit. The entire
   accepted-head-to-current-head tree diff contains only ordinary allowed docs
   plus baseline bookkeeping. Source, tests, workflows, observer scripts, ROMs,
   emulator inputs, dependency locks, JSON evidence, assets and packaged docs
   are not excluded from this comparison.
4. All commits in `before..head` form a linear chain of at most 100 commits, and
   each changes only ordinary allowed docs. An intermediate code or control-file
   edit followed by a revert still requires observations. Empty commits, merges,
   force pushes, missing history, invalid events or failed Git reads require full.

Allowed docs are `README.md`, `MEMORY.md`, `AGENTS.md`, and non-packaged `.md`
files under `docs/`, excluding all `docs/release/` files. Paths use a conservative
ASCII allowlist, must be ordinary non-executable Git files, and are read from
NUL-delimited raw Git diffs. Symlinks, submodules, unusual names, unknown modes,
invalid UTF-8 or malformed diff records require full. Event fields and filenames
are never interpolated into shell commands. Git reads are local, bounded, and do
not lazily fetch missing objects.

A skip says **documentation only, no new reference acceptance** in the job
summary. It uploads no reused result or new observation artifact. A green gate or
skipped observer job must never be represented as an observation pass for the
new head. Failed gate/report steps leave the observation output unset, so the
nine private jobs default to running rather than skipping.

## Record a verified baseline

After the coordinator verifies that all nine observation jobs actually ran and
succeeded on the new implementation, update this exact JSON structure:

```json
{
  "schemaVersion": 1,
  "acceptedHead": "<40-character PR head SHA from the successful full run>",
  "acceptedBase": "<40-character PR base SHA used in that run>",
  "acceptedRun": "<GitHub Actions numeric run ID>"
}
```

Confirm the run's executed merge parents match that head/base pair. The run ID
is recorded evidence for human review, not an API-validated claim. Do not set it
from an older green status, skipped job, partial run or mere queued run. No token
permission or API integration is added to discover/assume success automatically.

Commit and push the baseline update through the existing private feature-branch
workflow. That update itself requires a full run because the event comparison
never treats the baseline file as docs. A later docs-only push can skip provided
all non-doc inputs still match the recorded accepted head. Excluding only this
bookkeeping file from the cumulative comparison avoids a self-referential commit
SHA requirement. The actual gate, its tests and the workflow are never excluded.

If implementation changes later, the old baseline remains safe but can no longer
permit skips until the coordinator verifies and records a fresh full run. A stale
or disabled baseline costs more CI work; it never creates acceptance.

## Force exact-head final acceptance without workflow dispatch

Change `tools/reference/ci-force-full.txt` in the final target commit, for example
by recording the final acceptance request timestamp, then commit and push. That
file is **never** excluded from either cumulative or event comparisons, so this
head runs all nine jobs even if its other edits are docs. Verify the resulting
run's exact PR head and merge parents, all nine completed-success statuses, and
their sanitized outputs. The integrated source/browser/package checks must also
pass on the chosen final head. Do not complete the task based on earlier-head
passes or this gate's skipped jobs.

The marker change keeps subsequent runs conservative until a new verified
baseline includes it. Manual dispatch, a GitHub rerun (`GITHUB_RUN_ATTEMPT > 1`),
reopening, and ready-for-review events also require full observations. The marker
is the supported coordinator route when workflow dispatch is unavailable.
Ordinary PR title/body edits do not start a reference run; the next synchronization
still validates the actual current base. No merge, deployment or ready-for-review
transition is authorized by these instructions.

## Boundaries and validation

Unchanged boundaries: private same-repository execution, `contents: read`,
`persist-credentials: false`, existing exact ROM/emulator pins, all original
per-job report validators, one sanitized bounded artifact per observer, three-day
retention and unconditional raw-state cleanup. No raw ROM/source/state artifact,
credential, API permission, cache, visibility or network setting is introduced.

Local validation commands:

```sh
node --test tools/reference/*report.test.mjs tools/reference/ci-observation-gate.test.mjs
node --check tools/reference/ci-observation-gate.mjs
git diff --check
```

The gate suite uses temporary Git repositories, not emulator execution. It covers
docs-only and multi-commit events; source/tests/workflow/input/dependency changes;
cumulative changes before a docs push; intermediate edit/revert; baseline and
force controls; base movement; missing/shallow/nonlinear history; malformed event
and path data; symlink/mode boundaries; manual/reopened/final requests; and all
nine workflow guards/artifact/cleanup settings.

The initial extension validation is recorded below. The seven pre-existing
observation jobs remain unchanged by this extension, as do permissions and
concurrency. The first full private run has since been verified above; final
exact-head acceptance of subsequent changes remains a separate required gate.

## Eighth independent observer: Give

The Give package from `482454d` / `8fc7c73` is now wired as `observe-give`,
independent of the seven existing observations. It verifies the existing ROM
SHA-1, builds the same pinned emulator, recreates the same original baseline,
then runs `node tools/reference/observe-fe7-give.mjs reference-roms/fe7-us.gba`.
The job runs all Give sanitizer tests before emulator execution.

Only when `.local-reference/fe7-us/give-observations.json` exists, its sanitizer
may publish compact `give-report/fe7-give-observations.json`. The strict existing
publisher checks both input and output against the 1 MiB limit. Partial reports
retain their explicit partial status and cannot establish a completed Give
observation. The sole upload is `fe7-give-sanitized-observations`, with three-day
retention. Both ephemeral reference inputs and `give-report` are always cleaned.
The cheap gate publishes no artifact. No gameplay action or Give runtime result
is implied by wiring this job.

The baseline was kept disabled until the exact eight-observer implementation
received the verified full run above. A previous seven-job success is insufficient.
At that checkpoint final acceptance required eight actual successful jobs. The
promotion extension below supersedes that count with nine, plus the unchanged
integrated browser/package checks.

Extension validation: **151/151 report/gate checks pass** (86 report checks and
65 gate cases), with no skips. Node syntax and whitespace checks pass. YAML
parses successfully; comparison against the preceding workflow confirms all
seven existing observer definitions are unchanged and the eighth retains the
exact private guard, read-only contents, non-persisted credentials, one-file
artifact and cleanup contract. The baseline was null/disabled at that extension
checkpoint; the verified baseline bookkeeping above supersedes that state.

## Ninth independent observer: ordinary promotion

Independent review cleared the bounded promotion package through `6946534`.
`observe-promotion` now runs independently beside the unchanged eight observer
jobs, depending only on `validate-reports`. The new job retains the identical
private same-repository guard, read-only contents, non-persisted checkout
credentials, Node22, Ubuntu24.04, 30-minute timeout, existing ROM hash and pinned
mGBA build, and original23-check baseline reconstruction. It runs the promotion
reader/schema/publisher/observer synthetic tests before any emulator operation.

The observer tries only the reviewed `wounded` and `full` normal-input cases.
A missing eligible mounted pair, failed input route, interrupted witness or other
incomplete stage remains a nonzero partial result. No relaxed fixture, extra
write, extra input search, instruction-order claim or actual game-save claim is
introduced by CI wiring.

The sanitizer runs under `always()` only if the exact input
`.local-reference/fe7-us/promotion-observations.json` exists. It may publish only
`promotion-report/fe7-promotion-observations.json`, a validated compact JSON file
with one trailing newline and a **262144-byte** total limit. Both input bytes
and serialized output are bounded. Exact keys, finite values, setup
reconstruction, chronology/stability, genuine HIDDEN selection and cancellation
restoration, replay, path/symlink restrictions and finite CLI errors remain
enforced by the reviewed validator/publisher. A valid partial report may be
preserved but cannot turn a failed observer job green.

The only upload is `fe7-promotion-sanitized-observations`, with the single exact
path, missing-file error and three-day retention. Upload requires sanitizer
success. Cleanup always removes `.local-reference/fe7-us` and `promotion-report`.
There are no added permissions, credentials, caches or raw source/ROM/state/log/
screenshot outputs. Existing build inputs are reused; no new input is uploaded.

All accepted baseline fields are reset to `null`. Unknown or new configuration
therefore requires all nine observers. Only the coordinator's verification of
**all nine actual completed-success jobs**, their bounded complete artifacts,
and exact head/base/merge identity may establish a new accepted baseline.

Wiring validation: **201/201 report/gate checks pass**, with no skips
(129 report checks, including40 promotion checks, and72 gate cases). The initial
aggregate run correctly rejected the ninth job because the older cross-observer
artifact allowlist still required eight; adding only the promotion entry and
updated counts restored the full pass. New gate tests reject permission/guard
expansion, extra/raw artifact paths, caches, changed pins, disabled cleanup and
partial-failure masking. Node syntax and whitespace checks pass. YAML parses,
and a byte-for-byte comparison confirms all eight prior observer job blocks are
unchanged. No local emulator/browser execution or actual promotion result.
