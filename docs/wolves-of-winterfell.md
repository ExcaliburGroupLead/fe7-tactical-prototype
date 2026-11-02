# The Wolves of Winterfell

Chapter I is a separate directed scene at `/wolves-of-winterfell.html`, linked from the prologue ending. Use Previous/Next, left/right arrows, Enter or Space. The menu contains pause, replay/restart, journal and reduced motion. Sound is optional. There are no inspection clicks or combat rules in this chapter.

The sequence follows Gared's sentence, Ned's lesson to Bran, the return road, the dead direwolf and stag's antler, five pups, Jon's appeal and the separate sixth white pup. A compressed Winterfell homecoming gives all six children their wolves. Bran is standing before his fall; his pup remains unnamed, with Summer labeled as a later name. The execution uses a brief sword motion and a cut to a covered body, without graphic detail.

Source facts and staging decisions are recorded in `assets/got-book-one/wolves-of-winterfell/references/source-and-adaptation.md`. All text is newly written. The courtyard handover and later-name montage are adaptation choices, not a claim that every child was at the roadside. The approved simplified sprites are reused alongside fresh pre-fall Bran, newborn pups, action poses and environments.

`model.ts` rebuilds narrative outcomes and ownership from passage index. `choreography.ts` reconstructs positions and textures from passage and elapsed time. `scene.ts` renders the sequence in Phaser. Previous discards later state and can interrupt an animation; Next waits for the current action. Pause freezes the scene clock. The separate FE7 rules remain unchanged.

Artwork, exact prompts, generated masters, native conversion configs/reports and provenance are under `assets/got-book-one/wolves-of-winterfell/`. Environments use the existing approved CraftPix-derived prologue scenery as a style reference; the saved adapted images are local runtime assets.

See `docs/continue-on-another-device.md` for checkout and rebuilding. The final 25-passage browser playthrough, replay, Previous, journal reset and 390×844 checks are recorded in `assets/got-book-one/wolves-of-winterfell/review/browser-qa-v01.json`. Separate labeled visual fixtures verify all five pups and the carried-pup draw order. Physical touch hardware and audible sound were not tested.
