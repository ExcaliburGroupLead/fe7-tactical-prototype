# First playable tactical sequence

This record preserves the accepted earlier demo. The current finite local v1
and its completed automated acceptance are documented in the
[release record](got-v1-release.md) on `codex/got-v1-release`; play that game at
`/got-game.html`. The older `/got-pov.html` and ZIP remain unchanged fallbacks.

The owner expanded the active goal on November 2, 2026: take the new game
through its first few levels, with several areas developed in parallel, for
**November 3 at 6:00 PM America/Chicago**. The existing one-encounter package
is a preserved checkpoint, not acceptance of this expanded goal.

## Current development checkpoint

Branch: `codex/first-three-tactical-levels`, based on the existing private main
snapshot. The owner now authorizes ordinary commits and branch pushes for
cross-machine continuation; cryptographic signing is not required. No merge or
deployment is authorized. Repository privacy was confirmed through GitHub.

Implemented: active encounter catalog/rules/save validation, victory-gated
continuation, carried progression, per-stage retry, dynamic battlefield/briefing
UI, enemy inspection/threat/weapon ranges, and mobile map/menu navigation.
No existing artwork was overwritten. Only selected runtime prologue art and
notices belong in this development checkpoint; source masters/review material
remain separate.

Final checkpoint validation: **369 unit tests pass plus one existing FE7 Take
TODO**, TypeScript and all three production builds pass. The final full browser
gate passed **68/68** (34 desktop/34 mobile touch), with no skips, failures or
flaky retries, using the repository's single worker. The earlier 66-case run
also passed. The first package run passed five
of six workflows and exposed a late animation assertion that could read the
next enemy clip. The test now captures the actual completed player frame with
a read-only observer, retaining the defeat/HP/fall-angle assertions.

The targeted package recheck then exposed a real startup touch race: the
embedded prologue's asset-ready autofocus stole the host toolbar's focus and
scrolled the parent during a tap. A delayed-asset regression reproduced this
on desktop and mobile (parent checkbox focus became iframe focus; scroll moved
over 650px). Embedded startup no longer focuses the child automatically;
standalone keyboard entry remains. Fresh units/TypeScript/GoT build pass after
the narrow fix. All **eight revised-package workflows pass** (six main cases
plus two startup regressions). The broader two-worker source run passed 67/68;
its only failure was a late tutorial lunge observation after the actor returned
to his origin. That assertion now captures the actual non-origin pose before
later checks, with all commitment/parry/motion assertions retained. The final
68-case single-worker gate now passes. The initial
reports and old ZIP are preserved, not relabeled as passing.

Fresh extracted launcher checks on the first package passed (81 HTTP checks,
verified files, restart, occupied-port fallback and damaged-file refusal);
the corrected archive also passed all 81 checks. Final delivery notes changed
only README and its manifest hash; all 62 runtime files and both launchers are
identical to the browser-tested revision. The final ZIP passed its own fresh
CLI/hash/HTTP smoke. Physical Mac/devices remain untested. The package is handed
off as a private Git branch file, not a public deployment or Library upload.
The [durable validation record](reference/got-first-levels-validation-2026-11-02.json)
records exact counts, artifact identity, limits and preserved failure evidence.
No demo-blocking automated finding remains in this bounded completion pass.

## Scope and content boundary

The White Walker opening remains the interactive four-lesson tutorial. Three
connected original mechanics encounters follow: Signal Drill, Ridge Patrol,
and Beacon Road. They demonstrate company positioning, melee/bow/care,
terrain, objectives, enemy phases, animated fights, earned XP, fixed promotion
paths, and save/resume across encounter checkpoints.

These encounters use neutral prototype squads and original maps. They do not
assign classes/stats to the story cast or replace the scenes being developed
in the other chat. The pinned GitHub handoff also contains Wolves of Winterfell
and Winterfell Secrets; those are directed narrative/platforming chapters, not
tactical encounters. They remain separate until persistence, transitions and
normal-input acceptance can be completed. Their existence does not establish
approval of pending artwork or final story integration.

## Gameplay contract

- Victory unlocks the next encounter. Earlier earned XP and chosen promotions
  carry forward; pending rewards cannot be collected by repeatedly continuing.
- A new encounter creates its own checkpoint and reward ledger. The company
  fully recovers HP and care supplies, including knocked-out trainees. There
  is no permanent death in these explicit demo rules.
- Retry/replay restores only the current encounter's checkpoint and discards
  its attempt's rewards/promotions. Earlier encounters' progression remains.
- Existing first-encounter v1 saves remain readable. Later encounter saves
  identify the additive campaign content and validate against their own map,
  roster, stats and checkpoint. Unsupported data remains preserved for recovery.
- Enemy inspection, weapon reach and toggleable enemy threat help decisions
  before commitment. Threat is possible reach on the current board, not a
  guarantee of a particular AI action. Movement costs and occupancy use the
  actual rules; line of sight is not implemented.

## FE7 relationship

The intended resemblance is the turn/phase structure, grid movement, cancellable
previews, action commitment, readable unit information and forecasts, objectives,
class progression and battle presentation. The separate FE7 reference prototype
and its verified rules remain unchanged.

The GoT prototype still uses deterministic single strikes, no counters, no
hit/critical rolls, no weapon durability, no inventory/trade/rescue, provisional
XP/growth/promotion values, checkpoint recovery, and neutral figures. These are
intentional demo rules, not observations of FE7 or a claim of mechanical parity.
Final cast bindings, authored story battles, balance and character frames remain
further work.

## Expanded acceptance

Playable first-levels acceptance passed November 2, 2026:

- [x] Tutorial and all three encounters are playable through normal controls.
- [x] Progression/promotions carry across stages; retries cannot farm rewards.
- [x] Save/load works in later briefings, battles, enemy phases and final results.
- [x] Enemy inspection and threat previews consume no action or movement.
- [x] Desktop and mobile touch browser workflows complete the sequence.
- [x] Unit suite, TypeScript and all production builds pass.
- [x] A fresh extracted ROM-free package passes the tested local launcher path.

Mobile browser checks are emulated touch, not physical device tests. Physical
Mac Finder/Gatekeeper launch remains untested from this Linux environment.
Cloud loopback is a development address, not an owner-accessible hosted URL.
Ordinary feature-branch commits/pushes are authorized. Merge, deployment,
public publication and repository visibility changes require separate approval.

## Restart and cross-machine handoff

The first pushed checkpoint is `a0a30fc3382378051fafa68baf20394953985763` on
`origin/codex/first-three-tactical-levels` (following FE7 checkpoint `8c9f977`).
The remote branch/commit was verified after the push. GitHub reports PRIVATE.
No signing credentials were configured or created; ordinary commits meet the
owner's clarified workflow.

Runtime fix `906d0dc` and artifact/test checkpoint `c4ec95d` were also pushed
and verified. GitHub's contents API confirms the 2,092,473-byte ZIP has blob
`70d050884291174dcb052100158846e331eea500`, matching the local Git object.
The final notes commit follows these checkpoints; game and archive bytes remain
unchanged. Only untracked imported art/masters/review metadata remain local;
they were preserved and excluded from the development commits.

Use a separate private checkout if an existing machine has unfinished artwork.
Inspect its status first; do not reset it, blanket-stage it or force a branch
switch over pending files. In a clean checkout:

```sh
git fetch origin
git switch codex/first-three-tactical-levels
npm ci
npm run dev -- --port 5173 --strictPort
```

Use Node 24, then open `http://127.0.0.1:5173/got-pov.html` on that machine.
The cloud's loopback address is not reachable from the owner's Mac. Build/check:

```sh
npm test
npm run build
node scripts/build-gameplay-lab.mjs
node scripts/build-got-pov.mjs
npm run test:e2e
```

Browser tests need Chromium; see README for browser installation or executable
selection. A clean extraction of the pushed tracked source passed 369 units,
TypeScript and all three builds; its 62 GoT outputs match the demo ZIP exactly.
That check reused the installed dependency cache, so it does not claim a fresh
network dependency installation or a physical Mac test.

The ROM-free workspace package is
`deliverables/got-first-levels/GoT-First-Levels-Demo.zip`, also retained at
`/workspace/got-first-levels-demo-final/GoT-First-Levels-Demo.zip` (SHA256
`32a4ba0675737248f7a4316206777ab2e4fbfb5e53d3c1588b4d8b57de8808b7`).
Extract the whole archive; with Node 24 installed, open `Start-Demo.command` on
Mac or run `node play-demo.mjs` from the extracted folder and open the printed
URL. Physical Finder/Gatekeeper remains untested. The available tools provide
no file/Library upload workflow; no persistent Library identifier is claimed.
The private Git source branch and its ROM-free ZIP are the cross-machine handoff.

## Prioritized continuation

1. Resolve the one [ordinary-combat contract choice](got-gameplay-design.md#one-pending-product-decision-ordinary-combat-contract).
   Equipment/counters/follow-ups are proposed GoT adoption, not selected rules.
   The current deterministic demo stays unchanged. After a choice, specify
   that trial's neutral fixtures, forecasts/events and regressions before code;
   preserve v1 saves and defer default rollout or migration.
2. Integrate approved cast/classes/animation frames and authored story battles
   with the other workstream. Later Wolves/Secrets scenes need checkpoint and
   transition acceptance; do not count their passages as tactical encounters.
3. Tune class growth, promotion benefits and encounter difficulty with player
   feedback. Prototype trainee levels/rewards are not final campaign balance.
4. Complete physical Mac/device acceptance when those devices are available.
   Direct-file opening and public hosting are not substitutes for this tested
   local-HTTP path; hosting still needs a separately authorized destination.

The game remains an active development goal after this slice. At the next turn,
read this checklist and MEMORY, inspect branch/status, and continue the highest
safe unblocked package instead of repeating already-passing tests as busywork.

Post-checkpoint scope/readiness pass started from `c639385`: reconciled owner
requirements versus the agent's v2 proposal and corrected the README launch
path (GoT `/got-pov.html`, separate FE7 `/`, lab `/mechanics-lab.html`). It also
replaces stale standalone-HTML advice with the committed ZIP/Node instructions
and identifies Chromium as the tested engine. The accepted game, ZIP and prior
acceptance remain unchanged. Physical Mac, Safari/Firefox and physical devices
remain unverified. Link/hash/route checks passed: all three HTML entries returned
200 with matching titles, ROM HEAD remained 403, and the ZIP hash stayed
unchanged. No unit/browser/build suites were rerun for this documentation-only pass.

## Separate visual development arm — 2026-11-05

Branch `codex/got-visual-overhaul`, based on verified remote release `977b56f`.
Goal: replace the combat overlay presentation while preserving rules, saves and
playback clock. Build an isolated review entry with existing cast sprites and
neutral melee/bow/care coverage; do not bind cast to training roles.

- [x] Inspect release renderer, native art and proposed 64×64 contract.
- [x] Implement responsive battle frame and optional sprite adapter.
- [x] Add visual workbench, offline Forge asset QA and browser coverage.
- [x] Verify build, timing/save regressions, desktop/touch screenshots; push.

Constraints: missing bow/care/hurt animation sets; referenced browser-harness
skill absent from this environment. Use existing Playwright tooling. No paid
generation, external asset upload, merge or deployment.

Visual checkpoint: 417 unit tests passed (one existing TODO), 14 desktop/touch
playback/workshop tests passed; final sprite-size polish passed 6 targeted
workshop tests. Both release and visual builds pass. Production review smoke
passes. [Visual handoff, screenshots and remaining art work](visual-review/README.md).
Next: owner visual review, complete missing poses, then explicit cast bindings
in authored encounters. No merge/deployment or provider generation performed.
