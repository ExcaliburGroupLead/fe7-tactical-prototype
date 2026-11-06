# Book-one pixel sprite collection

94 distinct designs, each exported as one transparent 64×64 RGBA PNG.
Open `index.html` for labelled native-size and enlarged previews, source-board
links, family/region filters, and downloads.

| Included designs | Count |
| --- | ---: |
| Stark parents and children, Lannister family and royal children, Baratheons, historical Joanna | 24 |
| Stark direwolves | 6 |
| Regional civilians | 30 |
| Regional soldiers and warriors | 30 |
| TV-inspired White Walker and three wight archetypes | 4 |

## Export

- `native/<roster-id>.png`: individual static idle sprite.
- `native/atlas.png`: 768×512 transparent atlas, 12 columns of 64×64 cells.
- `native/atlas.json`: JSON-hash frame rectangles keyed by roster ID.
- `native/manifest.json`: hashes, source masters, extraction settings and review notes.
- Ground anchor: (32,60) in each cell; normalized pivot (0.5,0.9375).
- Render with nearest-neighbor sampling and integer zoom where practical.

These are static frames. Walking, attacks, directional sets and battle
animations have not been produced. Bran remains seated; child and dwarf
proportions are preserved. Mounted-role soldiers are shown dismounted. Joanna
is a historical design. Character appearance and equipment do not assign
combat rules or playable status.

## Art and provenance

The user selected the reviewed design direction for sprite production on
2026-11-01. The new sprites are ready for visual review.

Codex's built-in image generation tool created the sprite masters. Exact
submitted prompts are in `prompts/`; generator records and selected-version
history are in `provenance/`. Nineteen selected masters supply the 94 exports.
The initial Stark pilot and superseded weapon/scar variants remain as history.

Native conversion uses recorded regions, anchors and nearest-neighbor
sampling. This discards source detail; it is not lossless recovery of a native
pixel grid. Generated RGBA samples, including partial alpha, are preserved:
there is no palette quantization, pixel repainting or binary-alpha claim.
Adult/child/species heights are explicit; per-character scale corrections
compensate for inconsistent layout scale in a source master.

The first three regional bows and Jaime were regenerated for small-size
weapon readability. Jaime's selected idle pose uses a sheathed sword.
Shireen's selected frontal sprite keeps healed greyscale on her anatomical
left cheek and neck (viewer-right).

Pinned Agent Sprite Forge utilities perform offline inspection. Local
JavaScript tools extract and pack the generated art. No provider router or
global installer is used. See [the pipeline guide](../../../tools/character-art/README.md)
for details.

## Verification

`review/forge-native-inspection-v01.json` records 94 files and 564 passing
technical checks. `review/native-independent-verification-v01.json` checks
all 385,024 native pixel samples against selected source pixels and all atlas
frames against the individual PNGs. No significant-alpha silhouettes cross
the selected source-region boundaries.

Visual previews on light, dark and checker backgrounds are in `review/`.
Small faces, embroidery, eye colors and minor props are necessarily simplified.
The gallery provides source references for reviewing those choices.

The FE7 game runtime and rules are separate; this pack has not been loaded into
its battle scene.
