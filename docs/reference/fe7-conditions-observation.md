# FE7 conditions: bounded private observation package

## Initial authored checkpoint (historical)

Authored November 8, 2026. **Not executed against the reference ROM.** Ten
synthetic report/decoder/safety tests and both module syntax checks pass locally.
The original shared status guard remains unchanged. Parent must publish this
checkpoint and inspect the independent private reference job’s sanitized
report before considering a runtime rule change. No local emulator/browser retry,
new ROM, source dump, screenshot, state, or raw log was generated for this work.

## Verified source, not new runtime evidence

Public source: [StanHash/fe7_us at the pinned commit](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b).
Commit: `5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`.
Read and interpreted `include/unit.h` (blob
`c5188e85f98e4b68c942ec41907662964a0d4e4d`), `include/bm.h`
(`d7653a6ddd513832b938a1c7651c11fc2500ca0b`) and `asm/code.s`
(`3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`). No upstream
source content is included in the artifact or application.

- Unit status is the low nibble at offset 0x30; duration is the high nibble.
  Poison is status 1. HP/max HP are offsets 0x13/0x12.
- `SetUnitStatus` (080175E8) sets duration five for nonzero status and clears
  both nibbles for zero. This is a source candidate, not observed application
  of a poison weapon.
- `func_08018300` decrements current-faction unit duration, enlisting expiry
  when it becomes zero. Its flag filter is 0001002C.
- `GetTerrainHealAmount` (08019B20) reads the signed-byte table at 08BE47C4;
  `DoesTerrainHealStatus` (08019B30) reads the table at 08BE4805.
- `func_080242E8` builds current-faction terrain targets, computes damaged-unit
  healing using integer division of max HP times table percentage by 100,
  and separately enlists status cure targets.
- `func_080243BC` builds poison targets and uses `RandNext(3) + 1`.
  `func_08032FB0` starts the poison effect path; `func_08033014` applies its
  negative amount through `func_080327FC`. That shared commit path can invoke
  KillUnit at nonpositive HP. Do not assume poison has a one-HP floor.
- `func_080330A8`/`func_080330F4` process expired conditions. The source reading
  has **not** established a complete process-order contract between terrain,
  poison, and countdown. The observer measures transitions rather than calling
  any of these functions directly.

## Controlled setup and normal inputs

Run only using the already authorized FE7 US ROM, pinned mGBA build, existing
`startSession`, and a freshly produced `observed-baseline` state from the
original observer. Baseline assertions require chapter 12, player phase, turn 1.
The report binds baseline and historical-manifest SHA-256, ROM SHA-1, emulator
pin, source-layout pins, and CI head when supplied through GITHUB_SHA.

Each trial reloads the identical baseline and changes exactly three fields:
unit 1 HP to max(1, max HP minus five), its packed status/duration byte, and its
current map-cell terrain ID. Exported setup records old and new HP, status,
duration, and terrain ID. No faction, phase, turn, RNG, victory, death, unit
position, or engine function is injected.

Four trials: plain/no condition, plain/poison duration three, plain/poison
duration one, and table-selected healing-and-curing terrain/poison duration
three. Plain ID 1 comes from the pinned terrain header. For the final trial,
read 65 entries starting at each verified table (the first table spans 65 bytes
to the second), select the lowest index with signed healing percentage 1–100 and
nonzero signed cure flag, and record that ID/percentage/cure flag numerically.
This is **not** a claim that the chosen terrain is a fort. No raw table is
exported. Terrain identity/name, eligibility of every table index, and other
terrain types remain unproved.

A bounded map-menu search starts each candidate from the same plain/no-condition
setup, moves the actual cursor to (0,0), opens with A, tries zero through seven
Down presses and one or two A confirmations. It accepts a route only if actual
phase/turn changes. Discovery attempts use the identical three-field plain
setup described above; routeSearch records candidate counts and observed success.
No menu label or fixed End Turn slot is asserted without observation.

Each final trial first idles 240 frames, then follows the discovered normal-input
route and waits at most 2,400 further frames for unlocked player turn 2 to remain
stable for 120 frames. It repeats from baseline and requires an identical
change-only numerical timeline, including frame numbers. Sampling is every four
settle/idle frames and at input boundaries. Record chapter, phase, turn, lock,
unit 1 position/HP/condition/duration/ended/dead, and current terrain summary.

## Interpretation limits

A complete report proves only bounded reproducibility and the observed sampled
transitions. It does not automatically prove damage attribution, every possible
roll, natural poison acquisition, lethality, or the complete status system.
Enemy combat can also alter HP during a normal enemy phase. The plain control,
phase/lock/HP/position changes help compare this, but no battle actor trace is
claimed. If combat confounds attribution, do not implement a poison policy from
that trial. Updates within the same four-frame window cannot be ordered by this
report. A follow-up finer observer may be necessary. An unchanged synthetic
fixture passing the report validator is not FE7 acceptance evidence.

Partial/probe-error is explicit and exits nonzero; a partial report may preserve
bounded observations but cannot be promoted to complete. Failure before report
initialization (missing input or unreadable pinned interfaces) is a job failure
with no claim of evidence.

## Private CI integration and publication

After the original baseline observer, run:

```
node --test tools/reference/conditions-report.test.mjs
node tools/reference/observe-fe7-conditions.mjs "$REFERENCE_ROM"
node tools/reference/conditions-report.mjs \
  .local-reference/fe7-us/conditions-observations.json \
  artifacts/conditions/fe7-conditions-observations.json
```

Use a fresh empty artifact directory and upload exactly that JSON path, never
`.local-reference`, its parent, wildcard artifacts, raw stdout, screenshots,
source files, or savestates. Publisher strictly checks all nested fields,
provenance, case bounds, timeline bounds, deterministic replay and a 192 KiB cap;
it rejects input symlinks, wrong filenames and nonempty output directories.
As in the other reference jobs, pin and scope the runner dependencies, use a
private artifact with short retention, and update the workflow artifact guard
for the additional exact JSON path. Do not treat this package as permission to
expose the ROM or change private CI secrets.

## Next gate

Publish this scoped checkpoint and run independent CI. Inspect route discovery,
all four replayed timelines and the setup provenance. Resolve any ambiguous
within-sample ordering or combat attribution before proposing a narrowly bounded
status policy. Shared status gameplay stays unsupported meanwhile.

## Independent workflow wiring checkpoint

The workflow now has a third independent `observe-conditions` job, preserving
Take and progression jobs unchanged. It uses the same private/same-repository
guard, disabled checkout credentials, pinned emulator builder, verified existing
ROM hash, regenerated baseline, 30-minute bound and three-day retention. Upload
is gated on sanitizer success and names only the exact conditions JSON above;
cleanup runs even on failure. The per-job upload allowlist includes all three
jobs and rejects additional uploads or paths. All three report suites pass
**34/34** local tests, including conditions near-cap compact encoding with its
newline. YAML parses and exposes exactly the intended three jobs. Actual reference
execution and observation interpretation remain pending private CI publication.

## First actual conditions run and bounded recovery

Private run [42430912304](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42430912304),
head `8500551501fc8016fc1dc15aad599934dfa2c778`, job 128579378588,
produced sanitized artifact 13596914957. Its single JSON was inspected, not raw
emulator artifacts. Original baseline passed 23 checks. All four condition trials
were partial because the final unlocked-player-phase gate failed, **not** because
replay differed: all four timelines were identical on replay.

Observed inputs Down four times then A advanced phases 0 → 128 → 64 → 0, reaching
turn 2 at relative frame 1864. Lock remained one until the bound at frame 3376.
No HP, status, or duration transition occurred in any trial. All began at unit 1
position (15,11), HP 13/18. The selected terrain was ID 11, healing percentage
10 and cure flag true. This verifies table selection, not application of healing
or cure. There is no accepted poison or expiry timing result yet.

The recovery observer retains the original complete-proof requirements and
adds at most 12 recorded A continuation candidates, only after 240 sustained
frames of locked chapter-12 player turn 2. It extends the bounded settle window
to 6,000 frames. A possible phase event/dialogue wait is a hypothesis, not a
verified diagnosis; no event flags or phase state are modified. The report v2
records each candidate's frame/key and requires a matching locked-state sample,
minimum spacing and exact replay. It also exposes only allowlisted failure-stage
codes, never exception strings. V1 historical reports remain readable. Completion
still requires unlocked player turn 2 stable for 120 frames and identical full
replay. Eleven conditions tests pass; revised runtime execution remains pending.

## Second actual run: A continuation rejected

Private run [42432309864](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42432309864),
head `6b4463260e231ac5f3a0e9f51c2dd4edc755229f`, conditions job
128583682158, produced sanitized artifact 13598555408. All four trials again
replayed identically but failed stage `completion`. Twelve A candidates at
relative frames 2100, 2343, 2586, 2829, 3072, 3315, 3558, 3801, 4044, 4287,
4530 and 4773 did not release the lock. Lock remained one at the final frame
7012; HP, status and duration remained unchanged. Unlocked-phase claims are
rejected. These observations do not establish condition timing or effect order.

The next bounded candidate is one START press after the twelve unsuccessful A
candidates, again requiring sustained locked chapter-12 player turn 2. Ordinary
START is already used by the original baseline observer for story transitions;
its applicability to this particular wait is unproved. V3 explicitly records
START only as candidate 13; the sanitizer rejects START at earlier positions,
additional inputs, or unmatched locked samples. V1/V2 historical reports remain
readable. No wait bound or completion/replay gate is weakened, and no event flag
or game state is injected. All 12 conditions tests and observer syntax checks
pass locally. Actual START-candidate execution is pending private CI publication.


## Verified third run: bounded condition transitions accepted as evidence

Private run [42432871128](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42432871128),
head `ba6ec58a8a66411b719c779aaa902fecceec9b70`, conditions job
128585383139 succeeded, including observation, sanitizer and artifact upload.
Sanitized artifact 13597603854 contains the complete four-case schema-3 report,
retained as [derived numerical observations](fe7-conditions-observations.json).
Its `sourceCommit` is the actual checked-out PR merge-test commit
`f5f6bbe97b8dc02944b52e20aef5f8c9c01d3de6`; GitHub's commit record confirms
that it merges the above head into base 579d406960709f89bf8f4e47cb9ba03dbf2212e7.
This is a historical execution of that PR candidate, not a rerun of later edits.

All four original/replay timelines match exactly. START at relative frame 5016
released the wait, with lock zero first sampled at 5047. No extra state writes
were introduced. All final states are chapter 12, player phase, turn 2,
lock zero, with at least 120 stable unlocked frames. Observed outcomes:

- Plain control: 13/18 HP, no condition, unchanged.
- Plain poison duration three: duration becomes two at frame 5119 while HP is
  still 13; HP becomes 12 at frame 5283. Final status remains poison, duration two.
- Plain poison duration one: status and duration become zero at frame 5119;
  HP remains 13. No poison damage was observed in this expiry trial.
- Terrain ID 11 (10 percent healing, cure true), poison duration three:
  duration becomes two at 5119; HP becomes 14 at 5299 while still poisoned;
  status and duration become zero at 5367. No separate poison HP decrease was visible in the sampled timeline.

These temporally separated samples support decrement-before-damage in the
three-turn plain trial, expiry preventing damage in the one-turn trial, and
a net HP increase followed by cure on this selected terrain.
The raw unit max-HP field is 18, but effective maximum HP and item HP bonus were
not captured; one-HP healing is therefore not independently established. They do not prove every terrain,
random damage value, condition kind, lethal interaction, maximum-HP clamp or
full multi-unit ordering. The one observed poison roll is one, not proof of the
whole source-derived one-to-three range. Shared status guards remain unchanged;
any implementation needs an explicitly bounded contract and further fixtures
for unsupported cases. No process-identity probing was necessary after success.

The retained report passes the strict sanitizer. A new frozen-evidence regression
checks its provenance, replay and numerical outcomes; all 13 conditions tests,
syntax and diff checks pass locally. This regression validates retained evidence,
not another emulator execution. Next: parent publishes this evidence checkpoint
and chooses the next bounded policy/edge-case package without overstating scope.


## Effective-HP and RNG reconciliation

A subsequent pinned-source review found `GetUnitMaxHp` (08018AB0) adds the
currently equipped item's HP bonus to the signed unit field at +0x12. The report's
`unit.maxHp` is **base** max HP 18, not verified effective max HP. The observed
sequence is HP 13 → 14 while still poisoned, then cure later. Floor(18 × 10/100)
is one only if the equipped-item HP bonus is zero; effective max HP 23 would
produce healing two. No equipment bonus or RNG state was recorded in schema 3,
so hidden same-sample netting and RNG consumption cannot be excluded. Wording
that terrain was proved to suppress poison damage is withdrawn. The regression
checks observed values/order only, not suppression or a one-HP healing award.

Pinned assembly source remains narrower evidence: `func_080242E8` enlists terrain
healing using `GetUnitMaxHp`, followed by a separate cure target;
`func_080243BC` samples `RandNext(3)+1` only for units whose low status nibble is
poison when that target list is built. `func_08018C7C` clamps HP changes to zero
and the effective item-adjusted maximum. These local functions do not alone
establish the global process scheduling order or observed RNG draw count.
No RNG-consumption claim is accepted. Capture effective equipped-item HP bonus
and source-pinned numerical RNG before/after the relevant phase stages before
turning this into an automatic status/terrain scheduler.

A new isolated [explicit-stage helper](fe7-conditions-phase-steps.md) implements
only individually supplied operations, not the uncertain schedule. It leaves
live guards unchanged. Fourteen focused helper tests pass; the thirteen retained
report tests still pass. These are pure policy/fixture tests, not fresh ROM runs.

## Schema 4 diagnostic capture: effective HP and RNG (execution pending)

The next observer preserves the same four setups, bounded A/START continuation,
unlocked completion, exact replay, 160-event timeline bound and 192 KiB compact
artifact cap. It adds only read-only derived fields to each snapshot:

- Existing `unit.maxHp` remains the base unit field with its historical meaning.
- `equipment`: selected inventory slot/item ID, signed HP bonus, and effective
  maximum HP. No pointers, table bytes, item strings or inventory dumps leave CI.
- `rng`: the exact three unsigned 16-bit words used by NextRN, not a hash or an
  inferred count. RNG-only changes now also produce timeline events.

Pinned `GetUnitEquippedWeapon` (08016764) selects the first item accepted by
`CanUnitUseWeapon` (080161A4). The restricted numerical resolver checks weapon
attributes, verified character/class lock bits, and the weapon-type rank against
item-required rank. It supports only none/poison status. The item-specific
08017178 eligibility path explicitly fails closed rather than guessing. Item
table base 08BE222C, stride 0x24, attributes +8, bonus pointer +0x0C, type +7 and
required rank +0x1C come from those pinned routines. `GetItemHpBonus` (08016040)
reads the signed first byte of the bonus record, or zero for no item/record;
`GetUnitMaxHp` adds that to the signed base field. The helper captures the first
usable item's value, not the first nonempty inventory entry.

NextRN (08000BE0) uses three words at 03000000, +2, +4. RandNext (08000E30)
advances NextRN once before scaling its result. These interfaces were read from
pinned `asm/code_1.s`, blob `5967caa0d4a332d30ff0f5daa096c95fc452fb00`, now included
in schema-4 provenance. The observer never invokes these functions or writes RNG.
Exact replay now includes equipment metadata and all three RNG words.

Schema 1–3 historical reports remain readable without relabeling their base-HP
field or retroactively inventing RNG. Schema 4 validates effective HP arithmetic,
slot/item consistency, signed bonus bounds, exactly three RNG words and the new
source pin. Fifteen report/equipment tests and syntax checks pass locally.
Actual enriched capture is pending publication and private CI. Compare control,
expiry, poison and healing/cure timelines after execution; even a changed RNG
state does not itself identify which process consumed it. Four-frame sampling
can still combine multiple events. Do not integrate live scheduling without
resolving those attribution limits.

## Enriched run: equipment and RNG ambiguity resolved for this sample

Private run [42433821263](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42433821263),
head `cc0d7346575ef6918f78161439413500cab82c08`, conditions job
128588295123 succeeded. Sanitized artifact 13598344321 is retained in
[enriched numerical observations](fe7-conditions-enriched-observations.json).
The checked-out PR merge-test commit is `228216e0107a4d598ea8758a8c40790df95abe7c`;
GitHub confirms its parents are base 579d406 and the above cc0d734 head.
All four trials reached unlocked player turn 2 and replayed exactly, including
all equipment fields and all three RNG words.

Every snapshot selects inventory slot zero, item ID 9, HP bonus zero, effective
max HP 18. Thus the pinned terrain arithmetic is unambiguously floor(18 × 10/100)
= 1 for this trial, not two. Observed net HP gain was also one.

At START frame 5016 all four cases had RNG [63875,14936,49211]. Control, duration-one
expiry and healing/cure cases retained exactly those words in every subsequent
sample through completion. Only surviving plain poison advanced to
[18362,63875,14936], sampled at frame 5119 alongside duration three → two.
The pinned NextRN recurrence maps the former state to the latter in exactly one
step; RandNext(3)+1 maps returned value 18362 to floor(18362 × 3/65536)+1 = 1.
The later observed HP loss was one. A diagnostic search of zero through 4,096
recurrence steps uniquely matches these endpoints at zero and one respectively.
This is a bounded exact-state reconciliation, not a claim against every possible
long RNG cycle or an instrumentation trace assigning all engine consumers.

For these paired controlled cases, the evidence supports one poison RNG draw
and one damage on surviving plain poison, versus no observed post-START RNG
advance and no poison damage on expiry or the healing/cure terrain. The selected
terrain's +1 HP matches its gross +1 heal, resolving the prior heal-two-minus-one
hypothesis. Countdown precedes the separately sampled heal; heal precedes cure.
The existing source poison target builder consumes RandNext for active poison,
which is consistent with cure/expiry excluding this target before poison damage.
This does not establish universal multi-unit process order, lethal behavior,
all poison rolls or other terrain/conditions. Live guards remain unchanged.

Sixteen report/equipment/frozen-evidence tests pass, including effective-HP
arithmetic, one-step RNG recurrence, scaled poison amount and paired unchanged
RNG comparisons. This is retained-evidence validation, not a new emulator run.
Next: bounded low-HP and deterministic damage-range probes, plus independent
source process-order evidence, before extending the live condition contract.
