# Winterfell Secrets

Chapter II continues The Wolves of Winterfell at `/winterfell-secrets.html`. Robert's visit and the secret letter use Previous/Next storytelling. Bran's tower passage is a playable climb and listening sequence. The chapter remains separate from the FE7 reference game.

## Run on another device

Clone this private repository with authorized GitHub access, install a current Node.js release compatible with the package's Vite version, then run:

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:5173/winterfell-secrets.html`. The Wolves ending also links to Chapter II. To test from a phone on the same trusted local network, run `npm run dev -- --host 0.0.0.0` and use the development computer's local IP and port. The normal development command binds only to localhost.

```sh
npm test
npm run build
```

The production build contains the chapter's local images and scripts. It needs no image-generation service, external audio, or API key at runtime. Serve `dist/` with an ordinary static web server; opening the HTML directly through `file://` is not supported. Preserve the existing Vite deny rules for private reference ROMs and research files.

## Controls

| Action | Keyboard | Visible control |
| --- | --- | --- |
| Story forward | Right arrow, Enter, Space | Next |
| Story backward | Left arrow | Previous |
| Move during the climb | A/D or left/right arrows | Hold Left/Right |
| Jump | Space | Jump |
| Climb a nearby iron grip | Hold W or up arrow | Hold Climb |
| Listen at the upper window | Hold E | Hold Listen |
| Leave the playable passage | P | Previous |
| Pause | Escape | Menu |

Movement takes over the arrow keys during the climb. Broad balconies save checkpoints. A fall returns Bran to the most recent safe balcony, with no death or lost heard exchanges. Move to the next iron grips, jumping across gaps where necessary, then hold Climb. The camera follows Bran up the wall.

At the window, hold Listen while the on-screen wind cue is quiet. Release when approaching footsteps appear. Listening during danger fills the attention meter; reaching its limit retries the current exchange while preserving the earlier exchanges. Three exchanges unlock Next. These actions do not change the fixed story outcome.

The menu pauses movement, listening and animation timers. It also provides the journal, replay, reduced motion and optional locally synthesized sound. Changing tabs pauses an active chapter; held controls are cleared on focus loss. Previous reconstructs the selected story passage; re-entering the playable climb starts that section again.

## Story and art boundaries

The sequence adapts Eddard I, Catelyn II and Bran II, with a clearly labeled later aftermath from Bran III. Ned hesitates in the crypts and accepts only after the private letter discussion. Lysa's accusation remains a claim. Luwin finds the coded message below the false bottom of a lens box; Catelyn reads and burns it in her Great Keep chamber.

Bran is seven, standing and physically able during the climb. He approaches the First Keep on his way toward the Broken Tower. The twins remain fully clothed in a private conversation; the camera stays outside the window. Original dialogue and a restrained affectionate gesture convey their hidden relationship. No sexual act or nudity is shown. Jaime's false rescue precedes his deliberate push. The fall cuts to darkness before impact, and the later text states Bran's survival, coma and loss of the use of his legs. No healthy standing Bran is shown after the fall.

The balcony route, iron grips and listening rhythm are original gameplay proposals. The generated tower measures 768×1152; a 768×512 camera views it. Code-drawn ledges align with the artwork's upper window at x420–503/y202–304, with the final ledge at y310 and listening range x410–520. Court, crypt and private-room staging compress the cast and locations. All narration is newly written rather than copied book prose. See the [source and adaptation record](../assets/got-book-one/winterfell-secrets/references/source-and-adaptation.md).

## Implementation and verification

`src/got-secrets/tower.ts` owns deterministic movement, one-way ledge landing, grip capture, checkpoints, listening, safe retries and pause/reset. `model.ts` owns narrative progression and the gameplay gate; Phaser in `scene.ts` renders those states. `main.ts` provides accessible native buttons, keyboard/pointer input, pause and story UI. No FE7 combat rules are changed.

Fourteen focused tests cover jump/landing, held-jump behavior, movement bounds, grip proximity, a complete input-only climb route, falls/checkpoints, listening requirements and retries, three-exchange completion, pause/reset, progression gates, Previous reconstruction and the surviving ending. The window alignment correction was verified with failing-then-passing tests. The recorded full run passed 121 tests with one existing TODO, TypeScript, and production build. Chrome completed the real keyboard climb, listening retry, pause, touch-emulated listening, three-exchange gate, push rewind and surviving ending; desktop and 390px mobile layouts had no horizontal overflow. See the [exact QA record](../assets/got-book-one/winterfell-secrets/review/browser-qa-v01.json). The Chrome connection closed before replay and climb-reentry browser checks; those remain covered by pure tests rather than browser acceptance. Physical touch hardware, sound quality, reduced-motion settings and load-error recovery were not exercised. The root task integrated the covered-Bran bed tableau after these captures and owns its final screenshot plus the final full build after the last art/import changes.

Final integration: added the generated covered-Bran bed prop for the aftermath, with Catelyn beside him. `review/bedside-final-fixture.jpg` is a labeled renderer fixture, not a second gameplay run. It supersedes the older aftermath artwork screenshots. The final combined suite has 122 passing tests plus one existing FE7 TODO; production build passes.
