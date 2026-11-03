# Persistent delivery goal: GoT proof-of-value slice

Target confirmed by the owner: **Tuesday, November 3, 2026, 6:00 PM
America/Chicago** (CST; November 4, 00:00 UTC).

**Current first-levels acceptance:** tutorial + three connected encounters now pass 369 units (+1 pre-existing FE7 TODO), TypeScript/all three builds, 68 source browser cases and eight packaged workflows. The ROM-free ZIP is available on the private feature branch under `deliverables/got-first-levels/`; [acceptance, limitations and restart steps](got-first-levels.md). The full game, deeper FE7 combat, final cast/art/balance and physical-device checks remain active work.

**Latest expansion and workflow:** the owner now asks for the first few levels,
with parallel mechanics/design work. The active target is the tutorial plus
three connected tactical encounters; [current checklist, decisions and handoff](got-first-levels.md).
Earlier one-encounter acceptance below is historical. Ordinary development
commits and feature-branch pushes are now authorized; cryptographic signing is
not required. Keep notes and verify remote checkpoints. Merge, deployment,
visibility changes, new credentials and unrelated/reference assets remain out
of scope.

**Active owner revision, November 2:** keep working toward the playable demo
for that deadline. The earlier POV/tutorial acceptance below is a checkpoint;
continue into actual combat animation and delivery refinement rather than
stopping after recommendations. [Combat playback implementation and acceptance](got-combat-animation.md).
The animation milestone now passes real desktop/mobile interaction,
save/skip/load/reduced-motion integrity, full regressions/builds and the exact
private demo package. Earlier combat demo-ready checkpoint: **350 unit tests plus one
existing FE7 TODO, 56 source browser cases, four exact-package workflows and
all three builds passed**. Download
`/workspace/got-combat-demo/GoT-Playable-Demo.zip`; its local launcher opens
only the packaged game. The persistent November 3 evening target remains
active for owner review/refinement and further core work; this checkpoint is
not a final-art, final-balance or full-campaign completion claim.

Deliver a fully working **proof-of-value playable slice**, not the entire
campaign. The owner confirmed this scope and deadline in this chat. Keep
working autonomously on the critical path and raise concrete user blockers.
Preserve the private repository, reference-file denials and unrelated work.
No purchase, deployment, visibility change or public publication is authorized.
Feature-branch pushes follow the updated workflow above.

## Delivery acceptance

- [x] Integrate the selected opening scene and sprites from the other chat.
- [x] Complete one neutral tactical encounter with legal movement, attacks, nonmagical
  care, action commitment/cancellation, enemy turns and objective completion.
- [x] Handle real victory, defeat, retry and restart without soft locks.
- [x] Award XP from actual encounter events, support and completion; prevent
  duplicate rewards across saves/reloads and repeated results.
- [x] Apply fixed-class progression and permit the defined post-mission promotion.
- [x] Save and resume committed encounter/results/progression state; report
  unavailable/corrupt storage without silently destroying a previous save.
- [x] Verify actual desktop and mobile-touch inputs through the neutral mechanics flow;
  preserve FE7 regressions and production build/reference protections.
- [x] Produce and verify a private portable integrated build and a clear play/run record. A hosted
  public link is not implied by publishing the development environment.
- [x] Verify the real opening-to-encounter-to-results flow after content integration.

**Overall status: the agreed proof-of-value slice passed acceptance on
November 2, 2026, ahead of the target.** This covers the selected prologue and
neutral tactical/progression slice; it does not mean the full campaign, final
cast classes or final balance are complete.

Subsequent owner revision: use the prologue as the tutorial. Its four guided
actions, separate v2 checkpoint and compatibility behavior are recorded in
[the tutorial revision](got-prologue-tutorial.md). Current revised source passes
315 unit tests, all three builds and 48 actual desktop/mobile browser cases;
the exact tutorial package also passed both complete desktop/mobile workflows.
The revised playable artifact is `/workspace/got-tutorial-playable/GoT-Tutorial-Slice.zip`;
the original directed-opening archive remains a separate historical checkpoint.

The owner selected the White Walker screen as the prologue on November 2.
Its source is now pinned at private `origin/codex/others-return`, commit
`bcb78602d833d1616acd713418a25e3dda8eab94`. Both source and packaged workflows
complete the actual 28 passages before playing the encounter; a skip is not
used as opening acceptance.

## Work split and current baseline

This chat owns mechanics, core design and integration. **Create Book 1 character
sheets** owns character/scene work on the owner's Mac. Do not duplicate its
prologue, rewrite its story/layouts or treat pending visuals as approved.

The cloud now has a class/advancement/growth workbench and a separate playable
GoT slice at `/got-pov.html`. The earlier directed-opening verification was **225 passing unit tests,
1 existing FE7 Take TODO, 48 desktop/mobile browser cases and three production
builds**. Two further complete workflows passed against the exact integrated
portable package. Mobile checks use emulated touch; physical devices and direct
file opening remain untested. The FE7 reference encounter remains separate.

## Critical path

1. Neutral original encounter core: three roles (soldier, archer, field medic),
   terrain/pathing, forecasts, deterministic provisional combat/care, simple
   legal AI, objective and outcomes.
2. Mission-earned XP ledger and between-mission progression/promotion, committed
   atomically with results. Retry restores the pre-mission checkpoint.
3. Versioned state validation and save/resume, including storage failure paths.
4. Real-input end-to-end victory/defeat/retry/reload tests and portable build.
5. Import the supplied content ref, inspect concurrent work, integrate its
   approved scene-to-encounter transition, then rerun complete acceptance.

The first battle uses a clearly identified neutral training arena, not a
replacement for the other chat's opening. Range/damage/movement/healing/reward
values are provisional, explicit MVP tuning. No FE7 reference metadata or
undocumented supernatural behavior is inherited. Brace/charge/recon abilities,
deep inventory, durability, random combat, multiplayer and a full campaign are
outside this proof-of-value slice.

For this neutral encounter only, test units begin at career level 4 to expose
promotion after one legitimate mission. Mission rewards remain pending until
victory, so mid-battle level/HP growth semantics are not invented. The working
POV configuration uses fixed growth with serialized growth mode/origin; final
growth policy remains changeable and is not an approved game-wide design.

## Blockers and owner actions

| Blocker | Status | Owner action |
| --- | --- | --- |
| Opening/sprite handoff | Resolved November 2: selected prologue imported and complete source/package flows verified | No owner action needed for this slice |
| Final growth policy | Optional design choice pending | Fixed/seeded comparison remains available; mechanics can continue with an explicitly provisional fixed POV configuration |
| Public hosting | Not authorized or required for private playable delivery | Separate permission and destination would be needed if a hosted link becomes part of the goal |

The [content handoff/integration checklist](got-pov-content-handoff.md) records
the pinned import, completed acceptance and inspection rules for future updates.

The owner previously directed independent mechanics work while awaiting content.
The content is now available; do not ask for the handoff again. Preserve its
directed Previous/Next story and outcomes, and verify actual opening input
rather than substituting a skip or calling neutral content the prologue.

## Checkpoint and alert behavior

This file and MEMORY.md persist the goal, acceptance status, next actions and
blockers in the workspace. The available tools do not provide a scheduler,
automatic task resumption or an out-of-chat notification channel. Work can
continue during an active task; it is not guaranteed to run unattended until
the deadline. Raise blockers in chat when observed, save concrete checkpoints,
and resume from this record after an interruption. Elapsed time is neither
approval nor evidence of completion.

Completed checkpoint: original prologue, passage resume/recovery, guarded
handoff, battle, earned XP, promotion and tactical save/resume all pass through
real desktop and mobile touch input. The clean source suite passed 48/48;
the exact package passed 2/2 full workflows with all 62 production files
unchanged, 626 local requests returning 200 and no external app requests or
page errors. See the [implementation and verification record](got-pov-implementation.md).

Private playable package: `/workspace/got-pov-integrated/GoT-Playable-Slice.zip`.
Follow its README to serve the extracted folder locally and open `got-pov.html`.
The cloud development server is left at `http://127.0.0.1:5173/got-pov.html`;
it is not an externally hosted URL. No push, deployment or publication occurred.

Further development: choose/bind the next approved story encounter and cast
roles, refine class/growth/promotion balance, and integrate later chapters
deliberately. These are follow-up scope, not unresolved acceptance blockers for
the delivered proof-of-value slice.
