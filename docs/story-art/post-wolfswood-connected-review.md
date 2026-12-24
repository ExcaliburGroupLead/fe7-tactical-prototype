# Post-Wolfswood directed story (isolated review)

Parth's approved direction puts real combat only where the book supports it. After the successful Wolfswood rescue, this story-only sequence handles Osha's surrender and questioning, then returns to Tyrion's trial. No later battle, automatic recruitment, XP, stat progression or battle-log rewrite is introduced. The same original adapted lines play after either validated Robb or Theon rescue path; no line assigns the rescue to either companion.

| Index | Place / book anchor | Adaptation and art |
|---|---|---|
| 0–1 | Wolfswood, Bran V | Bran is safe; Osha yields and is taken into custody, with one original speech line. Existing Wolfswood road illustration; no invented Osha face or incorrectly ambulatory Bran art. |
| 2 | Winterfell · after rescue | Osha is brought back for questioning, her future unsettled. Existing courtyard art. |
| 3–5 | Eyrie High Hall · Tyrion V | Hearing, Tyrion demands trial by combat, Catelyn's concern. Separate Hall blockout; Catelyn's verified sheet face only on speech, other faces explicitly pending. |
| 6–7 | Eyrie godswood · Catelyn VII, **later, after Eddard X** | Bronn stands as champion and defeats Ser Vardis Egen in the later godswood trial. The intervening capital POV is omitted, not collapsed into the hearing. Distinct labeled godswood prototype; duel is narrated, not a player-controlled combat or fabricated animation. Tyrion is released under the court's verdict; who attacked Bran remains unresolved. |
| 8 | Bloody Gate · after trial | Tyrion and Bronn leave the Vale via the Bloody Gate. Labeled environment blockout and original narration; no fake named portrait or new battle. |
| 9 | Saved story ending | Journal and Return remain; no further chapter is adopted or automatically entered. |

Only existing assets are consumed: `dialogue-portraits/catelyn.png` (160px; [manifest](../release/dialogue-portrait-crops.json)), `pixel-sprites/simplified-v02/native/catelyn_stark.png`, `wolves-of-winterfell/art/environments/wolfswood-road.png` and `winterfell-courtyard.png`. Tracked `lannister-family/sheets/tyrion-02-details-v01.png` does exist, SHA-256 `fecedd8d1100a6aa65da97f3836b6c2b8496f917ccc9422c31bd577de1481052`, but the corresponding generation receipt explicitly says approval pending. It is not a verified runtime crop and is intentionally not imported or shipped. Osha, Lysa, Bronn, Vardis and Tyrion runtime portrait gaps; exact Hall/godswood/Bloody Gate art are labeled rather than solved with false identity or source imports. Existing sheet/asset decisions remain intact.

## Typed integration contract

- `src/got-story/postWolfswood/checkpoint.ts`: `POST_WOLFSWOOD_SAVE_KEY='got-story:post-wolfswood:v1'`, `POST_WOLFSWOOD_CONTENT='osha-tyrion-hearing-duel-departure'`, `readPostWolfswoodStage(storage)`, `advancePostWolfswood(storage,shown,hasCompletedWolfswood)`, `hasPostWolfswoodEnding(storage,hasCompletedWolfswood)`.
- `src/got-story/postWolfswood/story.ts`: `POST_WOLFSWOOD_END_INDEX=9`. `view.ts`: `mountPostWolfswood(container,storage,onReturn,hasCompletedWolfswood)`. Include `view.css`, prior `postHighRoad/view.css` and four exact existing assets; exclude review entry/module.
- The integrator must supply mandatory `hasCompletedWolfswood:()=>boolean` from validated High Road/briefing admission plus canonical Wolfswood replay's successful rescue outcome, Bran rescued and Osha alive. Do not gate on a particular named rescuer, URL, mutable flag or mere checkpoint presence. Admission is rechecked on mount, before every commit and before recognizing terminal saved state. Partial, defeat, malformed replay or callback failure fail closed. The story only consumes the verdict, never reads or mutates the underlying battle, rewards, roster or Journal.
- The ordered checkpoint is monotonic for sequential tabs: a stale click resynchronizes without advancing the more current passage; invalid/unreadable bytes remain intact. Compare/write is not an atomic browser lock. Reload, Return/Continue and terminal Journal do not duplicate the ending. The private `/dev/story/post-wolfswood.html` maps its rehearsal exclusively to `got-review:post-wolfswood:v1`; it cannot manufacture a canonical checkpoint. The release package denies the review routes and rejects the private review marker even in a hashed bundle.

## Verification

```sh
npm ci
npm run dev
# Open http://127.0.0.1:5173/dev/story/post-wolfswood.html
npm test -- tests/got-story/post-wolfswood.test.ts
```

66 focused story/package tests and types passed locally. Unit tests simulate the host's validated successful Robb and Theon outcomes, partial/defeat/Osha-dead/malformed rejection, revalidation before write and identical ordered passages; the real replay and callback remain integration acceptance. Source browser test covers desktop/touch portrait/landscape, genuine Catelyn crop, missing face cues, narration, keyboard/tap, second-tab and reload/Return with unchanged seeded battle Journal, previous story, training, archive and trial slots. Package variant verifies the review cannot be accessed. No previous preview scope changed. Exact-head CI remains the browser gate.

Actual Firefox desktop with pointer/keyboard acceptance passed both connected story source tests, including 320×640 and 844×390 viewport fits. Three actual immutable-package Firefox negative browser tests passed (King's Landing, post-High-Road, post-Wolfswood exclusions). This is not physical touch/Safari or Chromium evidence. All 147 actual launcher-served file hashes matched and private-preview markers were absent. The same 143-file release / 150-file package retained exact ZIP SHA-256 `fbad48d810918a95d07ed15f98256aa1eb571198206c85d3fc437e8ddcf9338b` and 13,166,715 bytes; both source and package configurations list all 22 integrated-story cases. Exact-head hosted CI remains the independent Chromium/touch gate.
