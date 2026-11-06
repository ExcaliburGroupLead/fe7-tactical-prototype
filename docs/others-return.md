# The Others Return

A playable story tutorial for the separate Game of Thrones project.

Imported from private `codex/others-return` at
`bcb78602d833d1616acd713418a25e3dda8eab94` after the owner selected the White
Walker screen as the prologue. The integrated slice starts at `/got-pov.html`;
see its [current implementation and verification record](got-pov-implementation.md).
The story, choreography, audio and runtime asset bindings retain their
handed-off source. The owner subsequently requested using the prologue as a
tutorial: renderer holds/overlays, four guided player-action gates and v2
checkpoints implement that request. [Tutorial behavior and verification](got-prologue-tutorial.md).
The source workstream's historical reviews remain intact.

## Run

Run `npm run dev` in the project root and open `http://127.0.0.1:5173/the-others-return.html` (use Vite's printed port if different). The FE7 study stays at `/`.

Run `npm run build` for the separate FE7 game, then
`node scripts/build-got-pov.mjs` for the combined GoT prologue/tactics entries
under `dist/got-pov/`. Serve that dedicated folder over local HTTP. Artwork,
exported effects and synthesized audio are local; the story does not fetch
content from CraftPix, PixelFX or an AI service during play.

## Follow the story

- Click or tap **Enter the forest**.
- Read each passage and complete its guided action when prompted. Will teaches movement, Back and Wait; Waymar teaches targeting/forecast/attack and End player phase; Gared teaches Escape. **Next** waits for required commands and animations; **Previous** revisits the preceding passage and repeats any reached lesson.
- Right arrow, Enter or Space advances; left arrow goes back. Enter and Space retain their normal behavior when a button or link is focused.
- Escape opens the pause menu. The menu contains controls, journal, reduced-motion preference, restart and credits.
- Sound starts off and can be enabled from the header. It is synthesized locally.
- After Gared escapes, **Play again** resets the story. Previous also works from the ending. **Continue to tactical encounter** enters the neutral Signal Drill; it does not reassign the story cast or turn that training arena into Chapter I.
- Passage boundaries and committed lesson milestones save separately from tactical progress. Reload discards previews and replays the current committed animation. Older story-only saves stay intact and offer a fresh tutorial start; corrupt tutorial checkpoints require explicit recovery. Story restart/replay preserves battle XP and promotions.

The four guided gates require actual player selection, route/target preview
and command commitment. Other passages retain the directed staging. No generic
clue-clicking task is added. Previous can interrupt and reconstruct a passage;
Next waits for the lesson and current animation. Pause stops the scene clock;
restart clears tutorial progression. The opening clash uses the authored parry
without inventing combat HP/classes, and the fixed story outcomes remain intact.

## Adaptation

The required outcomes follow the user's book-one prologue brief: Waymar encounters the Others, falls, rises and kills Will; Gared escapes south. Gared remains with the horses while the other two investigate. The deserted camp, sentinel-tree vantage point and broken sword support the encounter. Dialogue is newly written. Gared's short on-screen retreat is an adaptation of his known fate, not a claim that the novel describes that escape in detail. The Others use the television-inspired appearance explicitly chosen by the user.

No GoT combat formulas or FE7 rule changes are introduced. This is a story encounter with fixed outcomes and reversible passage navigation. Thirty-two character frames form eight four-frame movement/action cycles. Choreography ties those cycles, positions, poses and camera framing to the current passage; separate fallen and risen artwork supports the outcomes. Reduced motion suppresses frame cycling and particle effects while retaining the story sequence.

## Artwork and effects

The environment adapts CraftPix's [Free Winter Nature Pixel Game Backgrounds](https://craftpix.net/freebies/free-winter-nature-pixel-game-backgrounds/), acquired through its [official itch.io mirror](https://free-game-assets.itch.io/free-winter-nature-pixel-game-backgrounds). The selected pack images are `3/10.png` and `2/5.png`. The forest, props and patrol characters were generated with the built-in image-generation tool in the approved simplified pixel direction, then sampled to native dimensions while preserving RGBA.

The original CraftPix pack stays in ignored `.local-reference/craftpix/`. Needed adaptations live under `assets/got-book-one/prologue/art/` and are used as part of the game, not offered as a standalone asset export. [Source record](../assets/got-book-one/prologue/references/craftpix-source.json), prompts, generation provenance and extraction reports accompany them. See [CraftPix's license](https://craftpix.net/file-licenses/) for the source terms. The researched Forest Objects pack was not used.

The existing simplified White Walker design is reused. The prologue adds Waymar, Will, Gared, risen Waymar, fallen and empty-handed kneeling poses, a broken sword and animated action/movement frames; these remain separate from the 94-character static sprite library.

Three effects—parry, sword slash and ice shatter—are exported from [PixelFX by Patch / Hugo Duprez](https://github.com/patch-gg/pixelfx), pinned to commit `a84159688af3ca37a4be05a0d422b94451b2e24e` (version 0.3.0). The [upstream record](../tools/vendor/pixelfx/UPSTREAM.json) defines the vendored scope. The game bundles only the exported effects and their [MIT license](../assets/got-book-one/prologue/art/pixelfx/LICENSE.txt) and [notices](../assets/got-book-one/prologue/art/pixelfx/NOTICE.md). The original notices retain the Hollow Crown attribution for copied core code. The upstream gallery, fonts and installer are not runtime dependencies.

## Code and verification

- `src/got-prologue/model.ts`: linear passage progression, reversible state, pause and restart.
- `src/got-prologue/story.ts`: original dialogue and ordered story beats.
- `src/got-prologue/choreography.ts`: deterministic staging from passage and elapsed time.
- `src/got-prologue/scene.ts`: Phaser rendering, frame cycles, local effects and timing guards.
- `src/got-prologue/main.ts`, `styles.css`, `audio.ts`: responsive Previous/Next UI, journal, settings and optional sound.
- `tests/got-prologue/model.test.ts`: progression, backtracking, outcomes, pause and reset.

Historical source-workstream browser captures and notes live in `assets/got-book-one/prologue/review/`. The earlier `browser-playthrough.json` is explicitly superseded: it tested the former investigation mode and static-pose staging. The directed edition has its own [28-passage browser report](../assets/got-book-one/prologue/review/directed-browser-playthrough.json), including Previous across death and ending, automatic choreography, journal rewind, pause, restart/replay, sound and reduced-motion controls. Its recorded milestone had 97 passing tests and one existing FE7 Take TODO; these are historical counts, superseded by the linked integrated verification record. Responsive checks use browser viewport emulation unless a report explicitly states a physical device was used.
