# Castle Black tutorial and directed White Walker opening

## Approved story order

The White Walker opening is a directed cutscene. It keeps the existing
authored passages, ranger fates, timed visual staging, and Journal. Tapping
the scene or selecting Next advances dialogue. There are no selectable units,
map actions, or combat/turn requirements. Continue opens Wolves of
Winterfell; the direwolves remain a cutscene. Winterfell Secrets retains its
directed tower and fall, then hands off to Castle Black yard practice.

At Castle Black, Jon is already a recruit but has not sworn his vows
([Jon III](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Chapter_19),
[Jon VI](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Chapter_48)).
This is an original practice vignette, not a claim about his precise training
opponent, injuries, or book dialogue. Its three short drills teach movement
preview/Back/Wait, forecast and confirmed melee practice, and End Turn.
They use the shared BattleController with existing neutral fixture stats and
equipment; the drills reset their fixture between steps rather than changing
combat rules or defining story classes. No XP, injuries, or rewards transfer.
The first full fight remains High Road, which is not included here.

## Checkpoint and release boundary

- The directed White Walker cutscene writes only
  `got-story:others-directed:save:v1`; its payload is the last shown passage.
- Castle Black writes only `got-story:castle-black-tutorial:save:v1`; it stores
  completed drills, never a tile selection, preview, or forecast.
- Older White Walker tutorial bytes remain in the original archive slot. A
  separately labeled resume is shown when that slot already contains data.
  No automatic migration or import into the opening or the new tutorial.
- Starting or resuming fixed Company Trials now goes directly to that trial,
  and replacing the trial does not read or reset the archived forest tutorial.
  Other campaign editions and both Winterfell climb archives are unchanged.
- Same-origin frame handoffs validate the current frame and expected content.
  Prologue and drill writes use the existing sequential checkpoint guard.
  Browser storage is local, not a cross-tab lock or a cross-device save service.

Review package: SHA-256 `87213ecc0740fbf3bb5fd8a794c75698eef5c6006373037895be60d325c36ae1`.
There are 143 built production files and 147 allowlisted served routes. The
new tutorial uses DOM/CSS, not new art. No hosting or device/Safari acceptance.

Local verification: normal TypeScript and release build/package; 7 Castle
Black/directed Winterfell unit cases. Browser scenarios exercise the packaged
game menu, every opening passage across its former gates, existing Winterfell
scenes, the new drill flow and both save streams. The prior archive keeps its
own interactive test coverage. Battle playback is a separate review.

Expanded checkpoint testing on the package inputs: 215 story, prologue and
package unit cases; eight Chromium desktop/emulated-touch pixel-playback
cases (melee, bow, skip/reload/reduced motion and failed render); four
desktop/touch trial/archive isolation cases. All 147 served HTTP payloads
matched their manifest and 112 runtime PNGs matched the prior combined
build. The local static mirror has 148 files including its entry page.
The mirror is not hosted and no merge or deployment was done.

On a fixed-v1 Company Trials reset, install the fresh briefing only after the
existing single-key save guard verifies the write. Quota failure or a newer
checkpoint leaves the current in-memory battle and old stored bytes intact.
This replaces the former accidental dependency on writing a forest tutorial
checkpoint first. A successful explicit reset changes only the fixed-v1 slot.

Both Chromium modes passed 12 final packaged checks across failed and
successful verified reset, concurrent tactical update, untouched archive,
Castle Black handoff/resume, and the actual fixed-trial swing/miss. The
preceding identical-story package also passed the full opening and directed
Winterfell routes on desktop and emulated touch, and all eight animation
cases. The final lifecycle patch did not change story or animation logic.
