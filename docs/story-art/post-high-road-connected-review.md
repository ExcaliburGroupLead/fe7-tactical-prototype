# Post-High-Road connected story review (owner approved sequence)

Parth selected Wolfswood rescue as the next tactical encounter: story-only scenes lead from the High Road escape to the Eyrie, King's Landing and Bran's danger in the Wolfswood. Tyrion's hearing/trial are later cinematic story points, not another tactical level. This patch **does not connect the release campaign** or the #9 rescue battle. It adds a complete guarded story view and a standalone private review entry, to integrate with #9 only after both exact branches pass.

## Story flow and art

| Index | Selected book POV | Kind and assets |
|---|---|---|
| 0–2 | Catelyn VI · The Eyrie | Arrival, Catelyn and Lysa's situation, Tyrion detained. Catelyn uses her verified 160px face and native sprite. The Eyrie exterior is a labeled CSS blockout; no Lysa or Tyrion proxy art. Suspicion remains an accusation, not proven guilt. |
| 3–7 | Eddard IX · King's Landing | Reuses the five already reviewed capital scene passages from the existing source-only cinematic. Eddard and Jaime use verified speech faces and named sprites. The city is a labeled blockout; aftermath is narrated, never misrepresented by an invented injured pose. |
| 8–9 | Bran V · Wolfswood | Bran is separated from his protectors and threatened. The actual existing Wolfswood road environment is reused as a location illustration, not a tactical map. No incorrectly ambulatory, pre-fall Bran sprite or unverified named actors. |
| 10 | Bran V · Rescue briefing | **Rescue Bran; Osha must survive.** The battle is #9's responsibility. The briefing does not select combat trigger, roster, class balance, escape/rout rules, or permanent units. |

No dialogue was copied from the books. The existing [face manifest](../release/dialogue-portrait-crops.json), [capital inventory](kings-landing-cinematic-review.md), and [Wolves art record](../../assets/got-book-one/wolves-of-winterfell/references/source-and-adaptation.md) identify the reused material; no art files changed. Final Eyrie/city scenery, additional named cast sheets and age-/injury-consistent Bran staging remain open. Explicit POV/location cards distinguish interleaved chapters, not simultaneity or a new invented journey.

**Later, not wired here:** after the rescue, stage Tyrion V's High Hall hearing and Catelyn VII's separate later godswood duel as directed story beats. Eddard X intervenes in book order, even if condensed/omitted in an eventual adaptation; use a labeled transition rather than collapsing both Vale proceedings into one room or time. A later departure passes the Bloody Gate; Tyrion's trial outcome does not settle who attacked Bran. No new combat, carryover policy, post-rescue checkpoint, or subsequent route has been added.

## Contract for the integrator (#8 and #9)

- `src/got-story/postHighRoad/checkpoint.ts` exports `POST_HIGH_ROAD_SAVE_KEY='got-story:post-high-road:v1'`, content `eyrie-capital-wolfswood`, `readPostHighRoadStage(storage)`, `advancePostHighRoad(storage, shown, hasCompletedHighRoad)`, and `hasWolfswoodBriefing(storage, hasCompletedHighRoad)`. Terminal index `POST_HIGH_ROAD_BRIEFING_INDEX=10` lives in `story.ts`.
- `src/got-story/postHighRoad/view.ts` exports `mountPostHighRoad(container,storage,onReturn,onWolfswood,hasCompletedHighRoad)`. The mandatory admission callback must replay and validate the existing High Road success, all four explicitly escaped, on every admission/advance/rescue launch. It must not infer success from a query string, mere key presence, or chapter completion. Missing/false/throwing admission fails closed. `hasWolfswoodBriefing` requires admitted High Road **and** the terminal saved briefing. The callback to launch the encounter is explicit and invoked at most once per mounted briefing; no automatic scene advancement during reload.
- #9 provides `mountWolfswoodRescue(container, storage, onReturn, play)`, `WOLFSWOOD_RESCUE_SAVE_KEY='got-story:wolfswood-rescue:v1'`, and `replayWolfswoodRescue(raw)`. Only the integrator may join these, after validating both the prerequisite and any existing rescue checkpoint. The story route reads/writes only its own ordered slot; it never writes either combat key, practice, archives or trials. Sequential two-tab stale actions resynchronize without advancing the current passage; compare/write is not an atomic cross-tab lock. Invalid/unreadable checkpoints are retained.
- The standalone source review `/dev/story/post-high-road.html` maps all story checkpoint reads/writes to `got-review:post-high-road:v1`; the true campaign slot and all battle slots cannot be manufactured by the review. Preview returns to the same passage, stops at the saved briefing, and does not offer a Begin rescue button. The release launcher continues to deny the preview route.

## Acceptance and restart

```sh
npm ci
npm run dev
# Open http://127.0.0.1:5173/dev/story/post-high-road.html
npm test -- tests/got-story/post-high-road.test.ts
```

60 focused story/package tests and TypeScript pass. New source browser test exercises all ten passages, exact known speech faces, distinct narration, narrow/landscape viewport fit, stale second tab, Journal without movement, reload and Return/Continue to the single terminal briefing; it compares every seeded campaign/practice/battle slot. The immutable-package configuration selects a negative route test instead of running the source preview. The earlier private King's Landing preview/exclusion test is unchanged. Exact-head browser CI remains the gate; this is not a shipped campaign/level.

Exact local release output retained the prior package SHA-256 `fbad48d810918a95d07ed15f98256aa1eb571198206c85d3fc437e8ddcf9338b` (13,166,715 bytes, 143 production/147 served/150 packaged files); all 147 actual launcher HTTP hashes verified. Both private preview routes and the new review source return 403 on the package; the real Vite review, modules, three sheet faces and existing forest art returned 200. Source and package configurations each list 20 integrated-story tests, including distinct source/negative cases. Local Chromium is not available; the source test is committed to existing hosted CI.
