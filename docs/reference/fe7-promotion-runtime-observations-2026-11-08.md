# Ordinary promotion: first actual bounded observation

## Identity and verification

The private [reference run42449482362](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42449482362),
[promotion job128635621640](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42449482362/job/128635621640),
completed its observer, sanitizer, artifact upload and cleanup successfully.
This is an actual CI observation, not a local emulator run or synthetic fixture.

- Published PR head: `8add7c2bca9a2c7d43eeb04cf743b6b7ec2ea8a7`.
- Base: `579d406960709f89bf8f4e47cb9ba03dbf2212e7`.
- Executed merge: `c2afbe058e961e27c365dbe566ffc345ec87c062`; its two parents
  were independently checked against that base/head pair.
- FE7 US, Eliwood Normal, scenario2, existing ROM SHA-1
  `c735fdbb9e8abe19e0c6a44708df19acc962e204`.
- mGBA0.10.5 source `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`.
- Artifact13604418624, `fe7-promotion-sanitized-observations`, compressed4055
  bytes. Archive SHA-256:
  `e8d8400a10973a19d38c2f1b8f8411ee191a44478f03c8e3d6d4b48a06b7c0c3`.
- Its sole file is `fe7-promotion-observations.json`,154046 bytes including the
  trailing newline, below262144. Exact compact serialization and the complete
  schema validate independently. JSON SHA-256:
  `37e3ccfbf7ca5bf822c935fb307e75755e99ea4f83bf77c75acbcdbe5aa40d93`.

The [retained sanitized report](fe7-promotion-accepted-observations.json) is byte
identical to that single artifact file. It contains bounded derived facts only.
The report keeps the pinned source identities, baseline and manifest digests.
No ROM, raw class lists, raw flags, memory dump, source archive, save, screenshot
or emulator log is retained here. This record accepts only the promotion sample;
the coordinator separately owns all-nine-job and final-head acceptance.

## Decoded fixture and normal inputs

Private decoding selected existing unit3, character25, class40 with fixed linked
target42, item100 (0x64), scenario2/default list. Actual decoded class membership
passed the source predicate at controlled signed level10. Combined CANTO
attribute was true and movement allowance7; this is not a named-class default.
The decoded item is kind9/effect26/maxUses1, nonweapon and breakable. Retained
items and promotion item have no HP bonus.

Setup changes only level2→10, EXP0→37, inventory insertion of one-use item100
at slot0 and, for `wounded`, HP23→18. Original items1/use46 and28/use20 are
retained behind it. The `full` case leaves original HP23 untouched. Every actual
write is recorded and reconstructs the setup exactly. No class/stat/rank/flag,
scenario, position or other-unit writes were added.

The first menu offset0 produced a different effect and was discarded by restoring
the command checkpoint. Offset1 found promotion: DOWN, A, A before the commit A.
The pre-commit route reconstructs exactly. Both cases run cancellation and
confirmation twice from that checkpoint. Each cancel/confirm branch pair is
identical, including inputs, snapshots, timeline and map-control witness.

## Actual results for this pair

- Real class40→42, level10→1 and EXP37→0.
- MaxHP23→25. Wounded currentHP18→18 and full currentHP23→23: neither case
  heals with the maxHP gain. The formerly full unit ends at23/25.
- POW7→8, SKL5→6, SPD7→8, DEF7→9, RES0→1; LCK stays3. These equal one
  source-backed core application, not two.
- Numeric ranks `[31,31,0,0,0,0,0,0]` become `[61,61,1,0,0,0,0,0]`, matching
  old-base subtraction plus new-base addition exactly once.
- The one-use item100 disappears. Items1/use46 and28/use20 retain order and
  uses, followed by three empty slots. No inventory restoration occurs.
- Settled real-unit flags: TURN_ENDED=true, HAS_MOVED=true, HIDDEN=false.
  Coordinates, carry/status projections, other units and the recorded three-word
  reference RNG remain unchanged. No prototype RNG identity is implied.
- Cancellation restores the entire pre-selection world, including the original
  class, stats, ranks, item, HP and HIDDEN=false. It does not merely return to
  the temporary hidden pre-commit anchor.

## Sampled stages are distinct

Frames are relative to each branch's first commit A. The observer samples once
per emulated frame; they are not instruction breakpoints or global scheduler proof.

1. Frame0: pre-commit actor is class40, HIDDEN=true, unended, HAS_MOVED=false.
2. Frame1: normal action identity0x17 is recorded for actor3/active3/slot0.
3. Frame5: the real unit first shows promoted class/stats/ranks, consumed item
   and HAS_MOVED=true, while still unended and hidden. In the same sample the
   promoted battle record is class42 and comparison record class40, but **both
   battle copies still contain item100**. Copying that inventory back would be
   wrong. This reinforces the source warning against blindly applying generic
   UpdateUnitFromBattle to an already-promoted real unit.
4. Frame1255: the real unit first shows TURN_ENDED=true and HIDDEN=false;
   HAS_MOVED remains true. This is a sampled later action-finalization change,
   not a claim about its exact instruction sequence.
5. Snapshots at4803 and5043 agree, with no recorded actor changes during the
   intervening240 released-input frames. An ordinary input then freshly selects
   ally1: HIDDEN false→true. B restores the exact stable world and hidden=false.
   This proves returned map control rather than relying on a stale active pointer.

There is no observed promoted-unit Canto movement here. Settled ended/HAS_MOVED
facts and the source predicate are consistent with no ordinary Canto continuation,
but no additional movement-mode behavior is claimed.

## Remaining contracts and validation

This closes sampled ordinary application, unchanged final currentHP, last-use
consumption/compaction, level/EXP/ranks, cancellation, later ended-state and exact
replay for this one decoded pair in two HP conditions. It does not establish
level9 rejection, other class/item or scenario3 eligibility, capped/over-max HP,
rank wrapping/251 boundaries, unbreakable/multi-use items, carrying/status
restrictions, event promotions, interruptions, all animation schedules or actual
game-save persistence. Private emulator checkpoint replay is not a game save.
The two save-format source contracts remain separate, including load-time healing.

No live promotion controller or schema was changed. Next work is a separately
reviewed atomic application design using explicit trusted metadata and existing
pure helpers, with unsupported eligibility/event/save paths still guarded.

Artifact/schema/material-fact regression tests are in
`tools/reference/promotion-report.test.mjs`. All42 promotion checks and203
aggregate report/gate checks pass, with no skips; syntax and diff checks pass.
These tests validate retained actual data, not a new emulator run. No local
emulator/browser execution.
