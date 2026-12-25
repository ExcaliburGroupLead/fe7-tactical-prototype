# Story level design: opening playable slice

## December 25 · route and objective QA (verified, private preview)

Starting #9 source: `9d64538f8a2e962e20a15d125267f822bfe30c04`; previous exact CI [51502430229](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/51502430229) and accessibility [51502430267](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/51502430267), both successful. For this follow-up, isolated QA materialized the affected production/test/development dependencies by Git blob identity and used the pinned package versions; it did not materialize the full art/release tree. TypeScript, all 97 level-design tests (72 new route cases), and seven actual Chromium 158 browser scenarios (keyboard, pointer, emulated touch and short viewport) passed. High Road now focuses Back when there are no eligible attack targets. Both encounters retain the approved objectives, existing roster, stock provisional stats and AI; no new campaign levels or saves are adopted. The local grayboxes are not the integrated public game.

- [High Road route/review results](high-road-first-battle.md#december-25-route-matrix-and-browser-checks): all 24 explicit departure orders for each of two distinct approaches; enemy defeat is never victory by itself.
- [Wolfswood route/review results](wolfswood-rescue.md#december-25-route-matrix-and-browser-checks): 24 action-order/rescuer/delay cases; protecting Bran and Osha plus explicit Secure Bran remains essential.
- [Next encounter options for owner review](next-encounters-owner-review.md): book chronology, show emphasis, suggested tactical choices, unresolved approvals. No implementation pending owner's hands-on playtest.

The level branch stays independent of mechanics #7, story #8 and combined #10. Exact CI on the updated branch, integration and physical-browser playtest are separate gates. No hosting, merge, change to the approved story objectives or balance claim.

Current drafts: [High Road escape preview and owner decisions](high-road-first-battle.md) and [Wolfswood rescue — next combat chapter review](wolfswood-rescue.md). The Bran I recon and tower sections below document historical prototypes, not campaign routes; they are distinct from the approved Bran V rescue.


This branch owns maps, scenario objectives, encounter pacing and level acceptance. Story/art owns dialogue, characters and presentation; the shared engine owns rules and FE6 parity. Reference base: frozen integrated draft PR #4 at `28af47530bc3b921ba22fe38a77e4953808d0eec`. The review branch does not alter that candidate, inherit sibling changes or replace existing saves.

## Verified source inventory and design direction

| Entry | Frozen implementation | Level-design direction / success gate |
| --- | --- | --- |
| The Others Return | Directed introduction with four authored gates: Will move/wait, Waymar clash, End Turn, Gared escape. Routes are scripted, not a general terrain map. | Preserve lesson order. Read the objective before first selection, Back never advances a lesson, and escape requires the explicit final action. Do not turn the authored clash into a secretly winnable fight or imply that its forecast is numeric. |
| The Wolves of Winterfell | Directed Bran chapter: judgment, return road, discovery, plea, Ghost and home. The existing discovery is a story stage; it is not a tactical battle. | Greybox a short optional-to-integrate scouting map between the road and discovery. Play develops spatial choice and objective commitment, not a new battle against the wolves. No hostile enemies, spoils or grind. Preserve canonical outcomes and character staging. |
| Winterfell Secrets | Directed court/crypt/letter thread with a native climb; separate tactical tower uses the original controller, an 8×7 one-unit window-seize route and three listening steps. | Keep the climb/window as a pressure-free traversal test. Target two beginner-proof route milestones; make Listen visible only at the top, with the existing three exchanges and no optional boss or contrived combat. Confirm which existing edition uses each climb before attaching any variant. |
| Eastern Watchpost | Neutral 8×7 original scenario, boss at (6,0) on fort; aggressive bandit (4,3), attack-in-range armor (5,1). Rowan survival is required. | Training control for formation, healing and comparison of cover versus open approaches. Keep first red threat readable before ending turn; no rebuild or retuning in this story branch. |
| Ridge Patrol | Neutral 8×7 map uses a vertical stone spine, north/south routes, forest pockets, and the original defeat-commander/Rowan condition. Boss (6,1), bandit (5,4), armor (6,3). | Use as the two-flank comparison control: show the active path without implying shared line-of-sight rules. Neutral trial, not an encounter on the book timeline. |
| Beacon Road | Neutral 9×7 final trial: fragmented stone road/walls and forest, boss (7,0), bandit (5,4), armor (7,3); same objective. | Use as the combined movement/forecast/positioning control. Do not switch to seize because a historical catalog labels a beacon; integrated trial uses defeat commander. |

Coordinates are zero-based. Historical prototype Signal Drill and its capture-the-beacon brief are not the current first trial. Trial balance, enemy placements and progression currently remain exactly as in the base. Neither live narrative branch nor official canon is being rewritten in this checkpoint.

Sources at the frozen base: [tutorial](../../src/got-prologue/tutorial.ts), [Wolves timeline](../../src/got-wolves/story.ts), [Secrets tower](../../src/got-secrets/tacticalTower.ts), [trial factory](../../src/got-pov/originalCampaign.ts), [first trial terrain and AI](../../src/content/playableScenario.ts), [later trial terrain](../../src/got-pov/catalog.ts) and [terrain costs](../../src/content/referenceScenario.ts).

## First candidate: Wolfswood Recon

[Map data](../../content/level-design/wolfswood-recon-v1.json). Walk the road to the clearing, then choose **Inspect clearing**, backed by the existing seize objective if integrated. The next reached story stage is always Discovery, regardless of path. The player shouldn't be asked to attack a wolf, use a story-changing consumable, or survive an invisible timer.

- Start at (1,5). Direct southern road reaches the clearing (7,3) in **2 turns** at movement 4. The marked northern forest spur takes **5 turns** by way of (4,1); trees cost two, road costs one, blocked ground is impassable. Both reach the same objective and are physically separate until the final tile. The open middle is an additional connector, not a required decision. If the forest spur does not earn its screen time in playtest, shorten it or drop it rather than adding enemies to justify it.
- Use a readable orientation landmark on both routes and keep any environmental note on the longer route optional and free of rewards. Story/art chooses the named scout, intended narration, palette, and whether the beat fits; the greybox only uses an unarmed provisional foot profile.
- First playtest gate: fresh user can identify the target and select a tile without a prompt; preview/Back doesn't advance; no accidental victory on hover or move; explicit Inspect commits once; reload of a committed crossing or clearing stays consistent; return to correct story passage and Journal. Include desktop pointer and narrow touch, no lost focus/cutoff, and capture both routes. Target <45 seconds of deliberate inputs on the direct route after learning the controls; measure before claiming.
- Integration target is the normal Chapter I route of `/got-game.html`, not a new competing main game. Reuse shared controller and an authored content adapter (existing tower is a structural precedent); verify content identity and adjacent passage checkpoint behavior before any save or host wiring. Don't enable a historical save to skip or replay the wrong beat.

## Checks and next handoff

```sh
node --test scripts/level-design/wolfswood-recon.test.mjs
```

Five standalone Node geometry tests and three actual shared-controller tests pass. The controller tests use the frozen base's untouched movement/actions/objective modules. Both routes reach the clearing on schedule; merely moving there does not win; one explicit Inspect applies the existing seize fact. Back cancels preview, walls reject movement, and Inspect off the target fails. On the one-unit roster, Wait automatically begins the next player turn; the host must not double-advance it. The first test harness incorrectly called both Wait and End Turn, then was corrected to match the real controller contract.

```sh
npm test -- tests/level-design/wolfswoodRecon.test.ts
```

Focused TypeScript also passed using the exact controller dependency source fetched from PR #4 and the repo's installed TypeScript version. The factory is isolated from the chapter host, so there is no browser, save/retry, package, or full-suite acceptance claim. Next: coordinate the narrow host handoff with Story/Art (including the fit of an insert and a named scout) and test desktop/touch from the actual Chapter I route. Private review only; no merge or deployment.

## Dev-only browser review

With dependencies installed, run `npm run dev` and open
`http://127.0.0.1:5173/dev/level-design/wolfswood.html`. Select the scout,
choose a marked tile, then Wait to commit the move and begin the next turn.
On the clearing, choose Inspect clearing. Back resets a tentative move;
Reset or reload returns to the first turn. The optional Route examples
panel gives both courses without imposing either route.

```sh
node scripts/level-design/wolfswood-browser.mjs
```

This starts an isolated loopback Vite server on port 5193, launches
Playwright Chromium, and stops the server afterward. Set `CHROME_BIN` if
using a locally installed Chromium without Playwright's bundled executable.
Chromium 158.0.8127.0 passed pointer at 1100×850 and emulated touch at
390×650. It exercised the 2-turn road and the 5-turn forest route, real
commands, wall unavailability, Back, Reset, refresh, horizontal fit,
no page exceptions, and no local/session-storage writes with an existing
sentinel value preserved. These are browser automation results, not
physical-device or first-time-user timing evidence. The main app and all
release entry lists are unchanged. The dev guard also compiled to an
inert shell when the developer HTML was deliberately built in production
mode during an isolated check; this was not a full release package rerun.

**Recommendation:** Keep the two-turn road as the candidate default if
the scouting beat is adopted. Do not require or reward the five-turn
forest on that first story visit: three extra Wait/move cycles currently
add no decision other than scenery. Use the longer course as a development
comparison, then shorten it or give it a meaningful non-reward clue if
Story/Art supports one and real playtesting shows added value. Do not
insert the beat into Chapter I, change chapter identifiers, or choose a
named scout until the owner reviews the design. No progression, production
navigation, or existing chapter outcomes changed.

Story/Art reviewed this as a testing-only sidecar. If adopted later,
present the insertion as a game adaptation, not as an event stated in
Bran I. Preserve the first finder, pup order and outcomes; do not invent
a canon route or scout identity.


[Winterfell tower comparison](winterfell-tower-pacing.md): also available
on the development server at `/dev/level-design/winterfell.html`.
Compare the original five-turn route with the three-turn handhold without
changing the live chapter or either layout's listening exchanges.
