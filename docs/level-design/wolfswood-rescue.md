# Wolfswood rescue · level-design review

## Approved premise and limits

Parth selected the genuine Bran V encounter as the next combat chapter, after the Eyrie and King's Landing story scenes. **Rescue Bran; Osha must survive.** Robb, Theon, Grey Wind and Summer participate. This is distinct from the old Bran I reconnaissance prototype (direwolf discovery); no scouting combat or tower battle has been added. The broad story stays cutscene-led. The existing old scout preview is preserved as historical development work.

This graybox is an executable review, **not adoption of weapon/class balance, final sprites, a combat hostage mechanic, surrender timing, new reward/permanent roster policies, or next-chapter navigation**. Osha belongs to the wildling party in the story; her green neutral protected token here abstracts survival/surrender staging and does not claim that she begins as an ally. She is not playable, attackable or a mandatory kill. Bran is a green unarmed stationary NPC that existing hostile AI can attack. Wolves are yellow review-only controllable support and use existing stock melee figures/equipment as temporary proxies, not human weapons assigned to their final classes. Robb/Theon are blue; two wildlings red. Exact stats are inherited unchanged from the stock reference scenario. The fixed review seed 1 deliberately exposes ordinary hits and retaliation for reproducible review, not final RNG behavior.

## Tactical layout and proposed resolution

8×6 forest/clearing graybox. Robb B3, Theon B4, Grey Wind A3, Summer A4; Bran F3; dangerous nearby wildling E3; Osha G2; distant wildling G5. Trees use the shared movement and defense rules. The north/south approaches, melee blocking and range-two bow offer choices distinct from the previous four-character escape. If the player ignores Bran, normal enemy turns attack him. No hidden timer or scripted attacks are introduced.

Review trigger: Robb **or** Theon moves adjacent to Bran after all living immediately adjacent hostile pressure is removed and explicitly chooses **Secure Bran**. This commits the existing Wait action and records the scenario's completion. Merely moving next to Bran, Wait, eliminating foes or a wolf standing next to Bran never automatically completes the encounter. The distant wildling can remain alive. Bran or Osha defeat fails this preview and permits retry; other units' permanent-loss policy is explicitly not decided. No stock FE Rescue/carry mechanic has been repurposed or changed. No core battle rules, class definitions, AI, damage, movement, save namespaces outside this chapter, or main route have changed.

A reproducible stock-engine review route:
1. Robb B3 → D3, Attack E3; actual 11 damage, defender counters for 8.
2. Theon B4 → D4, Attack E3; actual range-two 9 damage and no counter.
3. Summer A4 → E4, Attack E3 (existing melee proxy), clears direct threat.
4. End Turn, then either Robb (D3) or Theon (D4) → E3, explicitly Secure Bran. Distant G5 foe remains, Osha alive. Ignoring Bran instead and ending three actual enemy turns gives Bran HP 16 → 4 → 4 → 0, including a miss, and defeats the review.

## Entry and handoff

Run `npm run dev`, open `/dev/level-design/wolfswood-rescue.html`. Existing old recon `/dev/level-design/wolfswood.html` is unchanged. The preview entry is development-only and receives `got-review:wolfswood-rescue:v1` rather than a campaign checkpoint. Reload resumes only this review's committed local input tape; a stale tab cannot overwrite a changed checkpoint, malformed data is preserved, and Retry resets only a defeated review. Forecast, Back and selected movement do not write. Successful Secure is once only. Canonical resolver events animate from the existing presentation module after the checkpoint commit: current #9 provides neutral SVG figures; the combined branch may use its existing pixel-cel renderer for the provisional visuals during integration, not invent named or wolf animation assets.

**Integration contract agreed with #8, not yet wired:**
- #8 owns `src/got-story/postHighRoad/checkpoint.ts` with `POST_HIGH_ROAD_SAVE_KEY = 'got-story:post-high-road:v1'`, content `eyrie-capital-wolfswood`, terminal `POST_HIGH_ROAD_BRIEFING_INDEX = 10`, and `hasWolfswoodBriefing(storage, hasCompletedHighRoad)`; #8 exports `mountPostHighRoad(container,storage,onReturn,onWolfswood,hasCompletedHighRoad)`. The required callback must independently validate actual High Road replay **all four escaped** rather than check key presence or trust a URL. The combined host must gate entry and resume with this callback/briefing; the lower-level mount is not a navigation authorization mechanism.
- #9 owns `src/got-story/wolfswood/view.ts::mountWolfswoodRescue(container, storage, onReturn, play)`, `src/got-story/wolfswood/tape.ts::WOLFSWOOD_RESCUE_SAVE_KEY = 'got-story:wolfswood-rescue:v1'` and `replayWolfswoodRescue(raw)` exposing a scenario result `in-progress|rescued|defeat`. Host supplies the existing shared animation playback callback and validated route. #9 has no ownership of story checkpoints and writes no High Road/post-High-Road keys.
- Owner options before final content adoption: whether protection is represented by neutral Osha throughout or a particular surrender scene, whether the proposed adjacency trigger and Robb/Theon-only command are the intended final objective, and loss rules for rescuers beyond Bran/Osha protection. Future permanent roster, classes/assets and further narrative not decided.

## Verification

```sh
npm test -- tests/level-design/wolfswoodRescue.test.ts
npx tsc --noEmit
node scripts/level-design/wolfswood-rescue-browser.mjs
# Or isolated Firefox when Chromium is unavailable:
BROWSER=firefox BROWSER_BIN=/path/to/firefox node scripts/level-design/wolfswood-rescue-browser.mjs
```

Local isolated checkout: 8/8 focused tests and TypeScript passed. Exact #9 baseline blob identities independently matched local battleController, actions/combat/phases, reference scenario, presentation mapper/player and persistence modules. Browser Firefox passed actual desktop keyboard/pointer Robb route and narrow 320×640 pointer/keyboard Theon route, 320×640 and 844×390 forecast marker/both rows/Back/Confirm bounds, melee counter and bow/no-counter/visible arrow, native Escape Skip, reload during enemy action without duplicate execution, Journal exact reopen/reload, Bran defeat/retry and untouched canonical/story storage sentinel keys; both rescues leave distant foe alive and Osha safe. This is Linux Firefox and responsive emulation, **not physical Safari/mobile nor actual touch acceptance**. The script supports real Chromium emulated touch when binary available. Screenshot evidence captured locally. Combined main-campaign acceptance, final art, owner adoption of exact level mechanics and whole-branch CI remain pending. No merge, deployment or production activation.


## December 25 route matrix and browser checks

The new `encounterRouteMatrix.test.ts` checks **24 Wolfswood cases**:
the six Robb/Theon/Summer attack-order permutations, each with Robb or Theon
securing Bran, and each with either the immediate attack or one deliberately
delayed enemy phase. Preview/Back never writes; each committed input replays
to the same exact battle state, and reload cannot re-execute Secure. The
distant foe survives all these routes; Osha survives; simply defeating the
adjacent threat is not victory. The separate High Road, post-battle story and
canonical Wolfswood save keys remain untouched.

At this provisional seed, three attacks remove the adjacent threat; on the
immediate route Bran still has 16/16 HP and can be secured in turn 2. If the
player first ends a turn without engaging, Bran falls to 4/16 HP; the three
attacks and explicit rescue still work on turn 3. Ignoring him through three
enemy phases still defeats the review. This is observed stock damage, not a
new turn limit or a recommendation to delay on a different difficulty or
random seed.

Actual Chromium 158.0.8127.0 passed desktop pointer/keyboard and 320px
emulated touch: melee/bow forecast, empty-range Back focus, animation
playback, immediate rescue, opposite rescuer on a delayed alternate attack
order, reload/Journal, defeat and Retry, and isolated storage. All 97
level-design tests and TypeScript passed. Final difficulty, wolf equipment/
poses and Osha surrender staging remain provisional. The review does not
adopt new stats, rules, class decisions, story chapters, campaign saves,
release/hosting or physical Safari/phone acceptance.
