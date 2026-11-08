# Bounded FE7 progression observation

## Verified layout and next executable package

The original progression contract listed field recovery as unfinished. The exact
pinned [include/unit.h](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/unit.h)
was inspected on November 8. Its Git blob is
`c5188e85f98e4b68c942ec41907662964a0d4e4d`.

Its explicit structure annotations establish:

- `Unit`: level at `0x08`, EXP at `0x09`, unit ID at `0x0b`, flags at `0x0c`,
  maximum/current HP at `0x12`/`0x13`, POW/SKL/SPD/DEF/RES/LCK at `0x14..0x19`,
  five inventory words at `0x1e`, and eight unsigned WEXP slots at `0x28..0x2f`.
- `PInfo`: character ID at `0x04`; HP/POW/SKL/SPD/DEF/RES/LCK growth fields at
  `0x1c..0x22`. These are personal static growth data, not effective-growth
  policy, class contribution, roll order, caps or RNG-consumption evidence.
- `JInfo`: class ID at `0x04`; declared cap/growth/promotion fields also exist,
  but this bounded observer does not extract or apply them.

No offset is inferred from an FE8 layout. WEXP stays an eight-slot numeric array:
the header does not establish weapon-category order, rank thresholds or reward
formulas. POW is one field; the observer does not manufacture separate STR/MAG
rolls. The existing verified unit lookup, cursor and battle-hit readers supply
addresses already used by the original 23-check and 30-check observers. There
are no new ROM-function calls or copied game routines.

## Authored observer, not executed evidence

`tools/reference/observe-fe7-progression.mjs` runs four bounded cases from the
existing generated `observed-baseline` state:

1. Normal melee using the original demonstrated attacker/defender input route.
2. Cancel the same forecast with B; progression and inventory must be unchanged.
3. The same melee after explicitly setting only the defender's current HP to 1.
4. The same melee after explicitly setting only the attacker's current EXP to 99.

Controlled setup records field, unit, old and new numeric value. All subsequent
movement, command selection, weapon selection and confirmation use normal key
input. Reports include each key and settling interval. `before`, `forecast`,
`after` and `replayAfter` snapshots preserve unit/character/class identity,
level, EXP, all numeric WEXP slots, HP/core stats, personal growth data, ended/dead
flags and the five inventory slots. Actual sampled strike miss/damage facts
remain separate from EXP/WEXP observations. No reward formula is assumed.

The decoder intentionally excludes coordinates from progression snapshots;
ordinary movement must leave these selected fields unchanged. Forecasts are
compared against `before`. Confirmation settles for 1800 frames, then checks a
second sample after 240 more frames. Normal combat must have ended the actor
and left actual strike facts. Replaying from the same pre-confirmation state
must reproduce the exact final progression snapshot. The 99-EXP case is a
threshold candidate whose observed values require review, not an assertion that
an unverified formula awards a particular amount or guarantees a level-up.

Runtime assertions fail the case as `probe-error` and make the report partial.
A failed or pending run is not progression acceptance. Full miss/zero-damage,
staff, class/level/boss modifiers, growth/cap/RNG policies, WEXP rank/category
interpretation, promotion and campaign persistence remain separate packages.

## Publication boundary and CI commands

The standalone `progression-report.mjs` validator accepts only exact derived
fields, bounded arrays and the exact ROM/emulator/layout pins. It rejects raw
state, byte buffers, source, screenshots, logs, unknown fields, mismatched replay,
changed forecasts and incomplete runs labeled complete. Output is one sanitized
`fe7-progression-observations.json`, at most 128 KiB, in a fresh empty nonsymlink
directory. Existing observation manifests and Take modules are unchanged.

After the existing private runner builds the pinned driver and runs the original
observer to regenerate its verified baseline:

```
node --test tools/reference/progression-report.test.mjs
node tools/reference/observe-fe7-progression.mjs reference-roms/fe7-us.gba
node tools/reference/progression-report.mjs .local-reference/fe7-us/progression-observations.json progression-report/fe7-progression-observations.json
```

The private same-repository reference workflow now has an independent progression
job with these commands and the exact one-file artifact path. It uploads only
the sanitized report, never the raw `.local-reference` tree, states, screenshots
or ROMs. Take and progression failures do not skip one another.
A later consumer should inspect `status`, per-case failures, provenance and real
before/after facts before deriving policies or creating reference comparisons.

## Actual validation

Seven new synthetic decoder/sanitizer/publisher tests pass, including numeric
field mapping, original single-POW growth, nested raw-data rejection, provenance
pins, cancellation/replay consistency, partial reports and safe one-file output.
Both new JavaScript modules pass Node syntax checks; whitespace checks pass.
No local emulator/browser run was attempted. The workspace lacks the generated
baseline/ROM/driver; the already authorized private CI runner owns execution.
The private workflow is wired, but no actual progression run is claimed yet.
Shared game rules, old saves and runtime assets are unchanged.


### Exact serialized-size correction

Both observation capture and artifact publication now call the same validated
compact serializer. The unchanged 128 KiB limit includes the trailing newline.
This prevents pretty-printing from expanding an accepted compact report beyond
the publisher's input limit, as occurred in the separate Take v2 pipeline.

Nine progression tests now pass, including a synthetic report exactly at the
byte cap that is actually published and reread unchanged, plus a one-byte-over
rejection. Normal publication also asserts exact compact content and bounded
file bytes. Observer/validator syntax and whitespace checks pass. This correction
is not a fresh progression emulator result; the independent private progression
job still supplies the actual execution evidence. No Take files, workflow or
shared rules were edited in this follow-up.

### First actual private run and lethal-reader correction

Run [42429876293](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42429876293)
at branch head `9a781d74ae39c61387a3abee33600a9b98d5e103` completed the original
23-check baseline and produced a sanitized **partial** progression report.
The report records PR merge source `b026eb14e2be50f49d73bc3407fe2cae09538ad2`;
its SHA-256 is `40489094b938eebfc7973c5c58e8ec6d19262f6aeaf599ce530fa9e29a35d9bb`.
[Sanitized artifact 13596743552](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42429876293/artifacts/13596743552)
contains exactly that derived JSON, not raw emulator files.

Three cases completed their exact state replay:

- Normal melee: attacker unit 3, character 25, class 40, level 2, EXP 0→10;
  WEXP slot 0 changes 31→32. Its item 1 goes from 46 to 45 uses. One hit deals
  10; the defender counter deals 5. Attacker current HP ends at 18/23.
- Cancel: the sampled level/EXP/WEXP/stats/inventory/flags remain unchanged.
- Controlled 99 EXP: the same exchange changes level 2/EXP 99 to level 3/EXP 9.
  Maximum HP changes 23→24, DEF 7→8, RES 0→1 and LCK 3→4. Current HP ends 18,
  not automatically raised with maximum HP. WEXP slot 0 again changes 31→32.
  These are that one replay's factual gains, not a guaranteed growth policy.

The defender is unit 135, character 62, class 57, level 1, EXP 255, item 31.
In the normal/threshold cases its counter uses decrease 45→44 while its WEXP
slot 2 remains 31. No category interpretation or universal reward formula is
established by these samples.

The controlled lethal-target case reaches confirmation but fails before storing
its completed result sample or replay. The old generic catch does not identify
whether the first read or subsequent stability assertion failed. One concrete
reader assumption is now corrected: `Unit.pinfo == NULL` denotes a vacant slot
in the pinned source's unit iteration contract. A defeated enemy may no longer
have a live character/class structure to dereference. Schema v2 therefore permits
an explicit `{ id, vacant: true }` target after the lethal case; it never copies
old EXP/stats forward or fabricates zero-valued progression. Live malformed
pointers and mismatched unit IDs still fail. No prior report is rewritten.

A vacant target is accepted only with actual nonmiss attacker strike damage
covering its precombat HP, an ended live attacker, and byte-equivalent sampled
replay. Before/forecast samples must contain both live units. The 240-frame
stability comparison remains unchanged. Bounded named failure stages now locate
any remaining failure without uploading exception strings, raw pointers or logs.
This repair still requires a new private run; it does not claim the cleared-slot
hypothesis is proven or that the lethal EXP/WEXP result is known.

Twelve progression tests pass, including cleared-slot decoding without ROM
reads, malformed-pointer rejection, vacant-target proof requirements, exact
replay, named failure stages and unchanged validation of the actual historical
partial report. Node syntax and whitespace checks pass. No local emulator retry,
new source input, workflow change, shared formula or runtime-rule edit occurred.

### Four-case confirmation and source-policy inputs

The corrected observer passes all four cases in private
[run 42430257719](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42430257719),
progression job `128577361741`, branch head
`f683558634c4d634cbe38b8ab2e60c7ee650f404`.
The sanitized v2 report records PR merge source
`a7835d0af1e64ade9f6aff099bc9d3adc006c7d1` and SHA-256
`8d6ef9daebb8df33356e5d7fcd095e98db3baa08572a4b918b21e3b970560160`.
[Artifact 13597018269](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42430257719/artifacts/13597018269)
contains only the derived JSON. All four final snapshots exactly match replay.

The normal, cancel and 99-EXP results repeat the earlier three successful cases.
The lethal sample now proves one nonmiss attacker hit for 1 against controlled
1 HP; unit 135 becomes a vacant slot. The attacker remains level 2, gains
EXP 0→30 and WEXP slot 0 from 31→33, spends one item-1 use (46→45), ends its
turn and retains 23/23 HP. There is no counter strike. The absent defender is
reported honestly, not replaced with invented post-death stats.

These four sampled outcomes do not establish the general formula. In particular,
source-based EXP calculation needs the class's power divisor and relevant
attributes; deriving a convenient divisor backwards from the observed +10 would
not be independent verification.

The next schema-v3 capture therefore adds only fields explicitly defined by the
same pinned `include/unit.h`: signed `JInfo.power_level` at `0x1a`, and promoted,
boss, thief and assassin booleans from combined PInfo/JInfo attributes at
`0x28` (bits 8, 15, 3 and 25 respectively). It does not export raw attribute words
or assume any class power. The reader requests exactly `0x2c` bytes of each
trusted definition solely to extract these facts. Zero/negative power remains
an observed value; the observer does not turn it into a valid reward divisor.

The same four input cases and exact replay/stability gates remain unchanged.
Historical v1/v2 report validation is preserved. Fourteen progression tests pass,
including signed metadata decoding, combined character/class flags, required
metadata, unknown-field rejection and old-schema boundaries. Both real prior
reports validate with the new sanitizer. Node syntax and whitespace checks pass.
Schema-v3 metadata requires the next actual private run before source-policy
fixtures can use it; it was not retroactively added to the successful v2 report.

### Rich metadata accepted on the private runner

Run [42430912304](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42430912304),
progression job `128579378549`, succeeded at branch head `8500551501fc8016fc1dc15aad599934dfa2c778`.
Artifact `13597432608` contains only the schema-v3 sanitized report. Its JSON
SHA256 is `3c08aa50cffc15589f02cac032e46b2c28370e480ca94a9b9b2c8574aae51cb6`.
The strict validator passes all four observed cases and exact replays. Actor3
and target135 both have classPower3, and combined promoted/boss/thief/assassin
flags are all false. The previously recorded EXP/WEXP/stat results are unchanged.
These are actual sampled metadata, not a divisor inferred from the EXP result.
Item-specific WEXP, class-base rank and further reward eligibility metadata
remain outside this observation; full reward-policy acceptance is not implied.

## Isolated growth/RNG checkpoint package (authored, not executed)

The normal-input driver supports bounded frame stepping, memory reads/writes
and isolated ROM calls. It has no PC breakpoint/trace command. Whole-battle RNG
snapshots cannot isolate level-up draws. A separate observer therefore uses the
existing isolated-call path and does **not** claim it traced normal play.

New modules: `observe-fe7-progression-growth.mjs`,
`progression-growth-report.mjs`, and `progression-growth-report.test.mjs`.
They leave the ordinary four-case observer and game runtime unchanged.

Verified sources at the same pinned commit:

- `asm/code.s`, blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`: growth entry
  `08029660`, one BattleUnit pointer argument; EXP9, level8, status0xc,
  growth results0x73..0x79; cap helper `08029970` reads the actual `GetUnit(id)`
  slot. `BattleApplyExpGains` establishes actor address `0203a3f0`.
- `asm/code_1.s`, blob `5967caa0d4a332d30ff0f5daa096c95fc452fb00`:
  `NextRN08000be0` reads three unsigned16 words at `03000000`,2,4;
  `RandNext_10008000e04` scales its returned raw16 by100/65536.
- The already verified unit/PInfo/JInfo layout supplies unit fields, seven
  personal growth bytes and five class stat caps. HP60/player and LCK30 are
  explicit constants in the cap helper, not imported FE8 defaults.

Each of five probes reloads the original baseline. It copies unit3 to a
zero-initialized battle record, sets EXP100 and controlled growth boost state,
and points its PInfo to disposable RAM `0203f000` containing a private local
copy with explicit replacement growth rates. This address is chosen scratch
storage, not a claimed recovered game structure. ROM bytes are never modified
or published. The capped probe changes the real unit3 stat fields too, because
the cap helper reads that slot; all cases are discarded on the next reload.
No normal input resumes after an isolated call.

Cases: all-zero rates; all100 rates; all100 rates at every cap; an initial
seven-roll failure followed by first retry HP success; zero base rates with
boost active, where all first seven rolls fail even+5 and a later roll is below5.
The latter distinguishes base-rate retries from incorrectly reapplying the boost.
A bounded source-backed seed search picks explicit three-word states with those
properties. It never converts the engine's synthetic uint32 RNG into FE7 state.

Capture samples directly before/after the growth call, then reloads and repeats
it for exact replay. A separate reload invokes the actual ROM NextRN21 times,
recording only numeric returned raw16, scaled percent and three-word states.
A unique stream state must match the post-growth state, proving bounded draw
consumption independently from a guessed reward formula. All returned draws
are also checked against the pinned recurrence. This observes isolated behavior;
it is not an instruction-level trace assigning each internal call to a stat.

The strict standalone report requires exact keys, provenance, seed/setup,
replay, transition stream and unique count proof. It uses the same128KiB compact
byte limit including newline and a fresh one-file directory. Partial errors
retain only bounded stage enums; raw source, RAM, logs, screenshots and states
are never artifact candidates. Synthetic tests cover recurrence, distinguishing
seeds, rejection boundaries, partial handling and actual compact file publication.
Twenty progression tests pass (14 ordinary +6 isolated); syntax checks pass.
No isolated growth observation has executed yet.

Parent-owned CI integration, after baseline generation, should run:

```
node --test tools/reference/progression*-report.test.mjs
node tools/reference/observe-fe7-progression-growth.mjs reference-roms/fe7-us.gba
node tools/reference/progression-growth-report.mjs .local-reference/fe7-us/progression-growth-observations.json progression-growth-report/fe7-progression-growth-observations.json
```

Upload only that one sanitized JSON in a separate private artifact. The next
gate is a real successful runner report, review of each gain vector and unique
draw count against source, then independent policy comparisons. Normal-input
per-routine tracing, red-unit caps, level20 behavior and more growth-rate cases
remain unclaimed. No campaign defaults or existing random engine changed here.

### Isolated growth CI wiring

The package is now wired as the fifth independent private mechanics job,
`observe-progression-growth`. It recreates the pinned baseline, runs only the
isolated probe, validates even a bounded partial capture, uploads only
`progression-growth-report/fe7-progression-growth-observations.json` after
sanitizer success, then removes ephemeral local inputs. No job depends on the
others, and `cancel-in-progress: false` remains unchanged. The exact per-job
artifact allowlist includes this one path/name pair, with no wildcard expansion.
All45 reference report tests pass, and YAML parsing confirms five independent
jobs with cancellation disabled. Runner execution is still pending.

For actual combat WEXP comparison, the remaining source-backed capture inputs
are the battle WEXP counter0x7b, post-resolution weapon0x48 and its item-table
WEXP0x20, plus class base weapon ranks0x2c..0x33. Do not reverse-solve these from
observed+1/+2. Full EXP comparisons additionally need finalBoss combined
attribute0x01000000 and positive-damage battle flag0x7c. These metadata are not
silently assumed by the isolated growth job and do not block its execution.

### Actual isolated growth execution accepted

Run [42432309864](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42432309864),
job `128583682222`, succeeded at branch head
`6b4463260e231ac5f3a0e9f51c2dd4edc755229f` (report PR merge source
`0fdf9479fcf46bdda9df8e910d83e65f200cfe79`). Artifact `13598091186` contains only
the sanitized growth report. JSON SHA256:
`5897ff7976ffeb17c7f38d27d7dbe3d0bcdf4a8dffb83cf8a46a3d393e14e9c2`.
All five probes pass the strict validator, exact growth replay and unique RNG
state-match proof. Each separately sampled21-return NextRN stream matches the
pinned three-word recurrence. Actual results, in HP/POW/SKL/SPD/DEF/RES/LCK order:

- Zero rates:21 draws, gains `[0,0,0,0,0,0,0]`.
- All100:7 draws, gains `[1,1,1,1,1,1,1]`.
- All100 at caps:7 draws, gains `[0,0,0,0,0,0,0]`.
- First-retry success:8 draws, gains `[1,0,0,0,0,0,0]`.
- Boosted zero base rates:21 draws, gains `[0,0,0,0,0,0,0]`.

The common controlled initial state is `[1,9029,43981]`. Its first seven
percent draws are49,30,82,28,81,60,59; the eighth is11, and the fourteenth is4.
Thus the retry-HP case terminates after the eighth draw, while boosted-zero
continues through21 despite a retry draw below5. All records advance level2→3
and EXP100→0. The isolated routine leaves HP/maxHP fields unchanged and writes
separate gain fields; normal combat's actual HP/maxHP application remains the
separate already recorded99-EXP case.

This establishes the sampled isolated cap/retry/consumption behavior with actual
ROM execution, not merely an authored expectation. It does not imply a normal
input instruction trace, complete RNG equivalence across all seeds, red-unit
caps, every retry position, or staff/promotion acceptance. Next: independent
source-policy comparisons using these recorded inputs, and capture missing
combat reward metadata without inferring values from observed totals.

`tests/progression/recordedGrowth.test.ts` now compares the pure growth helper
against all five actual sanitized gain vectors, recorded draw counts and exact
post-growth three-word RNG states. Its test-only pinned recurrence independently
reproduces all21 separately observed ROM NextRN returns. Six recorded-evidence
tests and TypeScript checking pass. The fixture explicitly distinguishes target
branch head`6b4463260e231ac5f3a0e9f51c2dd4edc755229f` from GitHub's executed
synthetic PR merge`0fdf9479fcf46bdda9df8e910d83e65f200cfe79`; neither is substituted
for the other. This test does not wire that RNG into any live campaign.

## Schema-v4 known-combat reward metadata (authored, execution pending)

The same four normal-input combat/cancel cases now additionally capture reward
metadata at forecast, after resolution and exact replay. Both unit progression
and reward metadata must remain identical over the extra240-frame settled check
and match the replay. No new staff navigation or game-rule application is added.

`progression-reward-metadata.mjs` derives only named bounded facts from the
pinned `asm/code.s` blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`:

- Each battle record's signed WEXP counter0x7b, category0x50, current numeric
  ranks0x28..0x2f and class base ranks0x2c..0x33. They are not inferred from hits.
- Actual post-use weapon0x48, including item ID, remaining uses, item kind and
  item WEXP. `GetItemKind0801725c` and `func_08017494` establish item-table base
  `08be222c`, stride36, kind byte7 and WEXP byte0x20. Empty weapon kind is255;
  WEXP still reads item0's table value, never an invented zero-item default.
- Combined final-boss attribute0x01000000, actual positive-damage marker0x7c,
  signed usable-weapon level0x52, weapon/staff attribute mask5 and WEXP-excluded
  mask0x440 from battle attributes0x4c.
- Play reward-disable flag0x80, battle-config special-WEXP flag0x20 and
  gBmStatus reward-disable flag0x40. The latter pointer is read from both exact
  source literals08029658 and08029b64 and checked equal and within RAM; its
  address is not guessed from another Fire Emblem game.
- A named silencer-hit flag from the first seven battle-hit halfwords bit0x800,
  matching the source scan. It is not a claim that the actor is an assassin.

The report retains v1-v3 compatibility while requiring v4's exact new source
blob and reward fields. Nested raw fields, missing metadata, invalid signed
counts, altered pins and mismatched reward replay fail closed. No raw attributes,
ROM tables, pointers or source are published. The128KiB compact cap and existing
single-file private artifact boundary are unchanged. Fifty reference report
tests pass (including three new v4 tests); observer syntax and diff checks pass.

The next runner result must establish whether these scratch battle records
remain available at every existing capture boundary, including cancel/death.
No v4 actual values or full WEXP/kill-EXP comparison is claimed before that run.
Successful staff/miss/EXP255/promoted/last-use observations remain a separate
package after known-combat metadata acceptance.

### V4 real capture and narrow cancellation-reader repair

Run42433023699/job128585856312 at target head
`28e8bf2f3f165374a959e8db8323515948e558a5` executed synthetic PR merge
`6d6a948b274e03d819cf5f0dbb7a6ae1177cb66c`. Its sanitized artifact13598561224
(JSON SHA256`18af48542ea0ff043ea28dc91185a1446ff8b317badaa56d1d21801358ec2bdf`)
is partial: melee, lethal-target and EXP99 all pass full settled reward metadata
and exact replay; cancel fails at first-result while reading transient battle
metadata. The bounded error does not identify which pointer failed, so a cleared
preview record is a repair hypothesis, not a claimed observed pointer value.

Actual three-case fields: actor item1 WEXP-per-count1; category0; class bases
`[1,1,0,0,0,0,0,0]`; normal/EXP99 counter1 and lethal counter2. Both units have
finalBossfalse; play/bm disable flags, special battle flag, excluded weapon and
silencer flag are false. The actor's positive-damage marker is true. Target
positive-damage is true normally and false when killed before countering. The
battle record already holds simulated post-use facts at forecast; this scratch
state must not be mistaken for committed unit progression.

Schema-v5 allows only an explicitly NULL character pointer in an after/replay
cancel battle slot, reporting `{battleSlot, vacant:true}` without invented unit
identity or carried-forward rewards. Live-unit cancellation still requires exact
before/after equality; settled scratch state and replay must still match. Other
invalid pointers and any vacant combat/forecast record remain errors. A new
regression verifies these boundaries. Eighteen ordinary progression report tests
pass; no v5 runtime success is claimed yet. This repairs observation, not rules.

`tests/progression/recordedCombatRewards.test.ts` now compares only those three
successful v4 combat cases. Full ordinary EXP awards and level transitions use
captured positive-damage/final-boss/silencer facts; WEXP uses captured counter,
post-use item WEXP, class bases and explicit source eligibility fields. No
counter is reverse-solved from totals. The fixture identifies the partial report,
failed cancellation exclusion, target head and executed synthetic PR merge.
Six new comparisons pass; together with recorded growth,12 recorded tests pass,
and TypeScript checking passes. No failed case is upgraded to acceptance.

### Cancellation diagnosis remains open after v5 run

Run42433821263 at target`cc0d7346575ef6918f78161439413500cab82c08`
(executed PR merge`228216e0107a4d598ea8758a8c40790df95abe7c`) again records three
successful combat cases and a cancellation first-result failure. Artifact
13598663070 JSON SHA256`7165462642ca5c9469edf18a6ac2e2491ff83cdddc84ee14d1bda28b97d8c57c`.
Allowing only NULL character-pointer cancellation scratch slots did not resolve
it; no broader cancellation acceptance is claimed.

The reader now emits exact bounded diagnostic stage codes naming actor/target,
character/class and pointer classification null/RAM/other. No numeric pointer,
exception text or raw memory enters the report. All prior validity and replay
requirements are unchanged. Nineteen progression report tests pass, including
these diagnostic boundaries. NextCI should identify the failing table boundary
before any further reader handling; staff observation should not obscure this
remaining cancellation acceptance gate.

### Exact cancellation boundary identified and repaired

Diagnostic run42434341312 at target`23f314098a2d9c38c78eb40f03112847cd89fb4a`
(executed PR merge`662a29f76d2ad58613c10214c3b5cc679ad90b6b`) reports exactly
`reward-target-class-null` after cancellation. Artifact13598448478 JSON SHA256
`53da02ffe06a3da7d5bba9efe3d9e5a2f98f924165d3d532e13b8e0932ee39b0`.
The target character pointer passed its ROM-range check before this class-null
failure; the prior NULL-character hypothesis is not the observed failure.

Schema-v6 permits that exact unavailable target scratch class only after cancel,
recording `{battleSlot:"target",unavailable:"class-null"}`. It does not carry
forward class metadata, ranks or reward facts. Invalid character pointers,
actor class-null, forecast/combat class-null and mismatched replay still fail.
Live unit before/after cancellation equality and both settled/replayed scratch
states remain required. Twenty progression report tests and syntax/diff checks
pass. Actual v6 completion awaits the next private runner; other three combat
cases remain independently accepted from earlier reports.

## Next independent ordinary staff capture plan

Pinned source preparation is complete; no staff observer execution is claimed.
`DoItemAction0802d00c` dispatches item0x4a to
`DoItemHealStaffAction0802c324`. The latter reads action actor/target/slot at
`0203a85c+0xc/+0xd/+0x12`. `CanUnitUseStaff080163d4` requires the actual staff
attribute, usable status and numeric rank, but does not require replacing the
actor's class identity. `GetUnitItemHealAmount08016b68` supplies Heal base10
plus actual power, cap80; no healing formula will be accepted merely from menu
selection or animation.

Smallest controlled input setup:

- Reload the original baseline each candidate. Actor3 at15,9 and friendly4 at
  16,9 are adjacent in earlier sanitized observations; verify again in-run.
- Read item0x4a's actual table kind7, attributes8, maximum uses0x14, range0x19,
  unsigned per-use cost0x1a, required rank0x1c and WEXP0x20. Require staff
  attribute4 and supported adjacent range; do not hard-code those table values.
- Preserve actor character/class/coordinates. Explicitly record and patch only
  its staff numeric rank to the observed required minimum and first inventory
  item to Heal with table-provided uses. Keep target identity/position and set
  only target4 HP to maxHP−1. Ensure other allies are full HP.
- Candidate menu indices0..7 are exploratory, not assumed Staff positions.
  Reload the setup before every candidate; select actor, confirm zero movement,
  then bounded normal A/DOWN inputs. Accept only actual action actor3/target4/
  slot0 plus target healing and correct staff depletion. Record the complete
  candidate route and replay from its precommand state. Wrong command outcomes
  are discarded by reload, never treated as staff evidence.
- Start with normal Heal, EXP255 and last-use Heal (uses1). Capture pre-use item
  per-use cost separately from actual post-use item WEXP, actual battle counter,
  first-hit miss marker, rank/class bases, reward-disable flags and target HP.
  Compare settled live-unit and reward records and exact replay. Mounted Canto
  may follow, so action-consumption proof must not falsely demand endedtrue.
- Promoted Heal and miss-producing staff require separately verified setups;
  they are not represented by toggling an unrelated flag or inventing a menu.

Use a separate bounded compact sanitizer/artifact so unfinished staff discovery
cannot weaken or hide the four-case combat/cancellation acceptance. Existing
private runner inputs and ordinary normal-input execution remain the only path;
no local emulator/browser retry, new ROM, raw-state artifact or live rule change.

### Complete ordinary progression/cancellation acceptance

Run42434606931, artifact13598403825, is complete4/4 with schema6. Target head
`121cd7d2bfd017abb1a2e3c6931ca958665219a7` differs from executed synthetic PR
merge`10e87694281418e8e59ff40bdb66228e9c030868`. Sanitized JSON SHA256:
`21f0a62ce525176b8cfdc3aa84b0ba148bcbc5d8b190bfeae8a4753d268ead0f`.
Strict validation confirms ordinary combat and cancellation settled states,
full reward replay and unchanged live-unit cancellation. The exact unavailable
target scratch-class representation closes the reader gate without changing rules.

### Ordinary staff package authored, no execution yet

`observe-fe7-staff.mjs`, `staff-report.mjs` and `staff-report.test.mjs` implement
the separate three-case plan: Heal, EXP255 and last-use Heal. All item table
values are read from the pinned ROM. The observer verifies the baseline adjacent
actor3/target4 positions and full-HP other allies. It records every controlled
inventory/rank/HP/EXP change, preserving character/class identity. It selects
zero movement and explores at most eight menu indices, at most three A presses
each, saving exact key/settle input records. Every candidate reloads its anchor.

Selection alone is insufficient: actual action actor3/target4/slot0, effective
healing and exact item depletion must all hold. A selected route must preserve
identity/position and pass a240-frame settled check plus exact unit/action/reward
replay. Mounted Canto is permitted instead of demanding endedtrue. Pre-use cost
and actual post-use item WEXP are separate fields. Counter, class/current ranks,
miss and eligibility flags are recorded, not inferred from EXP/WEXP totals.

The new sanitizer accepts only bounded derived facts and explicit failure stages,
uses compact128KiB including newline, and writes exactly one fresh-directory
file. Six staff-specific synthetic tests pass; no local emulator/browser or
raw artifact capture was attempted. Existing combat/growth workflows and core
are unchanged. Parent-owned independent job should use the existing pinned
build/baseline, then:

```
node --test tools/reference/staff-report.test.mjs
node tools/reference/observe-fe7-staff.mjs reference-roms/fe7-us.gba
node tools/reference/staff-report.mjs .local-reference/fe7-us/staff-observations.json staff-report/fe7-staff-observations.json
```

Upload only that sanitized JSON after successful sanitizer, even when capture
is partial, and clean ephemeral input/output directories. Actual command-menu
route and first staff evidence await this private runner. No promoted/miss
fixture, staff formula acceptance or live runtime integration is implied.

### Staff private CI wiring

`observe-staff` is now the seventh independent private mechanics job. It retains
private/same-repository gating, contents-read permission, nonpersisted checkout
credentials, existing ROM SHA verification, exact pinned build and baseline.
Cancellation of earlier runs stays disabled. The job sanitizes bounded partial
reports but uploads only after sanitizer success, with the exact one-file path
`staff-report/fe7-staff-observations.json`; cleanup runs always. The exact per-job
allowlist adds only this path/artifact pair, with no wildcard widening. All71
reference report tests pass; YAML parsing confirms seven independent jobs,
unchanged cancellation and explicit cleanup. Actual staff execution is pending.

### Actual ordinary staff acceptance and recorded comparisons

Run42435197933/job128592435701 succeeded3/3. Target branch head
`bd14909fe520d2c3479dc6302ed496dbd9fca38a` executed synthetic PR merge
`d86a3b917ea8282b680bbc129ba9a93687fa7ca4`. Artifact13598892168 contains only the
sanitized staff report, JSON SHA256
`a626cea5412aeb052488d59dcb53aed462214d6b18b599a5cc30d4196c99ad67`.
Strict validation confirms actual actor3/target4/slot0, target healing, exact
staff depletion, settled unit/reward states and full normal-input replay.
All three selected menu candidate0 and then A/A/A; this is observed for these
controlled setups, not a general menu-index rule.

Actual Heal0x4a table fields: kind4, uses30, range0x11, cost-per-use20,
required rank1, WEXP-per-count2. Actor remains unpromoted; miss/play-disable/
bm-disable/excluded-weapon flags are false. Battle counter is1 in every case.

- Normal Heal: EXP0→11, staff rank1→3, staff30→29 uses.
- EXP255: EXP stays255, staff rank1→3, staff30→29 uses. EXP-disabled does not
  suppress this separately observed WEXP path.
- Last use: EXP0→11 but staff rank stays1. Actual post-use item is0, kind255,
  WEXP-per-count0, while battle reward category remains4. The depleted staff's
  former WEXP2 must not be silently reused.

`tests/progression/recordedStaff.test.ts` compares these recorded inputs against
the pure staff helpers. Seven comparisons pass and TypeScript checking passes.
No observer repair was needed. These are actual ordinary Heal observations;
promoted staff, miss-producing staff, other effects, repeated-use UI/persistence
and full live-game staff integration remain separate acceptance packages.
