# Character approval-board inspection

The project uses Agent Sprite Forge's pinned, offline `forge_core.py` for PNG
loading, file hashes, alpha bounds and report writing. Its MIT notice and exact
source hashes are preserved under `../vendor/agent-sprite-forge/`. No Forge
router, provider doctor, installer, API call or global configuration is used.

The character approval boards in this project are generated with Codex's built-in
`imagegen` tool (`art_source: host_image`). Forge's imported utilities inspect
those existing files only. Forge did not generate, edit or approve the boards.

Run from the project root with a Python environment containing numpy and Pillow:

```sh
python3 tools/character-art/inspect_stills.py path/to/sheets --report path/to/new-inspection.json
```

For a portable local inspection environment:

```sh
python3 -m venv .local-reference/art-venv
.local-reference/art-venv/bin/pip install numpy Pillow
.local-reference/art-venv/bin/python tools/character-art/inspect_stills.py path/to/sheets --report path/to/new-inspection.json
```

Input can be one or more files or directories (nonrecursive PNG scan). Optional
`--width 1536 --height 1024` checks a known output size. Omit expected dimensions
when the image provider has not guaranteed them. Existing reports are never
overwritten; use a new report filename when revising an image. Without `--report`,
the full JSON is printed to stdout. Exit 0 means the stated technical checks pass;
exit 1 means a file could not be read or a stated check failed.

Opaque backgrounds are expected for approval boards. `--require-transparent` is
only useful later for actual isolated cutouts. Alpha bounds on an opaque board
cover the entire canvas and say nothing about clipped character extremities.
Exact RGB counts and dominant colors include background and text; they are
observations, not a palette lock or color-quality gate. No pixels are changed.

Still boards are not equal-grid animation sheets. Do not run Forge's animation
`sheet_qc.py frames`/gait/seam checks on different views or different characters:
their body-alignment and identity assumptions are inappropriate here. Visual
review and the user's explicit approval remain necessary before choosing an
animation master or preparing game sprites.

## Generated-art native extraction

`extract_native.mjs` performs the explicitly selected format conversion of a
generated RGBA master. It uses Node and `pngjs` (local package if available,
otherwise the existing Codex bundled package); it installs nothing. Python and
Forge remain read-only image inspectors. Original masters are retained.

```sh
node tools/character-art/extract_native.mjs assets/got-book-one/pixel-sprites/native/stark-children-v01-extraction.json
```

The JSON config supplies nonoverlapping source selections, a default sampling
scale, output canvas, and ground anchor. Native canvases are 64×64, anchored at
(32,60). Per-entry scale overrides require a recorded reason when generated
layout sizes need normalization to the intended adult, child, or dwarf height.
Disjoint rectangular subregions can retain a lower-row spear extending beside
an upper-row figure's feet; their reason is also recorded. Selected regions must
not overlap between figures. Each selection's exact `alpha > 0` bounding box sets
its default bottom-center source anchor; an explicit source anchor can override
that measurement. Alpha is inspected, never thresholded. Every output sample
copies one source RGBA tuple without interpolation, cleanup, palette conversion,
or drawing. Areas outside the selected rectangle are transparent padding.

**This reduction is lossy.** It discards source detail and does not recover an
authored native pixel grid. Partial alpha and faint source fringe remain; a
passing technical report is not approval of small-scale readability. Exact
source rectangles and scale must be reviewed per generated master. Border-alpha
warnings identify possible source-fringe clipping rather than silently deleting
it. Relative character sizes follow the documented shared scale or explicit
layout-normalization target rather than independently filling every canvas.

The script refuses existing output names and writes individual PNGs, an
unrotated JSONHash atlas, a 4× exact-pixel-repetition preview, and an extraction
report with hashes, source bounds, alpha observations and discarded-pixel counts.
Native PNGs and decoded atlas frames are verified byte-for-byte as RGBA arrays.
The JSON frame pivot is normalized from the common anchor; no animation timings
or combat events are invented. Version the output directory/config before a
retake rather than overwriting reviewed files.

`preview_alpha.mjs <atlas.png> <new-preview.png>` creates an opaque 4× checker
diagnostic using straight-alpha compositing. Use it for visual assessment:
hidden RGB under alpha zero can look like a halo in an uncomposited raw preview.
The diagnostic never changes source assets.

`pack_native_roster.mjs <roster.json> --check` lists current coverage. Without
`--check`, it requires every roster asset and matching extraction provenance,
then writes `native/atlas.png`, `atlas.json`, and `manifest.json`. Atlas frames
copy the individual native RGBA arrays exactly, use no rotation or trimming,
and expose the normalized anchor as a JSONHash pivot.

`verify_native.py <manifest.json> --report <new-report.json>` independently
decodes every master, native PNG, and atlas with Pillow/NumPy. It checks every
output RGBA tuple against the recorded source coordinate and every atlas frame
against the native PNG. It writes only a JSON inspection report.
