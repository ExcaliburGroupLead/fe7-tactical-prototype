# Repaired promotion browser gate: runner-allocation blocker

## Exact candidate and failed attempts

Private PR #5 remains at remote
`7e1d5a6d32de57e6b4ca1dfed048d557e408b880`, local
`b5a5def94c55cc7b21d2060e31a48c41d806840b`. Its source has not been changed to
work around this failure. The affected run is
[42454866782](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42454866782).

- Attempt 1 verification job `128654991871`: completed/failure, no executed
  steps, no log URL, runner ID zero and no runner name. All downstream browser
  jobs were skipped; the run produced no browser/package artifacts.
- One bounded retry of the failed workflow was requested through GitHub on the
  same head. The request succeeded and produced attempt 2.
- Attempt 2 ran from `06:47:01Z` to `06:47:06Z`. Verification job `128655460765`
  again failed before runner allocation, with no executed steps or log URL.
  Story `128655469814`, tactics `128655469833`, tower `128655469906` and the
  unevaluated package-matrix job `128655469953` were skipped.
- Both log-download requests returned BlobNotFound. Attempt 2 has two check
  annotations, but their contents are unavailable through the supported
  connected reader. No exact account, service or runner cause has been verified.

This is a **pre-execution CI blocker of unknown cause**, not an observed code
assertion, a passing browser gate or proof of a general GitHub outage. Further
automatic retries are stopped. No account, payment, workflow, runner or security
settings were changed. An authenticated read of the run's annotations is the
next diagnostic step when available; diagnosis does not authorize settings or
payment changes.

## Evidence that remains valid, and what is unexecuted

The exact repaired source passes isolated **1,640 unit tests / 106 files**,
**203 report/gate tests**, TypeScript and the guarded **142-file production
build**. The narrow pointer-guard correction also passed independent code
review and eight isolated tests. The
[fresh nine-observer reference gate](pr5-promotion-reference-7e1d5a6-2026-11-08.md)
passed at this exact head. None of these replaces browser execution.

Earlier unrepaired candidate `d262465` completed source tactics with
**56 passed / 2 failed** and package tactics with **54 passed / 2 failed**.
Only the known rapid-touch confirmation fall-through failed. Its new normal-input
last-ready phase, victory/results/reload and protected session-only victory
cases passed. Those results narrow the repair target but do not accept the
repaired pointer behavior. The older intermediate `c8777f95` likewise retained
52/2 source and 50/2 package outcomes with its smaller native test set.

The repeated-tap assertions remain unchanged. No test was skipped, weakened or
given a longer timeout, no gameplay state was injected, and no valid active run
was manually cancelled. Repaired-head native input, viewport/PNG, source and
immutable-package acceptance remain **unexecuted** because verification never
started. Physical devices/Safari and hosting/access remain separate gates.

Independent work continues on PR #6. This record lives there so it does not
move the promotion candidate. No merge, deployment, new credential or visibility
change is authorized by these checks or by the retry.

## Continued PR6 observation

At published PR6 head `93a88873c46b4e483ce81486c604a90d6bb7296a`, automatic
reference run `42459737178` and integrated-browser run `42459737257` again failed
before executing steps. Direct job inspection shows all ten reference jobs
with runner ID 0 and zero steps; browser verify job `128666247012` likewise has
runner ID 0 and zero steps, with downstream browser/package jobs skipped.
This does not identify the service/account cause or establish a code failure.
No retry or settings change was made. The separate PR6 ancestry repair restored
mergeability, not runner allocation or acceptance.

## Combined model implementation still has no runner

At code head `491638f31c623ca12a411c73ea4eddff74a8bf05` (local `197356c`),
automatic reference run `42462509523` and browser run `42462509526` also
failed before steps. All ten reference jobs report runner ID 0 and zero steps.
Browser verify job `128674631391` reports the same, with all downstream browser
and package jobs skipped. The separate isolated 340-Node/1,786-unit/type/build
checks and synthetic source reviews do not substitute for those unexecuted
checks. No rerun, account setting or CI-policy change was attempted; the exact
service/account reason remains unverified.
