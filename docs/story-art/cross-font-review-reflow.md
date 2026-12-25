# Cross-font archived forecast and Castle caption follow-up

The existing accessibility correction remains intact. Exact #8 head `bbde6a3c9ef32cdd3810a47ce5ac5be30f3351d8`, [hosted CI 51504237611](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/51504237611), reproduced the same cross-font regressions as the combined #10 review:

| Exact historical job | Observed failure |
| --- | --- |
| [Source story 159180391324](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/51504237611/job/159180391324) | Both desktop and touch 390×844 expected panel y ≥577.375, received 412.046875. |
| [Immutable story 159180391284](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/51504237611/job/159180391284) | Same dock failure on desktop/touch targeted cases, plus the protected full published mobile 390×844 markers case. |
| [Immutable tactics 159180391297](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/51504237611/job/159180391297) | Both 1280px Watch recruit caption sprite-clearance cases: −9.21875px, expected ≥−1px. |

The hosted runner's font wraps the now-readable 12px legend and recruit caption to two rows. Local default-font Firefox/Chromium did not reliably wrap. The #10 team reproduced both cases deterministically using actual browser monospace + .04em letter spacing, preserving whole labels and font floors. Backporting the exact approved shared corrections rather than independent layout inventions:

- Forecast dock `ae2ff3f816fdbf3f8348e91e58de8ca4003a5013`: exact `src/got-prologue/styles.css` blob `ce8acae36a6a91fb8dffa7af534205845c58d424`. A narrow archived clash with iframe height ≥620px reserves the lower dock lane for the **whole** clash via canvas bottom inset 244px. Short 390×650 retains the outline-aware overlay. New forced two-row 390×844 case supplements the existing default 650/844 and protected immutable published mobile marker tests; verifies actual two rows, ≥12px, all color/role labels, ≥90% retained pixels in all three outline colors, stable canvas geometry, semantic heading/focus, Back/checkpoint and ≥44px controls.
- Castle final shared geometry `f9b53efce4f2bb9a52088435248f5ec2557f961f` plus parity follow-up `0b4b1d60e9804b441c8d62ba4a7c08f2c8406b45`: exact `src/got-story/castleBlack/view.css` blob `0bf32349372391171f902bac89a8a3f97d02f56a`. Both ordinary and review grids derive the same min tile height from the unchanged responsive sprite height, two rows at ≥12px, and clearance. This preserves exact ordinary/review tile-bound parity as well as input, focus, role and save bytes. No review-only geometry divergence. New 1280 wrapped-font Watch recruit fixture supplements existing 320/375/390/1280 default-font cases; verifies actual two rows, caption bounds, sprite clearance and ≥44px. Full existing yard practice parity assertions untouched. The pinned CSS retains a harmless upstream trailing blank line to preserve exact blob identity.

No gameplay rules, chapter decisions, resolver, faction semantics or save behavior changed. No review thread/status, publication or merge claimed.

## Local exact candidate evidence

TypeScript and 218 focused story/prologue/package UI-adjacent tests passed. Actual source Chromium desktop, emulated touch and Firefox all passed the 9 narrow forecast cases (3 each) and 9 Castle caption/full practice parity cases (3 each, both motion modes included). The guarded 143-file release / 150-file immutable package built; ZIP SHA-256 `a906d552fe343a46c9f17cee454d8e48f35e7e40579b623d494ef5d81443e78b`, 13,167,956 bytes. All 147 actual launcher-served file hashes and private preview exclusion verified.

Actual immutable package browser results: **20 passed, 4 expected existing project skips**. All three browsers passed all three default/forced narrow forecast cases and all three caption/full-practice cases (both motion modes). The two protected full mobile-published marker/confirm/Back/reload cases (390×844 and 390×650 Chromium emulated touch) also passed; pointer-only Chromium and Firefox retain their preexisting skips for those mobile-specific cases. The two review styles' bound/action/checkpoint equality remained exact. This is real browser desktop/pointer and emulated touch evidence; not physical mobile/Safari verification. Exact hosted #8 retest remains required.
