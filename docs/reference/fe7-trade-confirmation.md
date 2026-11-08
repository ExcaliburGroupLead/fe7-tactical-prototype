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
