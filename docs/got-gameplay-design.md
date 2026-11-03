# GoT-inspired game: mechanics and integration

Status: active design and playable-slice work. Updated 2026-11-02.

The finite [v1 release contract](got-v1-release.md) is now active. The coordinator
selected the deterministic exchange trial (option 2/B) as a reversible
product-manager default under the owner's finished-product goal. It is an
assumption, not a user-selected rule. Implement that bounded contract without
waiting on routine tuning; retain the stable demo, saves and deferred systems.
The earlier scope-choice record below remains historical context.

The [proof-of-value slice](got-pov-implementation.md) now connects the actual
White Walker prologue, now a [four-lesson interactive tutorial](got-prologue-tutorial.md),
to a neutral tactical encounter with earned XP,
promotion, save/resume and defeat/retry. Integrated source and packaged
desktop/mobile acceptance pass. The class lab below remains the separate design comparison
tool; its historical counts and limits do not describe the newer slice.

## Division of work

The owner selected a separate GoT-inspired game and assigned this chat gameplay
design, mechanics, core functionality, iteration and eventual integration.
Classes and advancement are the first design priority. This is an ongoing
design effort; a working FE7 reference slice does not settle the new game's rules.

| Workstream | Responsibility |
| --- | --- |
| This chat | Classes, promotion, stats, advancement, combat, equipment, tactical interactions, AI, objectives, progression balance, persistence, usability and playtesting |
| Other project chat | Character designs, approved visual assets, story presentation and scene layouts |
| Later integration here | Connect approved characters/scenes/story beats to tested mechanics, encounter objectives and campaign state |

The related local thread is **Create Book 1 character sheets**. A read-only
check originally found its newer files only on the owner's Mac. On November 2
the owner supplied them through private GitHub branch `codex/others-return`
and selected the White Walker scene as the prologue. The opening was selectively
imported from pinned commit `bcb7860`; later chapters and the broader library
remain on that branch. Do not duplicate its scene work, overwrite its art,
infer all approvals from previews, or replace its implementation with a
parallel version. No messages were sent to that thread. Future integrations
must still preserve both workstreams.

The FE7 reference game, its evidence ledger, rules and tests remain a separate
baseline. New GoT design decisions must be labeled as design decisions and use
their own namespace/ruleset. FE7 metadata is not a valid GoT game-state format.

## Accepted decisions

- A separate GoT-inspired game, with core gameplay developed in this chat.
- **Fixed classes with defined promotion paths**, as selected by the owner.
  Class identity and promotion requirements should be clear to the player.
- Characters and scenes continue in the other chat; neutral test units can
  exercise mechanics before those assets and story sequences are integrated.
- Craftpix is an approved asset source, with its terms/download prerequisite
  recorded in `research/craftpix-assets-2026-11-01.md`. Art acquisition is not a
  prerequisite for testing classes, advancement or other pure game systems.

## First class/advancement prototype

The [class and advancement working draft](got-classes-and-advancement.md) now
defines six provisional tactical roles and describes the growth/XP experiments.

Build a small, isolated progression model under `src/gameplay-lab/` with a
separate neutral playground. Its purpose is to test requirements and transitions
before committing to a full roster or final balance.

- Class definitions and legal promotion edges are explicit data.
- XP requirements, level thresholds, modifiers and ability identifiers are
  configurable. No class switching is available except a defined promotion edge.
- XP grants and promotion return new state/events. Invalid actions leave the
  current character unchanged. Unknown IDs, invalid numeric input, missing
  prerequisites and incompatible ruleset versions fail explicitly.
- Ability identifiers in this first slice are metadata, not implemented combat
  skills. Class modifiers can be previewed without inventing attack formulas.
- Use only neutral example roles and a test trainee, without named story
  characters, house allegiances, approved art, scenes or canonical stat claims.

The example XP curve, promotion levels, class names and modifier numbers are
**provisional test data**. The prototype currently uses a capped cumulative
career-XP level and preserves it on promotion. That is a transparent first
implementation choice, not an approved final advancement rule or a claim about
FE7 promotion resets. Career level versus class level, reset behavior, growths,
caps, items and promotion timing remain design decisions below.

## Design order and iteration gates

| Pass | Design questions and work | Evidence needed to move forward |
| --- | --- | --- |
| 1. Classes and promotion | Battlefield jobs, equipment access, strengths/weaknesses, promotion ladders, class identity versus social title | Every class has a distinct useful role; promotions have legal/illegal transition tests and understandable previews |
| 2. Advancement and stats | XP sources, support/objective rewards, level/cap policy, growth model, stat caps, promotion requirements, catch-up and anti-farming | Simulate different play styles; progression cannot be exploited by swapping class, farming trivial actions or reapplying bonuses |
| 3. Combat and equipment | Accuracy, damage, defense, speed, range, durability, weapon roles, inventory, injury/recovery | Small encounters offer meaningful tradeoffs; forecasts and outcomes agree; support actions remain valuable |
| 4. Tactical actions and encounters | Movement/terrain, positioning, formations, rescue/carrying, interaction budgets, turn structure, objectives and failure | Real-input scenarios exercise the whole turn; pathing, blockers and objective completion are reliable |
| 5. AI and difficulty | Enemy roles, priorities, coordination, telegraphing, difficulty tuning and tutorial pacing | Repeatable scenarios, understandable threats, fair losses and difficulty beyond inflated stats |
| 6. Campaign and persistence | Recruitment, party/deployment, resources, recovery, permanent loss policy, saves, migrations and replay | Atomic rewards, durable/migratable saves and reproducible results without corrupting the FE7 reference state |
| 7. Story/scene integration | Approved cast and locations, encounter flow, scripted outcomes versus player agency, transitions and dialogue handoffs | Versioned content handoff, valid references, complete playthrough and narrative/visual review |

UX, accessibility, mobile input and deterministic regression tests apply to each
pass. These are ordered work areas, not a claim that all features are approved
or that every design must be decided before prototyping.

## Class design worksheet

For each proposed class, record:

- Its tactical job and the decisions it gives the player.
- Weapons/equipment, movement and relevant terrain interactions.
- Strengths, weaknesses and counters; why another class remains worth deploying.
- Starting/progression stats, growth method and caps, with tuning marked provisional.
- Its defined promotion target(s), requirements, costs and previewed benefits.
- Which abilities are implemented and tested, versus names reserved for discussion.
- Whether any social title, faction, species or narrative identity constrains it.

Do not equate a book character's title, costume, house or sprite weapon with an
approved combat class. A promotion called "Knight", for example, needs a
separate decision about whether it grants a social title or just represents
battlefield training. That decision belongs to gameplay/story coordination.

## Decisions still open

Fixed classes/promotion structure is accepted. The following are not settled:

- Final class roster and whether any class has multiple predefined promotions.
- Career level versus class level, promotion resets, caps and promotion costs.
- Deterministic versus random growth, stat selection and catch-up mechanics.
- XP rewards for combat, support, objectives, surviving and completion.
- Weapon categories, rank system, durability and equipment restrictions.
- Skill/ability behavior, acquisition, costs and stacking.
- Injury, permanent death, defeat/retry and campaign recovery.
- Magic/supernatural mechanics, creature roles and how scripted story outcomes
  differ from ordinary combat. Do not inherit FE7 spell/staff systems or add
  unrelated DBZ mechanics by default.

Choose routine code structure autonomously, but keep these substantive game
design choices visible. Record proposals and results; do not silently promote
test tuning into a permanent rule.

## Future scene stitching contract

Plan for stable IDs for characters, classes, assets, scenes, objectives and
story events. The visual/story handoff should identify asset version, approvals,
animation frames/anchors and scene dimensions/placements. Gameplay supplies
class/advancement state, equipment, legal actions, AI intent, objective state
and event results. Narrative scenes request supported game actions/events;
they do not directly overwrite arbitrary combat state.

Later integration should validate references and distinguish required scripted
events from win/loss rules. Missing/unfinished content should be reported, not
silently substituted as approved story or art. A complete authoring system,
campaign implementation and save format are outside this first progression slice.

## Boundaries and current state

Keep the repository private and reference ROMs inaccessible to the browser and
absent from game packages. The owner subsequently authorized ordinary
feature-branch commits and pushes with development notes and remote verification;
cryptographic signing is not required. No purchase, merge, deployment,
visibility change or public publication is authorized.

The FE7 foundation's last verified state is 94 unit/controller tests passing
with one Take TODO, a passing production build and 18 browser cases passing.
Those results do not establish that the separate GoT game is complete or
playable. Record the new slice's actual verification separately as it lands.

## Implemented first slice

The separate class/advancement lab is available at `/mechanics-lab.html` on a
machine running this checkout's Vite server. It leaves the existing `/` FE7
encounter unchanged. This is a neutral progression playground, not a story
scene or a completed GoT combat game.

The first sample paths were Foot Soldier → Veteran Foot Soldier and Scout →
Ranger; the [current roster draft](got-classes-and-advancement.md) expands this
to six defined paths and a growth-method comparison. Users can award test XP,
see promotion eligibility, promote, inspect
current class bonuses and start a new neutral trainee. No free reclassing,
combat skill effects, story cast or art is introduced. All names/numbers are
clearly marked provisional. Pure transitions return level/class-change events
for eventual integration with UI, encounters and persistence.

Source and verification are isolated in:

- `src/gameplay-lab/progression.ts`: catalog validation and pure transitions.
- `src/gameplay-lab/example.ts`: editable experimental tuning.
- `src/gameplay-lab/roster.ts`: six proposed role identities and growth profiles.
- `src/gameplay-lab/growth.ts`: fixed/seeded growth experiments, separate from real unit state.
- `src/gameplay-lab/main.ts` and `styles.css`: separate workbench UI.
- `tests/gameplay-lab/progression.test.ts`: 13 focused invariants/edge cases.
- `tests/e2e/gameplay-lab.spec.ts`: real-input desktop/mobile progression cases.
- `tests/gameplay-lab/growth.test.ts` and `roster.test.ts`: growth and actual roster integration checks.
- `tests/e2e/gameplay-growth.spec.ts`: all added paths and growth-comparison input/error behavior.

Run from the checkout:

```sh
npm test
npm run build
node scripts/build-gameplay-lab.mjs
npm run test:e2e
```

The lab builder writes only `dist/gameplay-lab/`, preserves the existing FE7
output, and reuses the existing Vite configuration without changing its file
protections. Run it after `npm run build`, which cleans the parent `dist/` as
part of its normal production build. Start development with `npm run dev` and
open the lab on that same machine. Cloud loopback is not a remotely hosted URL.

Roster/growth lab checkpoint verification: **123 unit tests passed, 1 existing Take TODO**;
both production builds passed. The full browser suite passed **34 cases**:
16 lab cases (eight desktop and eight mobile-touch), plus all 18 existing FE7
interaction/protection cases. The lab checks use clicks/taps and assert touch
capability, no horizontal overflow and no application errors. Physical devices
remain untested. These counts include existing FE7 regressions and must not be
mistaken for 123 new GoT tests. The new namespace has 29 unit cases; the remaining
94 unit cases are existing FE7 checks.

Starting-class creation in the lab is a trusted factory, used by its six
fixed New Unit buttons. Validation checks structural/catalog consistency; it
does not prove that a supplied save legitimately earned its history. There is
no save importer in that lab. The separate POV now has strict versioned saves
with explicit allowed starting roots for its three neutral roles. Before
accepting authored recruits or adding a lab importer, add an
explicit allowed-starting-class policy (including intentional promoted recruits)
and validate the first history entry. Do not infer that policy from graph roots.

## Scope reconciliation after the accepted demo

Development checkpoint, November 2, 2026. Starting branch/state:
`codex/first-three-tactical-levels` at `c639385`; tracked work clean, imported
art/review metadata preserved untracked. This pass reconciles the next combat
proposal with owner requirements and fixes launch-documentation ambiguity.
It does not change game rules, content, saves or the accepted ZIP.

The owner statements in this task establish the following scope:

| Owner statement | Established scope | Boundary |
| --- | --- | --- |
| “Start the separate GoT-inspired game” and use this chat to perfect gameplay/core functionality, then stitch in scenes | Mechanics/design/integration belong here | Ownership of a work area does not settle its rules |
| Selected answer: “FE7-style: fixed classes with defined promotion paths” | Fixed classes and explicit promotion paths | This choice does not select FE7 combat, equipment, promotion levels or growth formulas |
| Selected proof-of-value slice; “use the prolouge as a tutorial”; later “first few levels…similar enough to FE7” | Playable tutorial/encounters, earned progression, saves, animations and FE7 resemblance | The exact regular-combat contract was not selected |

Repository references are pinned to the accepted checkpoint so later edits do
not make the source references ambiguous:

- [Accepted decisions and work-area limits at c639385](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c63938535bdc35cbfb99245029e6f58578538723/docs/got-gameplay-design.md#L39-L91).
- [Equipment/rank/durability questions remain open](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c63938535bdc35cbfb99245029e6f58578538723/docs/got-gameplay-design.md#L109-L126);
  [class equipment lists are proposals](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c63938535bdc35cbfb99245029e6f58578538723/docs/got-classes-and-advancement.md#L17-L40).
- [Current GoT damage is deterministic, minimum one](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c63938535bdc35cbfb99245029e6f58578538723/src/got-pov/battle.ts#L134-L146).
  The [accepted demo record](got-first-levels.md#fe7-relationship) explicitly
  lists absent counters, hit/critical rolls, durability and inventory.
- [Range counters and AS-gap-four are confirmed FE7 observations](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c63938535bdc35cbfb99245029e6f58578538723/src/content/evidenceLedger.ts#L37-L50).
  They establish behavior for the separate FE7 baseline, not owner adoption for
  GoT. [The v2 contract at c639385](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c63938535bdc35cbfb99245029e6f58578538723/docs/got-gameplay-design.md#L217-L302)
  was an agent-authored proposal, not a new owner decision.

### One pending product decision: ordinary-combat contract

No option below is selected. The smallest decision is which bounded contract
to prototype next; individual neutral tuning numbers and code organization
can remain routine implementation choices after that selection.

| Choice | Concrete scope | Deliberate limits |
| --- | --- | --- |
| A. Preserve the accepted model | Keep deterministic single strikes and innate class ranges | Equipment/counters/follow-ups remain proposals |
| B. Deterministic exchange trial | Fixed neutral weapon loadouts, displayed provisional attack-speed values, two-sided forecasts, range-eligible counters and AS-gap-four follow-ups | Keep deterministic damage/minimum one; no hit/critical rolls, weapon uses/breakage, inventory management or weapon triangle. This is a custom GoT trial using FE7 exchange structure, not full FE7 combat |
| C. Ordinary FE7 physical trial | Those exchanges plus equipment weight/AS, hit/critical resolution, durability and zero-damage hits | No magic/staves, Brave/reavers, effectiveness, final class ranks, cast bindings or exact FE7 RNG-stream claim; implement and rebalance in bounded steps |

Preserve the accepted v1 demo and saves under every choice. A separate opt-in
trial is the conservative engineering boundary; replacing the default or
migrating existing runs is a later rollout decision. Choosing B or C would
authorize visible provisional neutral loadouts/stat mappings, not final cast
stats or class equipment permissions. Do not infer a choice from the deadline,
the FE7 evidence ledger, a prior assistant recommendation or this draft.
This immediate choice selects a combat experiment, not all downstream v2
policies: counter XP, final equipment permissions, campaign integration and
rollout remain proposals. Verify unsampled FE7 cases before claiming fidelity.

### Independent readiness work

The README Run section pointed at `/`, which launches the separate FE7 game,
and retained unlinked legacy standalone-HTML advice. Correct it to identify
`/got-pov.html`, `/`, and `/mechanics-lab.html` separately, and direct portable
play to the committed ZIP/Node launcher. Browser acceptance used Chromium;
Safari/Firefox/default-Mac-browser behavior and physical Mac launch remain
unverified. This is a documentation-only package; retain all existing demo
behavior, artifact hashes and passing test evidence without rerunning suites.

Readiness validation: the three documented URLs returned HTTP 200 with titles
matching their tracked HTML entry files; the ROM route still returned HEAD
403. The committed ZIP remains SHA256
`32a4ba0675737248f7a4316206777ab2e4fbfb5e53d3c1588b4d8b57de8808b7`
and Git blob `70d050884291174dcb052100158846e331eea500`. No runtime, test,
asset, build configuration or archive bytes changed from `c639385`; no suites
were rerun. Markdown diff checks passed. The earlier 369-unit/68-browser/
8-package/three-build acceptance is retained evidence, not a new execution.

Next actionable checkpoint: resolve the single combat-contract choice above,
then specify only that chosen trial's fixtures, forecasts/events and regression
matrix before implementation. No new chapters, cast assignments or default
combat changes are part of this pass.

## Proposed combat-v2 contract

Candidate work after a combat-contract choice: make equipment, retaliation and
speed matter. This section describes the broader C proposal, not an approved
implementation queue. The current GoT rules use deterministic
single strikes, minimum one damage, innate ranges and no counters, accuracy,
criticals or weapon inventory. Its animations, progression and turn structure
do not establish FE7 combat parity. The following is an actionable prototype
plan, not approved final balance or a new class/cast assignment.

| Order | Deliverable | Explicit scope |
| --- | --- | --- |
| 1 | Equipped physical weapons, two-sided forecast, counter and speed follow-up | Ordinary sword/lance/axe/bow only; initiator → eligible counter → eligible faster unit's follow-up; death ends later strikes. Breakage applies only after the durability step below. Show each side's damage, range, attack speed and count before commitment. |
| 2 | Accuracy, misses, criticals and durability | Seeded 2RN displayed-hit behavior, separate critical roll, zero-damage hits, physical misses preserving uses. Render these actual committed outcomes. Rebalance the existing three encounters before extending the campaign. |
| 3 | Normal equipment controls and AI | Inspect inventory/remaining uses, preview an eligible weapon, cancel without commitment, confirm once; AI evaluates the same forecast/counter risk. Rescue/Canto and broader inventory transfers remain a separate next package. |

Use a separate `src/got-pov/combatV2.ts` adapter and GoT-owned catalogs; leave
the FE7 reference implementation unchanged. Reusable generic helpers are
`distance` in `src/rules/stats.ts` and the RNG primitives in
`src/rules/random.ts`: `rollPercent`, `twoRnSuccessRate` and a generator operating
on a **cloned** `{rngState}`. The generator is our deterministic PRNG, not FE7's
exact stream. `forecastCombat` is coupled to FE7 `GameState`; `resolveCombat`
mutates that state and consumes RNG. Neither is a drop-in pure GoT transition.
Reimplement the selected equations against the GoT snapshot, using existing
comparison cases rather than constructing a fake FE7 state/reference object.

Verified reuse boundaries are recorded in the
[FE7 evidence ledger](../src/content/evidenceLedger.ts) and
[runtime findings](reference/fe7-runtime-observations-2026-11-01.md): ordinary
range-based counters and physical-miss durability (`REF-COMBAT-01..08`),
follow-up at AS difference four, lethal-first-strike stopping the counter
(`EXT-COMBAT-01`), and critical damage after defense multiplied by three
(`EXT-CRITICAL`). Ordinary triangle/effectiveness examples and their limits are
recorded there too. Those observations support the sampled calculations, not
all weapon/class eligibility, terrain tables or exact RNG consumption. Defer
magic, staves, Brave/reavers, effectiveness tags and status timing from the
first GoT v2 catalog even where particular FE7 probes exist.

Proposed implementation decisions for that package:

- New save `schemaVersion: 2`, `rulesetId: "got-pov-combat-v2"`,
  `contentVersion: "neutral-campaign-v2"`, key `got-pov:save:v2`. Preserve v1
  bytes and their existing engine; offer an explicit new v2 campaign instead
  of inventing equipment/stats for a mid-battle v1 migration.
- Add immutable weapon definitions `{id, category, might, hit, crit, weight,
  range, maxUses}` and per-instance `{id, definitionId, uses}`; units hold
  inventory instance IDs and an optional equipped ID. Class catalogs specify
  permitted physical categories; ranks and inventory capacity stay explicit
  prototype policies, not inferred from costume or FE7 metadata.
- Derive combat strength/skill/speed/defense from the existing
  power/precision/agility/guard growth fields. Remove the current hidden `+3`
  power fixture when weapon might is introduced, avoiding double-counting.
  Constitution comes from explicit neutral loadout data; luck can begin at
  an explicitly displayed zero for these training units. Neither is a new
  approved cast stat or growth policy. Keep care nonmagical and independent.
- `previewExchange(snapshot, attackerId, targetId, weaponId)` returns both
  sides' forecasts without changing HP, equipment, uses, event IDs or RNG.
  `resolveExchange(snapshot, command)` returns a detached next snapshot plus
  ordered facts; only final confirmation resolves it. Persist the resulting
  RNG state atomically with HP, uses, rewards and phase, and include RNG and
  equipment in each retry checkpoint.
- Each strike fact carries exchange/sequence IDs, participants, weapon instance,
  hit/critical, damage, HP before/after and uses before/after. Zero damage and
  misses are valid facts. Extend presentation validation/poses accordingly:
  the v1 positive-amount clip assumption cannot represent them. Skip, reduced
  motion and reload observe the committed result without rerolling it.
- Provisional rewards: credit each player at most one effective-combat award
  per exchange, including a successful counter; each actual defeat awards once.
  Aggregate strikes by exchange ID so follow-ups/critical animation cannot
  multiply XP. Keep the current pending-until-victory policy and replay rollback
  visible as GoT prototype choices, not FE7 XP behavior.

Acceptance before making v2 the default: pure regressions for range/no-counter,
AS gaps three/four, lethal first strike, zero damage, 0/100 hit and crit,
miss/use conservation, last-use break, forecast RNG purity, duplicate commitment
and save/retry RNG equality. Browser tests must use normal desktop clicks and
mobile-emulated touch for equipment preview/Back, full forecast/confirmation,
counter/follow-up playback, Skip, interrupted reload and progression through all
three arenas. Validate sensible promoted and unpromoted routes; distinguish
legal victory from every-unit-survives checks. Preserve the old v1 package and
reference-route denials, then rerun the full suite/build and exact new package.

Still open after prototyping: numeric equipment/constitution/accuracy tuning,
whether luck needs real growth, final terrain defense/avoid, ranks/capacity,
permanent-loss policy and cast bindings. The combat-contract choice above is
required before adopting these new rules. After it is resolved, named visible
neutral test data can support the chosen trial without deciding final balance
or turning the draft values into final game rules.
