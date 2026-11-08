# Frozen PR5 promotion reference acceptance

## Exact accepted candidate

The nine bounded reference reports independently accept frozen private PR #5
candidate `d262465e592fc470c527375a63dd9c97e0e7903c` for the reference gate only.
This record is maintained on separate `codex/phase-transaction-continuation`,
without moving either frozen PR #5 or PR #4. Later continuation code is not accepted.

- Run: [42453715670](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42453715670),
  attempt 1, pull-request event, workflow run 60, completed successfully on November 8, 2026.
- Head: `d262465e592fc470c527375a63dd9c97e0e7903c` on `codex/shared-engine-continuation`.
- Base: `28af47530bc3b921ba22fe38a77e4953808d0eec` on `codex/got-integrated-build`.
- Executed synthetic merge, recorded by every report as `sourceCommit`:
  `cfd3c6cec605bed842c0bc5f8eb14d0dbf5a1e06`.
- The immutable GitHub merge-commit object has exactly the base and head above
  as its two parents, in that order. Its tree is
  `baa75776b0627f313f100376090078811b6a4836`, identical to the head tree.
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
| validate-reports | 128648364290 | 8 | n/a | Report/gate tests |
| observe | 128648480153 | 13 | 2 | 7 |
| observe-progression | 128648480188 | 13 | 6 | 4 |
| observe-conditions | 128648480175 | 13 | 4 | 4 |
| observe-trade | 128648480134 | 13 | 2 | 3 |
| observe-progression-growth | 128648480202 | 13 | 1 | 5 |
| observe-poison-boundaries | 128648480174 | 13 | 2 | 4 |
| observe-staff | 128648480183 | 13 | 1 | 3 |
| observe-give | 128648480230 | 13 | 2 | 4 |
| observe-promotion | 128648480177 | 13 | 1 | 2 |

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
| fe7-take-sanitized-observations | 13606752414 | 6628 | `5b49cc55a94638be366f380982924bea0657e4b96e7aca67c7fc8814e4136a06` |
| fe7-progression-sanitized-observations | 13607126158 | 1881 | `250be28aa63c7f4522c085384202985690ee63cd9f8c8c8814065f88de2bb484` |
| fe7-conditions-sanitized-observations | 13605834763 | 3188 | `735cf754760bcb7cf0e105ee7325f725ba70b4cd2f49053952a6309e75b0b595` |
| fe7-trade-sanitized-observations | 13606334273 | 5250 | `a1ce291ff6bdfed030344b74ca1804a575f087501faaeefbcb113eb7bbb5cf97` |
| fe7-progression-growth-sanitized-observations | 13606368845 | 1246 | `430673dbc4e472468c6ccc1a60c726920c9edb9d36ca61e92ec3b72fd515a9e8` |
| fe7-poison-boundaries-sanitized-observations | 13606946938 | 3784 | `c6686c22d26f7c6b81b9eee31de35b4e5764f8c69e7d45b92f4cf020604d08d2` |
| fe7-staff-sanitized-observations | 13607016598 | 1420 | `d72c1b4071362b871ca26fcfc5bc436a6ddf15865daca4e3193b1de78d1531b2` |
| fe7-give-sanitized-observations | 13606314551 | 5575 | `c73344ad9391249168307577b9eb37bd57fd729b8cf1471e3464d05a84be6065` |
| fe7-promotion-sanitized-observations | 13606443291 | 4054 | `1e4fec2edc7b09e87340d14e78a80b3c60e11b1d50f58ae97619d48916aa8229` |

Every ZIP contains exactly its one allowlisted JSON file below: no additional
files, directory entries, links or encrypted members. Member type, exact filename,
CRC, uncompressed size and actual payload length were checked before extraction.
Each payload fits its published byte cap. Canonical compact reserialization
reproduced every byte, including the publisher's newline convention.

| Sole JSON filename | Bytes | Published cap | JSON SHA256 |
| --- | --- | --- | --- |
| `fe7-take-observations.json` | 337636 | 1048576 | `84a257148564705b17518e09ce53296ec89d48e1def332cff9fbc5eefc0452fb` |
| `fe7-progression-observations.json` | 27683 | 131072 | `b78e3c6d74029fbc07007067cc8d0aabf8af537e50f273831ed62a2516565cfb` |
| `fe7-conditions-observations.json` | 126494 | 196608 | `0a6f1da7aabe594e0ac7d3a75d6ad240e44f27cb98871627dad63b161ce3992c` |
| `fe7-trade-observations.json` | 381392 | 1048576 | `c41fbe616aa6615faa51d6f45230598141b8b54fa42b06539b3de17c36a87b4e` |
| `fe7-progression-growth-observations.json` | 9084 | 131072 | `1872705c8e0f5c288f81f02ce971697b7190cdd1712f16c3cd7498693ea6a21f` |
| `fe7-poison-boundaries.json` | 135309 | 196608 | `de20ac903744ce10bc2ecd5ee592d5631cb9858c74df489a0f311883f225e89e` |
| `fe7-staff-observations.json` | 14332 | 131072 | `9cb13b72b78c02f6610121ea75f1f38322df6a0cf96eb68431743667401dbe01` |
| `fe7-give-observations.json` | 268208 | 1048576 | `b3c8e955ab3c6296859a318bfcc6cdda9c1242961b113206713f9f3d0f399433` |
| `fe7-promotion-observations.json` | 154046 | 262144 | `11e2eb47a654947e3946e8bbede9dddc42351d7bd46372935088646f80c3d807` |

Promotion artifact `13606443291` reconciles with successful promotion job
`128648480177`. Its 154,046-byte report is this candidate's own report, not an
older head's artifact.

## Canonical source and baseline

The nine validators and three transitive helper modules below were read from
committed local source `c8f544b5989500bb4f0dde7292127021f23572a3` only after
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
| take | `397a9167a0eec218e6b9a8f55d978ab55430292705a2fcbcb882bb6e4f3a9593` |
| progression | `c8ca731ab5427c78a09346fd74296ec4351a7a5a8303db53fe9f002175f0b1f8` |
| conditions | `4fac4ff352bb2443e9aec9431bf4d2d2988c7c6ab70713de007ec8dd315bd126` |
| trade | `6e104a8f48da77ce59ae3f9ab9d37e6a9e97a28d46b4e4c02c0f6a075a15a326` |
| progression-growth | Not a field in this schema |
| poison-boundaries | `70274d80860ed76ec568287f464de2037bc0a029d919be02af852ff946b6d9fd` |
| staff | Not a field in this schema |
| give | `0f14fe26e3855d1f044279f7ad8d56be4b44a2b58c340be9663fcf21417feb04` |
| promotion | `d67748ad46898216704de3ec803b4afefea0a8160eaba2925cc65167149a5ac5` |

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
`d262465e592fc470c527375a63dd9c97e0e7903c`. Source/package browser acceptance,
screenshot review, physical-device coverage, later continuation behavior and
release readiness are separate gates. No merge or deployment is authorized.
The next step is coordinated publication of this evidence on the separate
continuation branch and a reference from PR #5 metadata without moving its
frozen source head. [Frozen PR #4 reference evidence](fe7-final-slice-reference-2026-11-08.md)
remains unchanged.
