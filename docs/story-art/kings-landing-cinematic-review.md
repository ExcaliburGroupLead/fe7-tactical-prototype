# King's Landing confrontation · private cinematic preview

**Not in the campaign or release package.** Parth chose the King's Landing street confrontation as a cinematic (Eddard IX), not a tactical encounter. Its surrounding post-High Road chapter order is still for owner review. This source-only preview starts independently, writes no storage, cannot unlock story, and finishes without routing anywhere. Preview copy is original adaptation, not a transcription. No public publication or new external source material.

Run from PR #8's exact source in the existing checkout:

```sh
npm ci
npm run dev
# Open http://127.0.0.1:5173/dev/story/kings-landing.html
```

Screen treatment: compact city-stage prototype with actual character sprites; a separate live speaker card with a matching verified portrait for speech, no portrait for narration; one Next or broad screen tap per passage; the Journal shows seen passages and cannot advance them. Keyboard button activation (Enter/Space), narrow portrait and short landscape supported by layout; completion is terminal, with Journal available. Reload always restarts the preview. No battle forecast, damage, turn/reset, playables or items. The fixed outcomes use non-graphic narration and abstract stage movement rather than pretending provisional poses are final choreography; the book's injury is not attributed to a direct blow by Jaime.

## What exists and what is missing

Verified at branch parent `54ad72b227aad3a3c8a4b6bf981d7ac148623563`. The two actual face crops' digests match the existing [crop manifest](../release/dialogue-portrait-crops.json). The native 64×64 sprites were visually inspected; Jory and dedicated city location/aftermath asset paths were not present in the tracked Book One inventory. The selected horse is a generic existing prop, not a named or book-specific mount.

| Asset | Exact existing file / SHA-256 |
| --- | --- |
| Eddard speech face 160×160 | `dialogue-portraits/eddard.png` · `2555766a1c40e9e1d30ec19bebefc9eced2e53fbebfcff6c21891ff79fcf7ac8` |
| Jaime speech face 160×160 | `dialogue-portraits/jaime.png` · `3be60f377e7bfe51ec71277477730216c14f438591616284c5e29e1ca22ecc1d` |
| Eddard 64×64 native sprite | `pixel-sprites/simplified-v02/native/eddard_stark.png` · `a565f7c1b0e0770cd669c21bd9d6280bc52b40eb957920ffb9bcb965749d5c6f` |
| Jaime 64×64 native sprite | `pixel-sprites/simplified-v02/native/jaime_lannister.png` · `b10aac0b8df312d16700ea5361b05d297efc1ba9952e5774ec3cbfc592369c4f` |
| Existing generic horse 80×64 | `prologue/art/horse_black.png` · `3cd67633e7549c16d6e1dcaadcf403f6326875cd7e3e8fae653918a4ba269992` |

Paths above are under `assets/got-book-one/`; no files changed or regenerated. The current street backdrop is a newly authored CSS blockout labeled prototype, **not** a verified King's Landing background. No Jory portrait is borrowed from another character. His death, escort losses and Ned's injured leg are narrated without a fabricated actor. Final art needs a rainy capital street set, Jory's verified face and full-body sheets, the other escort/guard silhouettes, matched fight and horse aftermath pixels, and an age-/identity-consistent injured Ned pose. Inspect private source archives first; absence in this tracked branch is not proof that such source art does not exist elsewhere. No asset adoption/final art decision is implied.

## Acceptance

TypeScript and 52 focused story tests passed locally. The source-browser acceptance test covers a 320×640 and an 844×390 viewport on separate desktop/touch projects; both verify exact named portrait images, no narrator portrait, no clipped exchange/control, next-by-tap/keyboard, read-only Journal, completion without backward/attack controls and unchanged local/session storage. It captures the speech view for each width. Local Chromium executable is unavailable; browser results await exact-head CI. Guarded 143-file release build passed and the preview HTML/unique marker is absent from its output. The actual loopback Vite preview and all five selected image routes returned HTTP 200; this verifies serving, not browser interaction. The packaged release must continue to omit the dev preview.

Next: review the actual scene in browser after CI; owner confirms placement and cast/source art; then upgrade the art blockout and integrate only the approved sequence in a separate candidate.

## Immutable package scope correction

At `949ce37`, [CI run 51484972545](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/51484972545) passed source story acceptance (32 desktop/touch cases, including both new preview cases) and 1,343 units, but failed the same new preview test in both immutable-package story projects: the intentionally blocked development path returned the launcher denial instead of a page containing `#review`. The release exclusion was correct; the test scope was wrong.

The existing verifier sets `GOT_RELEASE_PACKAGE=1`. Both story projects now select a real negative package test instead of the source-only preview case, and every other story case remains registered. The negative test opens the real release home but requires 403 for the private preview and its three source module/style routes. The package verifier independently checks those routes, every manifest file's HTTP digest, and rejects a preview route, named bundle or unique screen marker in any served HTML/JS/CSS, even after build hashing. Shared portraits used elsewhere remain allowed.

Local exact-source evidence: TypeScript and 54 focused story/package tests passed; both Playwright configurations list all 18 integrated-story cases (source preview vs package negative), guarded 143-file build and immutable 150-file package passed; actual launcher served all 147 manifest files with matching HTTP digests, all four private preview routes returned 403, release home returned 200, and real source Vite preview returned 200 with the expected marker. Browser CI must still execute both exact-head suites; local Chromium remains unavailable. No campaign or dev preview runtime files changed.
