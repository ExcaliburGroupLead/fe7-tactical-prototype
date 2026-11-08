# Narrow Take command confirmation

## Goal and evidence boundary

Private run [42426545384](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42426545384)
produced seven bounded exploratory cases. Its sanitized report has SHA-256
`5f1f0da29e566451d59d3e86dfb784c752e4dabc46f4d898d3f4355cc0d582b7`.
Six found transfers. Their passenger coordinates changed to the receiver's
position; initially unended passengers became ended. The existing `before`
snapshot predates receiver movement, so those differences cannot yet be
attributed specifically to Take rather than movement or selection.

This follow-up changes only the observation harness and report validator. It
neither changes shared rules nor adopts those exploratory differences as a new
contract. No new ROM or emulator dependency is acquired. The same verified FE7
US Eliwood Normal input, pinned mGBA build and private workflow remain in use.

## Implemented capture boundary

The observer emits schema version 2; the sanitizer still accepts the historical
strict version 1 report without modifying it. Each of the same seven cases now
records:

1. Controlled setup `before`, unchanged from the earlier observer.
2. `beforeCommand`, immediately after ordinary receiver movement reaches its
   command state and before any candidate command input.
3. Each bounded candidate's `beforeSelection`, `afterSelection` (first A), and
   `after` (second A), alongside its exact directional/A input sequence.
4. The successful candidate replayed from that same command save using its
   directional inputs, A, B, B. Separate snapshots follow selection, first
   cancellation and the second Back. `transferBeforeCancel` states whether the
   first A already transferred the passenger; this is not automatically labeled
   a precommit cancellation.

Snapshot reads advance no emulator frames. The original per-key settling times
and eight-candidate maximum remain unchanged. The observer asserts that the
successful transfer preserves all four sampled units' IDs, HP/max HP, CON/MOV
and inventory. Position, ended, visibility, Canto and rescue-link fields remain
observed values, not expectations copied from our provisional engine. Replayed
preselection/selection snapshots must match the successful candidate. A mismatch
marks the case `probe-error` and the run partial, retaining permitted earlier
facts without calling them confirmation.

The schema permits only the existing derived unit fields, four exact unit IDs
and five inventory slots in nonempty v2 snapshots. It checks exact candidate
input paths, reciprocal transfer facts, matching successful snapshots and
cancellation's actual transfer flag. Extra raw-byte, screenshot, log or other
fields are rejected at every new nesting level. The one-file output, 1 MiB
limit, private same-repository workflow guard and no-raw-artifact boundary stay
unchanged. A missing transfer in the below-Aid candidate scan is still only a
bounded negative search, not complete command-menu eligibility evidence.

## Validation and next step

Local checks: all **9** report/sanitizer tests pass; the actual historical
seven-case v1 report remains valid; observer and validator Node syntax checks
and whitespace checks pass. Synthetic v2 fixtures test shape and consistency,
not FE7 behavior. No local ROM/emulator/browser run was attempted.

Publish the scoped checkpoint to the existing feature branch. The existing
private reference workflow will execute it when these reference paths change.
Inspect the sanitized v2 artifact and exact successful press boundary before
changing passenger coordinate/ended rules or adding recorded-outcome comparisons.
The next report must distinguish verified changes from unresolved selection,
capacity, donor/passenger and action-economy variants; it must not declare all
Take/Give/repeated Trade/carrier behavior complete.
