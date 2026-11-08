# Proof-of-value mechanics implementation

This records the [Tuesday proof-of-value delivery goal](got-pov-delivery-goal.md).
The owner selected the White Walker scene as the prologue on November 2; it
was received from private branch `codex/others-return` at
`bcb78602d833d1616acd713418a25e3dda8eab94`. The owner's later tutorial request
turns **The Others Return** into four guided player-action lessons before the
neutral tactical encounter. Current source verification passes 315 unit tests,
all three builds, 48 desktop/mobile browser cases and two exact packaged
tutorial workflows; see the
[tutorial revision record](got-prologue-tutorial.md) for exact packaged results.
This is a
playable slice, not the completed story campaign.

## Current playable route

Run the checkout's Vite server and use `/got-pov.html` on the same machine.
The separate workbench remains at `/mechanics-lab.html`; the FE7 reference
encounter remains at `/`. Cloud loopback does not create a remotely hosted URL.

At this checkpoint Vite is left running at
`http://127.0.0.1:5173/got-pov.html` inside the cloud environment. Live HEAD
checks returned 200 for the three playable routes and 403 for actual ROM,
reference-manifest, private-probe and filesystem ROM routes. The existing
serving configuration was preserved. Restart the server if the environment
restarts; this loopback URL is not reachable from the owner's laptop.

Fresh entry begins with **The Others Return**, using the handed-off artwork,
dialogue and choreography. Complete selection/movement/Back/Wait, forecast and
attack commitment, End player phase, and Escape at four guided gates. Next is
blocked until required actions and their animations finish. The story still
has 28 passages; confirmed End player phase advances directly into its enemy
response. Continue to the tactical encounter at the ending. Optional sound,
pause, journal, reduced motion and reverse navigation are retained.

The handoff reaches the clearly labeled **Signal Drill** training briefing.
Its party is Shieldbearer (soldier), Bowhand (archer), and Field Medic. They
are test fixtures, not classes/stats assigned to the approved story cast. The
training map is not a duplicate of the other chat's scene layouts. The explicit
**Open mechanics encounter** control also permits independent mechanics review;
that route is not evidence of completing the prologue.

Start the encounter, select a ready unit, choose a destination or the current
tile, and select an action. Back unwinds targets/forecasts and movement previews.
Only a confirmed command or Wait commits movement and the action together.
The mission requires all three enemies defeated and the beacon at G2 secured.
Wait/end-phase forfeits remaining actions and lets deterministic enemies act.

The earlier `/workspace/got-pov-playable/GoT-POV-Mechanics.zip` is a
mechanics-only checkpoint and predates the prologue. The subsequent
`/workspace/got-pov-integrated/GoT-Playable-Slice.zip` predates interactive
lessons. The tutorial revision package is
`/workspace/got-tutorial-playable/GoT-Tutorial-Slice.zip`, containing the two built
pages and only their required runtime files/notices. Extract it into its own
folder and follow its README's local-only server instructions. No ROMs, player
saves, unused masters, raw CraftPix packs or galleries belong in that artifact.
This is not a hosted link; direct file opening remains unverified under managed
browser policy.

## Implemented rules versus deliberate scope

- Forest costs two movement; walls block movement. Units can pass living allies
  but cannot stop on them or pass through enemies.
- A unit gets one move followed by one action. The soldier has adjacent melee;
  the archer has Manhattan range 2–3; the medic has adjacent nonmagical care and
  three finite supplies. No overheal or full-HP action can produce rewards.
- Combat forecasts exactly match a single resolved strike. Damage is
  `max(1, power − guard)`, capped to the target's remaining HP for event/reward
  reporting. There are no critical rolls, misses, counters or weapon durability
  in this provisional ruleset.
- Walls do not yet implement projectile line-of-sight. Forest affects movement,
  not damage/avoidance. These explicit limits are not claims about final GoT
  mechanics or reference FE7 behavior.
- The training captain stays at the beacon; the other enemies follow legal
  deterministic movement/attack choices. All player units down, or exceeding
  the explicit 20-turn training limit, causes defeat.
- Brace, charges, reconnaissance, deep inventory, supernatural abilities,
  recruitment, permanent death and a multi-encounter campaign are not part of
  this neutral MVP. The lab's other class descriptions remain proposals.

All tuning is in `src/got-pov/catalog.ts`, with an independent game/ruleset and
content version. No FE7 `GameState` metadata, battle RNG or story assets are
imported. The current working growth mode is fixed and is serialized; a seeded
mode is supported by state creation/validation without changing saved outcomes.
Final growth policy remains open.

## Real XP, results and promotion

The neutral trainees start at career level 4 (300 XP) to make one legitimate
mission demonstrate the defined level-5 promotions. This is a demo fixture,
not a proposed starting level for named characters.

Provisional mission rewards:

| Event | XP |
| --- | --- |
| Effective player attack | 10 |
| Enemy defeat by player | 20 additional |
| Effective care | 15, with 30 care XP per target per mission |
| Secure beacon | 25 |
| Victory | 100 per party member |
| Overall mission cap | 175 per party member |

Events have encounter-specific monotonic IDs. Already processed events do not
pay twice; completion is recorded durably, and new rewards after completion
are rejected. Enemy actions, zero-effect care, Wait and movement give no XP.
Battle state, pending rewards and results are committed atomically.

XP remains pending during the mission. On victory it is applied once with the
result state; this avoids inventing mid-battle level-up HP/growth rules. Defined
class promotions become available only after committed victory. Class benefits
are derived once; promotions preserve earned career XP in this working policy.
Results show derived post-promotion maximum HP, power, guard and care separately
from the completed battle's HP. Promotion does not rewrite that battle.

Defeat applies no progression. Retry restores the original party, supplies,
positions, XP and empty reward ledger. Replaying a victory explicitly discards
that attempt's rewards/promotions before starting again, so it cannot farm
retained rewards. A larger campaign/replay reward policy remains future work.

## Save/resume and recovery

The tutorial persists a validated passage and committed milestones under
`got-prologue:save:v2`, schema 2, story content `others-return-bcb7860` and
tutorial `forest-tutorial-v1`. Loading reconstructs fates/journal/staging and
retains committed lessons, while discarding selections/previews and replaying
the current action. Older v1 story-only saves remain unchanged and offer an
explicit fresh tutorial start; they never imply lesson completion. Arbitrary
script/asset paths/model flags are rejected. Corrupt/unsupported raw v2 data
stays intact until confirmed replacement; storage failure supports truthful
unsaved play.

The story runs in its own same-origin iframe, keeping its global CSS, input,
scene timer and audio separate. Only the current connected frame's exact
versioned completion message can hand off; origin/source/content checks reject
stale or unrelated messages. The ending button sends completion once. Removing
the frame releases its scene; lifecycle hooks also destroy game/audio and
disconnect resize work. Returning to the prologue pauses tactical resolution
and preserves the current battle/rewards; returning to the encounter resumes
any stored enemy phase through its normal reducer.

Existing valid battle/results saves resume directly without replaying or
silently claiming completion of the prologue. A fresh/briefing entry resumes
the saved opening passage, including the ending; its Continue button enters
the briefing. **New campaign** explicitly resets both streams, while the
prologue's Restart/Play again resets only the tutorial/story. Previous prunes
reached and future lesson milestones. New campaign writes a fresh v2 title
checkpoint while retaining older v1 data; if that write fails, it reports the
error and leaves the tactical run intact.
The standalone prologue's ending link also opens the encounter directly. Its
single-use view parameter is removed immediately, so a later New campaign and
reload still begin with the opening. This is the same explicit view choice as
the visible mechanics-entry control, not a saved completion or reward flag.

Integrated modals bring their frame into view when opened and cap their
scrollable height to the outer viewport. This keeps Restart and checkpoint
confirmation reachable through ordinary desktop clicks and mobile taps rather
than centering those controls below the visible outer page.

One canonical state holds game/schema/ruleset/content versions, growth mode,
party progression, battle, reward ledger and pre-encounter checkpoint. UI
selection, movement and forecast previews are excluded. A save during a preview
restores the last committed positions rather than a half-finished menu.

The storage key is `got-pov:save:v1`. Validation checks known identities and
allowed starting-class roots, checkpoint-derived battle stats, positions and
occupancy, numeric bounds, class paths, event IDs, outcomes and XP/result
consistency. This is structural consistency, not cryptographic proof of play.

Loading is read-only. Corrupt/unsupported data is preserved and recovery is
explicit: retry loading, continue without saving, or confirm replacement.
Unavailable/quota-failed storage reports failure and leaves current play in
memory; it never reports Saved. Committed actions autosave, and manual Save/
Load controls are available. Reload during an enemy phase resolves the stored
phase once through the same deterministic reducer.

## Prior mechanics checkpoint

Focused backend validation passes **49 tests**: 13 battle, 10 reward,
17 persistence and 9 campaign checks. They include an actual unmodified
five-turn victory with healing/enemy turns/objective, a natural defeat/retry,
JSON round trips, one-time XP/results, promotion, invalid action atomicity,
corrupt save preservation and storage failure paths. Review caught a coerced
screen-enum value that could accept an array; strict string validation and six
malformed-screen regressions now cover it, including preservation of raw data.

Final combined verification:

- **172 unit tests passed**, plus one existing FE7 Take TODO: 94 FE7, 29 lab,
  49 POV. TypeScript checking and all three production builds passed. The main
  Phaser build retains its existing bundle-size warning.
- **42 browser cases passed**: 18 FE7, 16 lab and eight POV, split equally
  between desktop and mobile emulation. POV cases use ordinary clicks/taps for
  victory with care/AI/objective, pending and committed XP, preview cancellation,
  save/load/reload, promotion, defeat/retry and new-campaign confirmation.
  Storage-only fault injection covers unavailable writes and preserved corrupt
  saves; gameplay is not injected through debugger fixtures.
- **Two additional portable HTML workflows passed**, one desktop and one mobile,
  through victory/care/AI/save/load/promotion. Secondary app requests were
  blocked and asserted absent. The tested HTML SHA-256 is
  `b0d31c4d3690b67a84866b822eee5db9ab26da832cc60bf647d2ae469e5ebecc`.
- Mobile checks use Chromium viewport/device emulation and real emulated touch
  taps, not physical devices. Direct `file:` opening remains untested.

The source browser's four-turn victory earned 160/175/155 XP for the soldier,
archer and medic, respectively, reaching career XP 460/475/455. Reloaded results
and promotions retain those values without paying again. This differs from
the five-turn unit trace because its effective care/objective actions differ.

Build commands, in order (the main build cleans `dist`):

```sh
npm test
npm run build
node scripts/build-gameplay-lab.mjs
node scripts/build-got-pov.mjs
npm run test:e2e
```

Full browser artifacts remain under `test-results/`; portable verification is
under `/workspace/got-pov-playable/verification/`. These counts and the standalone
HTML hash describe the preceding neutral-only checkpoint. The source handoff
has since arrived; they are not acceptance of the newly integrated opening.

## Earlier directed-opening checkpoint

- **225 unit tests passed**, with the one existing FE7 Take TODO. The added
  53 cases cover the imported directed prologue model/choreography, strict
  passage persistence/recovery and guarded frame messages.
- TypeScript and all three production builds passed. The POV build includes
  both `got-pov.html` and `the-others-return.html`, 53 runtime PNGs and the two
  PixelFX notice files, plus compiled code/styles. Notice text is emitted as
  actual local files. Main/prologue Phaser bundles retain a size warning.
- **48/48 source browser cases passed** on the frozen final source, split
  equally between desktop and mobile touch. Both projects complete all 28
  passages with real timing, reload the earned ending checkpoint, use the
  embedded CTA and standalone ending link, play the complete mission, verify
  exact XP/promotion/save/load, then replay the story and return to unchanged
  saved results. Four focused story cases also cover mid-passage reload,
  Previous, pause/journal/restart and corrupt-checkpoint recovery while
  preserving an actual existing battle save. All prior FE7/lab cases pass.
- Review/browser regressions fixed native iframe modals whose lower controls
  were outside the outer viewport, and the standalone ending's repeated-entry
  path. Ordinary clicks/taps now pass; no forced clicks, fabricated story
  completion or debugger gameplay fixtures substitute for the real flow.
- **2/2 exact packaged-build workflows passed**, one desktop and one mobile
  touch, through the same complete story and mechanics path. All 62 production
  files stayed byte-identical before/after play, all 626 local served requests
  returned 200, and no external app requests or page errors occurred. Packaging
  allowlists 66 files including README/credits and required licenses; it excludes
  ROMs, source masters, raw packs, galleries and saved player data.

The agreed proof-of-value slice passed acceptance November 2, 2026. Final
source browser artifacts remain in `test-results/`; packaged verification and
desktop/mobile screenshots are under
`/workspace/got-pov-integrated/verification/browser/`, including
`artifact-verification.json`. The interrupted run affected by a source HMR
update and initial modal failures are preserved separately under
`/workspace/.fe7-cloud/`; they are superseded by the clean frozen-source run.

No physical-device, final-balance or complete-campaign claim is made. Later
Winterfell chapters and the broader cast library remain on the source branch
for future integration; they were not pulled into this slice implicitly.

## Follow-up scope

- Bind approved story units/classes and author the next story encounter when
  that design is selected; the slice's neutral trainees are not final cast.
- Choose final growth/promotion/balance policy and develop the remaining draft
  roles/abilities through the separate lab and encounter regressions.
- Expand combat and campaign rules deliberately from the explicit limits above;
  later Winterfell chapters are available on the pinned source branch.
- Physical-device and direct-file opening checks remain unperformed. Use the
  tested local HTTP run path; this package does not create public hosting.
- The existing FE7 Take TODO remains separate. A storage-denied New campaign
  conservatively leaves the current run intact; ordinary unsaved play and
  encounter Retry remain available.
