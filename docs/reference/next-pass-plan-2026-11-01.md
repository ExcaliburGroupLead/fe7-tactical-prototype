# FE7 Second Pass

Approved scope: the user's 2026-11-01 request to start the prioritized emulator tests and evidence-backed fixes. Reference remains FE7 US, Eliwood Normal. This is the first action-flow/combat batch, not completion of the entire research backlog.

Work in the existing checkout: the repository has no commits and contains unrelated character-art work. Do not create an initial commit, relocate that work, add dependencies, or change engines.

## Tasks

- [x] Add a repeatable extended mGBA observer with explicit assertions, baseline/save provenance, labeled RAM setup versus isolated function probes, and a separate result manifest. Preserve the original 23-check suite.
- [x] Replace the two pending comparison tests with real controller regressions. Cover Trade commitment/Back, mounted Rescue, exact remaining movement, terrain costs, exhausted movement, Canto rollback, Wait-only commands, and no premature phase advance.
- [x] Compare Brave last-use pairs and double-reaver triangle behavior. Watch failures before changing the resolver. Add lethal-first-strike, critical, effectiveness, and physical/magical miss comparisons.
- [x] Implement only established behavior in pure rules/controller; update presentation for explicit Canto movement and Wait-only states. Keep RNG sequence fidelity deferred and backup equipment out of an exchange.
- [x] Run both emulator suites, the full unit suite, and a production build. Check changed interaction states in a browser where accessible. Update findings, evidence ledger, and memory with exact coverage and remaining gaps.

## Boundaries and Review

The extended observer consumes states produced by `npm run reference:observe`; its manifest records their hashes and the first-pass manifest hash. Emulator commands are serial. ROM functions are address-pinned, used as evidence only, and followed by reload before normal execution.

Canto must retain movement spent before the action, cannot roll back the committed action, cannot offer another attack/item/trade, and cannot clear selection before Wait. Choosing a destination then Back restores the Canto anchor and budget. Wait and Attack still end the activation.

Brave pairs must stop on death, finish the current pair when its weapon breaks, and not borrow a spare weapon for a later round. Two reaver properties cancel their special triangle effect. No untested special-weapon rules are inferred from these cases.

Take/Give, repeated/multi-partner Trade, other Canto triggers, full terrain/weather/fog, status/healing order, AI, progression, events, exact PRNG, and physical-hardware equivalence remain separate work unless directly observed in this batch. No approximations are authorized by leaving them unresolved.

## Completion Record

Original suite 23/23; extended suite 30/30 plus three separately marked manual Brave-forecast observations. Full suite 85 passing plus one explicit Take TODO; production build passes with its pre-existing bundle warning. Two old pending implementation gaps are now executable comparisons. Thirteen initial comparison failures demonstrated the action-flow/Brave/reaver defects before the core fixes. Five later forecast assertions failed before attack counts were added.

Independent read-only review: core logic had no additional important finding. Forecast counts were corrected after the reviewer identified them, with fresh FE7 visual checks rather than assuming every Brave follow-up displays x4. Stock-UI command/scenario integration was kept out of this test-focused batch and documented as incomplete. No commits or worktree changes were made in the unborn repository. See the second-pass findings and browser-validation record for precise evidence and limitations.
