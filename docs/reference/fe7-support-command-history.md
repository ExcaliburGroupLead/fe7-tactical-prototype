# FE7 support command history: source contract and staged proposal

## Active PR5 continuation

The confirmed Trade eligibility correction is implemented on
`codex/shared-engine-continuation`, draft PR5, starting at `452039a` in the
separate shared-engine worktree. PR4's playable candidate is frozen and is not
edited by this work. `canTradeWith` supplies one shared actor/target eligibility
predicate to the canonical Trade action, which controller queries already use.
The new 39-case Trade suite reproduced 30 failures before the fix and now passes.
Direct/controller and stale-target atomicity, sleeping/ended positives, the
existing first post-Take own-passenger path, fixed/progression saves and unchanged
inventory/history behavior are covered. The pinned availability/target routines
were re-read in full for this continuation. No new session history or adjacent
carrier-passenger target is enabled. All **306/306** focused tests across 18 files,
**1343/1343** full unit tests across 97 files, TypeScript, whitespace checks and
the guarded **142-file** build pass. Actual later-head CI/browser/reference
acceptance remains pending; no local browser/emulator was run.

Reviewed November 8, 2026, on `codex/got-integrated-build`. Initial history
contract `553a857` and defect report `9d2b95f` were documentation only. The later
scoped Take donor correction below changes `canTake` and its focused tests, but
does not enable new sequencing, migrate saves, modify an observer or run a ROM.
The coordinator owns publication and the active [integration record](../got-integration.md).

## Finding and completion boundary

FE7 records **independent transfer and Trade partial actions**. A successful
Take/Give must not be conflated with a successful Trade or generic movement
commitment. One transfer and one completed Trade screen may occur in either
order, subject to the actual actor/target conditions. A successful Trade screen
cannot then be reopened for either the same or a different partner. Multiple
exchanges inside the still-open screen are a different question from reopening
that command; the accepted observations do not test that question.

The immediate design gap is explicit **known fresh history**, rather than an
inferred meaning for an absent legacy field. The present conservative guards
remain in force until the source-only sequences below receive their required
normal-input acceptance. Do not turn this plan into an unrestricted Trade loop.

## Exact inspected sources

All source links below use [StanHash/fe7_us commit
5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b][pin]. The complete decoded GitHub blob
was inspected, not a truncated file preview: `asm/code.s` blob
`3ea1de67022f380e37e78f1a588fd3cf1d47c8e3`, 7,094,697 characters. The referenced
header is `include/bm.h` blob `d7653a6ddd513832b938a1c7651c11fc2500ca0b`;
`asm/data.s` is blob `bb3100bc4e9dfe0b2ecc22cff5de7887606aaa9d`.
Only derived facts and links belong in this repository, not upstream code.

| Anchor | Exact local source fact |
| --- | --- |
| [BmStatus definition][bm] | Offset `0x3D` is `partial_actions_taken`. It is not the active unit's flags or the latest action code. |
| [UnitBeginAction, 080180EC][begin] | Clears the partial-action byte and movement spent at the start of a new activation. |
| [Take availability, 08021898][take] | Rejects active state `0x40`, transfer bit `1`, already carrying, or no eligible donor. It does not test Trade bit `2`. |
| [Give availability, 08021900][give] | Rejects active state `0x40`, transfer bit `1`, not carrying, or no eligible receiver. It does not test Trade bit `2`. |
| [Trade availability, 08021E10][trade] | Rejects active state `0x40`, Trade bit `2`, combined SUPPLY attribute `0x200`, or no targets. It does not test transfer bit `1`. |
| [Trade partner selection, 08021E88][trade-select] | Writes action `0x1A`, then opens the selected actor/partner screen. Opening alone does not write the successful-exchange action. |
| [Inventory exchange, 0802B02C][exchange] | Swaps the two selected item halfwords, sets the screen's changed byte, writes action `0x18`, compacts each participant's items and redraws. It has no exchange-count test and does not write the partial-action byte itself. |
| [Partial-action dispatcher, 0801CA38][dispatch] | Actions `9`/`10` OR bit `1`; action `0x18` ORs bit `2`; action `0x1A` returns without ORing a bit. All three return through 0801C9A4, which resets action code and selects process label `2`. Other partial bits exist and must not be silently reinterpreted. |
| [Trade screen construction, 0802B678][screen] | Stores exactly the selected actor and partner pointers, initializes the changed byte to zero and spawns process `0x08B942F8`. |
| [Trade first-item input, 0802B134][first-input] | A goes to process label `1`; B goes to label `2`. No successful exchange occurs here. |
| [Trade second-item input, 0802B288][second-input] | A calls the exchange routine, then breaks the process repeat; B breaks it without that call. [0802B3BC][reset-slots] restores the first-item cursor and refreshes selectable slots. These routines alone do not disclose the process script's next callback. |
| [Command Back and rollback][back] | Action `0` with no partial bit invokes rollback; any partial bit changes it to action `0x1C` instead. Rollback restores the movement origin and synchronizes the passenger. |
| [Canto decision, 0801CB98][canto] | Tests the active actor's combined CANTO attribute, state mask `0x10044`, action not `2`/`3`, remaining movement and an affordable adjacent step. It does not give Canto to a passive transfer receiver. |
| [UnitBeginReMoveAction, 08018164][removement] | Reanchors movement and clears partial actions, while retaining movement expenditure. Canto entry then sets state `0x40`, so the cleared bits cannot reopen support commands. |

The [data file][data] includes `0xB857F8..0xCF0CD0` via `incbin`. That interval
contains the command descriptors, Trade selection descriptor `0x08B95C78` and
Trade process `0x08B942F8`. Their actual callback bindings/label sequence are not
declared in this pinned text. No ROM decoding or alternative source acquisition was
attempted to fill this gap.

### Target conditions are still independent

History permission is necessary, never sufficient. The source [Trade target
filter and list][trade-targets] use exact faction equality, not broad alliance;
exclude BERSERK and SUPPLY for the direct candidate; require an item on at least
one side; and enumerate adjacent map occupants plus the actor's own passenger.
The adjacent-carrier path can also enlist a blue passenger at the carrier's map
square under its separate checks. Existing own-passenger acceptance covers only
the first post-Take exchange. Do not globally unhide units or equate stored
passenger coordinates with map occupancy.

The [Take donor filter][take-targets] also uses exact faction equality, requires
carrying, excludes a SUPPLY donor and tests passenger capacity. It is not merely
the existing broad Rescue alliance predicate reversed. [Give's dedicated
contract](fe7-give-contract.md#source-established-eligibility) remains the receiver
authority. Broadening sequencing is not permission to bypass unsupported
conditions, other-phase passengers, carrier combat/death, fog or save invariants.

### Confirmed Take target mismatch and separable first live correction

Inspection and inline canonical API reproductions at `553a857` confirm two real
target-legality defects, independent of the history proposal:

- `src/rules/stats.ts:119–126` checks `!isEnemy(receiver, donor)` instead of exact
  faction equality and lacks both donor unit and donor class `supply` checks.
- `src/rules/actions.ts:176–177` uses that predicate after the broad alliance
  check in `alliedTarget` at lines 66–69. `BattleController.alliedTargets` at
  lines 76–77 first permits the broad ally, then delegates to `actionError`.
  Both direct and controller paths therefore accept the same wrong targets.
- In three normalized authored fixtures, each starting snapshot passed the
  existing snapshot validator. A player receiver could Take from (a) an NPC
  donor carrying an NPC passenger, (b) a same-faction donor with unit Supply,
  and (c) a same-faction donor with class Supply. Each target was listed,
  `actionError` returned no error, and direct/controller execution matched.
  Case (a) then failed snapshot validation because the new player carrier and
  NPC passenger disagreed in faction. Cases (b)/(c) remained save-valid but
  violated the pinned donor filter. These are engine reproductions, not ROM
  observations; no test fixture or runtime source was changed in this pass.

The smallest recommended live patch is **only** `canTake`'s donor eligibility:
require receiver/donor exact faction equality and reject donor unit/class Supply.
The source comparison is at lines 38401–38410 and the Supply rejection at
38416–38425. It does not test the passenger faction here, nor donor acted/status
state, nor the receiver Supply attribute. Do not copy Give's receiver-specific
conditions wholesale. Keep the existing passenger-safety/provisional behavior,
Rescue's broad alliance rule, history markers and save schemas unchanged.

Required regression tests: both cross-faction directions where the direct API
supports their phases; unit and class donor Supply independently; absent/false
Supply positive controls; same-faction ended donor acceptance; Aid equality;
target query purity; direct/controller rejection and stale-target rejection
without any links, movement, inventory, history or RNG mutation. Include a valid
NPC-donor/NPC-passenger pre-action save and unchanged raw bytes after rejection.
Retain the existing provisional NPC-passenger test with a same-faction donor;
it is a distinct unresolved rule, not authorization to accept a different-faction
donor. Run support, fixed/progression save and full unit/build gates.

**Implemented after coordinator review:** `canTake` now requires exact
receiver/donor faction equality and excludes donor unit/class Supply. All other
passenger, phase, adjacency, history and Rescue behavior remains unchanged.
The new 30-case `tests/rules/take-legality.test.ts` first reproduced 14 failures
and now passes all 30. It covers both faction directions through the direct
API, player-controller target/stale-confirmation parity, all required negatives,
source-positive exclusions kept narrow, no RNG/rewards, fixed/progression save
roundtrips and unchanged legacy marker bytes. Existing provisional NPC-passenger
tests still pass. This is a source-legality correction, not additional reference
observation acceptance.

### Confirmed Trade target gap and PR5 correction

Before the PR5 correction, the Trade reducer at `actions.ts:122–148` obtained ordinary targets through
the broad `alliedTarget` predicate at lines 66–69, with no actor/target Supply
or target BERSERK filter. Controller lines 73–79 delegated to that same reducer
after a broad ally filter. Inline canonical API checks reproduced all six
source-invalid ordinary-target cases in both direct/controller execution:
player actor with NPC target, actor unit Supply, actor class Supply, target unit
Supply, target class Supply and target BERSERK. They all remained listed and
executed. The initial PR4 contract pass did not change Trade code.

The actor Supply gate is at [08021E10][trade], lines 34017–34026. Target exact
faction, BERSERK and Supply gates are at [08023CC0][trade-targets], lines
38118–38152. This same direct-candidate filter is also called for the actor's
own passenger by `ListTradeTargets`; broader adjacent-carrier passenger listing
uses a distinct branch and should not be guessed from the ordinary filter.

Already matching ordinary-target behavior includes adjacency, nonempty exchange,
capacity/dense inventories, and accepting a sleeping or already-ended target.
The two latter positive controls also executed in the inline check; this local
source filter rejects BERSERK, not SLEEP, and has no TURN_ENDED test. Keep these
distinct from Give's receiver constraints. Actor control/status, valid carried
targets, process identity and the source-only chain/session gaps remain separate
questions.

The reviewed PR5 patch adds `canTradeWith` in `stats.ts`, called after the action
has resolved either an ordinary on-map target or the already-supported own
passenger. It checks actor unit/class Supply, exact actor/target faction, target
unit/class Supply and target BERSERK. It does not grant target access or replace
the action's adjacency, reciprocal passenger, inventory-slot, capacity, phase or
history checks. Controller target discovery and stale confirmation already use
`actionError`, so no second controller predicate was added. The own-passenger
filter is source-backed by `ListTradeTargets` calling the same callback at
lines 38225–38228; the separate adjacent-carrier passenger branch remains closed.

The 39-case `trade-legality.test.ts` preserves absent/false Supply distinctions,
both faction directions, sleeping/ended target acceptance, cancellation,
resources/RNG, direct/controller parity, available/consumed post-Take snapshots,
legacy unmarked direct/UI behavior and progression reward neutrality. The six
invalid ordinary player cases, reverse-faction direct case, five passenger-path
cases and strict progression rejections account for the 30 reproduced failures.
No schema, history, allowance consumption, inventory normalization or Rescue
behavior changed.

### Separate allied Rescue persistence mismatch, left open

The source [Rescue target filter 08023DD8][rescue-targets] calls
[AreUnitIdsAllied][factions], which compares faction bit `0x80`, not the exact
`0xC0` comparison used by Take and Trade. A blue actor rescuing an eligible green
NPC therefore passes that local source filter. Its other local checks exclude
BERSERK, existing carrying/carried flags and insufficient capacity.

The shared `canRescue` intentionally retains broad alliance. The fixed snapshot
validator at `battleSnapshot.ts:81–85`, however, requires carrier/passenger exact
faction equality. An inline source-equivalent authored fixture confirmed the
gap: a normalized valid snapshot with a player cavalier and adjacent uncarried
NPC lord passed initial validation; capability, `actionError` and controller
targets all accepted Rescue; direct and controller executions matched; the
resulting committed snapshot failed with `Original carrier/passenger links
disagree.` This is an engine/save-contract reproduction, not new ROM evidence.

This can create an unsavable **general shared-engine** state even though the
current trial save contract excludes cross-faction carry links. It is separate
from the corrected source-illegal Take and Trade targets. Do not fix it by
silently changing Rescue to exact faction, relaxing saved links, migrating old
bytes or unfreezing PR4. A reviewed cross-faction carrier contract must resolve
passenger phase/acted/coordinates, phase refresh, Drop/Give/Take and death outcomes,
fixed/progression save representation and legacy compatibility first. No Rescue
or snapshot-validator code was changed in this package.

## Gap matrix

Here, “Trade committed” means an actual swap followed by leaving that Trade
screen. “Source-legal” is a composition of the inspected routines and ordinary
preconditions, not a claim of a newly executed normal-input observation.

| Sequence | Source result | Accepted runtime evidence | Current shared-engine gap |
| --- | --- | --- | --- |
| Move/Equip → first Take or Give | Allowed if targets pass; neither consumes a transfer bit. Equip callback [080226B0][equip] changes equipment without recording a partial action. | First transfer after movement is observed. Equip-to-transfer is source-only. | Both permitted now; retain query/cancel purity. |
| Trade committed → Take | Allowed if transfer bit clear and eligible donor. Trade bit does not block Take. | No accepted targeted sequence. | Generic `committed` guard rejects it; needs known fresh history. |
| Trade committed → Give | Allowed if transfer bit clear and actor still carries. | No accepted targeted sequence. | Same generic commitment guard. |
| Take → first Trade | Allowed while Trade bit clear. | Three receiver variants, passenger and former donor, cancellation and final Back observed. | Implemented once through `postTakeTrade`; not general fresh history. |
| Give → first Trade | Allowed while Trade bit clear and a current target exists. | Give traces stop at committed Back; no post-Give Trade. | UI and reducer deliberately reject it with the new transfer marker. |
| Take → Give; Give → Take; either transfer repeated | Forbidden in one activation: both availability routines test the same transfer bit. | No targeted normal-input negative menu proof. | `transferUsed` correctly prevents repetition; keep it independent of Trade. |
| Trade → transfer → Trade | Last Trade command forbidden: transfer does not clear Trade bit. | Not targeted. | New history must preserve the first Trade, not grant a fresh post-Take exchange. |
| Transfer → Trade → transfer | Last transfer forbidden: Trade does not clear transfer bit. | First two observed only for Take. | Do not consume/clear transfer history when consuming Trade allowance. |
| Take → Drop; Give → Rescue | The [Drop and Rescue availability routines][rescue-drop] test current carry/unit state and targets, not transfer or Trade bits. Unlike Take/Give, their actions `8`/`7` use the dispatcher's finishing path. | Existing Take continuation evidence includes bounded Drop; Give→Rescue is not targeted. | Preserve the existing finishing path; new history must not block every later support action merely because a transfer occurred. |
| Swap → leave Trade → reopen with same or different partner | Forbidden by Trade bit `2`, independent of partner. | Eight clean-anchor candidates did not exchange; this is bounded negative evidence only. | Current one-exchange controller prevents reopening. Do not remove that guard to implement repeated in-screen swaps. |
| Open/cancel Trade without swapping → choose another partner | No new Trade bit; source command can be offered again. A prior transfer bit remains. | Post-Take selection/cancel is unchanged, but sequential cancel/reopen with another partner is not targeted. | Existing layered cancel is pure; no successful-action marker should be written. |
| Two swaps before leaving the same Trade screen | Exchange routine has no count gate and retains the selected pair; process-loop wiring remains opaque in this source. | **Not observed**. Existing reopen attempts begin after B, at a different boundary. | Current action returns immediately to commands after one swap; needs a separately proved session model, not an arbitrary second `trade` call. |
| Swap back to original inventory before leaving | Each successful exchange writes `0x18`; net-zero inventories do not mean unused Trade. | Not observed. | Must be driven by committed commands, not inventory comparison. |
| Precommit Back; postpartial Back; Canto Back/Wait | No partial: rollback. Any partial: finish without rollback, then actor's Canto predicate. Canto Back only rolls back the new movement preview. | Take/Trade/Give Back variants observed; specific two-command chains and Give Canto destination cancel/Wait are not all covered by reference observations. | Existing finish/Canto architecture should be reused. Browser synthetic acceptance is distinct from reference proof. |

## Accepted runtime evidence inspected again

The existing sanitized reports from [run 42443683448][run] all identify executed
merge `0e78cbb41bae8f31e7de0b80711562e327b6f655`. This pass independently ran the
current strict report validators against their already accepted local JSON.

| Report | Schema / cases / bytes | SHA256 of JSON member |
| --- | --- | --- |
| Take | 2 / 7 / 337636 | `bd3c755bddf24324c2bad3168f459953141201d7c88ddb81ff76ab9df2968c7c` |
| Trade | 2 / 3 / 381392 | `0a1f7a52101de388ac9c415a953df974841898e8d2bd5886893fda478c859b76` |
| Give | 1 / 4 / 268161 | `d6a46da99497e5f28a8bc0711089c76666a1c698d7bf0715e65eda789217faf1` |

All validate complete. Trade's 12 trials independently confirm that selection
and its cancel inputs change no sampled unit/inventory fields; the first swap
changes only the actual two participants' inventories at index 8 or 9. Final
Back retains the transfer and exchange, enters Canto for the mounted-remaining
receiver and ends foot/exhausted receivers. These projections do not contain RNG
or Trade process/partial-action fields. The first B after a swap produces no unit
delta; that alone is not a process-identity observation. Give does include its
bounded action/partial-action trace, but not a Trade continuation.

See [Trade confirmation](fe7-trade-confirmation.md#clean-anchor-schema-2-result)
and [eight-observer acceptance](fe7-reference-acceptance-2026-11-08.md) for the
original provenance and limitations. This pass neither replays those observations
nor treats their failed menu candidates as universal ineligibility proof.

## Additive implementation proposal

### Package 1: explicit fresh history, no extra Trade session

Add an optional discriminated record under `activation`, for example:

```ts
commandHistory?: {
  schemaVersion: 1;
  transfer: "none" | "take" | "give";
  trade: "unused" | "used";
};
```

This is a minimal canonical summary of successful partial commands, not a ROM
byte clone, full event log, inventory diff or Journal parser. Order is unnecessary
for availability: the two used categories are monotone until activation finish.
Keep `committed` as the movement rollback boundary, not command provenance.

1. Create the record only when the current engine creates a **new activation**.
   Selecting a unit, querying targets and previewing a weapon must not mint
   permissions or mutate saved state. Equip need not create an activation; the
   next real activation creator starts known empty history.
2. On a successful canonical Take/Give transaction, set `transfer` once and
   `committed = true`. On an accepted Trade, set `trade = used` and commit. These
   changes occur inside the same draft transaction as links/inventory changes.
3. For history-bearing activations, test the relevant history category rather
   than generic `committed`. Never clear Trade use when Take/Give succeeds, or
   clear transfer use when Trade succeeds. Query, controller and direct-action
   paths must call the same predicate. Validate current targets again on commit.
4. Initially keep the existing single-exchange-and-return UI behavior. This
   intentionally treats one accepted `trade` as the completed Trade screen.
   It can represent Trade→transfer without claiming in-screen repeat parity.
   Expose newly source-only chains only after their targeted reference gate.
5. Reject unknown versions/keys, malformed enums and history on Canto. In this
   three-command version, empty history requires `committed = false`; any used
   category requires `committed = true`. Transfer/current carry relationships
   still must be valid, but history is not re-derived from inventory contents.
6. Clear this partial-command summary at finish/Canto entry, alongside existing
   compatibility markers. Preserve actor, movement spent and the new Canto
   anchor. Canto's independent action guard still excludes support commands.
   End/phase transition removes the activation. Never use cleared Canto bits as
   a reason to start another transfer or Trade.

Use one owner for `types.ts`, `actions.ts`, `battleController.ts` and
`battleSnapshot.ts`. Update the original view model, both tactical adapters and
fixed/progression save acceptance together; presentation must not own legality.
`ActionFactsV1.activationBefore/After` already captures detached activation facts.
No new support EXP/WEXP/RNG policy or log-derived permission is necessary.

### Legacy saves and mixed representations

- Absence of `commandHistory` means the **legacy interpretation**, not known
  unused history. Do not populate it during load, validation, inventory changes
  or an action on an already-existing unmarked activation.
- Preserve raw old save bytes and the strict optional `transferUsed` and
  `postTakeTrade` semantics. Explicit transfer history blocks another transfer;
  true post-Take allowance allows the old one exchange; false remains consumed.
  Unmarked committed states never receive new transfer or UI Trade permission.
- New history-bearing activations should use the new representation only.
  Reject snapshots mixing it with either legacy marker rather than choosing a
  permissive precedence. Do not dual-write independently mutable summaries.
- An old uncommitted activation can follow existing behavior, cancel, or finish.
  After it ends, a genuinely new activation may receive the new record. A
  `committed: false` field alone does not authorize rewriting a loaded save.
- Keep the existing legacy direct-reducer/UI discrepancy explicit: unmarked
  direct Trade is accepted where the controller cap rejects it, as tested in
  `take.test.ts` and `give-safety.test.ts`. Do not use that compatibility behavior
  to grant new transfer provenance. Unifying this legacy path is a separate
  compatibility decision, not silent migration in this package.
- `committedBattleSnapshot` must retain used history, roll back only an
  uncommitted movement preview or Canto preview, and never replay support.
  The progression session delegates to the same battle validator. Test both
  current and checkpoint loads in both editions, plus historical raw-byte
  preservation and recovery refusal without deleting input.

### Package 2: a proved, explicit Trade session

If two in-screen exchanges are confirmed, add a separately versioned canonical
session boundary before lifting the exchange cap. Its required information is
the fixed partner, whether a successful exchange occurred, and whether that
screen is still open or closed. A count is unnecessary for eligibility, though
individual successful exchange facts may be emitted for history presentation.

Before the first exchange, target/item selections can remain reversible UI
intent. At first exchange, preserve the session in canonical state if it may
continue. Each additional exchange must name that same session/partner and
revalidate both inventories. Leaving it after any swap consumes the one Trade
command; cancelling it before any swap consumes nothing. Changing partners
requires leaving/reopening, which is forbidden once a swap has been committed.
Transfers, attacks and Canto cannot run while a committed Trade session is open.

Reload must either restore that exact committed session or explicitly close it
on a detached save snapshot, retaining used Trade permission. It must not turn
an interrupted session into a new command or refresh a swap allowance. Choose
and test that persistence contract before implementation. Clearing the pending
slot/confirmation intent after every success must prevent stale double-submit
callbacks from silently becoming a second intended exchange.

## Smallest missing proof and acceptance package

No observer/workflow change is included or authorized by this document. A future
approved extension should reuse the existing pinned private setup, sanitation
limits and exact-report allowlist, not acquire a new ROM or publish raw state.

1. **Trade→Take and Trade→Give:** actual first exchange, actual screen exit,
   then the identified transfer. Read actual active actor, action transition,
   movement spent and both partial bits; require bits `2` then `3`, conserved
   inventory/resources, correct reciprocal links and exact replay.
2. **Give→Trade:** actual Give then first identified exchange and screen exit.
   Require bits `1` then `3`. Test the receiver as partner; separately gate any
   adjacent-carrier passenger target rather than guessing map-selection identity.
3. **One transfer per activation:** after each sequence above, inspect the
   actual remaining command identity/availability and attempt both transfer
   forms only where meaningful. A fixed menu offset or failed bounded scan is
   not conclusive absence. Test Trade remains spent after intervening transfer.
4. **Same screen, two exchanges:** start from a verified first-swap state
   **before B**, make a second conserved swap, and separately swap back to
   original inventories. Record Trade process identity/context so an accidental
   new unit/menu cannot pass as repetition. Then exit and establish unavailable
   Trade for both the same and another eligible partner. Also test zero-swap
   exit/reopen with another partner preserves permission.
5. **Completion:** mounted remaining, foot, exhausted and enclosed actor cases
   for the newly allowed orderings. Back must retain both partial effects;
   Canto preview/cancel/Wait must retain total spent movement and passenger links.
   Reuse the accepted affordable-step predicate, not just positive MOV.

Before live integration, pure history tests should cover every matrix row and
all valid/invalid history combinations. Integration must add direct/controller
parity, selection/cancel/stale-target atomicity, duplicate confirmation, malformed
and mixed saves, new/legacy fixed and progression reload, no support rewards/RNG,
same-inventory-but-used history and history reset only at real boundaries.
Browser acceptance must use actual pointer/touch inputs across two content
fixtures and show the correct retained commands after reload. Synthetic tests
and browser behavior cannot substitute for the missing FE7 input evidence.

## Validation and restart

The initial documentation pass inspected the pinned routines, existing actions/types,
controller, snapshot/progression validation, action facts and support/save tests.
All three accepted sanitized reports passed their current strict validators.
The subsequent narrow Take correction passed **240/240** tests across 14 focused
support/Canto/fixed/progression-save files, TypeScript, then **1304/1304** tests
across 96 files on the combined checkout based on `a10e6c1`. The guarded release
build passes with **142 production files** and the existing large-chunk warning;
whitespace checks pass. No local browser/emulator run or later-head CI acceptance
is claimed. The AGENTS-referenced external browser harness skill was absent
locally; no browser operation was needed or attempted.

The separate PR5 Trade correction passed the additional 39-case before/after
regression gate, **306/306** focused tests across 18 files, **1343/1343** full unit
tests across 97 files, TypeScript and the guarded **142-file** release build.
The same existing large-chunk warning remains. These local checks do not accept
the frozen PR4 head, later promotion work or the still-unproved action sequences.

Next safe packages: independently review the scoped Trade correction, preserve
the allied Rescue persistence gap in the continuation inventory, and implement/
test the isolated fresh-history policy after coordinator review. Obtain
the targeted normal-input proof before enabling the withheld chains. Preserve
all sequencing guards in the meantime. The broader
[shared completion inventory](../shared-engine-completion.md), carrier/death and
campaign work remain separate. Parent coordinates the scoped commit/push and
links this contract from the active integration record.

[pin]: https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b
[bm]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/bm.h#L6-L39
[begin]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13647-L13702
[take]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L33306-L33342
[give]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L33360-L33396
[trade]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L34000-L34042
[trade-select]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L34061-L34083
[exchange]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L53074-L53125
[dispatch]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23184-L23398
[screen]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L53876-L53923
[first-input]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L53199-L53310
[second-input]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L53367-L53513
[reset-slots]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L53515-L53556
[back]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23198-L23337
[canto]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L23400-L23485
[removement]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L13704-L13753
[data]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/data.s#L1-L5
[trade-targets]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38113-L38250
[take-targets]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38396-L38475
[rescue-targets]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L38252-L38299
[factions]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L37558-L37584
[rescue-drop]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L33180-L33304
[equip]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code.s#L35113-L35145
[run]: https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/42443683448
