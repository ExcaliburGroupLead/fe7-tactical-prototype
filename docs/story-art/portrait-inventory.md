# Dialogue portrait and art inventory

Verified against story/art branch snapshot `d4c464ab31e9b9860067a0487aad4ded7d4e0b4c`. “Present” means the located source or output exists; it does not certify the integrated browser package or publication rights.

| Set | Present | Unresolved |
| --- | --- | --- |
| Current sheet faces | Arya, Bran, Catelyn, Cersei, Eddard, Jaime, Jon, Robb, Robert, Sansa. The [crop manifest](../release/dialogue-portrait-crops.json) traces each private sheet, original Git blob and SHA-256, expression, crop rectangle, and 160×160 runtime output. | Don't recreate these as unrelated art. Bran's crop is face-only and not evidence for any pre-fall/post-fall body pose. Verify actual portrait mapping in the next embedded run. |
| Forest speakers | `ART.will`, `ART.waymar`, and `ART.gared` are whole-body map sprites referenced as portrait backgrounds in [the prologue renderer](../../src/got-prologue/main.ts). | No matching face sheet for these three in the supplied nine- or ten-sheet bundles or current crop manifest. Do not infer none exists elsewhere. |
| Forest environment and motion | [Asset module](../../src/got-prologue/assets.ts): actual ground, pine/birch/sentinel trees, shelter/firepit/rocks, horses, fallen and risen variants, broken sword, walk/action frames and three PixelFX cues. | Maintain same-location comparison and the existing [PixelFX notice](../../assets/got-book-one/prologue/art/pixelfx/NOTICE.md); new lighting must leave the interactive silhouette and story props visible. |
| Winterfell environments | Wolves has execution-hill, road, courtyard and staged pup assets. Secrets has crypt, room and tower exteriors plus a bed prop. See [Wolves](../../assets/got-book-one/wolves-of-winterfell/references/source-and-adaptation.md) and [Secrets](../../assets/got-book-one/winterfell-secrets/references/source-and-adaptation.md) art/continuity notes. | Check existing set-dressing and assets before making replacements, especially the antler, closed/open pup eyes, and distinct pre-fall Bran presentation. |

## Evidence and handoff

The exact ten-sheet input archive was checked against every recorded source Git blob and SHA-256. The checked-in deterministic [extractor](../../scripts/extract-dialogue-portraits.py) recreated all ten 160×160 outputs in a disposable directory, matching each manifest output SHA-256, and a second `--check` pass succeeded. No originals, released crops, asset packages, or runtime files were written. The nine-sheet archive lacks Robert and none of the listed forest speakers is in either archive.

When a forest model sheet is recovered or approved, preserve its original and record source provenance, bounded face crop, output hash, and cast identity. The present extractor whitelists the existing ten identities: extending it is a separate reviewable change, not something this inventory assumes already works. At integration, verify mouth/face readability at the actual on-screen size, narrator hiding, speaker changes, Journal text, keyboard and click/touch progression in the real forest.
