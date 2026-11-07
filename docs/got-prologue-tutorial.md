## Active interaction repair (2026-11-07)

The owner supplied hands-on screenshots and requested a viewport-sized playfield,
overlaid dialogue/menus, forward-only dialogue taps, square tactical grid targets,
fast visible movement, reversible uncommitted moves and clear turn controls.
This supersedes the old ghost-only preview, mandatory Back and Previous UI below.
The fixed four story outcomes, existing save identities and cast balance remain.
The implementation will replace the first lesson's route button with selecting
Will and a blue map square, actually move his sprite before Wait, and make Back
return him to his original square. End Turn will visibly release the authored
Other response. All controls must fit the standalone and embedded viewport.

Reference screenshots were visually inspected. No reference pixels are imported.
Repository-local `.agents` and the referenced home browser-harness skill are absent
in this materialized executor. Existing local Chromium launch is blocked by socket
creation restrictions; do not retry it. TypeScript, unit/build checks and actual-input
browser regression authoring remain available. Browser execution must be verified
in private CI, not described as passed locally. Scope is `src/got-prologue`, its
focused tests, and this record; the integration coordinator owns shared release docs.

- [x] Implement map selection, fast visible provisional movement, optional Back and immediate Wait.
- [x] Overlay game controls, add turn announcements and remove backward dialogue navigation.
- [x] Verify unit/type/build checks and update actual-input desktop/touch tests.
- [ ] Verify remote publication and private CI through the coordinator.

### Runtime checkpoint

The first lesson is now select Will → tap the blue square → Wait. Back is optional
and restores the uncommitted unit to its turn-start position. The actual sprite
walks the five-point authored lane in 320 ms, rather than leaving a ghost. The
lesson offers one legal destination, not a newly invented full terrain map. The
selected route is shown as blue square cells over a visible 32-pixel grid.
Actions and save milestones remain atomic; reload discards uncommitted movement.
Attack and End Turn remain the authored parry and enemy response, with visible
Player Turn/Enemy Turn banners. Story playback runs four times faster while
preserving original event timing/outcomes in the model.

All controls live within a viewport-sized scene. Dialogue taps move forward only;
read-only journal entries retain dialogue and committed actions. Narrative prose
is explicitly labeled Narration without a face; spoken text carries the speaker's
name and a crop from that character's existing runtime sprite. Mixed speech and
prose are visually separate within the same passage, preserving passage indices.
Actual detailed Will/Waymar/Gared face sheets were not found; the sprite-face
fallback is not a claim that detailed sheet portraits have been imported.
No runtime asset or package allowlist addition was needed. A bounded overlay placement helper avoids active unit/destination tap targets even when the host narrows the iframe; it never extends the document or requires forced clicks.

Latest validation after the browser-test update: the shared tree passed the full
unit suite (476 + 1 existing TODO before two added narration checks), TypeScript,
the base build, and guarded `build:release` with 133 production files and existing
runtime art verification. Focused prologue suite now passes all **150 tests**. Six desktop/touch prologue regression cases are discovered,
covering viewport bounds, forward-only taps, speech/narration portraits, journal,
checkpoint restore, immediate Wait, intermediate movement and Back rollback. Real map-background taps also advance dialogue. CI screenshot outputs cover the speech portrait, narration/grid and moved-unit action menu at each viewport. The
shared full-tutorial helper now uses square map targets and the new End Turn flow.
Browser execution remains unverified locally because of the previously established
Chromium socket restriction. Private CI must execute these cases, not just discover
them. Physical mobile/Safari acceptance is still outstanding.

# The Others Return tutorial

The owner's explicit request, “use the prologue as a tutorial, create it as
such,” authorizes four guided player-action gates in the existing prologue.
This supersedes the purely directed introduction at those gates. It retains
the handed-off dialogue, artwork, layout and story outside the guide; it does
not replace the other chat's scene or character work.

Waymar still encounters the Other, falls, rises and kills Will. Gared still
escapes south. The tutorial does not offer an alternate victory over the
Other, assign final classes or HP to the cast, or change FE7 rules. The
subsequent Signal Drill remains a separate neutral mechanics encounter.

## Earlier acceptance record (superseded interaction details)

The following November 2 record is historical. Its mandatory Back, ghost-only
preview, Previous controls and old labels are no longer the active UI contract.

## Four lessons

Passage indices below are zero-based. The active lesson holds its forest
action until the player commits it. Next cannot bypass an incomplete lesson;
after commitment, the original action must reach its endpoint before Next
becomes available. Canvas targets, accessible map buttons and panel commands
feed the same reducer.

| Passage | Player sequence | Commitment and forest response |
| --- | --- | --- |
| `approach:0`, index 5 | Select Will → preview ridge route → **Back** → preview again → **Wait** | The first Back is mandatory. Wait commits movement and Will's action together, then releases the original approach choreography. |
| `duel:0`, index 16 | Select Waymar → target the Other → read forecast → **Confirm attack** | Back cancels the forecast without spending the action. Confirmation spends Waymar's action and releases the original clash. |
| `duel:1`, index 17 | **End player phase** → cancel or confirm in the dialog | Cancel leaves the phase open. Confirmation commits the turn ending and advances the story from index 17 to 18 in the same UI transaction, triggering the original shattering/enemy response. |
| `escape:1`, index 27 | Select Gared → preview south trail → **Escape** | Back cancels the preview. Escape commits movement and the objective together, then releases Gared's original exit choreography. There is no separately committed intermediate move. |

Movement previews draw a pale actor and the authored route; they do not move
the canonical actor or spend its action. Back removes the preview. Once an
action commits, Back cannot undo it and a second activation is rejected.
Repeating the same completed command is an idempotent no-op.

The attack forecast is deliberately nonnumeric: the Other will parry, the
opening clash causes no damage, and confirming spends Waymar's action. It
does not invent health pools, classes, damage formulas or a winnable foe.
Ending the player phase, rather than inspecting the forecast, causes the
scripted enemy response.

## Authored movement scope

Both movement lessons have an authored cost and budget of **5**. The blue
polylines follow the existing movement animation, with destinations shown below:

| Actor | Origin | Preview destination | Authored route |
| --- | --- | --- | --- |
| Will | `(368,432)` | `(368,272)` | `(368,432) → (368,400) → (368,368) → (368,336) → (368,304) → (368,272)` |
| Gared | `(304,432)` | `(208,496)` | `(304,432) → (240,464) → (208,496)` |

These are legal tutorial waypoints, not a general traversable grid, terrain
solver or collision map. Their cost is an authored lesson value, not new FE7
terrain evidence. Confirmation releases the handed-off animation; Gared
continues beyond the visible south objective along his original offscreen
exit. Preview markers do not redefine the surrounding scenery as walkable.

## Model, replay and rewards

The pure reducer in [`tutorial.ts`](../src/got-prologue/tutorial.ts) accepts
`select`, `preview-move`, `target`, `back`, `wait`, `confirm-attack`,
`confirm-end-turn` and `escape`. It rejects wrong actors, wrong destinations,
confirmation before a preview, actions at unrelated passages and further
activation after commitment without mutating its input.

Its durable progress is:

```ts
{
  approach: 0 | 1 | 2, // not practiced / Back practiced / Wait committed
  clash: 0 | 1,        // attack not committed / committed
  endTurn: 0 | 1,      // phase not ended / ended
  escape: 0 | 1       // movement and objective not committed / committed
}
```

Selection and movement/attack previews exist only in the current UI. Previous
clears the reached lesson and all future milestones, then reconstructs the
earlier story and staging; it does not retain future deaths, clues or journal
entries. Earlier completed lessons remain complete. Revisiting a lesson
requires performing it again, including the movement lesson's mandatory Back.
Restart/Play again resets the tutorial and its story, while tactical progress
remains separate.

No tutorial action awards XP, calls the tactical reward ledger or advances a
class. Replaying an attack, revisiting a passage or restarting the opening
cannot farm tutorial XP. The existing tactical encounter keeps its own
verified rewards and progression policy.

## Versioned checkpoints

[`tutorialPersistence.ts`](../src/got-prologue/tutorialPersistence.ts) stores
the new checkpoint under **`got-prologue:save:v2`**, with schema 2, game
`got-prologue`, story content `others-return-bcb7860` and tutorial version
`forest-tutorial-v1`. The iframe handoff identity is
`others-return-tutorial-v1`. Checkpoints contain only this metadata, the
passage index and `tutorialProgress`; actor selection, previews, pause state,
animation time, arbitrary fates and journal data are excluded.

Validation requires exact fields, numeric milestone bounds, completion of
every earlier lesson and no future lesson outcome. Restore reconstructs the
story from its passage index and creates fresh UI state from durable
milestones. A committed action remains committed and its current animation
replays; an unconfirmed preview is discarded. Storage readback must verify a
write before the UI reports it saved.

The old **`got-prologue:save:v1`** data is preserved. Its story passage cannot
prove that the new interactive lessons were completed. When no v2 checkpoint
exists, the UI explains that the older save is kept and offers a fresh
tutorial from the beginning, without silently marking lessons complete. A
new v2 save does not rewrite v1. The tactical **`got-pov:save:v1`** format and
progression remain independent.

Loading is read-only. Corrupt, oversized or unsupported v2 data is retained
and blocks a fallback that would conceal it. Recovery permits retry, play
without saving or explicit confirmed replacement. Unavailable/rejected
storage produces an honest unsaved status; it does not claim a successful
save. Starting the tutorial can preserve even an unreadable legacy v1 value
because it writes only the separate v2 key.

## Verification results

At this documentation checkpoint, the connected source passes **315 unit
tests**, with the existing separate FE7 Take TODO, and TypeScript checking
passes. The pure lesson reducer contributes 39 regression cases; tutorial
persistence and presentation have their own focused coverage. These results
establish model, validation and type behavior, not completed browser or
packaged-build acceptance of the tutorial conversion.

- [x] Four lesson gates are connected to player controls and forest staging.
- [x] Unit coverage includes required Back, canceled previews/forecasts,
  commitment guards, repeated commands, escape, Previous pruning and checkpoint
  reconstruction/recovery.
- [x] Full unit suite and TypeScript checks pass at the current source checkpoint.
- [x] Run all three production builds against the final tutorial source.
- [x] Pass automated desktop and mobile-emulation browser flows with actual
  player input through all four gates, save/reload, cancellation, recovery and
  the tactical handoff; retain existing game regressions.
- [x] Rebuild and inspect the portable artifact, then exercise that exact build
  through the complete tutorial and tactical workflow.
- [x] Recheck private reference-file serving protections and package exclusions.
- [x] Record final results and the running development-server URL in the delivery
  documentation after verification.

The final frozen-source browser suite passed **48/48**, split equally between
desktop and mobile touch, including the real four-gate tutorial-to-mission
workflow and all prior regressions. **Both exact packaged workflows passed**,
desktop and mobile, through the four actual map lessons, fixed story ending,
embedded and standalone handoffs, real battle/XP/promotion/save/reload, replay
and new-campaign reset. All 62 production files remained unchanged; all 626
local package requests returned 200, with no external requests, missing assets
or page errors. Overlay controls yield to the visible ghost/forecast after
selection; normal clicks/taps and authored timing are used, with no forced
input or debugger completion fixtures.

The tutorial revision passed acceptance **November 2, 2026**. Run the checkout
at `http://127.0.0.1:5173/got-pov.html`; the development server is left running
inside the cloud environment. This is cloud-local, not a hosted public link.
The private download is `/workspace/got-tutorial-playable/GoT-Tutorial-Slice.zip`.
Extract it into its own folder and follow its README's local HTTP instructions.
Package hashes/allowlist are in `verification/package-manifest.json`; exact
browser evidence and desktop/mobile screenshots are in
`verification/browser/artifact-verification.json` and adjacent test folders.
Earlier story-only and mechanics-only archives remain preserved separately.

Mobile coverage is Chromium viewport/device emulation with real emulated touch;
physical devices and direct `file:` opening remain untested. The unchanged
FE7 Take TODO, final cast/class balance and later campaign chapters remain
separate follow-up work. No push, deployment, publication or repository
visibility change occurred; existing reference-file protections remain intact.
