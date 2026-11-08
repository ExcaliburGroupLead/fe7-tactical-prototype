# Frozen final-slice reference acceptance

## Status and exact accepted revision

The nine bounded reference reports for frozen private PR #4 candidate
`28af47530bc3b921ba22fe38a77e4953808d0eec` are independently accepted.
This record is maintained separately on `codex/shared-engine-continuation`
(draft PR #5), so adding it does not move the frozen candidate. It does not
accept the continuation branch's later runtime changes.

- Run: [42450783318](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42450783318),
  attempt 1, completed successfully on November 8, 2026.
- Accepted head: `28af47530bc3b921ba22fe38a77e4953808d0eec`.
- Accepted base: `579d406960709f89bf8f4e47cb9ba03dbf2212e7`.
- Executed synthetic merge and every report's `sourceCommit`:
  `4845b89e6518971fea7fdb0aa86dd543cb727993`.
- GitHub's immutable merge-commit record has exactly the base and head above
  as its two parents, in that order. Its tree is
  `a79512c37e5bf87899174591c41ab1ab7437b850`, identical to the accepted head tree.
- The run's top-level head and all artifact records identify this exact head.
  Mutable current PR-head metadata was not substituted for run provenance.

Completion checklist:

- [x] Verify the exact run, all jobs and all listed steps through GitHub.
- [x] Download only the nine allowlisted compact sanitized artifacts.
- [x] Check ZIP/member hashes, names, types, byte limits and provenance.
- [x] Independently validate all reports with the exact committed validators.
- [x] Record only derived acceptance evidence, preserving the frozen checkout.

## Exact job outcomes

All ten jobs and all 125 listed steps are **completed / success**. There are
no skipped observers or listed steps and no rerun. Each observer's baseline,
observation, validation, artifact-upload and cleanup steps succeeded.

| Job | Job ID | Successful steps | Report schema | Bounded cases |
| --- | --- | --- | --- | --- |
| validate-reports | 128639370919 | 8 | n/a | Report/gate tests |
| observe | 128639487083 | 13 | 2 | 7 |
| observe-progression | 128639487105 | 13 | 6 | 4 |
| observe-conditions | 128639487068 | 13 | 4 | 4 |
| observe-trade | 128639487062 | 13 | 2 | 3 |
| observe-progression-growth | 128639487056 | 13 | 1 | 5 |
| observe-poison-boundaries | 128639487075 | 13 | 2 | 4 |
| observe-staff | 128639487093 | 13 | 1 | 3 |
| observe-give | 128639487082 | 13 | 2 | 4 |
| observe-promotion | 128639487110 | 13 | 1 | 2 |

All nine reports have status `complete`; their 36 cases retain the validators'
original bounded scope. A complete exploratory report does not imply that
every candidate succeeded or that every mechanic was observed.

| Report | Exact case IDs |
| --- | --- |
| take | `mounted-remaining`, `foot-receiver`, `mounted-exhausted`, `mounted-aid-equal`, `mounted-aid-below`, `mounted-ended-donor`, `mounted-ended-passenger` |
| progression | `melee`, `cancel-melee`, `lethal-target`, `experience-99` |
| conditions | `plain-control`, `plain-poison-three`, `plain-poison-one`, `healing-terrain-poison` |
| trade | `mounted-remaining`, `foot-receiver`, `mounted-exhausted` |
| progression-growth | `zero`, `hundred`, `capped-hundred`, `retry-first-success`, `boosted-zero` |
| poison-boundaries | `hp-four-damage-one`, `hp-four-damage-two`, `hp-four-damage-three`, `hp-one-damage-one` |
| staff | `heal`, `experience-disabled`, `last-use` |
| give | `mounted-remaining`, `foot-donor`, `mounted-exhausted`, `mounted-ended-receiver` |
| promotion | `wounded`, `full` |

Normal-input observations remain distinct from isolated function calls and
controlled-RNG probes. Finite unsuccessful candidates are not universal
ineligibility proof. The two promotion cases cover one controlled class/item
fixture, not broad class coverage or approval of named-cast gameplay rules.

## Downloaded ZIP identities

Only these nine sanitized artifacts were downloaded. All belong to the exact
run/head above, were unexpired when verified, and retain the workflow's
three-day expiration. Each downloaded byte length equals GitHub's metadata;
each ZIP SHA256 equals GitHub's published artifact digest.

| Artifact name | Artifact ID | ZIP bytes | ZIP SHA256 |
| --- | --- | --- | --- |
| fe7-take-sanitized-observations | 13605278878 | 6628 | `82c22c7a98b9ac4b6d03ca37f1e5df0f11b25ca5cd5d1cf2573ca0ba99b33621` |
| fe7-progression-sanitized-observations | 13606035876 | 1881 | `51ac7b3265e8670d790ebf02d36a180bd633c7de164702d9b64304533dcbb3be` |
| fe7-conditions-sanitized-observations | 13605118258 | 3188 | `29372f1c5c453481f3f66943ba0be06e18bf5fd05c7ded9384bba04dec1cd6f5` |
| fe7-trade-sanitized-observations | 13605113033 | 5252 | `7443688319c36a0d097cbf582ffe350af709719607d7c140821edc809445457b` |
| fe7-progression-growth-sanitized-observations | 13606170403 | 1247 | `f165a3e3fa554e364796e60f8c30a7a0a0a87fb7037ac1da5afe0ca9537a1389` |
| fe7-poison-boundaries-sanitized-observations | 13605521331 | 3784 | `eaab6feae3fdda9d71bd29d58ca5efe4e7dc6a34e9f4e6b85597b2a29c1193cd` |
| fe7-staff-sanitized-observations | 13606160618 | 1423 | `05ab022c179ce73522288dcdac5dc38c644d94ece7874e626da828ba08df599d` |
| fe7-give-sanitized-observations | 13605392922 | 5577 | `993cd95e0e74e3140a8bf31b8951e7765b7031c0c502b5044027637501ed4625` |
| fe7-promotion-sanitized-observations | 13605308635 | 4055 | `f38c236a7ab21d4f53a5f3f8e1c94bf8ab31e4c6364c3359bdba9004d533137f` |

Each ZIP contained exactly the one allowlisted JSON member below, with no
additional files, directories, links or encrypted entries. Names and regular
file types were checked before extraction; CRC checks passed. Actual JSON
bytes fit the published caps. Exact compact reserialization reproduced every
byte, including each publisher's newline convention.

| Sole JSON member | Bytes | Published byte cap | JSON SHA256 |
| --- | --- | --- | --- |
| `fe7-take-observations.json` | 337636 | 1048576 | `5443fd42b820d19bd5376dd6751ccf70dc30e71129e3f89b57ba52409fe15d42` |
| `fe7-progression-observations.json` | 27683 | 131072 | `5190a82cc3a179dbc1efca7698b2791027a2b222383597063194e51b6efab96c` |
| `fe7-conditions-observations.json` | 126494 | 196608 | `4f5e026404285b76294ebd7265b283de77dae8adb7aa789123e2201c9700167f` |
| `fe7-trade-observations.json` | 381392 | 1048576 | `2723f8d89d7313547b71105397b9a0cf2ffd4d6861933e024ee1ec77fe821b42` |
| `fe7-progression-growth-observations.json` | 9084 | 131072 | `45198756961ad5106cf2f58ef37ee5262506310bef8b92c57dc1569496321a2d` |
| `fe7-poison-boundaries.json` | 135309 | 196608 | `c06f6a60ecf389a783397908cb3aad5e87d59d3e2f60d81ef3cd85cac56df78b` |
| `fe7-staff-observations.json` | 14332 | 131072 | `cdcca71fdf987f30321d55b295aeb72595b3822693868f8b04cff914a01fc016` |
| `fe7-give-observations.json` | 268208 | 1048576 | `e3d053d0be4c054942ced4cbde66cdf2655409777b445331a69e39b48e82d5da` |
| `fe7-promotion-observations.json` | 154046 | 262144 | `bc46692f3f3b0e1bfc301fcae5a26132939952c5529b2c953099708d813acea9` |

Promotion artifact `13605308635` reconciles with successful
`observe-promotion` job `128639487110`. This is the final candidate's own
154,046-byte report, not the earlier head's artifact.

## Reference and report provenance

All nine reports identify the existing FE7 US ROM SHA-1
`c735fdbb9e8abe19e0c6a44708df19acc962e204` and mGBA version `0.10.5`, pinned to
`26b7884bc25a5933960f3cdcd98bac1ae14d42e2`. Reports with the full reference
object identify FE7 US, Eliwood, Normal. The staff and isolated-growth schemas
instead record the pinned ROM SHA-1 directly.

Every report records reconstructed-baseline SHA256
`f4b4a91d3253510b64aff0db6ebe2522a2721bda3a6dd84ebc24ae91227ccd1e`.
The historical-manifest hashes below are reported provenance values checked
by their schemas, not a claim that raw historical inputs were downloaded or
independently reconstructed during this verification.

| Report | Historical-manifest SHA256 |
| --- | --- |
| take | `1a6e35ad4f8e561562feddfcd533250e628c19b8e044cc135b280e92695bb10f` |
| progression | `020cd3054c6ff6c43910b6b3063ce18970ee5744c175089180254412956ef587` |
| conditions | `ec54ffc03a33ba9a4ee576a714c2de0fb926799e8a6e8594119a36c8e6319ca7` |
| trade | `9c4b7f8c37639168e68a3ccf727c7aad880ad89dc3073b60c83cbb2e00d10e1a` |
| progression-growth | Not a field in this report schema |
| poison-boundaries | `2ad6e20d5492e098555780519ac1d8f444bb8b9789b1987a48a7e15034bf5754` |
| staff | Not a field in this report schema |
| give | `020085fcdd432b05af42f2bd90bd91ccf0bf62aaa6e3563f162caf3b37b576e8` |
| promotion | `e4601eb2a5fe40bfd5db1108ebef192eaca15b51b650507f9311320325f2045e` |

The applicable source/layout pins were enforced by the matching validators:

| Source identity | Exact hash |
| --- | --- |
| Upstream reference source commit | `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b` |
| Unit layout blob | `c5188e85f98e4b68c942ec41907662964a0d4e4d` |
| Assembly / mechanics code blob | `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3` |
| Map / action layout blob | `d7653a6ddd513832b938a1c7651c11fc2500ca0b` |
| RNG assembly blob | `5967caa0d4a332d30ff0f5daa096c95fc452fb00` |
| Promotion data blob | `bb3100bc4e9dfe0b2ecc22cff5de7887606aaa9d` |

The report-specific source field sets are preserved: combat progression and
staff use their unit/reward source pins; isolated growth uses code and RNG;
conditions/poison use unit, assembly, map and RNG; Give uses code, unit and map;
promotion adds data to code, unit and map. Take/Trade do not acquire new source
fields through this acceptance record.

Compared with the earlier `8add7c2` reports, the only JSON differences are
capture timestamps, executed commit and, where present, historical-manifest
hashes. All observed fields, case traces and results reproduce exactly. That
comparison supplements the final candidate's independent validation; the
earlier run itself is not used as acceptance of this head.

## Exact validator and workflow identity

The nine validators and their three transitive helper modules were copied
from committed local source `b29df2f6ad68a7ba19c861a587ac6a6176c2e489` only
after each Git blob matched the immutable accepted-head GitHub tree. This is
per-file identity verification, not a claim that the synthetic local checkout
has the complete published tree. Later working-tree changes were not used.

The exact workflow was fetched at the accepted head and matched Git blob
`b91d182335d58a217591cbed39071cee78014899` for
`.github/workflows/reference-mechanics.yml`.

The following files are under `tools/reference/`:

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

All nine actual JSON reports independently passed the exact-key schemas,
source pins, required completeness, bounded numeric/trace fields and each
validator's semantic/replay assertions. The ZIP/member verification and
validator commands exited successfully. No report or validator was weakened,
rewritten or repaired to produce acceptance.

## Privacy, scope and remaining gates

This record contains derived facts, hashes and provenance only. No ROM, raw
memory, savestate, capture, upstream source archive or unfiltered log was
downloaded or committed. Validation imported no emulator session and ran no
observer. No local browser or emulator was executed. This documentation commit
does not change code, workflows, reference inputs, repository privacy or any
baseline file, and does not modify the frozen integration checkout.

The all-nine baseline remains null; adoption is a separate integrator decision.
Skipped observers never supply new acceptance. Prior reference evidence is
preserved in [the earlier acceptance record](fe7-reference-acceptance-2026-11-08.md).

This acceptance covers the nine bounded reference reports at frozen head
`28af47530bc3b921ba22fe38a77e4953808d0eec`. It does not establish separate
controller/browser/package acceptance, physical-device coverage, continuation
branch behavior, final release readiness, a merge or deployment. Those gates
must be recorded independently for the applicable exact candidate. The next
step for this evidence record is coordinated publication and a link from
PR #4 metadata, without moving its frozen source head.
