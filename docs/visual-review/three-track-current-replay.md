# Current three-track browser replay

Private, disposable test composition. The feature branches remain independent.
Nothing was merged or deployed. This is not a release recommendation or fresh
merge acceptance. High Road remains dev-only; its test roster is provisional.

## Source and reconstruction

Rebuilt the earlier [combined snapshot](three-track-browser-checkpoint.md)
with its latest Winterfell guide byte-for-byte:
`d62854483dde3276ea8d499bad6b7c491221c5afb728a7226d489a92881e981f`.
All subsequent runtime and test inputs are identified in
[the 65-path blob ledger](three-track-current/replay-blobs.json). The 35 changed
review/reference documentation and image paths from the three comparisons are
not needed by this package or the measured tests; their native PRs retain them.

| Draft | Earlier pinned input | Replayed input |
| --- | --- | --- |
| Mechanics #7 | `feedd0dbaccd6610f8f41f8ea055e71dabcbdc05` | `7147b79769e52ad3180da514853e46f3071a890a` |
| Story/visuals #8 | `f063f278501ad90e6070fa410940b669af8a514f` | `60aef94eb80b9872d1c6e1f234e0dce9d5f0fa62` |
| Level design #9 | `30f49d18b9871487123f2d30be1aa77c8d042528` | `84c28b4591b9e205a2b270158af4de01ce44adbe` |

Copy each current blob if the old combined workspace matches the branch's
earlier input. Keep already-current files. If both versions differ, use
`git merge-file -p COMBINED PINNED CURRENT` with the blob ledger and verify
the resulting bytes. The 65 rows break down as 54 straightforward updates,
six already present, four clean three-way applications, and one host file
with two conflicting hunks. Apply these explicit reconciliations:

- In `originalHost.ts`, keep both the combined baseline's independent
  `retry()` method and the story branch's `resetVerified()` method (in that
  order: `resetVerified`, then `retry`). Where invalid-save replacement is
  offered, keep the story branch's guarded `prepareReplacement` callback and
  prefer the service's custom replacement copy before the default string.
  Resolved blob `58391b550eff6effef94686058a739faef83d02e`.
- The new host requires a save key. In `promotionTrialsService.ts`, import
  `PROMOTION_TRIALS_SAVE_KEY` first in its existing imports from
  `./promotionTrialsCampaign` and place
  `saveKey: PROMOTION_TRIALS_SAVE_KEY,` before `progression: true`.
  This satisfies the host contract using the already-existing Promotion
  Practice slot; no format or rule changes. Without it TypeScript rejects
  the composition. Result `7cfe11dcda1646849ddb0a2f44737c69066b3468`.
- Replace the stale player guide at `docs/release/README.txt` with
  [the composite guide](three-track-current/package-guide.txt), verified blob
  `759b78f201f4d843cb00fff6d23b7c788894b877`. It describes the cinematic
  opening, Castle Black, and archived entries instead of re-promoting
  the old tactical tutorial and climb.

## Results and gates

- TypeScript, guarded release build, packaging and **1,928 unit tests** passed.
  ZIP SHA-256 `534cc0558885978a27bfc83629e5f33ef231433b9749126e5318a4ac8fcec74d`;
  143 production / 147 served / 150 packaged files.
- The real loopback package launcher served all 147 allowlisted files with
  exact hashes, denied eight unlisted paths including both dev preview HTML
  entries, and left the ZIP unchanged.
- Chromium 158 desktop and emulated touch passed the [combined user-input
  route](three-track-current/release-three-track-replay.spec.ts.txt) in one
  profile per run. Only the completed Winterfell checkpoint was seeded;
  actual menu and board input did Castle Black, a Trials forecast/confirmed
  attack, and Wounded Promotion Practice. Before/after exact bytes showed
  the four relevant slots remain separate. After reload the promoted unit
  retains its committed HP/class state without replaying the transient
  receipt. The existing Wounded and Full HP promotion preview/commit/
  resume/retry/isolation cases also passed on both Chromium projects.
- In isolated artifact directories, the Company Trials before/after
  forecast and resolved combat case passed on desktop and emulated touch.
  The archived tutorial plus complete three-Trials route also passed on both
  Chromium desktop and emulated touch (all four isolated checks passed). The earlier broad run's trace-directory collision is not
  acceptance evidence.
- Separate from the same package test, the High Road dev route passed
  keyboard, desktop pointer and 320px emulated touch, including distinct
  attacker/defender forecasts, ranged no-counter, explicit escape, all three
  placeholder departures, defeat and no save writes. This does not approve
  the placeholder roster or campaign entry.
- The older packaged story harness initially looks for the obsolete
  `The Others Return · tutorial` menu label, so its archive tests time out
  before entering the renamed chapter. A harness-only rerun using
  `?archive=prologue` and **Resume archived White Walker tutorial** passed
  two targeted desktop controls for the original tutorial's forward-only
  navigation, saved movement and Back. The old 99-check total is not
  current acceptance. Do not gate on a successful fresh merge, Safari or
  hosted CI: none was established in this replay.

For targeted reproduction, use the existing build/package commands from the
prior receipt, copy the companion spec to
`tests/e2e/release-three-track-replay.spec.ts` in the **combined** workspace
only, and point the Chromium desktop/touch release configuration at the
package launcher's loopback origin. Run archived story/technical browser
suites with explicit separate Playwright output directories. The snapshots
and test script are documentation here and are not built into any branch.
