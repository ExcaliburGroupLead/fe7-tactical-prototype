# Book One decisions and High Road battle brief

## Current owner decisions

- High Road is the first full fight. The objective is to get Catelyn's party out, not to hold the pass or rout enemies. King's Landing remains cinematic.
- Castle Black sparring is the tutorial. The White Walker opening is cinematic. Tutorial implementation is separate from this level-design branch.
- This checkpoint does not decide the final playable cast, how unit knockouts persist, or whether these exact escape rules belong in the campaign.

## Play the development graybox

Run `npm run dev`, then open `http://127.0.0.1:5173/dev/level-design/high-road.html`. Blue tokens are placeholders for Catelyn's party; no named roster or class balance is implied.

1. Choose a blue token and a reachable tile. **Back** cancels a tentative move; **Wait** commits the move.
2. **Attack** uses the equipped stock weapon; the bow can cover the party at exactly two tiles. Select a highlighted enemy to see the shared engine forecast, then **Confirm attack**.
3. At the marked east exit (H3), **Escape** commits that member's departure and frees the tile for the next. Get all three out to win. Arriving without Escape, waiting, or defeating all enemies does not win.
4. A required member knocked out before departure fails this preview. Reset makes a fresh local attempt. There is no turn limit, retreat dialog, persistent consequence, or save slot.

Try the sword escort from C3 to F3, the traveler from B3 to E3, and the bow escort from B4 to D4. Wait after each move, then bring each to H3 and Escape. That sample route works without eliminating the raiders. Alternatively, use the bow escort at D4 to attack the road raider on F4 from two tiles.

The adapter lives under `dev/level-design/` because the shared engine has no escape objective. Existing movement, stats, forecast, melee and ranged resolution, AI, phases and required-unit defeat are untouched. The adapter tracks confirmed departures in memory; departed units are removed only from this encounter after the stock Wait action commits. It uses no rout victory, timeout, or generic escape API. Before campaign adoption, review exactly who must escape, whether escorts can be left behind, controllable cast, consequences, and how a future save-aware escape objective should be represented.

### Verification

```sh
npm test -- tests/level-design/highRoadEscape.test.ts
CHROME_BIN=/path/to/chromium node scripts/level-design/high-road-browser.mjs
```

The browser check uses the actual preview and checks desktop clicks and 320px touch input. It exercises range-two forecast/attack, Back at the exit, three separate departure commitments, defeat through real enemy phases, reset/reload, and zero local/session storage writes. Unit checks cover surviving-enemy success, all-enemies-defeated not winning, stock inputs, and required-unit defeat. The release build omits the preview; no release manifest, gameplay rules, save paths, or art changed. No physical-device, Safari, or Firefox claim.

## Historical review (superseded by the owner decisions above)

## Confirmed

- High Road ambush (Tyrion IV) is the first full tactical fight.
- The King's Landing street ambush (Eddard IX) is cinematic. Do not make it a playable survival encounter.
- Direwolf discovery and Bran's climb, discovery and fall remain cutscenes.

## Tutorial choice for owner review

Jon spars at Castle Black in Jon III, after arriving as a recruit and before his vows in Jon VI. It occurs before Tyrion IV; keep it at that point in the story. Moving the tutorial here would let the White Walker opening stay cinematic without teaching on characters who will not be playable afterward. Teach selection, movement, melee forecast, and ending a turn with Jon; introduce ranged combat during High Road. This replaces rather than adds to the old tutorial. **Proposal only**: do not change the opening, tutorial placement or relevant saves until Parth confirms.

Sources: [Jon III](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Chapter_19), [Jon VI](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Chapter_48), [Tyrion IV](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Chapter_31), [Eddard IX](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Chapter_35).

## High Road: objective choice for owner review

- **A. Get Catelyn's party to safety (recommended).** Make reaching a clearly marked exit the goal. The tactical choice is when to hold the approach and when to move the party forward. It fits a traveling party and avoids demanding that the player defeat every opponent. Candidate roster for review: Bronn and Tyrion with a small escort; Catelyn's role and exact controllable roster are not fixed. Teach one ranged decision on the map; defer siege from this first fight.
- **B. Hold the pass.** Keep the group safe from attack until it can advance in the story. The choice is how to use cover and trade space. Easier to read, but a fixed hold can encourage waiting in place. Do not set a timer or select exact scripted beats until approved.

The ambush itself is book-based. Both objective options and candidate unit roles are adaptations. Preserve the book outcome and character beats; bring the owner the proposed objective, roster, and what play can change before implementation. No class assignments, rule changes, new playables, map code, save changes, or publishing in this checkpoint.
