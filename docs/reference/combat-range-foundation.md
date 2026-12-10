# Shared combat range foundation

Review checkpoint for PR #7, based on `0d74a90b72d0fde7c0510e30a657f792129cef6c`.
This is capability evidence for campaign-neutral combat. No production classes,
weapons, maps, balance, line-of-sight, siege mechanics or animations changed.

## What works on the current shared controller

| Band | Existing behavior and evidence | Not implied |
| --- | --- | --- |
| Adjacent | Range-one striking and counters go through the shipped attack/forecast/commit route. | No changes to hit, damage, follow-up or RNG. |
| Ordinary ranged | Synthetic supported ranges [1, 2] and [2, 3] pass the same controller; the actual Company Trials iron bow hits at exactly two tiles, and cannot hit adjacent enemies. | Three is an engine capability, not a new Company Trials bow or agreement that every ranged weapon attacks from one to three. |
| Siege-distance capability | A synthetic list [3, 10, 11] checks exact distance, holes, farther targets and the cell overlay. Companion test [10, 11] checks true long-only coverage and a legal counter at 11. Enemy AI uses the same exact range list. | No playable ballista, floor/ceiling defaults, class/operator rules, ammunition policy, or assertion about FE6's historical range. |

Distance is Manhattan tile distance. The existing range rules ignore an
intervening movement-only wall; the target's forest defense still affects the
forecast and attack. Short weapons do not counter a distant shot. If both
equipped weapons reach at that distance, the defender can counter under the
current combat rules. This test does not imply that a future ballista should
counter, be portable, ignore walls, or work while mounted.

Out-of-range targets cannot enter forecast/confirm in the controller, and
direct invalid actions leave state unchanged. A cancelled forecast spends no
HP, uses or RNG. Successful commits spend uses on the actual attack and any
eligible return strike. Test weapons use guaranteed hit and zero critical to
compare forecast damage to actual deterministic fixture outcomes. The playable
browser checks compare committed state against the seeded engine and do not
promise hit results or final HP from the forecast.

No shared runtime change was necessary on these paths. The intentionally strict
registered Promotion Practice catalog currently rejects weapon ranges above 10
(`src/rules/progression/promotionPolicy.ts`). It is a separate validation
scope, not a limitation of normal targeting/combat. Do not widen it silently;
if siege content and that progression mode need to coexist, validate that
policy and migration as their own review. No live siege loadout or new save
path is exercised here.

## Last-use forecast discrepancy (browser check pending)

A deterministic source-only fixture at `7147b797` gave a fast attacker a
normal physical range-two bow with one use, an attack-speed advantage of
eight, 50 displayed hit, no crit, and a healthy defender unable to counter.
Before combat the forecast reported one strike. With hit draws
`[99, 99, 0, 0]`, the resolver attempted two: the miss retained one use and
the follow-up hit spent it. The first-hit, guaranteed-hit, and consumes-on-miss
controls took one attempt. Two uses supported the expected two attempts.
The forecast did not mutate state. This is synthetic source evidence, not a
browser run or a finding about the default High Road roster.

Add the fixture and controls to the shared mechanics checks, including the
counter-side case when both units survive. Audit forecast consumers before
introducing a display hint: retain the existing count contract for simulation
and make only the conditional attempt clear to players, such as
“1 strike; follow-up if the first misses” for the ordinary non-paired case.
Keep hit RNG, durability, follow-up eligibility and saves unchanged.
Do not apply this wording to attacks that spend durability on a miss.

## Class decisions for review before implementation

A small mechanics-first starter roster could cover four distinct jobs:

- **Line infantry:** holds adjacent space with accessible close-range weapons.
- **Armored defender:** trades coverage/mobility for front-line protection.
- **Mounted skirmisher:** trades heavier protection for mobility across the map.
- **Archer:** projects ranged pressure; individual bows decide whether a given
  range is legal. The original iron bow remains exactly range two.

A healer/support role can be part of the first roster or added once the opening
level needs it. Decide whether character identity follows a fixed class path
or can grow into a selectable branch. Keep growth, starting stats, caps,
weapon ranks, promotion timing, and named story-cast assignments open until
that roster is approved. The existing class system already stores movement
type, weapon ranks and tags, and separates growth/promotion policies from
battle display.

**Recommendation for the first siege design review:** consider a placeable map
emplacement operated by eligible units first; compare against a dedicated
portable siege class. A fixed point creates a positional objective and limits
coverage without inventing new mobility rules; a portable specialist supports
unit progression but needs movement/fire, range, weapon access and counter
decisions. If chosen, separately design exact min/max (or discrete ranges),
whether movement prevents fire, and how use/ammunition and countering work.
Hold attack animations until the attack/counter/damage contract and visual
requirements are approved; animation renders resolved events, not new rules.

## Local verification

- 24 dedicated range/controller/AI/overlay tests. With the existing combat,
  action, movement and AI/status checks: 42 tests across five files.
- TypeScript passed. The release build and immutable ZIP package succeeded.
  All 258 tracked package inputs matched the pinned head. Exact ZIP SHA-256:
  `75c35420fe76729fdb357a5dd20c651541a51e13aaec4efabd8df14b6794a8a7`.
  The package's test run used the game's normal training-entry button,
  movement/weapon UI, target list, forecast and confirmation.
- Six Chromium checks passed across desktop and emulated touch: existing
  melee prediction/confirm/save/reload and short-landscape checks, plus actual
  iron-bow adjacency rejection, distance-two selection, no melee counter and
  committed save agreement. A subsequent package regenerated with the exact
  pinned release README; all runtime route hashes were identical.
- No current hosted CI, Safari, Firefox or physical hardware run. No dedicated
  browser siege scene was added. No merge or deployment.

Focused commands:

```sh
npm test -- tests/rules/combat-range-foundation.test.ts tests/rules/combat.test.ts tests/rules/actions.test.ts tests/rules/movement.test.ts tests/rules/objectives-ai-status.test.ts
npm run build:release
npm run package:release -- --out dist/combat-range-review
node dist/combat-range-review/play-demo.mjs --no-open
# With GOT_RELEASE_URL set to the loopback URL printed above:
GOT_RELEASE_PACKAGE=1 npx playwright test tests/e2e/release-combat-forecast.spec.ts --config playwright.release.config.ts --project=chromium-desktop --project=chromium-touch
```
