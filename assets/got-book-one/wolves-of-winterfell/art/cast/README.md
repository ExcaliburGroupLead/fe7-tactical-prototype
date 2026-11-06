# Wolves of Winterfell actor assets

This folder supplies 27 transparent native PNGs: sixteen walk frames for Ned, Robb, Jon and healthy pre-fall Bran; three Ned/Ice action poses; Theon, unarmed Arya, Jon holding Ghost, Bran holding his gray pup; and four healthy Bran climbing poses.

Use `manifest.json` for paths, hashes, anchors, source rectangles, atlases and suggested clip timing. All cast canvases are 64×64 at anchor (32,60), except `action_ned_0..2.png`, which are 96×80 at (48,76). Frame zero can serve as a standing pose. Clip durations are presentation suggestions; the scene controls story timing. Bran's climbing frames can be reused by the tower scene.

Sibling `../props/manifest.json` describes four props. The mother wolf is 96×64 at (48,60); bound Gared, covered Gared and the ironwood stump are 64×64 at (32,60). Sibling `../pups/manifest.json` describes six 64×64 canvases whose newborn bodies occupy approximately 12×8–9 pixels.

Art was generated with the built-in image tool. Exact prompts, selected and superseded masters, and source provenance are preserved in each folder. The selected walk master is v02 (Jon's clothing continuity corrected); the selected supporting master is v02 (Theon's hair and the gray carried pup's closed eye corrected). The pups' current extraction is v02, correcting the lower-row region boundary without changing generated art.

`tools/character-art/extract_native.mjs` performs explicit region selection, inverse nearest-neighbor sampling, transparent padding and exact atlas packing. Each artwork sample retains its original RGBA tuple, including partial alpha. It does not redraw, quantize or clean alpha. Downsampling discards detail and is not lossless recovery of an authored pixel grid.

From the repository root, run the read-only independent check with a Python environment containing Pillow and NumPy:

```sh
python3 assets/got-book-one/wolves-of-winterfell/art/cast/review/verify_chapter_assets.py
```

All 37 native assets passed independent verification of 164,352 exact source samples, atlas equality, dimensions, transparent outer borders and zero region boundaries cutting substantial alpha. Existing identical reports are preserved; changed results require a new report version. Agent Sprite Forge's pinned offline utilities independently passed the 37 PNG/nonempty/transparency checks. Its API router was not used.

`review/*-checker-4x.png` shows correct alpha compositing at integer enlargement. Raw transparent PNG previews can display hidden RGB incorrectly. `review/visual-review-v01.json` records agent inspection; user approval and in-scene timing acceptance remain separate.
