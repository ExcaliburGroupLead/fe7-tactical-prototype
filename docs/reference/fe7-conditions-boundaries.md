# Controlled poison boundary probes (authored, execution pending)

This separate package tests four source-consistent controlled cases: HP four with
poison amounts one, two and three; HP one with amount one. All start with poison
status one/duration three on plain terrain ID one. The original four-case phase
observer and its unlocked completion requirement are unchanged. No live rule,
phase scheduler, save format or status guard is changed.

## Intervention and evidence

Use the authorized existing ROM, original regenerated `observed-baseline`, pinned
mGBA and source interfaces already documented in the conditions observation.
Each replay reloads that baseline; setup records old/new HP, status/duration and
terrain. Normal map-menu inputs Down four times then A advance the phase. The
same at-most-twelve A candidates and one START continue the locked next player
phase, with all continuation inputs recorded and gated on sustained lock.

The new intervention occurs at the first observed unlocked player turn two,
before the sampled countdown. It asserts HP is still the supplied value and
poison duration is still three, records the exact existing three RNG words,
then writes only these explicit six-byte RNG seeds:

- [32,0,0] produces NextRN return 1 and poison amount 1.
- [32,0,10923] produces return 21847 and poison amount 2.
- [32,0,21846] produces return 43693 and poison amount 3.

All are nonzero three-word seeds. Return values are derived by the pinned NextRN
recurrence; poison amounts use floor(return × 3/65536)+1. Before/after seed
snapshots have the same frame number, retain unprocessed HP/status/duration,
and record both exact arrays. No unit field, phase, event, function or RNG write
occurs after this isolated seed intervention. These are controlled RNG probes,
not naturally acquired poison or an untouched-RNG campaign playthrough.

Normal frames then run without additional inputs. Successful living cases require
observed HP 3, 2 or 1 respectively, poison duration two, unlocked player turn two,
and a stable terminal observation interval of at least 120 frames. The lethal
candidate instead requires HP zero **and the unit dead flag**, stable for at least
120 frames. Its phase lock need not be released; no game-over interpretation is
made. Pinned KillUnit (08017E90) sets flags DEAD|HIDDEN for player units rather
than clearing their character pointer; poison commit 08033014 invokes shared
080327FC, which adjusts HP through 08018C7C and calls KillUnit at nonpositive HP.
A different runtime result fails the probe instead of weakening these gates.

Both runs must have identical complete timelines, equipment metadata, exact RNG,
seed interventions, continuation inputs and termination classification. The
report also requires the expected next RNG state, post-seed condition decrement,
actual enemy phase and terminal numerical outcome. A failure records only an
allowlisted stage and cannot count as a complete report. The total remains capped
at four cases, 160 events per timeline, 10,000 relative frames, and 192 KiB compact
JSON including newline. No broad raw artifact fallback is allowed.

## Private CI integration

After the existing pinned build and baseline observation, run:

```
node --test tools/reference/conditions-boundaries-report.test.mjs
node tools/reference/observe-fe7-conditions-boundaries.mjs reference-roms/fe7-us.gba
node tools/reference/conditions-boundaries-report.mjs \
  .local-reference/fe7-us/conditions-boundaries.json \
  artifacts/poison-boundaries/fe7-poison-boundaries.json
```

Use a separate independent private/same-repository job. Upload exactly
`artifacts/poison-boundaries/fe7-poison-boundaries.json`, gated on sanitizer success,
with the existing short retention. Always clean ephemeral inputs and the output
directory. Never upload raw emulator logs, states, screenshots, source or ROM.
Parent owns workflow wiring and exact per-job artifact allowlist updates.

## Actual validation and remaining limits

Six synthetic boundary sanitizer/seed/publisher tests and all sixteen existing
conditions report/equipment/evidence tests pass locally. New modules parse and
diff checks pass. No boundary emulator execution is claimed. The pure condition
helper remains unused. Lethality, one-HP-floor and damage-range claims await actual
private CI results. Multi-unit order remains a separate investigation; public
pinned assembly routines alone do not expose the ROM-incbin process script table.
Even a successful HP-one probe would not prove a general game-over contract,
rescue/fog filtering, every status type or multi-unit RNG ordering.

## Sixth private job wiring checkpoint

`observe-poison-boundaries` is now a separate sixth job in the existing mechanics
workflow. Existing five jobs are unchanged. Private/same-repository gating,
contents-read permissions, disabled persisted checkout credentials, no in-progress
cancellation, pinned build/input, 30-minute timeout and three-day retention are
preserved. A partial observer report is sanitized using an always-run conditional
step; upload requires that sanitizer to succeed and names only the exact one-file
path above. Cleanup runs unconditionally. The report retains its 192 KiB cap.

The per-job upload allowlist now requires exactly six known jobs and their exact
sanitizer/name/path mappings; it additionally checks contents-read and disabled
cancellation. All 62 standalone report tests pass. YAML parsing verifies six jobs,
the permission and concurrency settings. This is workflow validation only;
actual poison boundary acceptance remains pending publication and private CI.

## First boundary execution: damage range accepted, death unresolved

Run [42434606931](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42434606931),
head 121cd7d2bfd017abb1a2e3c6931ca958665219a7, boundary job128590661619
produced sanitized artifact13599530692. The retained [partial report](fe7-poison-boundary-observations.json)
identifies checkout10e87694281418e8e59ff40bdb66228e9c030868, verified as GitHub's
merge-test of that head into base579d406. Do not call the entire job accepted.

All three HP-four cases passed full replay, seed and unlocked terminal proof:
seeds were injected at frame5047; returned RNG values1/21847/43693 appeared with
countdown at5119; HP became3/2/1 at5283 and remained unlocked through5403.
These controlled cases establish poison amounts1,2,3 with the exact source-scaled
RNG transitions, separately from any natural-seed probability claim.

The HP-one case replayed identically but timed out: countdown and RNG advanced
at5119, HP remained1, lock became1 at5123 then2 at5275, remaining2 through7015.
This is not proof of a one-HP floor, death, settled Game Over or SRAM restoration.
The source review identifies event/presentation paths before/around death commit;
a wait there is a hypothesis, not a diagnosed process identity. The next narrow
probe is one explicitly recorded START candidate after sustained lock in this
post-seed predicted-lethal state, retaining the unchanged HP0+DEAD proof gate.
Seven boundary report tests pass, including retained partial-evidence comparison.

## One bounded post-seed continuation candidate (execution pending)

Boundary schema2 preserves schema1 evidence and every original terminal/RNG/
replay gate. It adds at most one separately recorded START after 240 sustained
frames in the predicted-lethal case only: player turn2, lock positive, original
HP still1, not dead, poison duration2 and the exact expected advanced RNG state.
The before-input snapshot must prove that state. Living probes receive no extra
inputs. This is a normal-input hypothesis for the observed wait, not a claimed
process diagnosis. The seed, frame bound, artifact cap and six-byte intervention
are unchanged; no additional memory writes or engine calls are introduced.

The original statement that all frames after seeding have no additional inputs
applies to schema1. Schema2's single START is explicit in postSeedInputs and its
exact replay counterpart. A timeout remains failure. HP0+DEAD must still be
observed and stable for120frames before a death result is accepted. No relaxed
completion, Game Over, save/SRAM restoration or one-HP-floor claim is allowed.
Eight boundary tests now pass, including invalid continuation/replay rejection;
syntax and diff checks pass. Revised runtime execution remains pending private CI.

## Accepted lethal boundary execution

Run [42435197933](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42435197933),
head `bd14909fe520d2c3479dc6302ed496dbd9fca38a`, produced complete sanitized
artifact13598948454. The retained [accepted boundary report](fe7-poison-boundary-accepted-observations.json)
records checkout`d86a3b917ea8282b680bbc129ba9a93687fa7ca4`, verified as GitHub's
merge-test of that head into base579d406. Earlier partial evidence is retained
separately; it is not silently upgraded.

All four complete timelines, seeds and continuation inputs replay exactly. The
HP-four cases again terminate unlocked at HP3,2,1 for resolved poison1,2,3.
In the HP-one case, the separately recorded START at frame5359 is followed by
lock2→1 at5386, then HP1→0 and DEAD=false→true at5434. The latter state remains
unchanged through5554, satisfying the full120-frame death observation. RNG stays
[1,32,0], matching the single poison draw. Final lock remains1.

This source-consistent, controlled blue-unit trial proves poison can reach zero
and commit death; a universal one-HP floor is incorrect. It does **not** prove
settled Game Over, return to a title screen, autosave/SRAM restoration, carried-unit
release, support bookkeeping or every faction's deletion semantics. No live
status guard or phase integration changed. Nine boundary report tests now pass,
including the accepted terminal evidence; these checks validate retained data,
not another emulator execution.

### Bounded shared policy checkpoint

The new [pure poison queue/HP policy](fe7-poison-queue-policy.md) distinguishes
surviving HP from zero HP with `deathRequired=true`, without executing death,
support clearing, rescue release, chapter events or save effects. The existing
all-in-one step helper's lethal rejection remains unchanged. Its separate queue
planner uses source-verified slot order and eligibility to allocate an exact
array of supplied 16-bit draws before any HP calculation. It has no generator
or runtime integration. Actual multi-unit replay remains required before live use.

Countdown decrement and expiry clear are distinct source operations, not an
assertion that the nibble clears immediately when decremented. This package
does not schedule them. Do not infer the full global terrain/expiry/poison
scheduler from named callbacks; pinned process data remains a separate gate.
The parent owns central integration and publication; this is a pure local policy.
