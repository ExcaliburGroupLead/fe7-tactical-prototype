# Frozen PR4 story and canonical-tower acceptance: 28af475

## Status, identity and combined acceptance

The story/tutorial and canonical-tower browser gates are accepted for frozen
private PR #4 head `28af47530bc3b921ba22fe38a77e4953808d0eec`.
This record lives on `codex/shared-engine-continuation` so recording the result
does not move that candidate. It does **not** accept PR #5, subsequent promotion
work, or any other continuation-branch runtime changes.

- Actual private [browser run 42450783306](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42450783306)
  completed successfully on November 8, 2026. All seven jobs succeeded.
- Every evidence artifact below identifies the exact frozen head above.
- This record closes the pending story/tower review referenced in the earlier
  [tactical acceptance record](pr4-tactical-acceptance-28af475-2026-11-08.md).
- Combined browser accounting is **158 executed cases**: source tactics 48,
  package tactics 46, source story 28, package story 28, source tower 4 and
  package tower 4. The tactical record retains its separate scope caveats.
- The independent [final reference record](fe7-final-slice-reference-2026-11-08.md)
  accepts **all nine bounded observers** in
  [reference run 42450783318](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42450783318)
  at the same frozen head. Its 36 bounded reference cases are not browser cases
  and are not added to the 158. Their successful reports do not prove every
  candidate action or every FE7 mechanic.

## Exact browser outcomes

| Gate | Job ID | Executed result | Reported duration |
| --- | --- | --- | --- |
| Source story and tutorial | 128641954619 | 28/28 passed | 18.5 minutes |
| Immutable-package story | 128641954670 | 28/28 passed | 10.0 minutes |
| Source canonical tower | 128641954651 | 4/4 passed | 4.9 minutes |
| Immutable-package canonical tower | 128641954675 | 4/4 passed | 2.6 minutes |

These are actual CI Chromium desktop and emulated-touch executions, not test
discovery, unit tests or a new local browser run. The 64 cases in this record
all passed. Their evidence review was completed after the jobs finished, not
inferred from green job badges alone.

The story suite includes normal-input full Wolves and legacy Secrets chapter
completion, dialogue/tutorial/viewport behavior, ending actions and preservation
of the tactical checkpoint. The canonical tower separately exercises original
grid movement and commands, exchanges and Journal history, pause/reload,
unchanged chapter ending, and explicit recovery from a protected malformed save.
Legacy action-climb acceptance is not substituted for canonical grid acceptance.

## Trusted input and route completion

The desktop and touch Secrets completion cases in both source and package
artifacts retain timestamped native-input evidence. Each run records:

- Touch: 25 `pointerdown`, 25 `pointerup` and 25 `lostpointercapture` events.
- Desktop: 11 `keydown` and 11 matching `keyup` events.
- Every recorded event has `isTrusted` recorded as true. No pointer or key
  remains held at the end of either recorded sequence.

The route helper arms read-only observation before native movement and checks
the route coordinates/checkpoint together with the actually pressed controls.
It releases directional/jump input promptly after the same-frame target is
observed. The accepted implementation does not inject movement, grip state,
completion flags or synthetic runtime events. Touch transitions release the
previous native contacts before starting the next chord. The existing real
grip, balcony, listening and ending assertions remain in place.

The preceding exact-head run `42449994459` at
`bb2dc573f2d479958621b79f087a75634fd4afef` had already passed source/package
story 28/28 each and canonical tower 4/4 each with the repaired observer. That
prior result supplies comparison evidence only; the four jobs above are the
final candidate's own acceptance.

## Screenshot review and viewport evidence

The final artifacts contain **26 distinct story screenshots** (13 source and
13 package) and **48 distinct canonical-tower screenshots** (24 source and
24 package). Tower evidence also includes duplicate attachment copies, which
are not counted as additional checkpoints.

Final screenshot hashes were compared with the reviewed preceding exact-head
set. All 13 source story images, 12 of 13 package story images, 23 of 24 source
tower images and all 24 package tower images are byte-identical. The two
differing final images were opened and inspected:

- Package mobile prologue narration/grid: the difference is the transient
  Player Turn banner, confined to pixel bounds `(8, 466, 382, 519)` in the
  390-by-844 screenshot. Grid, tutorial, narration and controls are unchanged.
- Source mobile protected-save recovery: the difference is phase-banner
  opacity, confined to `(31, 477, 359, 550)`. Recovery warning, grid, unit panel
  and controls remain readable and unchanged outside that banner.

Current final images were also reopened for representative visual review:
Wolves desktop/mobile endings, Secrets desktop/mobile earned-window states,
Secrets mobile ending, canonical desktop initial grid and canonical mobile
ending. The earned window visibly shows safe balcony 5/5 and the listening
controls. Both chapter endings remain reachable and readable. The Wolves
completion heading no longer overlaps the save-status banner; the executed
layout assertion requires at least an 8 CSS-pixel gap. The shared viewport and
five-button climb-control row checks remain enabled.

The source and immutable-package prologue routes intentionally exercise their
respective entry contracts; they are not required to produce identical images
across those different entries. Each was compared to its matching prior route.

## Artifact and package integrity

Only derived acceptance facts are recorded here. The following private CI
evidence archives were downloaded for review; their local byte lengths and
SHA-256 digests were rechecked against GitHub's artifact metadata when this
record was written.

| Evidence artifact | Artifact ID | ZIP bytes | ZIP SHA-256 |
| --- | --- | --- | --- |
| integrated-story-browser-evidence | 13606124251 | 6026748 | `549d471919d50b24d29559d7a29d185569ec6f6780c2af2cbc093ed4e957f111` |
| integrated-packaged-story-evidence | 13605624528 | 6524288 | `b7681bf8cd872b958d7378a0c01e1638226ee0720b1514aa11390f606e899b5e` |
| integrated-tower-browser-evidence | 13606335801 | 9194316 | `550bbfd24b839df164151e82726e61f3e461a389c4c62902407c1a4fead6abf2` |
| integrated-packaged-tower-evidence | 13605613783 | 9226821 | `71a6a7fc5ea004647775559e7cbf894685641a9d31496f6935ac61b4a6b0a16d` |

Both package receipts independently identify the same runtime ZIP:

- **13,126,969 bytes**, SHA-256
  `2c8c33838aed461dfd02e337f0d6f9da1e7098759ad310aad45ab83e726ffeb9`.
- 142 production files, 146 served files and 149 packaged files.
- Browser exit zero, 146 successful HTTP responses with every hash matching
  the manifest, and six protected routes returning 403.
- The protected probes cover source, both reference-ROM locations, a source
  portrait sheet, the demo inventory and the verification manifest.

The package identity and inventory agree with the separate tactical acceptance
receipt. No private raw logs, input payloads, saves, traces, PNG binaries,
artifact archives, ROMs or reference inputs are added by this documentation
change.

## Limits and record validation

“Native input” here means trusted browser keyboard/pointer events executed in
CI Chromium, including emulated mobile touch. It is **not** physical touchscreen,
physical Mac or Safari acceptance. This evidence also does not accept hosted
delivery, public distribution, the full shared engine, the full campaign, new
promotion behavior or later branch changes. No merge or deployment is implied.

The original frozen checkout remains unchanged. This doc-only update was
checked for artifact hashes/byte counts, receipt consistency, local link
targets, exact job/count arithmetic and whitespace errors. Those record checks
are not another browser or emulator execution. Publication is owned by the
integrator; the next step is to publish this record with the tactical/reference
records and link them from PR #4 metadata without moving the frozen candidate.
