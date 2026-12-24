# Forest visual lab: role shape candidate

Open `/the-others-return.html?visual-lab=1` on the dev server. Keep **A · Original**, open the forest clash forecast, then switch **Role cues** on and off. The option defaults to off and does not persist. This is a review candidate, not a decision to add the shapes to the campaign.

| Role | Existing color | Proposed shape |
| --- | --- | --- |
| Your unit | Blue | Square |
| Enemy | Red | Triangle |
| Nonplayable ally | Green | Circle |
| Temporary support | Yellow | Plus |

The shape supplements the existing outline and repeats at the existing legend label. The movement destination still uses its own diamond. The forest clash has no temporary support unit in the playable lesson; the plus shown here is a legend specimen only. Verify that role on a real support fixture before considering a rollout. No new actor, hit target, faction rule, save data, or scene layout was added to the campaign.

## Real-art comparison at 390 × 844

These pairs are captured on the same actual forest scene, same forecast and camera, with reduced motion in Chromium. Only the dev toggle changes within each pair. Lossless WebP conversion preserves the captured pixels.

| Chromium vision mode | Color-only baseline | Role cues on |
| --- | --- | --- |
| Normal | [Capture](role-cues/forest-none-baseline.webp) | [Capture](role-cues/forest-none-cues.webp) |
| Deuteranopia emulation | [Capture](role-cues/forest-deuteranopia-baseline.webp) | [Capture](role-cues/forest-deuteranopia-cues.webp) |
| Achromatopsia emulation | [Capture](role-cues/forest-achromatopsia-baseline.webp) | [Capture](role-cues/forest-achromatopsia-cues.webp) |

In this scene, Chromium's deuteranopia approximation pulls the red and green outlines toward a similar gold/brown hue. The triangle and circle are still separable. The square, triangle, circle and plus remain recognizable in the achromatopsia capture without adding text over the sprites. This is an inspection aid, not an accessibility conformance claim or a substitute for user testing.

## Boundaries and verification

The [focused browser check](../../tests/e2e/got-role-cues.spec.ts) compares all three emulations, requires the exact same field, canvas and forecast geometry with cues off/on, checks that every visible clash glyph matches its legend label, confirms the yellow specimen is not a map unit, then exercises the existing Back, Attack and Reset. The local storage snapshot is unchanged. The overlay reads the authored clash's existing on-screen render coordinates; it does not intercept input. Outside the held clash it draws no map badges.

The guarded production build and package contain no role cue code or control and verified byte-identical to the pre-prototype production package on the same overlay (ZIP SHA-256 `ee9fcf5c997c0841f747ebe02900c0c788e918725d6a57f012671c4a99971ccd`). Browser emulation is Chromium only. Live support, alternate engines, physical phone and broader campaign cases remain unverified.
