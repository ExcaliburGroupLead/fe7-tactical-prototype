# FE7 Second Runtime Pass: 2026-11-01

Reference: **FE7 / The Blazing Blade, US release, Eliwood Normal**. This batch adds 30 named assertions (one setup check) to the original 23 (two setup checks). These are selected scenarios, not exhaustive FE7 validation.

The [extended manifest](fe7-us-extended-observations.json) records expected/observed values, methods, input data, capture hashes, the first manifest's hash and baseline-state hashes. Both observers exit nonzero on a mismatch. [Replay instructions](../../tools/reference/README.md).

## Method

Same verified ROM SHA-1 `c735fdbb9e8abe19e0c6a44708df19acc962e204`, mGBA 0.10.5 source `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`, software renderer and built-in BIOS as the first pass. Eliwood Normal Chapter 11 baseline, no tactician or supports. No ROM changes, OS permission changes, original assets or campaign content added to our game.

Normal-input cases reload the baseline before each experiment. Controlled HP, weapon/rank/Speed, signed MOV bonus, terrain ID and carrier-relationship setups are labeled separately. The forest fixture modifies the logical terrain map, not the underlying artwork. Isolated ROM-function probes reload before normal execution; they establish specific calculations, not full menu legality, class eligibility, event timing or physical-hardware equivalence. No original routines are copied into the implementation.

## Findings

| System | Observed outcome | Evidence and limits |
| --- | --- | --- |
| Mounted Trade | An exchange keeps ordinary commands; Back starts Canto without reverting the exchange. | `EXT-TRADE-01/02`, normal input. Not a repeated/multi-partner Trade test. |
| Committed Back | Back during Canto movement does not undo the committed action. | `EXT-CANTO-01`, normal input. |
| Remaining movement | MOV 8, two points spent before Rescue: six remain. A six-cost destination is accepted; a seven-cost destination is rejected. | `EXT-CANTO-02/03/05`, normal input and movement-map reads. |
| Canto preview | Choosing a destination then Back restores the post-action anchor and remaining budget, preserving the passenger relationship. The destination menu is Wait-only. | `EXT-CANTO-04`, normal input plus visual capture. |
| Terrain costs | A controlled forest arrival costs three rather than one; total pre-Rescue cost becomes four, leaving four. | `EXT-CANTO-06`, RAM terrain setup, normal input. Not the complete movement/weather table. |
| Exhausted movement | With total MOV controlled to two and both points spent, Rescue ends immediately without Canto. | `EXT-CANTO-07`. Does not establish every exhausted-action case. |
| Healing item | Marcus at 21/31 uses a three-use Vulnerary, reaches 31 HP, leaves two uses and enters Canto. | `EXT-CANTO-08`, HP/inventory setup, normal input. |
| Mounted Drop | Drop frees the passenger, preserves its HP, ends its own-phase action and lets the rider enter Canto. | `EXT-CANTO-09`, carrier setup, normal input. |
| Foot Rescue | Eliwood rescues Rebecca and ends his action. | `EXT-RESCUE-01`, normal input. |
| Take | Lowen takes Eliwood from Marcus, retains ordinary commands and enters Canto on Back. | `EXT-TAKE-01/02`, carrier setup, normal input. Take/Drop chains and Give are not established. |
| Brave break | Brave Sword, damage 14, target HP 60, AS gap 4: one or two uses give two strikes before the counter, ending at target HP 32. Three uses give four strikes around the counter, ending at HP 4. The counter deals five. | `EXT-BRAVE-01/02/03`, controlled HP/weapon/rank/Speed, normal battle input. A break does not cancel the second strike of the current pair; it prevents a later pair. |
| Forecast multiplier | At the same four-point AS gap, Brave Sword with one/two/three uses displays x2/x2/x4, respectively. The ordinary one-use sword forecast omits x2 despite follow-up speed. | Three manually inspected Brave forecast captures, separately recorded as `manualVisualChecks`, plus the first pass's last-use capture. These are visual observations, not extra automated assertions. |
| Lethal first strike | Target HP 10 falls to zero; no counter, counter-weapon use or attacker HP loss occurs. | `EXT-COMBAT-01`, HP setup, normal battle input. |
| Reavers | Sword versus axe: neither gives +1 damage/+15 hit, exactly one gives -2/-30, both restore the ordinary +1/+15. | Four `EXT-REAVER` cases, isolated triangle routine with controlled attributes. Not complete reaver-item eligibility. |
| Critical | Attack 13 minus defense 3 gives ten; a guaranteed critical gives 30. | Two `EXT-CRITICAL` cases, isolated damage routine in real-combat mode. Forecast mode suppresses this roll. Extreme damage bounds remain untested. |
| Miss durability | A flagged Iron Sword miss retains five uses; a flagged Thunder miss leaves four of five. Target HP is unchanged. | Two `EXT-MISS` cases, isolated hit-effects routine. Does not cover magical swords, staves or every weapon effect. |
| Effectiveness | Power 10, Rapier might seven and a cavalier target: triangle -1/0/+1 yields attack 22/24/26. | Three `EXT-EFFECTIVE` cases, isolated attack routine. Establishes doubling might including triangle before adding Power, not personal-weapon eligibility. |

Item identities are checked through FE7's own item-name getter. The exploratory tome label was corrected before publication: item 56 is **Thunder**, not Fire. Its measured might/hit/weight/crit/max uses are 8/80/6/5/35.

## Implementation Changes

- Fixed controller Back after committed foot Trade. It now ends the action and preserves position/inventory instead of throwing.
- Added opt-in class Canto after Rescue, Drop, healing-item use and Back after Trade. Remaining movement, committed anchor, cancellation and Wait-only command state are explicit. Attack and Wait still end normally. Current reference content opts the cavalier in; flier/class-specific mapping remains unvalidated.
- Corrected Brave-pair break handling without borrowing a backup weapon mid-exchange. Death still stops further strikes.
- Corrected double-reaver handling. Exactly one reaver reverses/doubles the ordinary triangle; two do not.
- Corrected the forecast multiplier to include Brave pairs and durability limits rather than only ordinary follow-up speed. The forecast is a prediction assuming use-consuming strikes, not a guarantee of the realized count after misses or death.
- Replaced the two old pending regressions with executable comparisons. Added a new explicit pending test for observed-but-unimplemented Take.

Rules, controller and presentation are separate. The unchanged stock encounter has no rider and does not expose Trade/Rescue/Drop menus. Canto presentation was therefore exercised with an explicitly instrumented original-unit browser fixture, not represented as an ordinary stock encounter workflow. No permanent test hook or new campaign unit was added.

## Verification

- Original emulator suite: 23/23 named checks.
- Extended emulator suite: 30/30 named checks, plus fixture identity/address/provenance assertions.
- Full rules/controller suite: 85 passing, one explicit Take TODO.
- Production build passes. Existing approximately 1.42 MB minified Phaser bundle warning remains.
- Direct Chrome checks: desktop selection/movement rollback; 390 x 844 viewport forecast/confirmed combat with no horizontal overflow; mounted fixture item use to Canto, Wait-only commands, Back restoring anchor/budget, Wait ending at the destination, and ordinary encounter restored afterward. This is desktop Chrome viewport emulation, not a physical mobile/touch-device test.
- A separate instrumented original-unit browser component check verified rendered Brave forecast text `15 x2` at one use and `15 x4` at three. This used DOM-dispatched clicks after coordinate input failed in a newly attached session, so it is not counted as an additional pointer end-to-end pass. The ordinary encounter was reloaded afterward.
- Playwright keyboard test retried and still fails before app assertions: `page.goto: Target page, context or browser has been closed`. Do not count it as a passing automated UI test.
- Vite still returns 403 for the local reference ROM path. Emulator artifacts remain ignored and unserved.

## Next Work

Implement the observed Take flow only after checking transfer chains and cancellation; investigate Give rather than assuming its menu behavior. Integrate Trade/Rescue/Drop and a mounted original scenario into the stock UI with end-to-end tests. Complete class/terrain/occupancy/weather/fog observations, terrain healing/poison/status order, carrier death, AI target comparisons, progression, recruitment/events/objectives and exact PRNG questions. Repair the Playwright attachment path and retain real-device checks as separate acceptance work.

No uncertain rule was silently substituted with a new approximation. The intentionally simple AI and deferred exact PRNG stream remain separate from the confirmed reference cases.

## Review Decisions

A read-only independent review found no additional important correctness defect in the scoped Canto, Brave-pair or reaver core logic. Its forecast finding was fixed with failing-then-passing comparison assertions and checked against FE7 captures. Its stock-UI accessibility finding remains explicitly deferred: this batch validates mechanics/controller behavior, not completion of Trade/Rescue/Drop menus or a mounted playable encounter. The cost is that these flows are not yet available through the stock map. The browser/Playwright limitations above remain open, not waived by the review.

## Primary References

- [Pinned FE7 US address/layout reference](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b), particularly `include/unit.h`, `include/bm.h` and labeled functions in `asm/code.s`. Used to locate observations, not as implementation code.
- [Pinned mGBA source](https://github.com/mgba-emu/mgba/tree/26b7884bc25a5933960f3cdcd98bac1ae14d42e2).
