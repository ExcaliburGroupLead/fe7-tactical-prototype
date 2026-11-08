# Private reference CI: observation gate

## Goal and initial state

Reduce repeated emulator work for documentation-only synchronization events in
draft PR #4 without weakening exact-head final acceptance. GitHub's PR `paths`
filter sees the cumulative PR diff, so it cannot identify an individual docs-only
push in this long-lived branch.

The reference workflow now starts for every opened, synchronized, reopened or
ready-for-review PR event, and manual dispatch. Its cheap `validate-reports` job
runs all eight report-boundary suites and the gate regression suite. All eight
observation jobs remain independent. The integrated source/browser and
immutable-package workflow is unchanged. Active runs are still never canceled
by a new push.

The committed baseline starts **disabled** (`null` fields). The new workflow and
gate must first receive their own successful full observation run. An older
successful run cannot enable skips when the gate, workflow or any other relevant
input differs from that run. No local emulator or browser run is part of this CI
change.

## Conditions required for a documentation-only skip

Every condition must be proved; otherwise all eight observations run:

1. First attempt of a same-repository private `pull_request` `synchronize` event,
   with valid full head/base/before SHA-1 values. The checked-out synthetic merge
   must equal `GITHUB_SHA` and have exactly the event's base and head as parents.
2. `tools/reference/ci-observation-baseline.json` records a previously verified
   all-eight successful run, its exact PR head, and its exact PR base. The current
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
eight private jobs default to running rather than skipping.

## Record a verified baseline

After the coordinator verifies that all eight observation jobs actually ran and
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
head runs all eight jobs even if its other edits are docs. Verify the resulting
run's exact PR head and merge parents, all eight completed-success statuses, and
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
eight workflow guards/artifact/cleanup settings.

Updated local validation is recorded below; the new Give job still requires
actual private execution. The seven pre-existing observation jobs remain
unchanged by this extension, as do permissions and concurrency. The required
first full private run and final exact-head acceptance remain pending until
separately verified.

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

The baseline remains disabled until the exact eight-observer implementation
receives a verified full run. A previous seven-job success is insufficient.
Final acceptance, whether triggered by the force marker or another full-run
mechanism, now requires all eight jobs to execute successfully on the chosen
head, plus the unchanged integrated browser/package checks.

Extension validation: **151/151 report/gate checks pass** (86 report checks and
65 gate cases), with no skips. Node syntax and whitespace checks pass. YAML
parses successfully; comparison against the preceding workflow confirms all
seven existing observer definitions are unchanged and the eighth retains the
exact private guard, read-only contents, non-persisted credentials, one-file
artifact and cleanup contract. The baseline is still null/disabled.
