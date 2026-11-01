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

On the current machine, the verified bundled interpreter is:

```sh
/Users/parthbhateja/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3 tools/character-art/inspect_stills.py path/to/sheets --report path/to/new-inspection.json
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
