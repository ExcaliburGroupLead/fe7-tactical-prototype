# Simplified book-one sprite collection

94 fresh static sprites: 24 named humans, six direwolves, 60 regional adults, one television-inspired White Walker and three wights. This edition follows the user's request for simpler figures, bold shapes and fewer tiny costume details. The earlier edition remains intact in the parent directory.

Open `index.html` in the workspace for the review gallery. `review/all94-checker-4x.png` is an opaque, correctly alpha-composited preview of the complete collection. Sprite visual approval remains pending.

## Runtime files

- `native/<id>.png`: 94 individual 64×64 RGBA sprites.
- `native/atlas.png`: 768×512 atlas, 12 columns, unrotated and untrimmed.
- `native/atlas.json`: JSON-hash frame metadata keyed by canonical identity.
- `native/manifest.json`: hashes, selected masters, sampling coordinates, source regions, scales and review notes.
- Foot anchor: `(32, 60)` on each canvas; normalized pivot `(0.5, 0.9375)`.

Use nearest-neighbor texture filtering and integer display scaling. These are single static poses, without animation frames. Joanna is a historical reconstruction. Arya's daggers and the Walker's television appearance are user-selected adaptations.

## Artwork and conversion

Fresh artwork was made with the built-in image-generation tool. Selected source masters, exact prompts and generation provenance are preserved. Local JavaScript performs only explicit source selection, nearest-neighbor RGBA sampling, transparent padding and atlas packing. It does not redraw, quantize, threshold alpha or repair pixels. Sampling discards detail and is not lossless recovery of a native pixel grid. Partial alpha is retained exactly at sampled source coordinates.

The North extraction's second ROI revision retains a spear tip that extends above its nominal row. Tywin uses the selected clean-chinned solo v03 source; the other four adult Lannisters use their v02 group source. Threats use the corrected v03 source. Earlier experimental images remain in the workspace, outside the download archive.

## Verification

Independent Pillow/NumPy inspection matched all 385,024 native RGBA samples to their recorded source coordinates and all 385,024 corresponding atlas pixels. All 94 native canvases have clear outer borders and nonempty transparent artwork. No selection boundary cuts through neighboring substantial-alpha source pixels. Read-only pinned Agent Sprite Forge still-image checks passed for all 94 PNGs (564 checks).

Reports are in `review/native-independent-verification-v01.json`, `review/forge-native-inspection-v01.json` and `review/native-quality-notes.json`. Numeric checks do not approve character identity, anatomy or gameplay behavior.

## Download archive

`simplified-v02-sprites.zip` contains the runtime files, selected masters, extraction records, prompts, provenance and technical review reports. The manifest's relative source paths work inside the archive. The roster's original character-board paths and generation records retain workspace provenance; those earlier approval sheets are not duplicated in the archive. The browser gallery stays in the workspace because it links to those boards and the previous edition.

Art is separate from the MIT-licensed inspection utilities. This collection makes no claim to ownership of the underlying franchise or clearance for commercial use.
