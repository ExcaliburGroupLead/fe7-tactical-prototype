# Integrated crossover build

## Active goal

Combine the playable tactical release (PR #2), combat presentation/workshop (PR #1), and applicable story/sprite work (PR #3) into one tested local browser build. This is an integration branch, not a merge or deployment.

## Source checkpoints

- Release: `c0550f89ab1fe9cfd419ab5d96484e376c1719e6` (`codex/got-v1-release`).
- Visual baseline: `8ec0674e364794ac78a356e208b103043f18a627` (`codex/got-visual-overhaul`). Includes the release runtime and visual improvements; new integration work starts here.
- Story/art: `61166d2e9770228273de8074fe75c28184eb17e0` (`codex/others-return`). Divergent prologue must not replace the newer interactive tutorial/save contracts.

## Plan and status

- [x] Inspect PR heads and project instructions.
- [ ] Materialize source/runtime inputs and inspect divergent chapters, cast bindings and asset provenance.
- [ ] Integrate later narrative chapters with a unified navigation/save flow while preserving tactical gameplay and visual workshop.
- [ ] Reconcile applicable cast/sprite usage without silently assigning unapproved gameplay classes or erasing existing chapters.
- [ ] Add regression coverage, run unit/type/build/browser checks and document exact results.
- [ ] Publish a reproducible private build handoff and prioritized remaining work.

## Current constraints

Local Git has no configured repository credentials; authorized GitHub connector reads and feature-branch writes are available. The runtime source is being materialized through that connector. Runtime tests have not yet run in this session. Physical Mac/Safari and mobile acceptance remain unverified. No new paid generation, ROM inputs, external asset upload, merge, deployment, visibility change or credential creation.

## Restart

Continue `codex/got-integrated-build`. Read `AGENTS.md`, `MEMORY.md` and this record first. Inspect the branch head before writing. Preserve the three existing draft PRs and their distinct history. Every development update, including this plan and later validation/status updates, must be committed and pushed immediately and verified remotely.
