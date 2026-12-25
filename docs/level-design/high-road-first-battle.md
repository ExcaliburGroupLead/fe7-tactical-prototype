# Book One decisions and High Road battle brief

## Current owner decisions

- High Road is the first full fight. The objective is to get Catelyn's party out, not to hold the pass or rout enemies. King's Landing remains cinematic.
- Castle Black sparring is the tutorial. The White Walker opening is cinematic. Tutorial implementation is separate from this level-design branch.
- This checkpoint does not decide the final playable cast, how unit knockouts persist, or whether these exact escape rules belong in the campaign.

## Play the development graybox

Run `npm run dev`, then open `http://127.0.0.1:5173/dev/level-design/high-road.html`. Blue tokens are placeholders for Catelyn's party; no named roster or class balance is implied.

1. Choose a blue token and a reachable tile. **Back** cancels a tentative move; **Wait** commits the move.
2. **Attack** uses the equipped stock weapon; the bow can cover the party at exactly two tiles. Select a highlighted enemy to see the shared engine forecast, then **Confirm attack**.
3. At the marked east exit (H3), the status names the arriving unit and focus moves to **Escape** while arrival is still tentative. **Wait** and **Back** stay available. A separate **Escape** activation commits that member's departure and frees the tile for the next. Get all three out to win. Arriving without Escape, waiting, or defeating all enemies does not win.
4. A required member knocked out before departure fails this preview. Reset makes a fresh local attempt. There is no turn limit, retreat dialog, persistent consequence, or save slot.

Try the sword escort from C3 to F3, the traveler from B3 to E3, and the bow escort from B4 to D4. Wait after each move, then bring each to H3 and Escape. That sample route works without eliminating the raiders. Alternatively, use the bow escort at D4 to attack the road raider on F4 from two tiles.

The adapter lives under `dev/level-design/` because the shared engine has no escape objective. Existing movement, stats, forecast, melee and ranged resolution, AI, phases and required-unit defeat are untouched. The adapter tracks confirmed departures in memory; departed units are removed only from this encounter after the stock Wait action commits. It uses no rout victory, timeout, or generic escape API. Before campaign adoption, review exactly who must escape, whether escorts can be left behind, controllable cast, consequences, and how a future save-aware escape objective should be represented.

### Story handoff check (proposed; not an approved scene)

Compare two successful routes through the developer preview: one using only
Wait and Escape (no player attacks), and one using combat before escaping.
If the authoring review keeps the book’s moment of temporary cooperation, show
it as a story beat that works in both routes. Do not require a hidden kill
quota, log an attack the player never made, or change damage, experience, or
weapon uses to force the beat. If the campaign later saves this scene, verify
that reopening does not play the beat twice or advance the story again.

Reuse the [existing keyboard escape and bow controls](../../scripts/level-design/high-road-browser.mjs)
rather than building another route. The keyboard route does not initiate an
attack; it can still include enemy attacks or counters. Separately use a
fixture with a known raider exchange: record pre/post HP and the returned
hit or miss, then compare the on-screen report and Journal entries to the
resolver order, including when that exchange ends the attempt.

This is an acceptance proposal only. No scene staging, roster, class, retry
policy, or final escape condition is approved here. The packaged opening
continues to exclude High Road.

### Owner review: one escort still on the map

Start with Catelyn at the exit and one required escort still on the map.
**Recommendation, not an adopted rule:** keep the battle active until the
required party escapes. Back should leave the departure log unchanged;
explicit Escape should record Catelyn once without clearing the map. The
existing test demonstrates the placeholder traveler leaving second and the
fight clearing only after the final required exit, with a raider still alive.

For comparison, [Thracia 776's manual](https://www.nintendo.co.jp/data/software/manual/WUP-N-JBFJ-JPN.pdf#page=11)
describes leader exit as victory and units left behind as prisoners.
[Path of Radiance Chapter 6](https://fireemblemwiki.org/wiki/A_Brief_Diversion)
also ends on the leader's exit, but awards bonus experience for units that
escape. Neither is the High Road rule. If Catelyn-only victory is preferred,
decide separately what happens to those left behind before implementing it.
The required roster and next-chapter carryover still need approval.

The [Path of Radiance manual](https://www.gamingalexandria.com/gc/Fire%20Emblem%20-%20Path%20of%20Radiance/Fire%20Emblem%20-%20Path%20of%20Radiance%20-%20Cleartype.pdf#page=9)
is a visual reference for blue, red, green, and yellow, not a control model:
it gives partners a separate phase. If a one-chapter guest is approved, keep
Parth's direct player-turn control for yellow and no direct control for green.
Who is required to escape is a separate decision from who is controllable.

### Campaign integration acceptance (not implemented)

The preview keeps only departed unit IDs and removes the active unit and its carried item instances after Escape. It has no campaign save, so this is not observed save loss. Do not build the next roster from the remaining battle state alone: an escaped unit and its equipment would be absent. Keep encounter departure separate from the approved next-chapter roster policy.

Before enabling the campaign route, exercise a synthetic unit that spends one weapon use and then explicitly escapes. Check that another unit can enter the freed tile, and that the transition has the departed unit's identity and exact remaining uses. Where the approved policy carries that survivor and item forward, verify both appear exactly once after save and reopen. A defeat or abandoned attempt must not commit a campaign roster or spend uses in the previous campaign save. If Rescue/Drop is exposed, confirm what happens to the carrier and passenger on Escape before implementing or testing that behavior. This checklist does not choose a roster, retry policy, or carryover rule.

**If a chapter-only ally is approved:** Use the existing player-faction bow escort as a control for the test, not as a roster decision. Exercise a yellow guest through the ordinary player phase, without adding a phase for that role: commit a legal action, verify a second action is refused in the same phase, then End Turn and verify the guest refreshes alongside the party. Confirm that a green NPC cannot receive player commands. After escape, check the next chapter's controllable roster against the approved guest policy. Where retry and reload are supported, confirm that the guest returns for High Road without becoming an additional permanent unit. Keep the survivor and equipment assertions above separate from the guest's controllability. No named guest or campaign rule is adopted here.

### Turn feedback and encounter history (browser check pending)

The current preview redraws after non-player steps and ignores their returned
actions. The turn counter and HP can update while status still repeats the
previous player exchange. This is a source finding, not a resolver failure.

- Exercise both explicit **End Turn** and automatic advance after the last
  available player action. First record a player attack; then verify that a
  later phase that changes party HP shows the transition and leaves the actual
  enemy action available to review, distinct from the earlier attack.
- Include a phase with no combat and the existing natural-defeat case. Verify
  no stale attack is shown as current, and check that the defeat can be traced
  to the committed enemy action. Read the returned results or the existing log
  in order; do not replay combat to reconstruct the history.
- On a narrow, short viewport, check that the selected tile, forecast, and
  focused Confirm/Back control stay visible and usable. Horizontal fit alone
  does not establish this. No runtime, phase rules, or campaign Journal scope
  changes are implied by this checklist.

### Last weapon use and a possible follow-up (browser check pending)

The preview prints the engine's forecast count directly. A
[synthetic one-use bow fixture](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/b66fc552a93d812b7597fb8c68dcb6b2c517a1a0/docs/reference/combat-range-foundation.md#last-use-forecast-discrepancy-browser-check-pending)
can show one strike before resolving a miss and a follow-up hit. Verify both
forecast rows with that fixture before adjusting the label. Keep “No counter”
out of range, and verify a guaranteed hit or an attack that consumes its last
use on a miss still shows just one attempt. This is presentation only. The
default High Road roster, escape objective, shared rules, and saves do not
change.

### Empty attack range (December 25: reproduced and fixed; receipt below)

In a fresh preview, move Bow escort from B4 to C4, then press Attack
with the keyboard. The target prompt says to choose Back, but the handler
only looks for an eligible board tile and finds none. A mocked handler
check found no focus call; confirm the actual browser's active element and
visibility immediately after Attack, before pressing Tab. Back remains enabled.

If reproduced, give Back focus in the empty target step. Enter there should
return to the command step; Back again should return the escort to B4.
Use B4 → D4 → Attack as the control: focus should land on F4, selecting
F4 should focus Confirm, and Back from the forecast should let the player
select the target again. Check that canceling consumes no turn, health,
weapon use or departure. Keep the current range and escape rules unchanged.

### Verification

```sh
npm test -- tests/level-design/highRoadEscape.test.ts
CHROME_BIN=/path/to/chromium node scripts/level-design/high-road-browser.mjs
```

The browser check uses the actual preview in Chromium 158 and passes keyboard-only, desktop pointer, and 320px emulated touch. The keyboard case uses Tab, Shift+Tab and Enter (no forced focus, clicks or touch): it checks ordinary Wait focus; the exit cue, marker, Escape focus and unchanged departure count at tentative arrival; access to Wait and Back; exactly one departure per explicit activation; a free exit; next-unit focus; and final Reset focus. The original preview failed the new exit cue assertion. The pointer/touch control suite still passes. It exercises range-two forecast/attack, Back at the exit, three separate departure commitments, defeat through real enemy phases, reset/reload, and zero local/session storage writes. Unit checks cover surviving-enemy success, all-enemies-defeated not winning, stock inputs, and required-unit defeat. All 12 level-design unit checks, typecheck, and release build/package passed. The generated release directory and ZIP omit the High Road preview and its cue; no release manifest, gameplay rules, save paths, or art changed. No physical-device, Safari, or Firefox claim.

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

## Development preview: two-sided combat forecast

High Road now shows range and separately names each side of the existing
stat-driven forecast. Each side that can strike shows damage per strike,
hit and critical percentages, and strike count. A defender that cannot
retaliate is labeled **No counter**, without spurious zero damage or chances.
Confirm and Back still use the same controller; the provisional roster,
escape objective, story handoff, and saved game are unchanged.

Chromium 158.0.8127.0 reproduced the missing defender values on draft
`0dfbfca506031221e4b879ad918e8909f2dc9a06`. The updated preview passed
keyboard-only, desktop pointer, and 320px emulated-touch reviews. Each
compared the real board's output to a separate controller forecast for Sword
escort C3 → F3 vs. North raider F2 and Bow escort B4 → D4 vs. Road raider
F4, including Back/reselect, unchanged pre-confirmation board/HP, and
existing escape, defeat and zero-storage-write controls. The separate
controller's forecast left its battle state untouched. All 12 level-design unit tests, TypeScript and
release build/package passed. The production ZIP is byte-identical to the
prior receipt (`2c8c33838aed461dfd02e337f0d6f9da1e7098759ad310aad45ab83e726ffeb9`)
and excludes the dev route. No hosted build or physical-device claim.


## December 23 owner decision and named graybox

Owner selected all four must escape: Catelyn, Bronn, Tyrion, Morrec. The development preview uses existing reference fixtures only (including an independent copied stock axe for Tyrion and two-tile bow for Morrec), not final class/stats or art. Defeating all enemies or escaping only Catelyn does not win. Each unit commits an Escape separately; a required defeat fails the preview and Reset starts a clean scenario. No permanent-loss behavior, campaign integration, production save or release adoption is implied.

The preview keeps the selected forecast defender highlighted independently of interactive targets, places forecast and command panels next to a height-bounded map on short landscape screens, and exposes a named exit-blocked cue after Wait. The new tests cover all four individual defeat conditions, refusing duplicate combat confirmation with unchanged committed state, and occupying the exit, waiting, the blocked ally, and same-square Escape on the next player turn without losing ownership of the exit. Browser assertions now cover the viewport bounds, marker, forecast rows, and named four-person departure route. Local overlay verification: all 17 level-design unit cases and TypeScript passed. The installed Chromium launcher could not find its native executable, so updated browser cases and physical devices are unverified. This is a dev-only preview using the shared engine; no campaign saves or shipping path changed.


### Morrec chapter-support presentation

Morrec remains a controllable player-phase unit, with unchanged bow, stats, actions and required-unit defeat behavior. The map now distinguishes his token with yellow (blue is the regular player party); the visible legend and accessible tile label both identify `Chapter support · Must escape`. The owner-approved four-person departure test now explicitly leaves Morrec until last: 3/4 is still in progress, his explicit Escape wins, and a repeated departure is refused. Unit suite 17/17, TypeScript and browser script syntax passed in the local overlay; browser launch/physical phone verification remains pending. No new rules, support bonuses, roster decisions, or campaign saves.


## December 25 route matrix and browser checks

The actual unmodified preview reproduced the empty-range defect in Chromium:
Morrec B4 → C4, Attack yielded the intended No targets prompt, but the
active element was the body rather than a usable command. Only High Road's
dev-view focus fallback changed. When no eligible attack target exists, Back
receives focus; Enter restores commands. Cancel returns Morrec to B4 without
committing movement, turn advancement, HP, action/weapon use or departure.

The new `encounterRouteMatrix.test.ts` checks **48 High Road cases**:
each of 24 departure orders for the following two stock, fixed-seed approaches.

- Move Bronn C3→F3, Catelyn B3→E3, Morrec B4→D4, Tyrion A4→C3;
  commit Wait without initiating any player attack. Existing enemy-turn
  actions/counters may occur. Both raiders survive this particular route.
- Same formation, but Bronn attacks F2 in melee and Morrec attacks F4
  at bow range two. The two-sided stock forecast checks counter eligibility;
  confirmation consumes actual weapon uses. Both enemies are defeated by
  turn 2, yet the objective remains in progress.

In both cases each explicit Escape occurs on player turn 2, never by
preview or mere arrival. All four required IDs are removed individually.
All order permutations include support leaving first/last; neither the
leader nor clearing the road triggers early victory. A last stock action
can advance the underlying turn/phase before the scenario adapter latches
the terminal result; tests assert the actual four commitments, not a
spurious requirement for another player phase after terminal success. Reset
restores the original required roster.

Actual Chromium 158.0.8127.0 passed keyboard-only navigation with empty
and ordinary attack range, pointer and 320px emulated touch with both
escape approaches, and 320×568/844×390 forecast and controls fit. Existing
browser defeat/retry and no-storage-write checks remained green. All 97
level-design tests and TypeScript passed. These are reproducible successful
routes at the current provisional fixture/seed, not evidence that every
random seed or final character build is balanced. No rules, maps,
roster/classes, story handoff, canonical saves, release bundle, merge or
hosting changed; physical-device acceptance remains open.
