# Bounded Trade-after-Take confirmation

Status: observer/sanitizer and fourth independent private CI job prepared. No
emulator run or gameplay change is claimed. Parent integration publishes and
checks the private reference workflow.

## Source and controlled setup

Use only the existing authorized FE7 US Eliwood Normal baseline and pinned mGBA
already used by Take run 42429876293. That sanitized v2 report's merge-test source
was `b026eb14e2be50f49d73bc3407fe2cae09538ad2`, SHA-256
`9b042adac417c25c81c102f9ce5fd042c64e5ecb17d64c296ec555fb4a64ddcb`.
It proved exchange-producing menu candidate offset 2, but not the intermediate
commitment or second sequential exchange behavior.

The new observer rechecks baseline unit addresses/chapter/profile and historical
manifest identity. Controlled writes establish the same carrier/passenger links
and, only for the exhausted case, movement bonus. Each changed byte is recorded
as a field/value, not an address or raw memory. After setup all actions are normal
button inputs; no injected function calls perform or identify Trade. A bounded
Take search verifies actual reciprocal links before saving the shared anchor.
Baseline/manifest hashes, capture time, pinned emulator identity and actual CI
`GITHUB_SHA` are retained in the sanitized report.

## Trials and interpretation

Three receiver cases: mounted remaining movement, foot, mounted exhausted. Each
has four independent trials restored from the same verified Take anchor:

- Default partner candidate, cancel after first item-selection input.
- Down-once partner candidate, same cancellation.
- Default partner candidate, swap inputs, B, then one sequential reopen/swap
  attempt without reloading, followed by final Back.
- Down-once partner candidate, same sequential attempt.

Every input gets an immediate four-unit numerical snapshot: positions, HP,
capacity/movement, ended/Canto/visibility/carry flags, reciprocal links and five
item-ID/use pairs. Index zero is the identical pre-menu anchor. Cancel trials
capture each B separately; swap trials distinguish every A, first B, attempted
second menu and final Back. The candidate labels are **not** asserted partner
identities. Infer an actual partner only from conserved inventory differences;
the unchanged adjacent former donor and carried passenger are both sampled.
Down-once may select something else or fail, and menu offsets after a first B
may differ. A failed bounded attempt does not prove Trade universally absent.

Snapshots do not read gameplay RNG. They support unit/inventory cancellation
purity only, not reference RNG parity. New game-rule cancellation must separately
retain the shared engine's established RNG-purity regression tests. No guessed
RNG address or emulator-state blob is published. Review intermediate facts before
choosing a first-Trade commitment marker or a repeated-Trade rule.

## Private CI and output boundary

After existing baseline preparation, run:

```
node tools/reference/observe-fe7-trade.mjs <existing-private-rom-path>
node tools/reference/trade-report.mjs .local-reference/fe7-us/trade-observations.json trade-report/fe7-trade-observations.json
```

Observer writes compact validated JSON; publisher independently validates exact
keys, numerical ranges, complete input sequences and trial coverage. Physical
input and serialized output remain capped at 1 MiB. Upload only the exact
`trade-report/fe7-trade-observations.json` path, after sanitizer success, with the
same private/same-repository gates and ephemeral-input cleanup as existing jobs.
Do not upload states, logs, raw captures, ROMs or the local-reference directory.
Partial/failing observers exit nonzero and do not qualify for mechanics acceptance.

Validation: four Node sanitizer/publication tests pass, including malformed
facts/sequences, partial status, exact compact output, existing output refusal,
symlink input, oversized physical input and dirty output-directory rejection.
Observer and sanitizer syntax plus diff checks pass. Emulator execution awaits
private CI; local browser/emulator execution remains unavailable and was not
retried. Next: parent publishes/wires CI, retrieve only sanitized result, verify
source/hash, inspect actual partner/conservation/cancel/second-attempt facts,
then implement only the proved shared contract with save/controller regressions.


CI wiring validation: all 38 tests across Take, progression, conditions and Trade
report suites pass. YAML parses with exactly four independent jobs; the strict
per-job upload allowlist names all four exact sanitized JSON paths. Trade uses
private/same-repository gating, pinned baseline/build, sanitizer-success-only
upload, three-day retention and always-run ephemeral cleanup. Compact publication
is byte-for-byte JSON.stringify output without an added newline; both physical
input and compact output caps remain unchanged. Syntax and diff checks pass.

## First private result: bounded evidence, not repeated-Trade acceptance

Run `42432309864`, Trade job `128583681998`, sanitized artifact `13598121124`:
workflow head `6b4463260e231ac5f3a0e9f51c2dd4edc755229f`; actual report merge-test
source `0fdf9479fcf46bdda9df8e910d83e65f200cfe79`. Captured
`2026-11-08T01:01:18.651Z`, schema 1, complete, 220,674 compact bytes. Exact report
path is `fe7-trade-observations.json`; SHA-256 is
`3ec7001bd5272dc2f5a6d0a94b603e9edd2dead6dde2a992c74128ead257c227`.
Only this one sanitized ZIP member was downloaded; strict validation passed.

All three receiver cases prove the first exchange with the carried passenger
(default partner) and adjacent former donor (down-once). The first selection and
cancel B/B leave every sampled field unchanged. Final Back then enters Canto for
mounted remaining movement, or ends foot/exhausted receivers. In swap trials,
only the two inventories change at A index 8 (default) or 9 (down-once), with
exact item/use conservation. First B after the swap leaves unit snapshots intact.
This does not expose an internal command commitment flag or RNG state.

The attempted second opening reused offset 2, which is not a stable menu identity
after the first exchange. Its next A ends the receiver, and later inputs reach
other-unit state, even changing passenger ended flags. This polluted tail cannot
establish a second exchange, a one-Trade limit, or legitimate actor continuation.
No gameplay guard is changed. Next observer revision restores a clean saved
post-first-swap/B anchor for each bounded reopen candidate and records every
input, independently from ordinary final-Back trials. Exact replay and inventory
conservation are required before interpreting a positive second exchange;
no successful candidate remains only bounded negative evidence.

Schema 2 observer preparation now separates successful first-swap final Back
from reopening. Only mounted-remaining receives eight bounded reopen candidates,
each restored from the identical saved post-first-swap/B anchor, with a second
full replay of every input. Both step arrays are published and must match exactly;
the anchor must match the initial trial's post-swap/B snapshot. Other two receiver
cases retain first-swap/cancel/final-Back isolation without speculative reopening.
The complete-path sanitizer enforces the precise sequence, candidate coverage and
replay equality, and still accepts the historical schema 1 report. Five Trade
report tests, observer syntax and diff checks pass. This preparation does not
claim execution of the corrected observer or new repeated-Trade mechanics.

## Clean-anchor schema 2 result

Run `42432871128`, Trade job `128585383172`, sanitized artifact `13598695907`:
workflow head `ba6ec58a8a66411b719c779aaa902fecceec9b70`; actual synthetic PR merge
source `f5f6bbe97b8dc02944b52e20aef5f8c9c01d3de6`. Captured
`2026-11-08T01:08:24.995Z`, schema 2 / complete, 381,392 compact bytes. Only ZIP
member `fe7-trade-observations.json` was retrieved. Report SHA-256:
`632816a70d38343b83c7c7457ec62adb94332d7e731343819c1b680b14bcfb06`.
Strict sanitizer validates all exact input sequences, post-first-swap anchor
identity, eight candidate coverage and full numerical replay equality.

First-swap final Back now has an isolated result: mounted remaining movement
enters Canto without ending; foot and exhausted receivers end. This matches each
cancel-without-swap final Back path. Both partner cases conserve every item/use
pair in the exchange and retain carry links; before confirmation all sampled
unit fields remain unchanged. These facts support first Trade after Take with
the carried passenger or adjacent former donor. They do not expose internal
commitment flags or gameplay RNG.

All eight mounted reopen candidates exactly replay from the first-swap/B anchor.
Offsets 0/3/6 drop the passenger; 1/4/7 remove an item from just the receiver;
2/5 end the receiver and then reach other-unit state. None produces a conserved
two-party exchange. These are bounded negative observations, not proof of universal
second-Trade unavailability. Do not use the unrelated item-removal or actor-end
tails as Trade semantics. No new second-exchange gameplay is authorized by them.

Proposed minimal shared integration (awaiting coordinator review): add explicit
first-Trade permission following a newly confirmed Take, independent of the
existing movement commitment bit; recognize the own carried passenger only with
valid reciprocal links, alongside existing adjacent partners; consume that
permission on the first exchange. Preserve existing ordinary one-exchange UI
restriction as provisional, preserve old activation/save data without inferred
permissions, and cover direct action/controller/save parity. This is not a claim
that the prototype's one-exchange limit equals all FE7 trade-screen behavior.
Current checkpoint changes evidence documentation only; no core edits or new
browser acceptance. Strict validation of the actual report succeeded.

## Bounded shared implementation

New own-phase Take activations set optional `postTakeTrade: true`, independent
of movement `committed`. First confirmed exchange sets it to false. Selection,
queries and layered cancel do not consume it. Keeping explicit false allows
both reducer and controller to reject another exchange on this new path without
changing historical unmarked direct-action behavior. Finish/Canto/end clears it.
The field is accepted only as a boolean on committed, non-Canto activation with
a live reciprocal own-phase passenger; unrelated snapshot fields remain closed.
Existing saves without the field are not migrated or assigned inferred permission.

Trade additionally accepts that own carried passenger only when the marker is
true and reciprocal links are valid. Existing adjacent allies remain eligible.
The original controller resolves selecting the carrier's tile during Trade to
its eligible passenger, so the existing named action buttons and map interaction
use the real controller rather than a test-only target assignment. No global
hidden-unit or adjacency relaxation applies to other commands. Repeated Trade,
multi-partner exchanges and historical direct-reducer/UI differences remain
explicitly bounded rather than claimed as complete FE7 menu parity.

Six rider/foot/exhausted × donor/passenger controller regressions failed before
this correction and pass afterward. They cover selection/cancel purity, exact
first swap, direct/controller equality, repeat rejection, RNG/item/stat neutrality
and final Back. Two canonical trials save/reload available and consumed markers,
retain unchanged raw-load bytes, and clear the field for Canto. Existing legacy
save tests now explicitly omit the marker and preserve historical passenger data.
Malformed, uncommitted, Canto and missing-passenger marker snapshots are rejected.

Validation: 917 tests across 81 files in the current parallel integration tree,
TypeScript, guarded 142-file release build and diff checks pass. No fresh browser
or emulator acceptance is implied. The runtime still has no Trade EXP award;
this package changes no progression policy or inventory-use accounting.
