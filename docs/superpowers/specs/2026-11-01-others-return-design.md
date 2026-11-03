# The Others Return — directed opening scene

## Intent

The user requested the first main scene of the separate Game of Thrones game, following the book-one prologue: Waymar Royce dies, rises and kills Will; Gared escapes south. CraftPix scenery is adapted to the approved simplified pixel style. The subsequent instruction replaces investigation controls with **Previous / Next** and automatic character animation tied to the story text.

## Experience

The independent `/the-others-return.html` entry uses the existing TypeScript/Vite/Phaser stack. A cinematic snowy forest occupies most of the screen, with dark teal framing, ivory dialogue, pale gold controls and cold blue supernatural accents. The FE7 baseline remains separate.

1. The title introduces the haunted forest. The patrol argues about returning; Will has already seen eight motionless wildlings. Dialogue is newly written.
2. Advancing the text automatically moves Will and Waymar from the horses to the abandoned camp. Gared stays behind. Will examines the cold firepit and snow-covered lean-to; the reported bodies are gone.
3. Will automatically crosses to the sentinel and climbs. Waymar remains in the clearing. An Other emerges and distant watchers appear.
4. Passage-specific choreography shows Waymar's stand, exchanges of blows, shattered sword and death. The outcome is fixed, with no combat decision or clue collection.
5. After the Others leave, Will descends and approaches the broken sword. Waymar rises with his remaining eye blue, seizes Will and kills him. Action, darkness and restrained text convey this without graphic gore.
6. The story turns to Gared and automatically stages his flight south with the horse following. The ending offers replay and backtracking. This short escape dramatizes a known outcome; the novel does not narrate all these movements.

## Passage navigation and animation

Every narrative beat has text. **Next** advances one passage after its scripted action has completed. **Previous** returns one passage, including while the current action is playing. Going back reconstructs canonical state and staging, including journal, clues and fates; future outcomes must not leak into an earlier passage. Returning from the ending restores the final escape passage.

The user does not click objects, choose clues, steer with WASD or select ground destinations. Right arrow, Enter and Space advance; left arrow goes back. Native button/link keyboard behavior remains intact. Controls are visible, keyboard accessible and usable by touch. The chapter rail provides context and passage progress rather than tasks.

Thirty-two exported character frames form eight four-frame movement/action cycles. A deterministic choreography function maps current passage and elapsed time to character position, frame, facing, visibility, pose, camera and atmosphere. Previous and restart discard the old beat's staging. Next stays disabled until the current action's minimum duration ends; rapid input cannot skip its presentation. Pause stops the animation clock. Reduced motion suppresses frame cycles and effects while keeping the narrated sequence understandable.

## Sources, assets and boundaries

- Follow the approved simplified 64×64 character direction: compact figures, bold clusters, simple shading and readable silhouettes.
- Reuse the selected TV-inspired Walker appearance while preserving the book's plot. Add Waymar, Will, Gared, risen Waymar, fallen poses and animation frames for this prologue.
- Actual CraftPix source is Free Winter Nature Pixel Game Backgrounds, from its official itch.io mirror. Save URLs, source/license notes, selected images, prompts and hashes. Original downloads stay ignored; only required adaptations enter the game. Forest Objects was researched but not used.
- Export parry, sword slash and ice shatter from PixelFX version 0.3.0, pinned at `a84159688af3ca37a4be05a0d422b94451b2e24e`. The upstream record is `tools/vendor/pixelfx/UPSTREAM.json`. Bundle exported effects, MIT license and upstream notices, retaining Hollow Crown attribution for copied core code. No PixelFX network runtime, gallery, installer or fonts.
- Newly written dialogue follows factual events without reproducing the novel's prose. The escape staging and chosen visual designs remain labeled adaptations.
- This scene adds no GoT combat system and does not modify FE7 mechanics.

## Reliability and acceptance

- Complete the directed sequence from title to ending with only Previous / Next, then replay.
- Verify backtracking across the camp, climb, duel, death, rising, Will's death and escape restores each selected passage without stale animation or future state.
- Verify Previous during an action, Next timing guards, pause/resume, restart and reduced motion. Journal text must reflect reconstructed progress.
- Load local scenery, 32 animation frames and three effects. Show an actionable reload message for missing required resources.
- Preserve optional locally synthesized audio, pause/help, transcript/journal, restart and replay. No backend, account or runtime source-service dependency.
- At desktop and small mobile widths, retain readable dialogue and accessible controls without horizontal overflow. Record viewport emulation separately from physical-device testing.
- Run focused progression/choreography tests, existing tests, TypeScript and production build. Verify license and notice links enter the production bundle.
- Perform a new real-browser directed-edition pass and save screenshots. Earlier investigation-mode browser evidence is superseded and cannot establish this edition's acceptance.

## Reference sources

- User's plot summary, appearance preferences and directed-intro instruction.
- https://penguinrandomhouselibrary.com/book/?isbn=9780345535535
- https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Prologue
- https://free-game-assets.itch.io/free-winter-nature-pixel-game-backgrounds
- https://craftpix.net/file-licenses/
- https://github.com/patch-gg/pixelfx
