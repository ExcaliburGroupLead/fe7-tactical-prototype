# Shared Canto adjacent-step correction

## Verified source and current gap

Reviewed November 8 against pinned [StanHash/fe7_us
5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b).
The complete `asm/code.s` blob `3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`
was retrieved and the relevant routines inspected. This is source review, not
new normal-input runtime observation.

[0801CB98](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23400-L23485)
requires the combined character/class CANTO attribute, excludes state mask
`0x10044` (DEAD, HAS_MOVED, AWAY), excludes action codes 2/3, requires total MOV
greater than recorded movement expenditure, and calls 0801865C. It then enters
re-movement without resetting expenditure. The existing shared implementation
already restricts Canto to explicitly authored class flags and its supported
noncombat completion path, but only checks positive remaining movement.

[0801865C](https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L14388-L14481)
iterates four signed offset pairs loaded from `0x081C3B6C`. For each candidate it:

- Rejects a map-unit occupant whose identifier has red-side bit `0x80`.
- Reads the active unit's movement-cost table for that terrain.
- Rejects negative signed cost; accepts cost zero or greater when no greater
  than remaining MOV.
- Returns true on any qualifying candidate. It does not require an empty
  destination or run the shared engine's `reachableTiles.canStop` test.

Thus a traversable blue/green occupied step can qualify even though the actor
cannot stop there. The source check is red-side absolute, not a generic inverse
of the actor's faction. Link-arena purple and source-specific away flags have no
supported mapping in the current neutral campaign and must not be invented.

## Table boundary and planned implementation

The offset table is within `asm/rodata.s`'s incbin range. Its pinned blob
`f044a5c0ccead257b66623f9b6332def536eadc6` contains no decoded table values.
The established shared engine uses four orthogonal map steps; exact table parity
requires a sanitized reference check or equivalent directional input evidence.
Do not call a modeled four-neighbor correction verified ROM table decoding.

Proposed narrow API: `hasAffordableCantoStep(state, unitId, movementSpent)` in
`rules/movement.ts`. Check the shared map's orthogonal in-bounds neighbors,
ordinary authored movement costs, and on-map red-side occupants. Do not treat
an allied occupied tile as an unavailable step; do not change pathfinding or
movement destination legality. The noncombat finish helper keeps its existing
class/remaining-MOV gate and additionally requires this predicate. No new class
Canto flags, weather tables, hidden/fog collision behavior or status exceptions.

Tests will separate source-derived predicates from observed runtime cases:
remaining MOV exact/below cost, impassable terrain, edges/out-of-bounds, red
occupants versus traversable player/NPC occupancy, foot/mounted/exhausted,
Rescue/Drop/item completion and Take/Give/Trade finish-command, strict save and
controller transitions. Existing Canto anchors should remain restorable without
retroactively declaring old saves invalid. Actual browser and new enclosed-map
reference acceptance remain pending. Local browser/emulator launch is not used.

## Schema2 derived geometry probe prepared

Live Canto correction remains pending geometry verification. The existing Give
observer now internally verifies the pinned source literal and reads its eight-
byte direction table, returning only `cantoGeometry.orthogonalNeighborSet`.
This is set equality, independent of iteration order, and no address, bytes or
offset list enters the report. `true` means the table was verified equal to the
four-neighbor model; `false` means a verified mismatch and must not authorize
the proposed implementation. `null` is allowed only on incomplete reports when
no geometry fact was obtained. A mismatch does not falsify the separate Give
observations; it remains an explicit negative geometry result.

The Give report is schema2 for new runs. Schema1 remains exact and readable;
its absence of geometry never implies a positive result. The same existing
single JSON filename, private workflow/artifact allowlist, pinned ROM/session,
source provenance, 1MiB physical/compact cap and cleanup remain unchanged. No
new ROM, raw capture or additional published file is introduced. The session's
existing ROM hash verification precedes reading, and the probe verifies the
source literal before accessing the table.

Validation: **17 Give reader/schema/publication tests** and **89 total report
boundary tests** pass; observer syntax and diff checks pass. Signed directions,
order independence, diagonals/duplicates/zero/long steps, wrong literal/truncated
table, boolean-vs-null semantics and rejection of raw output fields are covered
with synthetic data only. The verified run42443683448 schema1 artifact still
validates and serializes byte-for-byte. New private CI execution is pending;
no geometry outcome or live Canto correction is claimed yet.

## Geometry verified; shared correction implemented

[Private run42444888545](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42444888545),
Give job128621742391 succeeded. Sanitized artifact13602884270 is schema2,
complete with all four Give cases observed and
`cantoGeometry.orthogonalNeighborSet: true`. Only this derived fact was read;
no raw table/state/capture was retrieved. ZIP SHA-256:
`8125712c2c2020c68339a592b71e68283dcbe91d280cc9d0c41dd7eaa68f3676`.
Report SHA-256 (268,208 bytes):
`80ff635292bda90e6a238f97a91e425b04af04c54329e3e8a1e56213d5807641`.
The exact strict validator passed on the downloaded report.

Executed commit `2692285d4a1a98098405e42fdc181d151353e628` was verified through
Git's commit endpoint to have exactly these parents:

- Base `579d406960709f89bf8f4e47cb9ba03dbf2212e7`.
- Published head `292129d4aa6cad6a96c8ec3d8147087b5cd8543e`.

This closes the table-geometry gap above. The shared `hasAffordableCantoStep`
now checks those orthogonal in-bounds neighbors with the established terrain
cost resolver. A signed-negative/undefined cost is impassable; zero and costs
within remaining MOV qualify. On-map enemy/red-side occupants block, while
traversable player/NPC occupants qualify even when not legal stopping tiles.
Existing class Canto, active-unit and remaining-MOV restrictions still apply.
No pathfinding, actual move legality, class mappings, weather tables, status
semantics or old saved anchors are changed. Give's independent exchange guard
and carried-terrain save correction remain intact.

Every existing shared noncombat completion path now uses the predicate:
Rescue, Drop, consumable Item, and Trade/Take/Give finish-command. Enclosed or
unaffordable cases end the actor instead of presenting unusable Canto. The
source-derived tests cover all four directions, exact/below budgets, blocked
terrain/negative cost/bounds/diagonals, red versus player/NPC occupancy, class/
exhaustion limits, each completion caller, save/controller outcomes, read-only
queries and unsupported weather/fog atomic rejection. Old enclosed Canto saves
are still accepted and can Wait; no implicit migration occurs.

The derived table proof is not a new normal-input observation of every enclosed
or expensive-terrain situation. Those runtime boundary observations and actual
browser acceptance at this corrected checkpoint remain pending. No local
browser/emulator execution took place.

Local validation at implementation handoff: **1125/1125 tests across 91 files**,
including **21 focused Canto-step cases**, TypeScript, diff checks and guarded
release build **142 production files** pass. Runtime files were unchanged after
the build; the final additional assertion checks pure-query/RNG neutrality.
