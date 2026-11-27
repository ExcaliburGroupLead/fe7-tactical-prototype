# Encounter visual lab

Open the private feature branch `codex/got-encounter-visual-lab`. Install locked dependencies with `npm ci --ignore-scripts`, run `npm run dev`, and open `http://127.0.0.1:5173/the-others-return.html?visual-lab=1`. This is a local development URL, not a deployed service.

The lab uses the real Waymar/Other forest clash from frozen integrated PR #4 (`28af475`). Use the **Visual lab** toolbar above the playfield for A · Original, B · Frost, or Reset clash. It stays visible without covering the forecast. Presets affect the rendered map, not HUD layout or rules. Reset restores the authored start of the clash, clears the selection, and retains the chosen preset. Reduced motion starts on for repeatable inspection; the regular menu can reenable motion in memory. The lab neither loads nor writes a campaign checkpoint or reduced-motion preference. It is not available in embedded play or the release.

Capture same-frame evidence with `npx playwright test tests/e2e/got-prologue.spec.ts -g 'encounter visual lab'`. It captures the same live forecast with both presets in Chromium desktop and mobile-touch, checks that returning to A after a reset reproduces the frame, confirms the existing scripted attack result in both, and preserves seeded storage values. Look for the three playfield PNGs and the full-viewport live-toolbar PNG under `test-results`. The packaged lane separately verifies that the query cannot activate the lab.

## Verification checkpoint

- Focused TypeScript passed (all source plus the changed Playwright spec) and the existing prologue unit suite passed 152/152.
- Chromium 158: two local desktop/mobile-touch harness cases passed for A/B rendering, equivalent reset frames, the authored parry in both presets and preserved checkpoint/preference strings. Vite stripped the lab from the focused production prologue bundle and two desktop/mobile-touch local browser cases confirmed the built page ignores the query.
- **Evidence limit:** the connector returned no bytes for the exact large forest-ground PNG, so those local browser checks used a clearly synthetic background fixture; other prologue runtime files were materialized from the pinned GitHub blobs. No fixture or images are in the PR. This does not verify the art comparison on the actual forest or the full release package.
- [Integrated CI run 45899657223](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/45899657223) reported failure in verify with no recorded steps; browser jobs skipped. The cause is unverified. Next: run the targeted desktop/touch test against the original forest PNG in an authenticated checkout, review the two live screenshots for contrast and legibility, and run the packaged acceptance tests. The canonical worker's prior executor timed out without edits. This separate branch leaves the frozen integrated and mechanics refs untouched. No merge or deployment.

### Dock layout follow-up

The original floating panel intersected the forecast HUD at 1280 × 1000 (collapsed and expanded) and 390 × 844 (expanded), reproduced in Chromium. The new toolbar reserves its own row above the playfield. The test now captures the full live viewport, asserts the toolbar and stage do not overlap, hit-tests the forecast and attack and preset controls, and switches presets without closing the toolbar or changing the playfield bounds.

Both desktop and mobile-touch local Chromium cases passed, including preset/reset/attack and storage assertions. Focused strict prologue TypeScript passed. The focused production bundle excluded the lab and two built-entry browser cases passed. These local browser checks still use the stand-in ground image; they prove geometry and behavior, not final forest appearance. No synthetic assets or captures are committed.

## Actual forest art review

[Desktop Original / Frost](encounter-forest-desktop.webp) · [390 px touch Original / Frost](encounter-forest-touch.webp)

- Recovered the actual forest backdrop from the existing private runtime art bundle. Its SHA-256 is `a7c25416faabc76c58874db3695ea5cc9c028f47b582742a1888252256fe0bcd` and its Git blob is `4c2831075419b336f81131215fd9af15a681a0f4`. All 54 prologue inputs listed in the pinned runtime-art manifest matched SHA-256. The earlier synthetic-background check above is historical.
- Chromium 158 passed the focused Playwright lab coverage on the pinned source export at 1280×1000 desktop and 390×844 emulated touch. Both presets played the authored parry, Reset and switch back to Original reproduced the comparison frame, the forecast and Attack remained reachable, and synthetic save/preference values stayed byte-for-byte unchanged. The focused production prologue build contained the exact backdrop but no lab; the query could not open it in either browser layout. Full release package, physical devices, and other browsers were not tested.
- Both presets showed the tile grid and blue player/red enemy outlines on the inspected frames. Green is visible on desktop and on narrow touch before a choice; the taller forecast overlays the green ally at the narrow size once selected. Yellow support is in the legend but is not present in this encounter. Frost is a light pass on the same art, not a new scene or a combat change. Keep Original as the reference. A useful next layout pass is moving or shortening the narrow forecast so the ally remains visible without changing rules.

Images are compressed review comparisons from the same authored forecast, not release assets. The live layout and screenshot cases separately used browser hit tests for the forecast and attack controls. No runtime files, deployment or integrated gameplay branch changed in this documentation checkpoint.

## Narrow forecast layout follow-up

[390 px touch at two heights](encounter-forest-forecast-layout.webp). The forecast uses the space below the fitted forest canvas when it fits. If neither off-map gap can hold it, the narrower panel moves away from visible actor outlines and the turn badge instead of relying on the attack action to supply a map button. Both Attack and Back remain at least 44×44 CSS px. No changes to the desktop forecast, combat, movement, story, or saves. The lab toolbar now mounts before Phaser sizes the canvas, so a cold load and Reset compare the same layout.

On the real forest in Chromium 158, the new test reproduced the old occlusion (zero visible green outline pixels survived at the opening forecast) and passed at 390×844 and 390×650 after the fix. It photographs the same actual canvas with and without the visible panel, checks that at least 90% of the reference green outline pixels survive, checks clear dialogue/legend and target sizes, then uses Back and Attack. The desktop/touch Original/Frost and reset checkpoints also passed, as did the focused built prologue's lab exclusion and TypeScript. At 390×650 the panel still overlaps unused scenery, not the cast. Physical devices, other browsers, and the full packaged campaign were not exercised.
