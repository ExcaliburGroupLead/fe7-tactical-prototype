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


## First nine-observer acceptance: head 8add7c2

The first nine-observer implementation passed private PR #4
[run 42449482362](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42449482362),
attempt 1, on November 8, 2026. This is a new bounded acceptance record;
the earlier eight-observer evidence above remains historical and unchanged.

- Accepted PR head: `8add7c2bca9a2c7d43eeb04cf743b6b7ec2ea8a7`.
- PR base: `579d406960709f89bf8f4e47cb9ba03dbf2212e7`.
- Executed synthetic merge and every report's `sourceCommit`:
  `c2afbe058e961e27c365dbe566ffc345ec87c062`.
- GitHub's immutable merge-commit record confirms exactly those base/head
  parents, in that order, and tree `2d02bba8a76872e82e0b94ecb540bff1c49a2b8b`,
  identical to the accepted head tree. The run's top-level `head_sha` and all
  artifact records independently identify the accepted head. Current mutable
  PR-head metadata is not substituted for the run's head.
- GitHub reports the run **completed / success**. All ten jobs and all 125
  listed steps are **completed / success**; no observer or listed step is
  skipped. Attempt 1 required no rerun.

### Exact nine-observer results

The gate job `validate-reports` is `128635464773`. Each observer's baseline,
observation, validation, artifact upload and cleanup steps succeeded.
All nine actual reports were independently validated as complete, rather than
accepting only the workflow's green conclusion.

| Job | Job ID | Report schema | Bounded cases |
| --- | --- | --- | --- |
| observe | 128635621664 | 2 | 7 |
| observe-progression | 128635621620 | 6 | 4 |
| observe-conditions | 128635621677 | 4 | 4 |
| observe-trade | 128635621614 | 2 | 3 |
| observe-progression-growth | 128635621656 | 1 | 5 |
| observe-poison-boundaries | 128635621669 | 2 | 4 |
| observe-staff | 128635621651 | 1 | 3 |
| observe-give | 128635621621 | 2 | 4 |
| observe-promotion | 128635621640 | 1 | 2 |

The 36 cases retain their original scope: seven Take setups, four combat
progression cases, four condition timelines, three post-Take Trade cases, five
isolated growth probes, four poison boundaries, three ordinary staff cases,
four Give setups and two ordinary promotion setups (`wounded` and `full`).
Normal-input traces and isolated function/controlled-RNG probes remain distinct.
Finite unsuccessful candidates do not establish universal menu ineligibility.
The promotion pair is one controlled class/item fixture, not broad promotion
coverage, named-cast approval, or authorization to adopt new gameplay rules.

All reports identify the existing FE7 US ROM SHA-1
`c735fdbb9e8abe19e0c6a44708df19acc962e204` and mGBA `0.10.5`, pinned to
`26b7884bc25a5933960f3cdcd98bac1ae14d42e2`. Every report's reconstructed baseline
SHA256 is `f4b4a91d3253510b64aff0db6ebe2522a2721bda3a6dd84ebc24ae91227ccd1e`.
Report-specific historical-manifest and source pins passed their exact
committed validators; they are not interchangeable provenance fields.

### Exact downloaded artifact identities

Only these nine allowlisted sanitized ZIPs were downloaded. Each belonged to
run `42449482362` and head `8add7c2`, was unexpired at verification, and retained
the workflow's three-day expiration. Downloaded ZIP byte lengths matched the
artifact metadata and every ZIP SHA256 matched GitHub's published digest.

| Artifact name | Artifact ID | ZIP bytes | ZIP SHA256 |
| --- | --- | --- | --- |
| fe7-take-sanitized-observations | 13605201780 | 6627 | `7cc90c25435c0aca045945269a825e1b486e32ddf12d5c9191f6cb9f734cd276` |
| fe7-progression-sanitized-observations | 13604124461 | 1883 | `0e92f4dbbdc4ebb8fb4e2ac553cda60e55be088789c549c2c3a576e8d7b3e8c8` |
| fe7-conditions-sanitized-observations | 13604868608 | 3189 | `5d1d7b3c93b4f35d43c19a83031d9c450f194dbbe05bd789b704f13d3312ee01` |
| fe7-trade-sanitized-observations | 13604649292 | 5250 | `57c858090a5a814e0d86557a6bb4ae5290af57c6c8399ff0205f1d4547f63289` |
| fe7-progression-growth-sanitized-observations | 13604458483 | 1248 | `f4424ea61d38b5e57ed52a38e0d89b63a2926dec86b1dff55fac2c75deb19524` |
| fe7-poison-boundaries-sanitized-observations | 13604868652 | 3783 | `23348e841fef152861ec7dd225baeab78fbb7e2909ca71014fd508d40b6344a3` |
| fe7-staff-sanitized-observations | 13604473407 | 1422 | `fe2196b93208bc91d70ee2338175b88cd8992325b50169f6df0374aeb5c67e10` |
| fe7-give-sanitized-observations | 13604898524 | 5576 | `7de4b0c067c733a6ce15a6afb1553c4b632b6cd6b6db02b1ad1ea85e6e2d4f66` |
| fe7-promotion-sanitized-observations | 13604418624 | 4055 | `e8d8400a10973a19d38c2f1b8f8411ee191a44478f03c8e3d6d4b48a06b7c0c3` |

Each ZIP contained exactly its single allowlisted JSON member, with no extra
members, directories, links or encrypted entries. Member names were checked
before extraction, CRC checks passed, and actual uncompressed bytes were below
the corresponding published caps. Exact compact reserialization reproduced
every JSON byte, including each publisher's newline convention.

| Sole JSON member | Bytes | Published cap | JSON SHA256 |
| --- | --- | --- | --- |
| `fe7-take-observations.json` | 337636 | 1048576 | `d843114210d04c1882f9eabe935119c080d3fbf85ca7bc50a9d29d59b708b8e6` |
| `fe7-progression-observations.json` | 27683 | 131072 | `eac1da71706b1e8b37825305c3f54931f21b202e9dd9bb9d943736fc0d5e80fc` |
| `fe7-conditions-observations.json` | 126494 | 196608 | `7e6dab04da2e93677366a5a1b6a3bbfb5a6ef777a5371bc787c9dc5c206eb695` |
| `fe7-trade-observations.json` | 381392 | 1048576 | `a7b426521e777d45aca32aea9d9246a84a656bb1743c325f04425c598bad1175` |
| `fe7-progression-growth-observations.json` | 9084 | 131072 | `23c3b1e010c1a46ea05a58baf816d47db5a3d9e5b2a5957f6286c23f773ab985` |
| `fe7-poison-boundaries.json` | 135309 | 196608 | `0e6db4e8cb78ad66e256df164dabe20328b53ef3cd86a68b47f416dd73d5203d` |
| `fe7-staff-observations.json` | 14332 | 131072 | `998711a82437fb2dfdc353e1be74a75af07492aa0b1d48977ad8cd292014430a` |
| `fe7-give-observations.json` | 268208 | 1048576 | `4a0eaade43c9c736cf29b557914550f6c8f1ea7c8ce01236c87bd1cc57ad29c7` |
| `fe7-promotion-observations.json` | 154046 | 262144 | `37e3ccfbf7ca5bf822c935fb307e75755e99ea4f83bf77c75acbcdbe5aa40d93` |

Promotion artifact `13604418624` reconciles with successful
`observe-promotion` job `128635621640`; its independently downloaded JSON is
byte-for-byte identical to the previously reviewed 154,046-byte report.

### Independent validator and workflow identity

The nine validators and all three transitive helper modules were copied from
the local committed source only after their Git blob identities matched the
immutable accepted-head GitHub tree. The isolated validation imported no
emulator session and executed no observer. Later working-tree changes were not
used. The exact workflow was also fetched at the accepted head and matched blob
`b91d182335d58a217591cbed39071cee78014899`.

The following paths are under `tools/reference/`:

| Validated source | Git blob |
| --- | --- |
| `take-report.mjs` | `f7e60846ec1dba8a6c30f98aeefa710a32256cb7` |
| `progression-report.mjs` | `64dc767ccd9a142814afae37d88ec45ba9ecb2ed` |
| `progression-reward-metadata.mjs` | `be8ed64ed0fe4f7a9c4d6e0f92703686d2e10824` |
| `conditions-report.mjs` | `a8986ea32359dccbcb6d4d13bc2a202c24e992bf` |
| `trade-report.mjs` | `12091ff56479cfc6edf5e846f58906bb09f0e669` |
| `progression-growth-report.mjs` | `390837e4e9aafa321a9aed88dc611382265b7d4a` |
| `conditions-boundaries-report.mjs` | `75776cdca1d52b953b44a476afed359c00a49f38` |
| `staff-report.mjs` | `3da9eef95b4b1ce2853997ddc3c64e16e7bc7691` |
| `give-report.mjs` | `fe7f0500c77a4579e8395c933ac421863c864310` |
| `give-reference.mjs` | `1f4eb5d5116311f4dc38d4f259b115220aa34fe0` |
| `promotion-report.mjs` | `c627cee0142f7599f45ecafa5e9bebe2c3b22c14` |
| `promotion-reference.mjs` | `d5e77d18eb38aef8748ec84a53834a24492189a9` |

Independent checks passed for all nine exact-key schemas, provenance pins,
case completeness, bounded numeric/trace fields and each validator's replay
and semantic assertions. Both ZIP/member verification and validator execution
exited successfully. No report was weakened or repaired to obtain acceptance.

### Scope and next gate

This appendix adds derived results, hashes and provenance only. No ROM, raw
memory, savestate, capture, upstream source archive or unfiltered log was
downloaded or committed. No local browser or emulator was executed. Repository
privacy, existing reference inputs, workflow, validators and baseline files
were not changed by this verification.

This run accepts the nine bounded reference reports at `8add7c2`; it does not
certify later source changes, browser/controller/package behavior, physical
devices, final release readiness, a merge or deployment. The all-nine baseline
remains unchanged by this acceptance commit. Any later baseline adoption is a
separate integrator decision and cannot make skipped observers count as new
acceptance. A chosen later final head still requires its own applicable full
reference and runtime/browser/package gates.
