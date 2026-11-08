# Combat frame handoff for the art workstream

Status: proposed version-one atlas contract. The separate visual-development
branch now implements an optional individual-PNG pose adapter and six-scene
[review workshop](visual-review/README.md). It does not yet import this proposed
atlas JSON. Neutral gameplay units retain their procedural figures; explicit
cast bindings exist only in the review page. Existing source sprites are reused
unchanged, with missing poses documented rather than generated.

The procedural figure's current SVG view box is 64 × 80. It is not a PNG
template: the future sprite adapter must align the declared source foot anchor
to the same ground point while preserving pixel aspect ratio. It must not
stretch the square native PNG into the SVG's portrait aspect ratio.

For the proposed adapter, use SVG-local ground `(32, 72)` and source anchor
`(32, 60)`. With a uniform integer source scale `s`, map each source pixel as:

```text
destinationX = 32 + s * (sourceX - 32)
destinationY = 72 + s * (sourceY - 60)
```

At `s = 1`, draw the 64 × 64 image at `(0, 12)` inside the 64 × 80 reference
space. Horizontal mirroring must occur around the ground anchor, keeping the
same foot point. The future adapter must choose an integer raster display
scale/letterboxing for the available desktop/mobile arena; the current SVG's
CSS dimensions are not permission to nonuniformly stretch pixel frames. This
is a proposed mapping, not a statement that the PNG loader currently exists.

## Scope and identity

Begin with one complete melee exchange, then one bow exchange and one care
gesture using the same format. Keep final character identity, costume,
proportions and approval with the art workstream. A named character's costume
does not choose a class, weapon rule, stat block or promotion path.

The mechanics prototype has neutral soldier, archer and field-medic roles plus
training opponents. The prologue's Waymar/Other parry and fixed outcomes remain
a separate authored sequence. Do not replace those approved scene layouts or
repurpose a named character as an anonymous combatant without an explicit
content binding.

## Native frame format

| Field | Version-one requirement |
| --- | --- |
| Canvas | 64 × 64 pixels for every frame in a clip |
| Anchor | Feet at `(32, 60)`, matching the existing native sprite convention |
| Color/alpha | PNG RGBA with transparent background; retain intentional partial alpha |
| Facing | Actor faces right in source; the renderer may mirror horizontally |
| Scaling | Integer nearest-neighbor; do not bake display-size interpolation |
| Bounds | Keep the body/weapon within declared bounds; report required padding instead of clipping |
| Atlas | Uniform 64 × 64 cells with exact frame indices and no overlapping cells |
| Effects | Separate weapon/projectile/impact layers when they exceed the body canvas |

If a required pose cannot fit, propose an explicitly versioned larger canvas
and new anchor before delivery. Do not silently crop, stretch or change pivots
between frames. Ground contact should remain stable during an idle/swing loop;
travel and recoil belong to the mechanics renderer.

Required pose names:

| Pose | Purpose |
| --- | --- |
| `ready` | Readable idle stance; loop-safe if animated |
| `prepare` | Weapon draw/wind-up or care preparation |
| `strike` | Weapon release/contact gesture or bow release |
| `hurt` | Readable target reaction |
| `recover` | Return toward the ready stance |
| `defeated` | Fall/withdrawn pose with a held final frame |
| `care` | Nonmagical support gesture for the medic |

Parry frames may be supplied for an authored parry clip. Miss, counter, critical,
magic and transformation art must not introduce unsupported rules into the
current encounter. New mechanics need their own explicit implementation and
validation before presentation selects those clips.

## Metadata shape

The proposed manifest is data, not executable code. Paths are repo-relative
runtime asset paths from an approved content manifest; saved games never choose
arbitrary URLs.

```json
{
  "schemaVersion": 1,
  "assetId": "neutral-melee-example-v1",
  "atlas": "art/combat/neutral-melee-example-v1.png",
  "frameWidth": 64,
  "frameHeight": 64,
  "anchor": { "x": 32, "y": 60 },
  "facing": "right",
  "clips": {
    "ready": { "frames": [0], "loop": true },
    "prepare": { "frames": [1, 2], "loop": false },
    "strike": { "frames": [3, 4], "loop": false },
    "hurt": { "frames": [5, 6], "loop": false },
    "recover": { "frames": [7, 0], "loop": false },
    "defeated": { "frames": [8, 9], "loop": false, "holdLast": true },
    "care": { "frames": [10, 11], "loop": false }
  },
  "provenance": "art/combat/provenance/neutral-melee-example-v1.json"
}
```

The example indices illustrate the contract and are not evidence that these
files exist. An actual delivery must include every referenced frame, exact
dimensions/indices, transparent preview/contact sheet, source provenance and
license/attribution records, and its current approval state. Generated masters,
raw third-party packs and unrelated galleries remain outside the runtime build.

## Timing and integration ownership

The resolved combat clip controls the clock. Normal attacks currently use
900 ms: prepare to 180 ms, contact/HP feedback at 430 ms, recovery from 620 ms.
Care uses 650 ms with impact at 280 ms. The adapter samples pose frames within
those phase windows. Clip loops, renderer FPS or a last-frame callback must
never decide whether damage lands, how much HP changes, or whether XP is paid.

The mechanics renderer owns travel, facing, projectile progress, hit feedback,
displayed HP, skip/reduced-motion behavior, queue order and input locking.
The asset delivery owns consistent silhouettes, frame poses, anchors and visual
continuity. Reduced motion may hold a readable pose; Skip goes to the committed
result and does not require every intermediate art frame to play.

## Review before binding an asset

- Inspect native dimensions, transparent boundaries, anchor stability and all
  referenced atlas cells; compare them with the contact sheet.
- Run one real melee, bow/care as applicable, nonlethal hit and defeat at desktop
  and mobile sizes. Keep key equipment and reactions readable at native scale.
- Compare previewed/animated HP with the reducer's already committed result.
  Verify Skip, reduced motion, reload and new campaign without duplicate events.
- Verify notices and provenance, and import only approved runtime derivatives.
  Preserve the existing scene source and every earlier version of unfinished art.

No asset generation, purchase, push or publication is implied by this contract.
