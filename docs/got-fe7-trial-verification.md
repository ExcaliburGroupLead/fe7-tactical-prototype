# Restored combat trial verification

## Scope and current status

The three neutral Company Trials must be replayed under the restored original
FE7 combat engine. Previous deterministic release plans and acceptance results
are not evidence for the new rules. Named story characters are outside this
verification; neutral stat defaults remain provisional and documented by the
combat adapter.

Work in progress: replace browser command plans with legal new-rules plans,
verify the same plans through public campaign commands, and preserve cancellation,
playback interruption, retry, save/reload, progression and old-save isolation.
New games use a separate FE7 checkpoint namespace. Existing deterministic saves
must remain untouched and visibly identified when explicitly continued.

Plans may depend on the application's documented initial RNG state. Tests must
not choose a favorable seed, alter outcomes, inject a valid campaign checkpoint,
or force hidden controls. Planning uses public legal commands and forecasts;
only the normal committed resolver may consume battle RNG. Forecast percentages
come from the shared original rules, not invented guaranteed-hit values.

## Verification limits

Local Chromium is blocked before page interaction by executor socket restrictions.
Do not retry browser startup in this environment. Unit execution, TypeScript and
browser test discovery are local checks; actual desktop/touch interaction must
pass private CI before browser acceptance is claimed. Physical Mac/Safari and
physical mobile remain separate untested gates.

## Next checks

1. Wait for the FE7 combat/save adapter to land, then derive and commit legal
   three-trial plans without altering the application's RNG or balance.
2. Verify damage, miss/critical facts, durability, XP and checkpoint identity
   through the engine; forecasts must not consume RNG or mutate saved state.
3. Run updated actual-input release tests in private CI and review failures and
   retained screenshots/traces. Keep canceled and interrupted flows covered.

## Interim combat-adapter checkpoint

The public-command planner passes all three current neutral trials with the
application's unmodified default seed 7. The recorded runs take 3, 4 and 5 turns,
keep all three members alive, and contain actual misses, criticals, counters and
ranged follow-ups. The first guard attack is a critical defeat, so the browser
reaction test now observes a real later leader counter instead of expecting a
counter after that defeated opponent. Fixed command plans are shared by release
browser tests; no valid new-game checkpoint is injected into those tests.

Local checks: the one initial three-trial planning test passes, TypeScript passes,
and release browser discovery lists 46 cases. Browser execution has not run
locally. Engine playback accounting and explicit old deterministic continuation
still need their focused checks.

**This is not acceptance of the expanded mechanics request.** The owner has now
required original movement, actions, turns, AI and other battle mechanisms as
well as combat. The present trial planner still calls the GoT campaign boundary,
whose movement budget, AI, objective and progression differ from the original
controller. The integration is moving to the canonical original GameState and
BattleController; plans and outcome assertions must be regenerated against that
supported contract. Existing GoT maps/story may remain scenario data, not an
alternate rules implementation. Keep this checkpoint as interim combat evidence.

The interim shared-plan replay now also passes after every committed player and
enemy transition: physical weapon-use accounting, misses and critical damage,
playback immutability, strict save roundtrip, duplicate-save identity, XP applied
once, and replay of all three stages from their unchanged RNG checkpoints. Both
local tests and TypeScript pass. This remains combat-only evidence for the old
neutral trial contract; the next canonical controller mode uses its original
roster/inventories and does not invent an XP or promotion system.

## Canonical controller preparation

A separate legal-input planner now drives the unchanged `BattleController` with
its original unit IDs, inventory choices, original movement destinations,
forecast/Confirm attack, healing staff and Wait. It does not read or replace RNG.
The unmodified original `createPlayableScenario()` is completed through these
commands, including real staff and attack actions. Its starting state is not
mutated by planning. The focused controller-planning test and TypeScript pass.

This is preparation for the new `got-original:save:v1` mode, not a three-scenario
or browser pass. The scenario factory, new save lifecycle and UI integration are
still being implemented. New mode has no invented XP/promotions; legacy trial
regressions above remain independent.

The original-controller planner's threat ranking now also consumes the shared
original combat forecast and movement search, rather than estimating raw
strength-minus-defense itself. Enemy phase readiness is projected on a copy;
no live RNG or state is changed. The focused original scenario test still passes.

## Canonical three-trial engine checkpoint

All three new original-controller scenarios now pass legal-input planning and
shared-plan replay: Eastern Watchpost in 4 turns, Ridge Patrol in 2 turns, and
Beacon Road in 3 turns. All five original player units survive. The normal RNG
starts unchanged and carries between stages. The planner protects the required
lord from a normal counter plus enemy retaliation; it changes player choices,
not game rules or outcomes. No seed/stat/weapon edits were needed.

The browser's command list is `tests/e2e/originalReleasePlans.ts`. Three focused
unit tests pass, including save/load after every player and enemy controller
step, duplicate-save identity, and exact checkpoint retry across all stages.
Ridge Patrol completes during the original enemy phase when the boss falls to a
counterattack. Browser result handling must cover that path. The original UI
adapter is still in flight; TypeScript and actual browser acceptance must be
rerun after it lands. Prior neutral-combat tests remain separate legacy evidence.

## Canonical browser regression preparation

The release flow now uses real original-controller inventory/weapon/staff inputs
and the shared three-trial plans. It retains full tutorial completion, movement
preview cancellation and rollback, mid-preview Save/reload, final result reload,
checkpoint replay/cancel, storage failures, corrupt-save recovery, native keyboard
map input, normal/reduced-motion playback, real miss-counter frame observation,
Skip, Home during a resolved attack, and duplicate-load integrity. Original
saves use `got-original:save:v1`; all older namespaces remain untouched. A separate
explicit old-schema migration fixture checks legacy continuation, not full-run
acceptance. New mode asserts no fabricated promotion screen.

Viewport tests now exercise the original Mara movement, original command panel,
Journal/session history and original End Turn confirmation/phase loop. Local
TypeScript passes and browser discovery lists 52 cases across the five configured
projects. No browser has been launched locally; these scripts still require
private CI actual-input execution. Additional original support-action inputs are
being prepared next.

Original support acceptance scripts are now prepared for all configured browser
projects: mounted Rescue, restricted remaining-movement Canto and rollback,
mid-Canto save/reload, next-turn Drop and passenger action spending; Trade preview
cancel, confirmed transfer and committed foot Back; disabled full-health item
use, legal Vulnerary healing, durability and repeated-load integrity. Every
sequence was first verified through the unchanged original controller from its
normal starting company. No browser state fixture is used for these sequences.

Local focused checks: 6 canonical trial/support plan tests pass and TypeScript
passes. Release discovery now lists 67 cases in 5 files across five projects.
Browser execution and screen inspection remain pending private CI, not passed.

Final local verification of this coordinated checkpoint: full Vitest **581 passed
and 1 existing TODO** across 52 files, TypeScript passes, and `git diff --check`
passes. The 67-case browser suite is discovered but not locally executed. Private
CI, retained screenshot/trace review and physical-device gates remain pending;
no deployment or merge was performed. Later shared-engine completion work must
rerun these plans when supported rules or scenario content change.
