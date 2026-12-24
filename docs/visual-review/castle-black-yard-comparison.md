# Castle Black practice-yard comparison

**Review proposal, not a new default.** The ordinary `got-game.html`
still shows the labeled control board. Launch the checked package locally
and add `?castle-yard=review` to that URL to see the alternate board. Follow
the normal Winterfell-to-Castle Black story route. The same browser save is
used for both views; use separate profiles for independent play-throughs.

The proposal puts the existing neutral combat figures into the grid in their
ready poses with a restrained slate surface. The recruit faces Jon. Unit
names, team colors, tile bounds, outline and disabled states, keyboard focus,
controller actions and forecast stay in place. This is neither named final
art nor an engine, level, balance or save change.

| View | Existing | Proposed |
| --- | --- | --- |
| Desktop | ![Existing desktop grid](castle-black-yard/control-1280-yard.png) | ![Proposed desktop grid](castle-black-yard/review-1280-yard.png) |
| 320px | ![Existing narrow grid](castle-black-yard/control-320-yard.png) | ![Proposed narrow grid](castle-black-yard/review-320-yard.png) |

The [narrow forecast](castle-black-yard/review-320-forecast.png) and
[actual sparring frame](castle-black-yard/review-320-swing.png) are screenshots
from the proposed view, not a new fight animation.

## Verification

Built the prior draft package byte-for-byte at `aaebd4eda7ba9f803e6f3b34554034b00d63e438`
(SHA-256 `7c9bdab60f12f29ba83901ef1cd8fe6a07efacab94ff6d8947a4f148a10f674d`).
The candidate package SHA-256 is
`0ac7b81725442fd29360a4091d5a4383fc384e4555ff2bf9bab4c19eccfa306a`.
The new paired browser checks start from a completed synthetic Winterfell
checkpoint to reach the actual Castle Black handoff.
Four passed on Chromium 158: desktop keyboard and 320px emulated touch,
each in normal and reduced motion. The two styles matched every tile's
bounds/availability, forecast text, and committed checkpoint bytes after
move, combat, End Turn and reload. Normal motion showed the swing;
reduced motion kept the ready pose. The grid fit both viewports.
Six existing Castle Black checks (story handoff, ordered sparring, and reduced motion or renderer failure on both profiles) also passed, for ten browser checks total. The 50 focused unit tests, TypeScript, build, and packaging passed.
No physical phone, Safari, or rollout was tested.

Build and package using `npm run build:release` and
`npm run package:release -- --out dist/yard-review`. Serve the package
locally and set `GOT_RELEASE_PACKAGE=1` and `GOT_RELEASE_URL` to the origin.
Run `npm run test:release -- release-castle-black --project=chromium-desktop
--project=chromium-touch -g 'yard proposal'`.
