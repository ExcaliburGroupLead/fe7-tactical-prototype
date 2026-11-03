# First playable tactical sequence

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

Checkpoint validation: **369 unit tests pass plus one existing FE7 Take TODO**,
TypeScript and all three production builds pass. Focused input checks pass:
8 inspection/navigation cases and 2 complete three-encounter workflows across
desktop/mobile touch. The full 66-case source browser run and 6 exact-package
workflows are in progress; do not infer their acceptance from focused checks.
Fresh extracted launcher checks pass (81 HTTP checks, verified files, restart,
occupied-port fallback and damaged-file refusal). Physical Mac/devices remain
untested. The package is a workspace artifact, not a public deployment or a
confirmed Library upload.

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

Pending implementation verification:

- [ ] Tutorial and all three encounters are playable through normal controls.
- [ ] Progression/promotions carry across stages; retries cannot farm rewards.
- [ ] Save/load works in later briefings, battles, enemy phases and final results.
- [ ] Enemy inspection and threat previews consume no action or movement.
- [ ] Desktop and mobile touch browser workflows complete the sequence.
- [ ] Unit suite, TypeScript and all production builds pass.
- [ ] A fresh extracted ROM-free package passes the tested local launcher path.

Mobile browser checks are emulated touch, not physical device tests. Physical
Mac Finder/Gatekeeper launch remains untested from this Linux environment.
Cloud loopback is a development address, not an owner-accessible hosted URL.
No push, publication, deployment or repository visibility change is authorized.
