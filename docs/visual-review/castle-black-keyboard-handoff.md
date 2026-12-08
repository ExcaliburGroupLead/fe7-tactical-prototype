# Castle Black keyboard handoff

The practice yard re-renders the controls after each action. The prior build
put keyboard focus on the chapter title when the used control became disabled
or disappeared. Selecting Jon left the marked destination enabled, but the
player had to Tab past the return-to-menu control to reach it.

The yard now keeps focus on a control that is still usable. Otherwise it moves
to the next enabled tile or action. The active tile shows a distinct gold
keyboard ring. The confirmation button describes both sides of the forecast
using the visible forecast text. Back remains independently reachable; if
it remains available after going back a step it keeps focus. The already
existing post-combat handoff still goes to End Turn. At completion, focus
announces the Training complete heading, with the return button one Tab away.

## Reproduce and review

```sh
npm run build:release
npm run package:release -- --out dist/castle-keyboard-review
python -m http.server 4187 --bind 127.0.0.1 --directory dist/castle-keyboard-review
# Open http://127.0.0.1:4187/got-game.html
```

Follow Winterfell Secrets into Castle Black. Reach Jon with Tab, then follow
the visible focus through the marked tile, Wait, Attack, recruit, forecast,
and End Turn. Tab and Shift+Tab let you check Back without committing the
preview. Add `?castle-yard=review` to compare the opt-in art treatment;
the ordinary URL still uses the existing yard. The two appearances share a
browser checkpoint; use isolated browser profiles for separate playthroughs.

## Verification

- Reproduced the missing destination focus on baseline
  `301ac53fae57b7b0554021eb7afc670eb8eadc7c`. Rebuilt that package byte for
  byte (SHA-256 `0ac7b81725442fd29360a4091d5a4383fc384e4555ff2bf9bab4c19eccfa306a`).
- Candidate package SHA-256:
  `248ad5cec0c7d81c19c39cd67e5bf4a675468f2bd4d8bc6677777e0b5b29e804`.
  The packaged manifest diff is limited to the main entry and its two bundle
  names/bytes. No routes, art or other files changed.
- Both yards start from the same synthetic Winterfell checkpoint and complete
  practice via native Tab, Shift+Tab and Enter, without calling focus in the
  test. The tests check the active control, visible focus ring, the forecast description
  on confirmation, cancellation, exact committed save bytes through reload, and
  unrelated story and Trials slots. Normal and reduced motion are both covered.
- Chromium 158: all 40 applicable packaged checks passed across desktop and
  emulated touch (eight keyboard-only cases skipped in the touch project).
  355 focused story/POV unit tests, final TypeScript, guarded release build
  and packaging also passed.
- No battle rule, balance, story, persistence format, default art treatment,
  High Road integration, hosting or merge. Linux Chromium is not physical
  Safari, mobile hardware or assistive-technology acceptance.
