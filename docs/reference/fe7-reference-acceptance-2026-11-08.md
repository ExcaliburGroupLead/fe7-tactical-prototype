# First eight-observer reference acceptance

## Accepted run and boundaries

The first eight-observer implementation passed private PR #4
[run 42443683448](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42443683448),
attempt 1, on November 8, 2026. GitHub reports the run completed-success.

- PR head: `9135f61cfd9d818cca9b34cd4344b5fe47c0ac81`.
- PR base: `579d406960709f89bf8f4e47cb9ba03dbf2212e7`.
- Executed synthetic merge: `0e78cbb41bae8f31e7de0b80711562e327b6f655`.
- GitHub's commit record confirms exactly the base and head above as its two
  parents. Its tree is `37f6d4c030d2f0cd34555b15b94f4d4ad0a98861`, the head tree.
- Every sanitized report records that executed merge, the existing pinned ROM
  and emulator provenance, and complete status. All eight were independently
  validated with the exact published validators, verified by Git blob identity.

Only the eight named sanitized artifact ZIPs were downloaded. Each ZIP's SHA256
matched GitHub's artifact digest and contained exactly its allowlisted JSON
member, below its existing size cap. No ROM, emulator state, raw memory, capture,
upstream source archive or unfiltered log was downloaded or committed. No local
emulator or browser was executed. This records observation acceptance, not a
live Give implementation, final browser acceptance, merge or deployment.

## Exact job outcomes

All nine jobs are **completed / success**, with no skips or reruns:

| Job | Job ID | Sanitized complete cases |
| --- | --- | --- |
| validate-reports | 128618036556 | Report and conservative gate tests |
| observe | 128618180356 | Take: 7 |
| observe-progression | 128618180295 | Combat progression: 4 |
| observe-conditions | 128618180259 | Conditions: 4 |
| observe-trade | 128618180413 | Post-Take Trade: 3 |
| observe-progression-growth | 128618180285 | Isolated growth probes: 5 |
| observe-poison-boundaries | 128618180310 | Poison boundaries: 4 |
| observe-staff | 128618180297 | Ordinary staff: 3 |
| observe-give | 128618180333 | Give: 4 |

Case counts preserve each report's existing scope. They do not turn bounded
negative candidates into universal eligibility proof or isolated growth calls
into normal-input observations. Each observer also recreated its original
23-check baseline inside the private job.

## Sanitized artifact identities

All artifacts belong to the run and exact head above, with the existing
three-day retention. SHA256 values below identify the downloaded ZIP bytes.

| Artifact name | Artifact ID | ZIP SHA256 |
| --- | --- | --- |
| fe7-take-sanitized-observations | 13601939082 | `118f3a5a67599a0074ca2ac03ed3dac9d7fd82178b8a7fbb05c341225a0dfe01` |
| fe7-progression-sanitized-observations | 13602757705 | `158de36274042efec8444f5ad479308d52efe28cff08892d723cc02ff170e505` |
| fe7-conditions-sanitized-observations | 13602174646 | `917912cb6e5ff6e8eadafbad1efff754d42dc233266ebc3a9c8bca94444c0cb6` |
| fe7-trade-sanitized-observations | 13602588234 | `f1ba4595f205d29993509fe43b8198563f71e4149f6ebfa1e08152fd8589343c` |
| fe7-progression-growth-sanitized-observations | 13602638022 | `124366454810294ec77538ab46d9a51f2db1eeecaaa7cf685b13263cfa52603b` |
| fe7-poison-boundaries-sanitized-observations | 13602786622 | `4d03ee3158b926edc2e3e00e944443d29450fce781fece150a4d47bdda77e95a` |
| fe7-staff-sanitized-observations | 13602548344 | `b64f12011b1fc30527c1c83c1452b22c75f7b2809d90e26840c51f5e3b19a9f8` |
| fe7-give-sanitized-observations | 13602732679 | `c5ab65eb9629d6d8cc64c14bdc5263ade0749786fbd58614cdacce6bbe73432e` |

The sole Give member is `fe7-give-observations.json`, 268,161 bytes, SHA256
`d6a46da99497e5f28a8bc0711089c76666a1c698d7bf0715e65eda789217faf1`.
It passed the exact-key, size, provenance, normal-input trace, reciprocal-link,
resource-conservation and replay checks in `give-report.mjs` independently.

## New Give observations

The four controlled setups are mounted donor with movement remaining, foot
donor, mounted donor with exhausted movement, and already-ended receiver. The
setup writes are explicit in the sanitized report; all command actions use
normal directional/A/B input. All four cases independently select the actual
Give action with `DOWN, A, A` from their saved command state.

- The action reader observes actual code `0x0A`, correct donor and receiver at
  confirmation frame 1. It resets to zero with partial-action bit 1 at frame 12
  for mounted donors and frame 11 for the foot donor. It is not an expected
  value filled into a settled snapshot.
- Selection and the first target-cancel B preserve their immediately preceding
  unit projections. A second B before confirmation restores donor and passenger
  to the donor's original movement square, preserves carry/acted state, and
  resets movement expenditure to zero. Confirm and cancel traces replay exactly.
- Confirmation clears the donor's carrying/link fields and establishes both
  reciprocal receiver/passenger links. The own-phase passenger moves to the
  receiver's `(14,11)`, remains hidden/carried and becomes ended. The donor and
  receiver retain their own positions and ended flags. HP, base stats, inventory
  and item uses are unchanged. The already-ended receiver stays ended.
- Confirmed movement expenditure remains 2. Back after confirmation preserves
  the transfer and the donor's `(14,10)` position. With total MOV 7, the mounted
  donor enters Canto and is not ended; the partial-action field clears on this
  new movement state. The already-ended-receiver case has the same donor result.
- The foot donor (MOV 5, no Canto attribute) and exhausted mounted donor
  (controlled MOV 2) instead end on committed Back without Canto. Their settled
  action code is `0x1C` and partial-action bit remains 1.

These results agree with the inspected
[source contract](fe7-give-contract.md), including partial-command continuation,
own-phase passenger completion, ended receiver acceptance and donor-only Canto.
The observer's `hidden` projection also covers the active unit's normal
movement/presentation flag; it is not a new live-engine requirement to make the
donor disappear.

## Remaining Give gates and implementation recommendation

The initial four-case gate is now complete, not the whole observation plan.
This run does not observe Aid equality/below, an already-ended passenger,
post-Give Take/Give command availability, Canto destination preview/cancellation
or final Wait. Cross-faction receivers, other-phase passengers, sleep/berserk,
SUPPLY, fog, enclosed Canto terrain and other class mappings remain source-only
or unobserved, exactly as labeled in the contract. A finite unsuccessful menu
candidate is not universal ineligibility proof. No RNG-state projection exists
in this Give report; the absence of a direct RNG call remains source-derived.

Proceed only with a bounded shared `GameState` / `BattleController` action path
using atomic three-unit validation, stale-target rejection and pure queries and
cancel. Use the source's same-faction target rule, not reversed `canTake`, and a
dedicated versioned transfer-history marker rather than inferring one from
generic commitment or the existing post-Take Trade allowance. Preserve old raw
saves exactly; test explicit version compatibility. Required follow-up acceptance
includes direct/controller parity, two campaign fixtures, actual pointer/touch
input, post-confirm reload, Canto anchors and repeated callbacks. Broader Give
claims require their missing targeted observations; no named-cast balance follows.

## Baseline bookkeeping and next acceptance

`ci-observation-baseline.json` now records the accepted head/base/run above.
The baseline file's own change is never treated as an ordinary docs-only event
and therefore requires another full observation run. Subsequent source changes
also fail cumulative baseline parity and cannot skip observations. The existing
force marker, workflow guards, exact single-file artifacts, permissions, cleanup
and final all-eight requirement are unchanged. A skipped observer never supplies
new acceptance, and this older-head pass cannot certify later gameplay changes.

Local bookkeeping validation: all 151 report/gate tests passed, with zero skips,
including baseline-edit and force-marker cases. Node syntax and whitespace
checks also passed. No runtime or
workflow change is part of the baseline bookkeeping commit. Publication remains
coordinated on the private feature branch; final source/browser/package and full
reference acceptance must be checked on the chosen final head.
