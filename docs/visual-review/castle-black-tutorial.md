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

## Castle Black history check (open)

The current build restores the completed drill, not the sparring exchange.
The sparring result comes from the shared combat controller and is held in
the mounted lesson. Castle Black has no local Journal, and the host Journal
is disabled in this mode. Existing reload coverage verifies lesson progress,
not retrieval of the result. This is a source finding, not a new browser run
or a lost checkpoint.

During the browser review, commit the practice attack and record the visible
result. Reload before End Turn, resume Castle Black, verify Lesson 3 can
continue, and record whether the exact exchange can be retrieved without
replaying it. For a future history change, test that the Journal shows the
actual committed result exactly once after animation skip or reload, and
that a stale tab cannot overwrite it. An older index-only checkpoint must
still resume without inventing a hit, miss, or counter. This does not decide
whether history should span chapters or change the verified playtest build.

## Owner-only browser review candidate (December 3)

Prepared, not hosted. This is the story and visuals draft, not a new
three-branch integration or a full campaign. The reviewed PR head is
`076ac7416a20e6234f7f9a2ce61a9724993c46fb`; GitHub Actions executed PR merge
`76282f7b725c96a2cf2f43bd021cc98276cb1f37` in
[run 46971383982](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/46971383982).
All seven browser-workflow jobs passed. Physical Safari was not tested.

- [Static runtime artifact](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/46971383982/artifacts/15652519971),
  SHA-256 `62ce7f797811475e306b3056e62fd5a337545b6856d5f94b1fb9b7fd08fe71a2`,
  expires December 9 at 21:11 UTC. It contains 143 production files and three notices.
- [Packaged browser evidence](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/46971383982/artifacts/15657982981),
  SHA-256 `4330fe90f520856cdcafe6dce3d3ce089c1eb8116c08a0f9d871adbf92051fdd`,
  expires December 5 at 21:39 UTC. The separate tested game ZIP in its receipt
  is `a1d855ced0b5d592d00c199ff93580cb5cf2417ce55c32b60a9a86415f15f30d`.
- Each static production file matched both the package manifest (byte count and
  SHA-256) and its tested HTTP route (status 200 and SHA-256). All three notices
  matched their counterparts, at relocated paths. The 143-file production
  fingerprint is `940909a03e1a25b89a071a7f00f34b5d1445e025eddd8433da08cfd5b5870d32`
  (sorted UTF-8 relative path, NUL, raw file bytes, NUL). The entry
  `got-game.html` hashes to `185188946053c049c07e695a5ae6e5dfc026f8507e5a83c3a3c3e2c8ffccd608`.
  The verified static archive includes no source tree, source maps, ROMs,
  test reports, launcher, or High Road preview.

After expiry, rebuild the pinned CI tree with Node 22.23.5,
`npm ci --ignore-scripts`, and `npm run build:release`; compare the production
fingerprint before adding the three notices as the workflow does. Keep the
approved runtime only as the host's content root, not the repo. After hosting
is approved, verify that signed-out requests for the entry, chapter frames,
direct scripts and sprites cannot get game bytes. Verify signed-in play at
`/got-game.html`, then The Others Return → direwolf discovery → Winterfell →
Castle Black. Try move/Back/Wait, confirm the second drill's combat forecast
and observe the swing, finish End Turn, then reload and resume on the same
origin. Saves are browser-local. No public sharing, hosting, or merge was
performed; High Road remains a separate draft.
