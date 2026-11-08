# Truthful completion presentation

## Scope and plan

This bounded PR7 package starts from local `4dc13bd` on
`codex/condition-evidence-continuation`. The original shared controller and
campaign services remain authoritative. Completion copy must describe victory
without claiming persistence; the existing selected-edition status reports
whether the save succeeded, failed, or remains protected.

- [x] Inspect the actual host, save-status lifecycle, legacy results renderer and
  existing test adapters. Both trial editions inherit the same unconditional
  saved-state claim; the two legacy result variants also claim saving.
- [ ] Commit failing regressions using the existing Node DOM adapter and legal
  full-trial routes for fixed-v1 and Company Trials v2.
- [ ] Correct only completion presentation in `originalHost.ts` and `main.ts`.
- [ ] Verify successful saves, final-write quota failure, invalid/unavailable
  save recovery, Home/Continue lifecycle, storage recovery, edition isolation
  and unchanged Promotion Practice completion text.
- [ ] Strengthen existing native final-victory definitions after confirming
  their file ownership. Definitions are not browser execution evidence.
- [ ] Run focused pure tests and TypeScript, record actual results, and hand
  committed checkpoints to the parent for serialized private publication.

Owned paths: `src/got-pov/originalHost.ts`, `src/got-pov/main.ts`, this record,
and `tests/got-pov/completion-persistence-copy.test.ts`. Existing browser test
paths are pending ownership confirmation. Other workers own controller,
restore, snapshot and shared release records; this package does not edit them.

## Boundaries and pending acceptance

No mechanics, save behavior, schemas, recovery behavior, receipt ordering or
Promotion Practice copy changes are intended. No new dependencies, raw inputs,
observer changes, settings, CI actions, merge, deployment or visibility change.
The sibling legacy renderer is code-traced only at this checkpoint.

Local browser/emulator startup remains blocked, and the required browser skill
is absent. Do not retry startup, run a server or substitute another execution
route. Full exact-head source/package browser and reference acceptance remains
mandatory and pending. Focused Node tests do not establish browser/device
acceptance. This initial checkpoint contains no implementation or executed
regression evidence; publication is owned by the parent coordinator.
