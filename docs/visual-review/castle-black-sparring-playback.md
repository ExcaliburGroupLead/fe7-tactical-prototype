# Castle Black sparring playback

In the shipped `got-game.html` chapter menu, start or resume the Castle Black
tutorial. In lesson 2, select Jon and his current square, choose Attack, select
the Watch recruit, read the forecast, then confirm. The existing pixel player
shows the sparring exchange with the neutral original cels. Normal playback
shows a weapon wind-up and swing; the recruit's counter follows the resolver's
actual strike order. The result remains as text under the End Turn drill.

## Boundaries

- The story view takes the forecast's equipped snapshot and calls the original
  resolver once. Clips are built from its returned rounds and committed state,
  not from a second calculation or a fixed outcome.
- The existing lesson checkpoint advances before visual playback; the practice
  controls are inert until it finishes. Skip animation or Escape dismisses the
  overlay and focuses End Turn. Reduced motion keeps the figures stationary.
  A renderer exception preserves the committed lesson and text receipt.
- This uses no new art, formulas, stats, roster, save schema, or campaign
  outcomes. Company Trials and the legacy and directed story slots are separate.
  High Road remains separate in draft #9.

## Review package

Build with `npm run build:release` and package with
`npm run package:release -- --out dist/castle-spar-playback`. Launch the
package with `node play-demo.mjs --no-open` and open the printed loopback URL.

The tested archive has SHA-256
`f4a209a88c4bb3a113b15d29db2462ccab78c6787cb7292c9f1ca3a77307dce4`,
143 production files, and 147 allowlisted served routes. The 256 input files
from the package receipt were checked against the previous draft tree; only
the two expected runtime sources differ. Packaging was local, not a deployment.

The three sparring Playwright cases passed in both desktop Chromium and
emulated-touch Chromium against the packaged loopback launcher. They verify
visible cels and strike order against the engine, committed progress before
motion, keyboard/touch Skip, reload during playback, reduced motion, a forced
presentation-only failure, and unchanged unrelated save slots. Thirty-six
focused unit tests, TypeScript, and release build/packaging passed. A separate
320×700 touch check captured the live swing and its 44px-high Skip control.
No verification is claimed for physical devices, Safari, or hosted CI.
