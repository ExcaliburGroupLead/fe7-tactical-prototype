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
