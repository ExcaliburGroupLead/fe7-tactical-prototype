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
