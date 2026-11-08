# Bounded ordinary promotion observation: review plan

Status: **reviewed package wired for private CI**, November 8, 2026. The parent
approved the ninth observer after independent review cleared all five findings
at `6946534`. The original plan and earlier checkpoints below remain historical.
The latest checkpoints are at the end. The first actual private promotion job
now completed both cases with exact replay; see the
[bounded observation record](fe7-promotion-runtime-observations-2026-11-08.md).
No local emulator/browser execution occurred. Baseline acceptance remains the
coordinator's separate all-nine-job verification; this package does not set it.

Goal: observe ordinary inventory promotion through normal inputs, with exact
replay, to resolve sampled final HP, one application of stats/ranks, item
consumption and settled action flags. This is not event promotion, a complete
eligibility matrix, campaign persistence or live controller adoption.

## Recommendation and feasibility

Use **two mandatory cases**, the same verified existing unit/item at controlled
level10: `wounded` and `full`. Each branches into cancellation and confirmation,
then repeats both from the same pre-confirmation checkpoint. An actual positive
maxHP gain makes these cases distinguish unchanged HP, gain-sized healing and
full healing. Retained original ranks plus independently decoded class bases
make the rank transformation observable. A last-use item at slot0 with retained
items behind it distinguishes consumption and stable inventory compaction.

The existing driver already supports normal keys, single-frame stepping,
bounded reads, RAM setup writes, and private save/load checkpoints. It has **no
instruction breakpoints**. First sampled class/flag changes cannot establish the
order of routines within a frame. There is no known promotion menu route yet.
The bounded discovery below either finds and replays one or reports a blocker;
it must not force a promotion function or rewrite action state.

This checkout has neither `reference-roms/fe7-us.gba` nor a generated baseline.
Consequently **no concrete eligible unit/item pair has been decoded here**.
Historical unit3/class40 is a preferred candidate, not an eligibility assertion.
The private runner already has the authorized pinned inputs and can make the
selection below without a new ROM, source or savestate upload. Failure to find
a suitable pair is an explicit partial result, not permission to invent a class.

## Pinned preflight and fixture selection

Keep the existing reference identity exactly: FE7 US, Eliwood Normal, ROM SHA-1
`c735fdbb9e8abe19e0c6a44708df19acc962e204`; mGBA source
`26b7884bc25a5933960f3cdcd98bac1ae14d42e2`, version0.10.5. Recreate
`observed-baseline` with the existing original observer and require its23 checks.
Verify the established play-state tuple, including scenario2 and player phase.
Do not change scenario, chapter, character or class pointers.

The [application contract](fe7-promotion-application-contract.md) pins source
commit `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`, code blob
`3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`, unit and bm headers. A research-only
reader would decode the following **inside the private runner**:

1. All ten zero-terminated promotion-class lists at the contract's verified
   addresses. Bound each read to256 bytes inside the pinned ROM; require a
   terminator, positive preceding IDs and no duplicates. Missing termination,
   duplicate metadata or an invalid pointer fails preflight. Preserve distinct
   item0x89 default/scenario3 lists; scenario2 uses only its default list.
2. Existing baseline units in deterministic priority `[3, 1, 2, 4]`, and numeric
   items in ascending order from the nine established promotion IDs. Choose
   the first pair satisfying all fixture requirements. Never choose by names.
3. Require a live player unit, ordinary character ID other than0xcd, positive
   HP, no ended/HAS_MOVED/carry/hidden/dead state, rescue0 and status0. Require
   actual combined CANTO attribute and positive movement allowance to retain a
   meaningful mounted-action sample. No fallback to a foot unit under that label.
4. At controlled raw level10, require signed level10 and actual class-list
   membership. Require current JInfo byte5 to link to a distinct nonzero class.
   GetJobInfo08018D20 uses table0x08BE015C with stride0x54; check both records'
   own numeric IDs. Decode target bonuses0x22..0x27, caps0x13..0x18 and both
   classes' eight base-rank bytes0x2c..0x33. No class records are fabricated.
5. Require the resulting maxHP to increase, every stat sum to stay in the
   supported nonnegative signed domain, and at least one distinguishable stat
   or rank change not hidden by a cap. Otherwise the pair does not answer the
   intended application questions. Read and retain all eight actual ranks.
6. Decode the chosen item's actual kind, effect, max uses and attribute bits
   from the existing item table. Require nonweapon, kind other than4/12,
   nonzero effect, max uses at least1 and attribute0x8 clear. Require at most
   four existing inventory items, at least one occupied item, and zero decoded
   HP bonus for every retained item and the promotion item. This deliberately
   excludes equipped-bonus complications without assuming named item behavior.

Do not publish the lists, tables, pointers, ROM slices or raw attribute words.
Publish only the selected numeric identity, class membership result, list variant,
actual class link, bounded bonuses/caps/base ranks and necessary item/attribute
facts. Source-decoded membership is not a runtime eligibility observation.
The prototype uint32 RNG remains a different stream. If recorded, the reference
RNG is its existing three unsigned16 words, never converted into prototype state.

## Controlled setup and the two cases

Reload the original baseline independently for each case. Record every changed
field's unit ID and before/after value; write only the chosen unit's level, EXP,
current HP and five inventory words. Set raw level10 and EXP37 so both reset
results are distinguishable. Preserve class, character, stats, WEXP, flags,
status, carry links, coordinates and all other units. Put the verified item with
one remaining use at slot0 and retain the existing occupied items behind it in
order, followed by zeros. One use is within the decoded actual maximum.

- `wounded`: current HP = original base maxHP minus5; require maxHP at least6.
- `full`: current HP = original base maxHP.

The same decoded pair must be used in both cases. Record the selected item's
ordinary source eligibility, not an assertion that every broader action
restriction is covered. Level9 UI rejection, signed-byte edge values and
item0x89/scenario3 runtime behavior are **not** added by changing this baseline.
The isolated helper already tests those predicate boundaries synthetically.

## Normal-input discovery, cancellation and confirmation

Additional source makes the normal item-action identity explicit:
[08022624](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L35051-L35116)
calls080270FC; ordinary promotion IDs reach
[08027674](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L45514-L45521),
which writes action0x17. DoAction0802F218 dispatches0x17 to DoItemAction;
that routine dispatches the selected numeric promotion item to0802CC68.
This identifies a normal item action independently of a guessed menu label.

1. Select the actor at its actual coordinates and confirm its current tile,
   without movement. Require unchanged persistent unit projections except the
   selected actor's source-established HIDDEN transition, and zero movement spent. Save the private command-menu checkpoint.
2. Try at most eight command-menu row offsets. Restore that exact checkpoint
   before each candidate, use normal DOWN/A only, and try at most four A presses.
   The promotion item is first in inventory; no arbitrary item-row search is
   needed. Save immediately before each A. Sample every held/released frame;
   stop sending A as soon as the real unit changes class. Stop a wrong candidate
   on phase change, a different action effect or ended state. Never confirm
   repeatedly through an animation or substitute a ROM call.
3. A candidate is identified only by observed action0x17, selected actor and
   slot0, the pre-commit item identity and a real-unit change to the independently
   decoded linked class. Capture all attempted key sequences and finite failure
   reasons, not exception text. A class change alone is insufficient.
4. The checkpoint immediately before the committing A is the branch anchor.
   Reconstruct it from the command checkpoint and recorded normal inputs; require
   the same sampled anchor. Do not manufacture a separate confirmation screen
   or branch-choice menu. The discovered last action may simply be Use.
5. From that anchor, B backs out; allow at most four B presses to return to the
   map. Require the post-setup, pre-selection projection, including all four baseline
   units, phase/turn/scenario and sampled reference RNG, to remain unchanged.
   Repeat the exact cancellation inputs from the same anchor. An unchanged
   actor alone does not establish cancellation. Transient cursor/menu/action
   fields may differ and are recorded separately, not folded into the purity
   projection. This proves the named sampled fields, not every byte of RAM.
6. Independently restore the anchor and issue the committing A once. Release
   inputs and sample for at most4800 frames, retaining changes rather than all
   duplicate samples. Capture first observed real-unit application and later
   stable samples. Require a second full sample240 frames after the chosen
   settled sample to match; a timeout remains partial.
7. For both branches, witness return of map control by normally selecting a different originally
   unended allied unit and cancelling without committing an action. Require
   the promoted unit and the control ally's persistent fields to remain stable
   and player phase to remain unchanged. Static HP for240 frames alone does not
   prove an animation has finished or control has returned.
8. Restore the same pre-confirmation anchor and replay the identical confirmation,
   settle and map-control inputs. Require exact derived timeline, final snapshot,
   flags, inventory, ranks and reference RNG match. Retain both runs' facts.

Discovery and setup checkpoints are private replay tools, not normal game saves.
Do not change memory after setup or invoke promotion/application/finalizer,
menu-availability or save routines directly in these normal-input cases.

## Distinct evidence stages and honest acceptance

- **Pre-confirmation / transient presentation:** real units must still equal
  the post-setup anchor except the selected actor's HIDDEN flag, whose actual
  value is retained. Sample the two battle comparison records separately
  when valid. Explicit empty/unavailable records are not real-unit results;
  never copy identity or stats from an earlier record to fill a missing one.
- **First sampled real-unit application:** record actual linked class, stats,
  HP, level/EXP, all eight ranks, inventory and flags at the first changed-class
  frame. Battle copies/deltas remain separate. No frame sample is labeled
  “immediately after UnitPromote” or used to prove intra-frame routine order.
- **Settled action:** report actual HP and flags after stability plus map-control
  witness. Name flag0x40 `hasMoved`, not “Canto active”; name mask0x02 `ended`.
  Do not predict or normalize these outputs in the capture. Distinct Canto-mode
  UI proof is outside v1 unless its identity is independently established.
- **Source comparison:** separately compare sampled stats/ranks against one core
  application, level1/EXP0 and source-backed use depletion/compaction. Explicitly
  test for an accidental second bonus application or restoration of the consumed
  item. Never run generic UpdateUnitFromBattle on the real unit to make the
  observation match. HP and ended/HAS_MOVED are observations to review, not
  source assumptions to write back or silently filter from reports.
- **Save/load:** no game save or reload occurs between confirmation and settled
  HP. The emulator checkpoint replay proves reproducibility only. The ordinary
  0x24-byte decoder's refill and suspend0x34-byte preservation remain separate
  source findings, not promotion healing. An actual Suspend→title→Continue
  capture and a chapter-save reload need separately identified normal-input
  paths and separate cases. Although the driver has reset/export/import-save,
  those operations alone cannot prove the game executed the intended save path.

A complete capture is not universal FE7 acceptance: it covers two controlled
ordinary cases. Unexpected but well-formed HP/flags remain visible findings;
policy adoption requires review of actual results. A missing action identity,
mutating cancellation, unstable result, failed replay, overflow or map-control
failure is partial, never a completed ordinary-promotion observation.

## Proposed exact sanitized report boundary

New files, only after plan review: `promotion-reference.mjs` (bounded readers),
`observe-fe7-promotion.mjs`, `promotion-report.mjs`, `promotion-report.test.mjs`
under `tools/reference/`. No imports from these research tools into gameplay.
The validator must be executable before any emulator work.

Schema1, kind `fe7-ordinary-promotion-exploratory`, compact UTF-8 JSON **including
one trailing newline**, maximum **262144 bytes** on both input and serialized
output. Exact keys at every level, finite integers, fixed tuple lengths, bounded
arrays and no arbitrary strings/dictionaries. Proposed records for review:

- Root: `schemaVersion, kind, status, failureStage, capturedAt, sourceCommit,
  reference, emulator, provenance, fixture, discovery, cases`.
- `provenance`: `baselineSha256, historicalManifestSha256, source`; source has
  exactly `commit, codeBlob, unitBlob, bmBlob, dataBlob`, all existing pins.
- `fixture`: chosen `unitId, characterId, classId, linkedClassId, scenario,
  itemId, listVariant, classListed, cantoCapable, movementAllowance,
  targetBonuses, targetCaps, oldClassBase, targetClassBase, item`.
  Item has `kind, effect, maxUses, weapon, unbreakable, retainedHpBonusesZero`.
  IDs are bounded numeric facts, not names; listVariant is `default` in this run.
- `discovery`: at most8 ordered attempts, each with `menuDowns, inputs, outcome`;
  outcome is a finite enum. Also `selectedMenuDowns, preCommitInputs` identify
  the successful path. No table contents, arbitrary logs or memory addresses.
- Each case: `id, status, failureStage, setupChanges, original, before, commandWorld, preCommit,
  cancel, cancelReplay, confirm, confirmReplay`. Exactly two ordered cases when
  complete. Setup changes use only the stated scalar/inventory fields and must
  reconstruct `before` from the captured original projection without extras.
- A world projection: exactly four units plus `phase, turn, scenario, rng`.
  Unit projection: `unitId, characterId, classId, x, y, levelByte, experience,
  stats, weaponExperience, inventory, ended, hasMoved, dead, hidden, carrying,
  carried, rescue, status, statusTurns`. Stats have exact keys `maxHp, hp, power,
  skill, speed, defense, resistance, luck`; inventory is exactly five
  `{itemId, uses}` pairs; WEXP exactly8 bytes; RNG exactly3 unsigned16 values.
- Branch: `inputs, timeline, beforeBattle, firstApplicationBattle, firstApplicationFrame, after,
  stableAfter, mapControl`. Inputs have `key, holdFrames, settleFrames` with
  key from `A/B/UP/DOWN/LEFT/RIGHT/NONE`, held0 or3, at most64 inputs and total
  frames at most6000 per branch. Trace at most32 changed derived samples with
  strictly increasing frame offsets, including initial and final samples.
  Each sample has `frame, actor, context`; context is `activeUnitId, actorId,
  selectedSlot, actionCode, movementSpent, phase`. No instruction/PC trace.
- Battle projections are explicitly nullable or two fixed labeled comparison
  records containing only identity/class, level/EXP, HP/stats, ranks and inventory.
  They never substitute for a world projection. `mapControl` contains only the
  chosen control-unit ID, selection context/world and post-cancel world projection.
  Cancellation has no first-application battle record. Partial fields may be
  null only where the named stage has not completed; no invented zero snapshots.

Exact failure/outcome enums, narrower field bounds and nullable-stage rules
must be finalized and tested with the implementation, before running it. No
schema escape hatch for diagnostic blobs. Reject unknown/nested fields, buffers,
raw flags, paths, pointers, screenshots, byte dumps, source, full eligibility
lists, saves and logs. On oversized output fail closed, not silent truncation.

Publisher: accept only regular nonsymlink input within the same byte cap; reject
symlink ancestors, wrong output basename and an occupied output directory. Write
one validated compact file exclusively into a new empty directory and verify
its exact bytes. Preserve valid partial reports with finite failure stages;
observer exits nonzero for partial. No automatic promotion of partial to complete.

## Separate ninth-job proposal, not a workflow change

After review and synthetic gate acceptance, parent may add independent
`observe-promotion` with the current private same-repository guard, only
`contents: read`, non-persisted checkout credentials, same Node/emulator pins,
existing ROM hash check/build/baseline route, timeout30 minutes and only the
cheap validator gate as a dependency. Preserve all eight current jobs unchanged.

Proposed commands and sole artifact:

```sh
node --test tools/reference/promotion-report.test.mjs
node tools/reference/observe-fe7-promotion.mjs reference-roms/fe7-us.gba
node tools/reference/promotion-report.mjs .local-reference/fe7-us/promotion-observations.json promotion-report/fe7-promotion-observations.json
```

- Sanitize under `always()` only when that input report exists.
- Upload under `always()` only when sanitizer outcome is success.
- Artifact name: `fe7-promotion-sanitized-observations`.
- Exact path: `promotion-report/fe7-promotion-observations.json`.
- Three-day retention, missing file is an error, no wildcard or second file.
- Always clean `.local-reference/fe7-us` and `promotion-report`, including errors.
- No ROM, raw source, state, SRAM, screenshot, emulator log or eligibility-table
  artifact; no new permissions, credentials, external source upload or caches.

Required matching tests: exact job set of9 observers and one cheap gate; all9
private/dependency/artifact/retention/hash/cleanup contracts; ten private checkout
and non-persisted-credential guards including the gate; identical prior eight
job definitions; exact promotion commands and sole path/name; no inter-observer
blocking; unchanged conservative failure-to-full gate. Update eight→nine wording
in gate/test/docs/force marker only as part of reviewed wiring. Disable the
accepted baseline until an exact-head full nine-observer run is verified; an old
eight-job pass cannot authorize nine-job skipping or final acceptance.

Sanitizer tests must cover decoding/selection without names, missing or malformed
lists/links, correct scenario2 default versus scenario3 selection, signed level
boundaries, setup reconstruction, unknown fields and size/path/symlink attacks,
exact-size success/one-byte-over failure, transient-vs-real identity, wrong actor/
slot/action, partial stage restrictions, cancellation side effects, replay/settle
mismatch, frame bounds, map-control proof and unexpected but retained HP/flags.
Use synthetic memory readers only. No local emulator/browser retry.

## Review decision and remaining work

Approve or revise this two-case package before implementation; workflow wiring
is a separate parent-owned step. First implementation task is the independently
tested bounded reader/validator, then the observer, then reviewed private wiring.
The actual first run may reveal a menu-route or fixture blocker. Report that
exact stage with the valid bounded partial artifact instead of widening scope.

Capped/over-max HP, rank wrapping/251 boundaries, non-last-use or unbreakable
items, other class/item combinations, level9 and route3 UI rejection, carrying/
status restrictions, explicit Canto movement mode, event promotions, interruptions
and both game save forms remain named follow-ups. This minimum can close sampled
ordinary application gaps; it cannot declare the reusable promotion system done.

Validation for this plan: existing source/harness/workflow inspection and
`git diff --check` only. No new tests or runtime result is claimed.

### Bounded reader checkpoint

The parent approved implementation of the isolated package, but not workflow
wiring. `promotion-reference.mjs` now has runner-local, bounded list/class/item
readers, deterministic mounted-pair selection, explicit derived world/battle
projections and pure setup reconstruction. All ten lists are validated before
selection; no fixture is named or invented if the requirements fail. It exports
no decoded lists or raw records into a report. The ordinary core comparison is
separate from captured HP/flags and does not mutate a unit.

Seven synthetic reader/setup tests pass, including every signed level byte,
every scenario byte for item0x89, malformed lists/pointers, absent mounted pairs,
wrong membership, HP-bonus exclusion and unchanged non-setup fields. Node syntax
and diff checks pass. There is still no promotion observer/validator execution,
actual decoded pair, ninth job or actual promotion result at this checkpoint.

### Exact schema and publisher checkpoint

`promotion-report.mjs` now validates schema1 and exclusively publishes the named
single JSON. The exact compact262144-byte cap includes the final newline. All
records use exact keys, bounded enums/arrays/tuples and finite integers. Setup
changes reconstruct both cases exactly from their original four-unit world.
Partial cases enforce completed-stage prerequisites and prohibit future-stage
results. Complete branches require action0x17 identity, cancellation purity,
one core application, consumption/compaction, exact replay,240-frame stability
and a different ally's normal A/B map-control witness. Current HP and ended/
HAS_MOVED remain actual output values; they are not forced to a predicted result.

Schema refinements needed for executable proof are explicit: each case has
`original` and `commandInputs`; each branch has `settledFrame`/`stableFrame`;
map-control records include the selection/cancellation input indices, selection
context and final world. These are bounded derived proof fields, not a diagnostics
escape hatch. The first application remains a frame sample, not a breakpoint.
Immutable ROM definitions are cached internally to avoid redundant frame reads.

Sixteen synthetic reader/schema/publisher tests pass. They include raw/unknown
field rejection, source pins, malformed tuples and frame budgets, exact setup,
wrong action/actor/slot, cancellation drift, double bonuses/restored items,
replay/map-control gaps, partial-stage restrictions, unexpected retained HP/flags,
symlink/occupied-path refusal, exact input-size success and one-byte-over failure.
Published content is checked byte-for-byte against the compact serializer.
Node syntax and diff checks pass. No emulator/browser run, workflow or baseline
change occurred; observer implementation and synthetic execution remain next.

### Authored normal-input observer checkpoint

`observe-fe7-promotion.mjs` now implements the two-case package without workflow
wiring. Discovery is part of the first case, so every controlled discovery setup
write appears in that case's exact setup record. At most eight command offsets
and four A presses per candidate are tried from restored private checkpoints.
A changed class without sampled action0x17/actor/slot identity is rejected.
The last pre-A anchor must reconstruct exactly through its recorded normal keys.
Both cases independently reload the same original baseline and retain all
cancellation/confirmation inputs, derived timelines and replay results.

Only approved setup fields are written, before normal input. Confirmation sends
one A, samples4800 released frames, then an actual240-frame no-input interval.
Cancellation uses at most four B presses. Both branches require selecting a
different unended ally and B-cancelling back to an unchanged persistent world.
The observer has no isolated-call, screenshot, export/import-save or game-save
path. Failed branches keep their exact finite stage and completed bounded facts;
no missing result is filled in. A raw/oversized/invalid report is not published.

Twenty-five promotion tests now pass, including a fully synthetic key-driven
session completing both cases and all four branches each, direct-write accounting,
missing mounted fixture, wrong action identity, mutating cancellation, failed map
control and replay drift. This synthetic session is a test double, **not FE7
execution evidence**. The complete existing report/gate suite passes179/179,
with no skips. All four package modules pass Node syntax and diff checks.

Review also corrected the reader to accept source-backed globals in either
EWRAM or IWRAM, while the four unit slots remain individually pinned. Completed
schema proofs now bind the240-frame interval to the actual NONE input and require
both cases' original worlds to match. No schema size or fixture predicate was
relaxed, and actual currentHP/ended/HAS_MOVED remain unprescribed observations.

The package is ready for the parent's code/schema/security review. There is no
actual decoded unit/item pair or promotion outcome yet. The ninth job, baseline
invalidation, exact-head private run and artifact review remain parent-owned
pending steps. All previously deferred cases and live promotion guards remain.

### Pre-wiring review correction: chronology and selection visibility

An independent review reproduced a real validator gap: moving both first changed-
class timeline samples to frame320 still passed while snapshots claimed promotion
at settledFrame73/stableFrame313. The regression first failed with a missing
expected exception. It now passes. Capture emits explicit samples at settlement,
stability and map-control selection; validation reconciles their actual actor/
context values, binds `firstApplicationFrame` to the first changed-class sample,
and requires item-action identity no later than that application. Every recorded
actor value inside the claimed240-frame stable interval must agree, including
change-and-revert pulses. Complete branches also prohibit later actor drift.

The source independently establishes that HIDDEN is not caused by distance moved.
[UnitBeginAction080180EC](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13648)
unconditionally sets flag0x01 while recording the origin and zero movement.
PlayerPhase_IdleLoop's ordinary selection branch0801C394 calls it **before** a
destination is selected. [Selection handling0801C6C8](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L22853)
clears that bit on B at0801C7FC; command Back through0801CA38/0801C9BC may return
to the hidden movement-selection state first. These local source facts do not
claim an instruction-order trace or an actual zero-move runtime observation.

The old whole-world command equality was therefore overrestrictive. New
`commandWorld`, actual `preCommit` and `mapControl.selectionWorld` retain all
observed flags. Only the selected unit's HIDDEN difference is permitted at those
selection boundaries; stats, ranks, inventory, other flags, other units, phase,
turn and RNG remain exact. Cancellation must restore the complete pre-selection
`before` world, including HIDDEN=false. It is not enough to match a still-hidden
pre-confirmation anchor. The synthetic key-driven session now models visibility
set/clear instead of masking this source behavior.

Twenty-nine promotion tests pass, including missing/contradictory boundary samples,
inside-interval pulses, map-context mismatch, visibility restoration and protected
non-selection flags. A simulated pulse remains a valid partial with captured facts
and no claimed stable result. Actual HP/ended/HAS_MOVED remain unprescribed.
Node syntax and diff checks pass. CLI/path review findings are still pending in
this checkpoint; ninth-job wiring remains blocked, and no emulator was run.

### Pre-wiring review correction: publication paths and CLI errors

Four additional adversarial regressions first failed: input and output
`alias/../` paths traversing symlink ancestors despite lexical path checks,
rejected raw fields echoed by the publisher CLI, and rejected reference content
echoed by observer preflight. All four now pass.

The publisher rejects parent-traversal components before normalization and uses
the same canonical paths for every check, read, mkdir and exclusive write. It
rechecks symlinks after directory creation and retains the exact basename,
empty-directory, one-file and262144-byte boundaries. Both CLI entry points now
catch failures with a fixed message and nonzero exit status. Neither prints an
exception object, message, stack or rejected path/payload. Valid bounded partial
capture output remains publishable; the finite error boundary does not convert
it to success or remove it.

Subprocess tests verify unknown raw fields, malformed JSON, preflight and
serialization failures using a harmless sentinel. No rejected sentinel reaches
stdout/stderr. Additional tests verify valid partial capture/publication and
canonical I/O with harmless dot components. All36 promotion tests and the entire
report/gate suite190/190 pass with no skips; all four module syntax checks and
diff checks pass. The subprocesses use synthetic files and injected serialization,
not an emulator/browser. Workflow and accepted baseline remain unchanged.

The three required review findings are fixed, and the separate source-established
HIDDEN correction is retained above. Parent/reviewer acceptance is still required
before ninth-job wiring; no actual promotion observation is claimed.

### Pre-wiring witness correction: prove a new ally selection

Re-review supplied a no-op witness that still passed: the ally was already the
active/subject context at the settled and stable samples, selectionWorld kept
HIDDEN=false, and A/B changed nothing. The exact regression was reproduced as a
missing expected exception before this correction.

Map-control proof now captures `beforeSelectionWorld` immediately before A and
requires exact equality with the stable world. The selected control ally must
then show the source-established HIDDEN=false→true change, with all other fields
unchanged, followed by exact B restoration to the original stable world. Explicit
pre-A and post-A timeline samples reconcile those boundary snapshots. A stale
active pointer is not evidence; it is harmless only when this fresh, independently
observed visibility transition proves that A actually selected the ally.

The main promotion actor's command/pre-confirmation visibility still records its
actual value under the narrow selection-only rule. No global flag normalization,
fixture predicate, byte cap, CLI boundary or partial-stage rule was relaxed.
A synthetic stale-pointer/no-op A now produces a valid partial at `confirm`, not
completed map-control evidence. Adversarial tests also reject an already-hidden
pre-A ally, absent visibility change, omitted boundary and failed B restoration.

All40 promotion tests and194/194 aggregate report/gate tests pass, plus all four
module syntax checks and diff checks. The larger synthetic serialization fixture
hit the operating system's single-argument size limit in one test; passing that
fixture through stdin corrected the harness without changing publication limits.
No emulator/browser execution or workflow/baseline change occurred. Independent
re-review remains the next gate before any ninth-job wiring.

### Reviewed ninth-job wiring checkpoint

The parent authorized the isolated workflow extension after independent review
confirmed the chronology, transient HIDDEN handling, path/I/O consistency,
finite CLI errors and genuine map-control witness fixes. `observe-promotion`
now implements the exact job proposed above; the eight earlier observer job
definitions remain unchanged. The gate and force-marker guidance now require
nine actual successful observers for final reference acceptance. The old
eight-job baseline is disabled by resetting all three accepted fields to `null`.

The new job has only the existing private same-repository guard, read-only
contents, non-persisted credentials, original pinned inputs/tools, one exact
262144-byte sanitized JSON output, three-day retention and unconditional cleanup.
Schema validation and publication still permit truthful bounded partial reports,
while the observer's nonzero outcome remains a failed/incomplete job. Wiring does
not widen setup writes, fixture predicates or input bounds. No game runtime,
source read, instruction-order claim or actual game-save proof is added.

Validation: **201/201 report/gate tests pass** (129 report and72 gate), no skips.
The pre-existing artifact allowlist initially rejected the ninth job, then passed
with the sole promotion entry and updated counts. Adversarial workflow checks
cover security expansion, multi/raw-file outputs, cleanup and partial-error
masking. Syntax, YAML parse and diff checks pass; all eight prior observer job
blocks compare byte-for-byte unchanged. No local emulator/browser execution. The first private run may legitimately
report a bounded fixture or input-stage blocker; preserve it without fabricating
completion or adding new inputs. See [CI acceptance guidance](fe7-reference-ci.md).

### First actual private promotion checkpoint

Run42449482362, promotion job128635621640, completed both cases with exact
cancellation/confirmation replay. The154046-byte single sanitized artifact is
retained byte-identically with its provenance and sampled stages in the
[actual observation record](fe7-promotion-runtime-observations-2026-11-08.md).
CurrentHP stays18 and23 respectively as maxHP23→25. The real item is consumed
once, ranks/stats apply once, and later settled flags are ended/HAS_MOVED true
and HIDDEN false. Actual fresh ally selection and exact B restoration prove map
control. No material observer change, widened bounds or local execution was needed.

Validation:42 promotion checks and203 aggregate report/gate checks pass, with no
skips. Two artifact-backed regressions separately pin the exact report identity,
material effects and sampled real-unit versus battle-copy/finalization stages.
All broader exception, event, game-save and live transaction gates remain named
in the observation record. Next: reviewed shared atomic application design.
