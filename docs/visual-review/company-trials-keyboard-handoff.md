# Company Trials: keyboard handoff after pixel combat

On either Company Trials edition, finishing or skipping the combat animation
returns keyboard focus to the current board tile or next battle command. If
the battle is over, focus moves to the result heading, and Tab reaches the
next control. If the player already moved focus to a control that remains
available, such as Reduced motion, it stays there. During an automated phase
with no available board control the stable phase heading is the fallback.
The branch still uses the same combat resolver, committed save, story,
Castle Black controls and art. This does not change the chapter roster,
balance, or package entries.

## Packaged verification

The baseline at `d872caa31f2d1c1f6692b9d34b3aa39333c99466` was rebuilt and the
ZIP exactly matched the previous receipt:
`75cc55fe52e7abe95bf6edf06319fd007e94ff861c8116169e3b00ecc6a2c0c6`.
Chromium 158.0.8127.0 reproduced the unavailable board focus in all four
baseline cases: natural end and Escape in both fixed-v1 and progression.
The board tile was present; it was not focused. Save-byte assertions before
the failed focus check passed.

The fixed packaged entry passed 34 Chromium checks, including desktop and
emulated touch, with six desktop-keyboard-only cases skipped in touch.
Both editions resume with a working ArrowRight command after natural end
and Escape. Intentional keyboard focus on Reduced motion survives; finishing
a legal strike focuses Victory and Tab/Enter reaches the next briefing.
The renderer-failure case was strengthened and rerun in both projects: the
board unlocks, desktop focus returns, and reload preserves the one result.
Castle Black opening, sparring, failure and recovery also passed.
370 focused unit tests passed. TypeScript, release build and packaging passed.

Build with `npm run build:release`, then
`npm run package:release -- --out dist/trials-focus`. Serve that package
locally and set `GOT_RELEASE_PACKAGE=1` and `GOT_RELEASE_URL` to its origin.
Run `npm run test:release -- release-trial-pixel release-castle-black
--project=chromium-desktop --project=chromium-touch`.
The tested ZIP SHA-256 was
`7c9bdab60f12f29ba83901ef1cd8fe6a07efacab94ff6d8947a4f148a10f674d`.
No physical device, Safari or assistive-technology result; nothing hosted
or merged.
