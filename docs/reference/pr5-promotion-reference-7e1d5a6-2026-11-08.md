# Repaired PR5 promotion reference acceptance

## Exact accepted candidate

This is fresh acceptance of the repaired candidate. The earlier
[d262465 reference record](pr5-promotion-reference-d262465-2026-11-08.md)
remains historical and was not substituted for this run. A separate browser gate
found a real touch second-tap fall-through at that earlier candidate; the
view-only repair still requires its own browser/package acceptance.

The nine bounded reference reports independently accept frozen private PR #5
candidate `7e1d5a6d32de57e6b4ca1dfed048d557e408b880` for the reference gate only.
This record is maintained on separate `codex/phase-transaction-continuation`,
without moving either frozen PR #5 or PR #4. Later continuation code is not accepted.

- Run: [42454866986](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42454866986),
  attempt 1, pull-request event, workflow run 73, completed successfully on November 8, 2026.
- Head: `7e1d5a6d32de57e6b4ca1dfed048d557e408b880` on `codex/shared-engine-continuation`.
- Base: `28af47530bc3b921ba22fe38a77e4953808d0eec` on `codex/got-integrated-build`.
- Executed synthetic merge, recorded by every report as `sourceCommit`:
  `502405beb57249bb3e555071ce8c6498758ee2de`.
- The immutable GitHub merge-commit object has exactly the base and head above
  as its two parents, in that order. Its tree is
  `784ac4064b9f226c9d1464574ea85b4b172b9f95`, identical to the head tree.
- The run top-level head, all ten job records and all nine artifact records
  identify this exact head. Mutable PR metadata was not substituted for provenance.
- GitHub reports the repository private. PR #5 was still draft, open and unmerged.

Completion checklist:

- [x] Verify immutable run/head/merge/tree identity and complete job/artifact enumeration.
- [x] Inspect all nine newly downloaded allowlisted sanitized ZIPs and JSON members.
- [x] Validate all 36 cases using canonical committed validators and exact serializer bytes.
- [x] Check applicable replay evidence and preserve all bounded-scope limitations.
- [x] Confirm the all-nine baseline remains null and record only derived facts.

## Jobs and bounded cases

All ten jobs and all 125 listed steps are **completed / success**. No observer
or listed step was skipped, and this was attempt 1, not a rerun. Every observer
completed its baseline, observation, validation, artifact upload and cleanup.
The API totals are exactly ten jobs and nine artifacts, with no omitted page.

| Job | Job ID | Successful steps | Schema | Cases |
| --- | --- | --- | --- | --- |
| validate-reports | 128651626140 | 8 | n/a | Report/gate tests |
| observe | 128651760249 | 13 | 2 | 7 |
| observe-progression | 128651760166 | 13 | 6 | 4 |
| observe-conditions | 128651760158 | 13 | 4 | 4 |
| observe-trade | 128651760192 | 13 | 2 | 3 |
| observe-progression-growth | 128651760169 | 13 | 1 | 5 |
| observe-poison-boundaries | 128651760120 | 13 | 2 | 4 |
| observe-staff | 128651760147 | 13 | 1 | 3 |
| observe-give | 128651760130 | 13 | 2 | 4 |
| observe-promotion | 128651760152 | 13 | 1 | 2 |

All nine reports have `status: complete`. The exact cases are:

| Report | Case IDs |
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

A complete exploratory report is not a claim that every candidate succeeded.
Take found the action in six cases; `mounted-aid-below` retained eight unsuccessful
bounded candidates. These do not prove universal ineligibility. Trade retains
four trials per case and eight reopening candidates only for `mounted-remaining`.

## ZIP and JSON identity

Only these nine compact sanitized artifacts were downloaded. Each was unexpired,
belonged to this run/head and retained the workflow's three-day expiration.
Each downloaded byte length matches GitHub metadata and its SHA256 matches the
published artifact digest.

| Artifact | ID | ZIP bytes | ZIP SHA256 |
| --- | --- | --- | --- |
| fe7-take-sanitized-observations | 13607446742 | 6625 | `d4136dc080078a49cbac2e4f06a9559fbb84c00536db8dc71159236de21ecaee` |
| fe7-progression-sanitized-observations | 13607501373 | 1881 | `2b20a305264044010984b4817d8d7b962d2ad0704b3e90a29cb977e80f8c7556` |
| fe7-conditions-sanitized-observations | 13606493555 | 3187 | `c67a053b5b6134e8e03e1de4475391b565cb33e171ed1c77144ed61c7649cd57` |
| fe7-trade-sanitized-observations | 13606973858 | 5249 | `1c007b96f7c953973d6a3041dda4e220ab0f0203b47fc9bad1a5dccd6fbf33e8` |
| fe7-progression-growth-sanitized-observations | 13607655145 | 1246 | `a091adc7eabd3e62d008f4d79c64447b26068db6196927e577224d4adcb22b9a` |
| fe7-poison-boundaries-sanitized-observations | 13607257535 | 3783 | `ada530dcb34948965fdbbb7891450807a3caa98008c572e11d13c9bfcf9e7f85` |
| fe7-staff-sanitized-observations | 13607630356 | 1420 | `86507984b826ad8c573a30cf978c562fabdce752ff70294a51361ee69ffabff6` |
| fe7-give-sanitized-observations | 13607223020 | 5575 | `6d6c83b785d912f8e34af8c280bd151c9b183de1f1181d8ad51c1771415a3bb4` |
| fe7-promotion-sanitized-observations | 13606508578 | 4055 | `e35fe3b666cc90f40e0ce7c8005c328a6360eec63578d1982ea11c2126fabb38` |

Every ZIP contains exactly its one allowlisted JSON file below: no additional
files, directory entries, links or encrypted members. Member type, exact filename,
CRC, uncompressed size and actual payload length were checked before extraction.
Each payload fits its published byte cap. Canonical compact reserialization
reproduced every byte, including the publisher's newline convention.

| Sole JSON filename | Bytes | Published cap | JSON SHA256 |
| --- | --- | --- | --- |
| `fe7-take-observations.json` | 337636 | 1048576 | `89f45eb9c2cf8f5b05d708e8b085858a3e1f3bba14aecce6ba54b591d6d535a6` |
| `fe7-progression-observations.json` | 27683 | 131072 | `6e7ce211c30f43a039aed707de1ffa1ec638f84a55f6382f1499c7357c918946` |
| `fe7-conditions-observations.json` | 126494 | 196608 | `92ce1e8cf62228e71019bf4b7f483956a63b5738ae53eec21ea939a1af2e7e87` |
| `fe7-trade-observations.json` | 381392 | 1048576 | `fe45297f7d4913265e21c461e1e9d1e33de8d041690e708193a9cac1dc79e0e5` |
| `fe7-progression-growth-observations.json` | 9084 | 131072 | `bd80f71dbc6d901da26316d74675270664ac1683b5ee5fa13dbb6045d85c7f7d` |
| `fe7-poison-boundaries.json` | 135309 | 196608 | `021b7bb6619d9bcb1ca64cf44615172585a501d33c7f63c99a06aff67949a5db` |
| `fe7-staff-observations.json` | 14332 | 131072 | `0e93f738e30f272e6fe3813ccba7d317777b0629bd16af7c1948ed8d8c76a196` |
| `fe7-give-observations.json` | 268208 | 1048576 | `80680bdb59a2dc5b867dc94214bfeeb90c05d596c5731e4adef928a83fbb05dc` |
| `fe7-promotion-observations.json` | 154046 | 262144 | `f8312b55945c997577ed28d505d214547ef97d1562d58ff7c908ee00e5c48b05` |

Promotion artifact `13606508578` reconciles with successful promotion job
`128651760152`. Its 154,046-byte report is this candidate's own report, not an
older head's artifact.

## Canonical source and baseline

The nine validators and three transitive helper modules below were read from
committed local source `b5a5def94c55cc7b21d2060e31a48c41d806840b` only after
every Git blob matched the immutable accepted-head GitHub tree. File modes were
checked. This verifies individual source bytes, not complete identity of the
synthetic local checkout and the published tree. Working-tree edits were not used.

| Committed source path | Git blob |
| --- | --- |
| `tools/reference/take-report.mjs` | `f7e60846ec1dba8a6c30f98aeefa710a32256cb7` |
| `tools/reference/progression-report.mjs` | `64dc767ccd9a142814afae37d88ec45ba9ecb2ed` |
| `tools/reference/progression-reward-metadata.mjs` | `be8ed64ed0fe4f7a9c4d6e0f92703686d2e10824` |
| `tools/reference/conditions-report.mjs` | `a8986ea32359dccbcb6d4d13bc2a202c24e992bf` |
| `tools/reference/trade-report.mjs` | `12091ff56479cfc6edf5e846f58906bb09f0e669` |
| `tools/reference/progression-growth-report.mjs` | `390837e4e9aafa321a9aed88dc611382265b7d4a` |
| `tools/reference/conditions-boundaries-report.mjs` | `75776cdca1d52b953b44a476afed359c00a49f38` |
| `tools/reference/staff-report.mjs` | `3da9eef95b4b1ce2853997ddc3c64e16e7bc7691` |
| `tools/reference/give-report.mjs` | `fe7f0500c77a4579e8395c933ac421863c864310` |
| `tools/reference/give-reference.mjs` | `1f4eb5d5116311f4dc38d4f259b115220aa34fe0` |
| `tools/reference/promotion-report.mjs` | `c627cee0142f7599f45ecafa5e9bebe2c3b22c14` |
| `tools/reference/promotion-reference.mjs` | `d5e77d18eb38aef8748ec84a53834a24492189a9` |
| `.github/workflows/reference-mechanics.yml` | `b91d182335d58a217591cbed39071cee78014899` |

The nine report-producing observer modules were also matched to the immutable
head tree by Git blob and mode, then read without executing them. They populate
`sourceCommit` from `GITHUB_SHA`; all reports agree on the immutable synthetic
merge above. The canonical workflow uses ordinary `actions/checkout@v4` without
an alternate ref for each observer.

`tools/reference/ci-observation-baseline.json` has Git blob
`36c0932ca634be309b35e9005dddb281cc487083` and still contains schema 1 with
`acceptedHead`, `acceptedBase` and `acceptedRun` all **null**. No baseline adoption
or gate weakening was performed.

## Provenance and replay evidence

Every report identifies FE7 US ROM SHA-1
`c735fdbb9e8abe19e0c6a44708df19acc962e204`, mGBA `0.10.5` at
`26b7884bc25a5933960f3cdcd98bac1ae14d42e2`, and reconstructed-baseline SHA256
`f4b4a91d3253510b64aff0db6ebe2522a2721bda3a6dd84ebc24ae91227ccd1e`.
Full reference objects specify Eliwood / Normal; staff and isolated-growth
schemas identify the pinned ROM directly. Source/layout pins remain exactly
enforced by each canonical validator, without adding fields to older schemas.

| Report | Historical-manifest SHA256 |
| --- | --- |
| take | `aae3cb4391b3e6a810f591b35a098d123a592b09f0e93dd72f1a8fa9ce61ca15` |
| progression | `d9fe04763408c46e3a0d26aa7c0e5b1b371003c045658890bbba3ec5bc820858` |
| conditions | `bf5b348da309a83e4237d14719bca4e8eab5bc35956b0a7110b49a80ffd890e4` |
| trade | `cdee9c28596fd8dfa32f6af841e573862b56c3c7219395658aca326bffea8596` |
| progression-growth | Not a field in this schema |
| poison-boundaries | `0dd51d268e706eb3a02e2c5fbbd7862e715c8dff84074f5d649b5eed76f573a6` |
| staff | Not a field in this schema |
| give | `10edc49e1bf9c534eab11e912813a25d91ef148bad713fb68d2cc97bab298b69` |
| promotion | `cecc23408ce73f95c3275a8d7b83dead6ce5a6b103b738eafdfaa895ed1e015d` |

Historical-manifest and baseline hashes are validated report provenance values.
No raw historical input was downloaded or independently reconstructed in this audit.

- Progression: all four after/replay snapshots match, with forecast purity and
  reward replay enforced by the canonical validator.
- Isolated growth: all five after/replay snapshots match; exact three-word RNG
  draws remain validated. Draw counts are 21, 7, 7, 8 and 21 in case order.
- Conditions: all four timelines and continuation-input sequences replay exactly.
- Poison boundaries: all four seeds, timelines, termination values and input
  sequences replay exactly. The first three terminate unlocked; the one-HP case
  reaches the explicit death boundary.
- Staff: all three effect snapshots, actions and rewards replay exactly.
- Give: all four confirmation and cancellation traces replay exactly.
- Trade: all eight bounded reopening traces match their replays. Its full
  candidate/trial scope remains distinct from proving every trade outcome.
- Take: its schema validates bounded candidate/input and continuation evidence;
  it does not acquire a replay field or a stronger replay claim from this record.
- Promotion: both confirmation and cancellation branches replay exactly for
  wounded and full cases. Confirmation settles at frame 4,803 and remains stable
  through frame 5,043; cancellation settles at 412 and remains stable through 652.
  Normal-input map control returns with another unit selectable. The controlled
  fixture promotes class 40 to 42, resets level/XP to 1/0, consumes the one-use
  item and preserves the retained inventory order. Current HP stays 18 or 23
  while maximum HP rises from 23 to 25. The actor ends its action without Canto.

Every report passed exact-key schemas, required completeness, source pins, bounded
numeric/trace fields and the validator's semantic/replay assertions. Separate
explicit comparisons also checked 66 applicable replay pairs. No report or
validator was weakened, repaired or rewritten to obtain acceptance.

Only after this candidate's independent validation, its reports were compared with
frozen PR #4 reports: the only JSON differences are capture timestamp, executed
commit and historical-manifest hash where present. All observed fields and case
results reproduce exactly. Prior acceptance is supplemental context, not a
substitute for this candidate's own run.

## Privacy, limitations and next gates

This record contains derived facts, hashes and provenance only. No ROM, raw
memory, savestate, capture, upstream source archive or unfiltered log was
downloaded or committed. No local browser, emulator or observer ran. The audit
did not modify frozen integration source, runtime, workflows, reference inputs,
baseline files, repository permissions or visibility.

Normal-input observations, isolated function calls and controlled-RNG probes
remain distinct. The two promotion cases cover one controlled class/item fixture,
not all classes, named-cast rule adoption or an entire FE7 implementation.

This accepts only the nine bounded reference reports for exact frozen head
`7e1d5a6d32de57e6b4ca1dfed048d557e408b880`. Source/package browser acceptance,
screenshot review, physical-device coverage, later continuation behavior and
release readiness are separate gates. No merge or deployment is authorized.
The next step is coordinated publication of this evidence on the separate
continuation branch and a reference from PR #5 metadata without moving its
frozen source head. [Frozen PR #4 reference evidence](fe7-final-slice-reference-2026-11-08.md)
remains unchanged.
