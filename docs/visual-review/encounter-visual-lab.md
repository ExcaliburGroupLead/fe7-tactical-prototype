# Encounter visual lab

Open the private feature branch `codex/got-encounter-visual-lab`. Install locked dependencies with `npm ci --ignore-scripts`, run `npm run dev`, and open `http://127.0.0.1:5173/the-others-return.html?visual-lab=1`. This is a local development URL, not a deployed service.

The lab uses the real Waymar/Other forest clash from frozen integrated PR #4 (`28af475`). Open **Visual lab** for A · Original, B · Frost, or Reset clash. Presets affect the rendered map, not HUD layout or rules. Reset restores the authored start of the clash, clears the selection, and retains the chosen preset. Reduced motion starts on for repeatable inspection; the regular menu can reenable motion in memory. The lab neither loads nor writes a campaign checkpoint or reduced-motion preference. It is not available in embedded play or the release.

Capture same-frame evidence with `npx playwright test tests/e2e/got-prologue.spec.ts -g 'encounter visual lab'`. It captures the same live forecast with both presets in Chromium desktop and mobile-touch, checks that returning to A after a reset reproduces the frame, confirms the existing scripted attack result in both, and preserves seeded storage values. Look for the three PNGs under `test-results`. The packaged lane separately verifies that the query cannot activate the lab.

Status: implementation and browser checks submitted as a draft; pass/fail evidence pending. The canonical worker's prior executor timed out without edits. This separate branch leaves the frozen integrated and mechanics refs untouched. No merge or deployment.
