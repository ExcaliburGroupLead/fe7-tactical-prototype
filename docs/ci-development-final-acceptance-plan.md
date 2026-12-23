# Development CI and exact-candidate acceptance plan

Status: **design only; no CI policy is enabled by this document**.

Scope: private `ExcaliburGroupLead/fe7-tactical-prototype`, PR #6,
`codex/phase-transaction-continuation`. Inspection began at
`87e0148a641a8070721743db367b6529e9b63956`; the workflow/gate inventory was
rechecked at `28f9d4fee908819e71874044dca55f1c4a44cf8b`. Concurrent engine and
condition-witness changes are not acceptance evidence for this plan.

This checkpoint adds only this document. Implementation, dispatch, cancellation,
account/runner/security settings, baseline changes, observer expansion, merging
and deployment are outside this task. Existing valid acceptance runs must finish.

## 1. Decision and non-negotiable boundary

Offer two separately reviewable choices:

- **A. Conservative documentation optimization:** suppress integrated
  browser/package work only for rigorously proved ordinary documentation updates.
  Leave reference gate invocation and its null-baseline behavior unchanged.
  This saves browser work, not the nine reference jobs currently forced by null.
- **B. Explicit development-only lane:** ordinary, recognized development pushes
  run the complete inexpensive source/security checks, without launching browser,
  immutable-package browser or emulator observation jobs. A frozen candidate
  receives a separate one-shot, exact-head full request. This changes **when the
  full gate is invoked**, not what full acceptance requires. It needs explicit
  policy approval, implementation review and the tests below before activation.

B provides the larger potential saving for frequent implementation checkpoints.
A is the narrower alternative. Neither is implemented or silently selected here.
Actual savings have not been measured, and neither is a runner-allocation fix.

For either choice, leave `tools/reference/ci-observation-baseline.json` exactly:

```json
{"schemaVersion":1,"acceptedHead":null,"acceptedBase":null,"acceptedRun":null}
```

Whenever the existing reference gate is invoked, null still means **all nine
required**. Full-candidate mode invokes all nine unconditionally, irrespective
of path classification, a development record, an old baseline, or a green
development run. There is no development override of `run-observations=false`
inside a full run. Adoption of a non-null legacy acceptance baseline is an
**unselected alternative**, not a hidden prerequisite or part of either choice.

No skipped job, reused report, old-head pass, subset, queue decision, test
discovery, source-only result or CI top-level green conclusion establishes full
acceptance. The independently verified result belongs to one head/base/policy
tuple, not a branch name. Future observer number ten remains separately
unapproved; synthetic condition-schedule work does not add an observer here.

## 2. What the current repository actually does

- `.github/workflows/integrated-game.yml` starts on PR events and manual
  dispatch. `verify` runs the complete Vitest suite with `--maxWorkers=2`, exact
  portrait reproduction/tests, TypeScript and the guarded release build.
  Three source-browser jobs and three immutable-package matrix jobs follow.
- `.github/workflows/reference-mechanics.yml` starts on opened, synchronize,
  reopened and ready-for-review events and manual dispatch. `validate-reports`
  runs report/gate tests. Nine independent observers follow unless the proven
  documentation-only gate returns the exact string `false`.
- `ci-observation-gate.mjs` requires a valid accepted baseline, unchanged base,
  exact merge-parent identity, cumulative input parity and a bounded linear
  event history before that exception. Null fields currently prevent it.
  Unreadable/unknown gate inputs default to full, not skip.
- `ci-force-full.txt` is currently a force-full input, not a one-shot request.
  Changing it remains in the cumulative difference until a suitable baseline
  includes it. Merely adding a sticky label or retaining this changed marker
  would not solve repeated full runs after documentation updates.
- Both workflows have `cancel-in-progress: false`. They use `contents: read`
  and checkout with `persist-credentials: false`. The nine-observer security
  regression suite pins job identities, commands, guards, artifact paths,
  retention, cleanup and failure behavior, including the exact promotion job.

Sources: [reference gate contract](reference/fe7-reference-ci.md),
[verified historical nine-observer evidence](reference/fe7-reference-acceptance-2026-11-08.md),
[candidate freeze](release/PLAYABLE-SLICE-CANDIDATE.md), and
[continuation boundary](SHARED-ENGINE-CONTINUATION.md).
Those earlier passes are evidence for their recorded heads only.

## 3. Proposed routing, separated from acceptance

A small, always-triggered classifier must run before any expensive decision.
Do not use top-level GitHub `paths`/`paths-ignore`, branch labels, a draft flag,
commit messages, PR text or the PR's cumulative changed-files list as a shortcut.
Such filters can hide an unknown change or suppress the very check that should
say full acceptance is missing.

The classifier is part of a reviewed policy at an immutable commit `P`. Its
own workflow/scripts, policy manifest and dependency identities must match that
reviewed version before a reduced lane is permitted. A candidate cannot edit
its own classifier to declare itself safe. Use an explicitly pinned reviewed
control implementation, and verify the candidate's policy blobs against it;
do not execute an unverified head's policy first. Provisioning that bootstrap
is an implementation/review prerequisite, not a permission to add credentials.

### Choice A

Only a same-repository private first-attempt `pull_request.synchronize` with
proved ordinary documentation changes can omit integrated browser/package jobs.
All other valid events use the existing full integrated path. Reference workflow
invocation remains unchanged, so its null baseline still requires all nine.

If a comparison checkpoint is needed, use a separately named, strict
**development-only comparison record**, never the legacy acceptance baseline.
It identifies the exact previously verified integrated run/head/base, policy
version and independently checked artifact identities. Validate its origin and
evidence before use; a candidate-supplied run ID is not proof. Missing, stale,
unavailable or contradictory evidence denies the optimization. Ordinary source
inputs must still match that checkpoint cumulatively, not just in the last push.
The record's own introduction or update is a control change requiring full.

### Choice B

The new approved dispatcher separates development from the full workflows.
Existing full observer bodies are kept intact in the full path; automatic
development events do not invoke a fake full workflow with nine green/skipped
observers. This is an explicit replacement of today's invocation policy, not a
claim that today's null-baseline gate already permits source-push skips.

On a proved ordinary development synchronization, run:

1. The complete unit suite with the existing bounded worker count.
2. All committed report/sanitizer and gate/security tests, including additional
   synthetic report tests once those are reviewed and committed. Running such
   tests does not authorize a new live observer.
3. TypeScript, guarded release build, exact portrait provenance/reproduction and
   their existing boundary tests. Keep dependency installation/pins unchanged.
4. Policy classification and explicit current-head non-acceptance status.

Do not claim browser execution, PNG review, immutable-package acceptance or
fresh reference observation. No prior accepted baseline is needed to run these
development checks. The first B version should run this complete inexpensive
set even for docs, avoiding a second layer of caching/classification. An optional
later docs optimization may use a separate development-only provenance record;
it must never populate the null acceptance fields or grant final readiness.

Recognized ordinary code paths must come from a reviewed inventory of existing
runtime/test files, not an open-ended "anything in src/tests is cheap" rule.
New or unknown files, renamed/deleted executable inputs, package/dependency
changes, workflows, CI policy, gate/observer/publisher code, reference inputs,
packaging/build scripts, serving/protection configuration, art manifests, rights
notices and baseline/force controls route to full and appropriate review.
Known runtime/test modifications still get all inexpensive tests, not a guessed
affected-test subset. Expanding the recognized inventory is a reviewed control
change that runs full. No requested candidate is ever demoted to development.

### Common outcome rules

| Proven event/context | Result |
| --- | --- |
| Authorized full request for exact head/base/policy | Full, regardless of paths or records |
| Approved A; proven ordinary docs with valid comparison | Development-only integrated result; reference remains full under null |
| Approved B; proven ordinary docs/recognized implementation update | Complete development checks; full acceptance absent |
| Policy/control/security change, unknown path, missing history or invalid comparison | Full required; if safe execution cannot be proved, block instead |
| Opened/reopened/ready-for-review, rerun, retarget/base change, unrecognized event | Full required; never infer development mode |
| Public repository, fork, repository identity mismatch, untrusted policy | Block before private checkout/reference access; never "fallback" to private execution |
| Classifier failure or missing/malformed output | Full required or blocked, never development success |

An automatic full run caused by a conservative fallback is useful evidence, but
does not become a selected frozen candidate without the same request binding
and verification. It must not silently create a new final request.

## 4. One-shot full request and immutable binding

Use an explicit `workflow_dispatch` request to a reviewed full entrypoint, not
a persistent label, README text, branch flag, recurring timer or marker present
in every descendant. Dispatch support and the entrypoint's availability on the
repository's default branch must be verified before promising this mechanism.
No dispatch or default-branch change is authorized by this design task.

The coordinator creates one bounded request with strict fields:

```text
schemaVersion: 1
repository: ExcaliburGroupLead/fe7-tactical-prototype
pullRequest: 6
candidateHead: H (full nonzero 40-character commit SHA)
candidateBase: B (full nonzero 40-character commit SHA)
policyCommit: P (full reviewed immutable policy commit SHA)
requestId: a unique bounded identifier for this freeze
mode: full
```

No arbitrary ref/path/command, test filter, observer list, artifact URL or
user-supplied success flag is accepted. The required case/job inventory is
derived from reviewed policy, not dispatch inputs. The coordinator verifies
private same-repo PR identity and current head/base through the authenticated
reader, records the request, freezes those revisions, and dispatches the chosen
candidate ref. The workflow verifies that the dispatch-resolved `GITHUB_SHA`
is exactly `H`, that its executing policy matches reviewed `P`, and that every
required source object exists. A moving branch resolving to another head fails
the request; do not silently replace `H` with its new tip.

Prefer direct checkout of `H` in every full job. If a PR synthetic merge `M`
is used, record it and independently prove its ordered parents are exactly
`B H`. For acceptance of the candidate's own bytes, require `tree(M) == tree(H)`;
otherwise that result verifies an integration tree, not `H`, and the integrator
must select a new integrated candidate and request fresh full acceptance.
Never mix the dispatch branch head, a mutable PR head and a historical merge
commit in the same claimed result. Every job records its actual checkout.

Use a single full orchestrator/request identity for the integrated and reference
groups. If platform constraints require two dispatches, record both exact run
IDs and attempts under the same request and validate both against `H/B/P`.
Never assemble a candidate pass from unrelated requests or silently select
"latest successful" jobs from multiple attempts.

The coordinator must retain the confirmed run ID returned by dispatch and check
the matching request before retrying an uncertain delivery. Existing run records
are the authoritative idempotency evidence; concurrency alone is not a dedupe
lock. Duplicate requests cannot produce multiple accepted receipts: choose one
complete attempt deliberately, retain duplicate history, and do not cancel a
valid running attempt merely because a duplicate exists.

**Why it does not stick:** dispatch targets exactly `H`; no in-tree bit says
"keep running full." A later docs commit `H2` emits a new development event,
not another dispatch, and has no full receipt. It cannot inherit `H`'s full
status even when its runtime tree is equivalent. If `H2` is to be handed off
as the final head, freeze and explicitly request a new complete run for `H2`.
Keep acceptance notes on the continuation side or in the private review record
when appropriate, so recording results need not move a deliberately frozen head.

If dispatch is unsupported/unavailable, keep the current full-on-update policy
and report the limitation. Do not silently revive the sticky marker as a cheap
one-shot mechanism. A future commit-trigger fallback would require its own
review: bind the request to the single commit that introduces it (using its
verified parent, avoiding a self-referential SHA), consume only that event, and
prove inherited/edited/reverted/replayed markers cannot request or inherit full
acceptance. That fallback is not selected or implemented here.

## 5. Full-candidate obligations

The existing configured integrated inventory is `verify`, `story-browser`,
`tower-browser`, `tactics-browser` and `packaged-browser` expanded to **story,
tower and tactics**. Do not accept the unexpanded matrix placeholder. Preserve
the actual current source/package suite definitions and desktop/touch projects,
including native repeated-input, interruption, save/reload, viewport and phase
receipt cases. Discover the exact case inventory from the candidate and reconcile
execution against it; do not freeze an old case count to exclude new cases.

The nine reference jobs remain:

1. `observe` (Take)
2. `observe-progression`
3. `observe-conditions`
4. `observe-trade`
5. `observe-progression-growth`
6. `observe-poison-boundaries`
7. `observe-staff`
8. `observe-give`
9. `observe-promotion`

`validate-reports` and all nine must actually complete successfully. Verify
every configured required job and its required steps, not only these names if
later approved policy adds a requirement. A changed inventory is a reviewed
policy change requiring full acceptance, not an automatic approval of a tenth
observer. Unknown/missing/duplicate job identities block acceptance.

Full verification must establish all of the following:

- Isolated exact-candidate units, all report/security tests, types, exact portrait
  checks and guarded production build pass. Never use the moving shared working
  tree or untracked art as the candidate source.
- All source and immutable-package browser cases execute through real native
  desktop/touch input. No gameplay state injection, forced synthetic input,
  reduced assertion, new skip, relaxed timeout or retry substitution creates
  a pass. Existing explicitly documented source-only legacy coverage remains
  source-only; do not drop or invent platform coverage.
- Current required PNGs are present, mapped to executed cases/projects and
  inspected. Missing or unreviewed images leave visual acceptance incomplete
  even if today's optional screenshot upload step is green. A summary saying
  screenshots were generated is not image inspection.
- Every package suite builds/freezes its own approved runtime output, verifies
  the served HTTP hashes and denied private/source/ROM routes through the real
  launcher, and rechecks package/archive immutability after input execution.
  Record each package's identity; do not substitute another suite's artifact.
- Every required reference baseline, observation, sanitizer, upload and cleanup
  step succeeds. Every sanitized report is complete and passes the exact
  committed schema, semantic, replay and provenance validator. A valid partial
  artifact is retained failure evidence, not acceptance.

Emulated touch is not a physical device. Linux WebKit is not Safari. Current
CI's configured Chromium projects do not imply Firefox/WebKit execution.
Physical Mac/Safari/mobile checks and hosting/access remain separate gates.

## 6. Evidence verification and visible state

A candidate receipt records `H/B/P`, actual checkout/merge/tree identities,
request ID, exact run IDs/attempts, every job/step outcome, discovered/executed
case identities, artifact IDs/names/sizes/digests, package receipts, PNG review
and explicit remaining platform gates. Store only bounded sanitized facts, not
tokens, raw logs, ROMs, emulator states or source archives. It is evidence about
the named tuple, never an instruction to reuse it for descendants.

Independent verification follows the existing nine-observer acceptance record:
check artifact ownership/run/head and expiry, actual downloaded size and digest,
exact allowed archive member(s), no paths/links/encryption/extra entries, CRC and
uncompressed byte caps; then validate exact report bytes with validators and
transitive helpers whose immutable Git blobs match the chosen candidate/policy.
Check actual `sourceCommit`, ROM/emulator and baseline/source-manifest pins;
do not treat those distinct provenance fields as interchangeable. Inaccessible,
expired, inconsistent or missing evidence leaves acceptance **unverified**.

Do not restore observation outputs, browser reports, screenshots, package
receipts or success results from a cache. Existing lock-keyed npm download
caching may remain, but tests and builds still execute freshly. Reference jobs
retain their no-cache boundary and each reconstructs its original baseline.

The development check name and summary must say, for example:

> Development checks only: H. Source/security checks passed. Full candidate
> acceptance NOT RUN for this head. Browser, package, PNG/native review and
> reference observations are not supplied by this result.

Under A, report the actual separately executed reference results rather than
claiming they were omitted. A development job must never reuse a full job's
acceptance name. A cheap current-head readiness guard must explicitly remain
non-success when no verified exact `H/B/P` receipt exists; it must not use a
neutral/skipped conclusion that GitHub could count as a required-check success.
The successful development workflow and incomplete readiness are separate facts.
No new required-check/account setting is assumed or changed by this plan.

Before any final claim, the coordinator independently re-reads current PR
head/base and required-check configuration. If either revision changed, the old
receipt remains historical and readiness for the current target is incomplete.
If supported APIs cannot securely retrieve/validate a receipt inside CI without
new privileges, keep the readiness guard non-success and verification manual;
do not give candidate code write/checks credentials to publish its own approval.
Automated final-status publication would need a separately reviewed minimal
permission design. A green workflow alone cannot bypass coordinator verification.

## 7. Failure and bypass resistance

Preserve the existing raw NUL-delimited Git diff parsing and strict SHA checks,
`git --no-replace-objects`, no external diff/textconv, no lazy fetch, bounded Git
timeouts/output, ordinary `100644` modes, at most 100 event commits and 4 MiB
diff input. Prove ancestry and every intermediate commit, not just net endpoints.
Reject ambiguous encoding, traversal, leading options, quoted/newline filenames,
symlinks, executable docs, submodules, malformed statuses and nonlinear history.
No event text or path is interpolated into shell commands.

- Missing `before`, invalid SHA, shallow/unavailable history, mismatched merge
  parents/checkout, force-push, merge, empty commit or intermediate edit/revert:
  no reduced lane. Obtain safe full evidence or report blocked.
- Code renamed to Markdown, packaged docs under `docs/release/`, JSON evidence,
  assets/notices, baseline/force controls or modified policy: never ordinary docs.
  The new policy document itself is not authority to implement or skip anything.
- Gate error/missing output: never evaluate as successful development. Full mode
  requires literal validated full intent, and any full child failure/skip/timeout/
  cancellation blocks aggregation. `always()` diagnostic/upload/cleanup steps
  must not hide an earlier failure with `continue-on-error` or `|| true`.
- Public/fork/unproved identity: fail closed without fetching or running private
  inputs. `pull_request_target` or a privileged `workflow_run` executing untrusted
  head code is not a permissible shortcut.
- Forged development record, old run, wrong request, wrong attempt, artifact
  substitution, stale PNG or changed validator: reject provenance, not repair
  the report. Keep negative evidence and explain what was not verified.
- Privacy, `contents: read`, non-persisted credentials, existing FE7 ROM SHA-1
  `c735fdbb9e8abe19e0c6a44708df19acc962e204`, mGBA commit
  `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`, per-observer limits, exact sanitized
  one-file uploads, three-day retention and unconditional ephemeral cleanup
  remain mandatory. No raw emulator artifacts or new ROM/input access.

## 8. Concurrency and failed-run handling

Preserve all currently active valid runs and existing cancellation rules. Keep
`cancel-in-progress: false`; do not add automatic "cancel everything old" logic.
Separating future development and full concurrency groups is useful so routine
development events cannot replace a queued full request. Full groups must include
repository/PR/request identity (and job family if split) and bind to exact `H/B/P`.
Different frozen requests must not share a latest-only pending slot by accident.

GitHub concurrency may replace pending work and is not a durable queue or FIFO
guarantee. Verify actual admitted run IDs and current status. A missing/replaced
queued request remains not executed and needs deliberate reconciliation, not a
success claim. Queue filtering can save capacity; it cannot provide acceptance.
Do not expand permissions, runner capacity, billing or parallelism here.

For duplicate delivery or process restart, list existing exact request runs
before dispatching again. If a valid full run is active, let it finish. If the
candidate moved, preserve the run as evidence for its old tuple and explicitly
request the new tuple only when another freeze is intended. Do not auto-rerun
on every documentation update.

The recorded [PR #5 runner blocker](reference/pr5-browser-runner-blocker-2026-11-08.md)
has zero executed steps, runner ID zero, unavailable logs and unreadable
annotation contents after a bounded retry. It is a pre-execution blocker of
unknown cause. This does not prove billing, quota, an outage or a code assertion.
Stop blind retries. Read exact annotations when the supported authenticated
reader permits it, preserve both attempts and require a concrete diagnostic
change or deliberate authorized retry before spending another attempt. Do not
change account/payment/runner/security settings or claim local source tests
replace missing browser acceptance.

## 9. Required implementation test matrix

Tests must inspect semantic job contracts as well as the routing outputs. The
existing nine-observer contract tests may need deliberate structural adaptation
if full jobs move to a reusable workflow; preserve their security assertions,
exact job/case inventory and adversarial mutations rather than merely lowering
counts until YAML passes.

| Test | Required result |
| --- | --- |
| Current gate with all three baseline fields null | All nine required, including docs-only events |
| B development event with null fields | Development-only checks; null file byte-identical; no full claim |
| Full request with null, stale or forged development record | Complete full inventory; no development exception |
| A valid docs event / ordinary B source event | Only the approved lane; explicit not-acceptance status |
| Any unknown file or control/security change | Full or blocked, not reduced |
| Missing/invalid/unreadable A comparison evidence | Full; never trust a recorded run ID alone |
| One-shot full dispatch followed by one/many docs commits | No redispatch caused by inherited request; each later head has no full pass |
| Same runtime tree but new commit SHA | Old receipt cannot accept new head |
| Branch moves between request, dispatch resolution, checkout or verification | Mismatch rejected; active valid old run preserved |
| Base moves/PR retargets during or after run | Current readiness invalidated; no cross-base acceptance |
| Merge parents wrong, merge tree differs, mixed direct/merge provenance | No candidate-head acceptance |
| Duplicate request, uncertain dispatch response, coordinator restart | Reconcile exact run before repeat; one deliberately selected complete attempt |
| Another request or dev event replaces pending work | Pending request remains unexecuted; no acceptance from queue state |
| Gate crashes/missing output/failed dependency | No successful reduced or full aggregate |
| Observer skipped/partial/timed out/cancelled; matrix member missing | Full rejected despite top-level green or useful partial artifact |
| Step masked by `continue-on-error`, `|| true`, altered sanitizer/upload condition | Security regression fails |
| Source pass without package execution or current PNG/native review | Full incomplete |
| Added required case removed by grep/shard/test filter, retry/flaky substitution | Inventory mismatch/full rejected |
| Old/missing/expired/wrong-run/wrong-attempt artifact or changed validator blob | Provenance rejected |
| Artifact extra member/traversal/symlink/encryption/over-limit or wrong digest | Safe rejection before extraction/use |
| Source renamed to docs; executable/symlink docs; malicious UTF-8/path data | No reduced lane; no shell interpolation |
| Intermediate code/control edit-and-revert; >100 commits; >4 MiB diff | Full or blocked |
| Shallow history/force-push/merge/empty commit/unknown event/rerun | Full or blocked |
| Fork/public/repository mismatch or modified unreviewed classifier | No private inputs executed; readiness blocked |
| Permission expansion, persisted credentials, reference cache/raw upload, changed pins or removed cleanup | Existing security mutation checks fail |
| Nine-observer inventory replaced with eight or unapproved tenth | Reject policy/inventory, not silently adjust expected count |
| Zero-step runner-allocation failure with unreadable annotations | Blocked/unknown cause, no automatic repeated retry or settings change |

Use temporary Git/event fixtures and synthetic reports for these tests. They
need no local browser or emulator. A future reviewed rollout still needs real
private full CI, complete artifacts and native PNG review on its exact candidate;
fixture tests alone cannot validate the new production workflow.

## 10. Approval, rollout, restore and restart

1. Parent chooses A or B explicitly and reviews its scope. Until then preserve
   the current workflows, null baseline and every active run. This document is
   the only change from this planning task.
2. In a separately authorized scoped implementation, build the policy/router,
   fail-closed readiness and one-shot request validation with the matrix above.
   Confirm supported dispatch/ref semantics and the trusted policy bootstrap.
   No branch-protection/default-branch/account change is implicit.
3. Validate the full inventory against current files, run all inexpensive checks,
   review security mutations and record every expected job/case. Keep reference
   bodies and source/package assertions intact. The policy implementation itself
   requires a full run; no self-approved reduced bootstrap.
4. Freeze a reviewed implementation candidate. Obtain exact full
   source/browser/package/PNG/native/all-nine acceptance before enabling the
   reduced invocation policy. If runner execution or evidence is unavailable,
   leave rollout incomplete. Existing candidate PRs remain unaffected.
5. Exercise documented development, one-shot full, later-doc and changed-base
   scenarios in the private approved scope. Record exact heads and show that
   a later head cannot inherit acceptance. Measure costs only from actual runs.
6. To restore, disable the reduced router by a reviewed feature-branch change
   and return to the current full-on-update invocation and null-baseline gate.
   Preserve all required jobs, active runs and evidence; never force-push or
   remove a failed status. The restoration commit itself needs full acceptance.
7. On any coordinator restart, read this plan and the actual current policy;
   verify private repo/PR/head/base, local status and owned files; enumerate
   existing requests/runs/attempts; re-read failures and artifact expiration;
   resume only the missing verification for the exact tuple. Do not infer an
   enabled lane, a live server, an accepted candidate or permission to retry.

## Planning checkpoint validation

Read-only inspection covered both workflows, current gate and adversarial tests,
report/provenance contracts, packaging/portrait boundaries, candidate-freeze and
runner-blocker records. The imported browser-harness skill is unavailable at its
declared local path; no browser use was needed or attempted.

This is a documentation-only scoped commit. No test execution, browser/emulator,
CI dispatch/cancellation, artifact regeneration, baseline/workflow/code change,
account setting change or acceptance run is claimed. Parent owns publication and
remote verification; a local design commit is not a remotely available change
until that publication is confirmed.
