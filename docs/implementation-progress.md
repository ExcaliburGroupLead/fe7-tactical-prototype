# Implementation progress: battle core and playable encounter

Current status (2026-11-01): the [mounted support milestone](fe7-playable-milestone.md)
adds normal Trade/Rescue/Drop/Canto input and an original cavalier encounter.
Validation is now 94 unit tests passed plus one Take TODO, a passing production
build, and 18 passing desktop/mobile-touch browser tests. The history below
describes earlier gates and failed browser attempts; it is not the current
acceptance record.

Plan: `docs/fe7-reevaluation.md`, gates 1 and 2. Authorized by the user's 2026-10-14 instruction to move forward with the recommendation.

- Task 1: repair rules invariants and combat; promote audit probes into regression tests.
- Task 2: add activation/cancellation, phase control, seeded replay, legal AI turns and healing staff.
- Task 3: connect map, inspection, commands, inventory, forecast, confirmation, cancellation and outcomes; verify desktop/mobile browser behavior.
- Task 4: rerun independent audit, update evidence/status documentation and self-review.

Pre-flight: movement previews and actions share the movement budget; combat and action validation share equipment eligibility; phase controller and presentation share the same activation/outcome state. These interfaces will be tested without Phaser.

Ruling: preserve the existing working directory. Git has no commits and all project files are untracked; creating a worktree cannot preserve this starting point without first making an unsolicited repository commit. No commit or remote publish is part of this task.

Ruling: the approved deliverable is gates 1-2. Add adjacent healing staff use so the prototype healer is functional. Exact AI, Canto, poison/status phase ordering, weather/fog, growth/EXP and campaign events remain later gates. Unsupported unresolved mechanics will fail explicitly rather than execute the earlier invented rules. The current original scenario uses clear weather and no statuses.

Ruling: use the existing documented prototype AI policy, now constrained by the same legal actions as the player. Keep its non-vanilla status explicit in the evidence ledger and documentation.

## Runtime observation update: 2026-10-31

Reference execution is now available. The verified FE7 US ROM runs in mGBA 0.10.5. The independent [runtime pass](reference/fe7-runtime-observations-2026-10-31.md) checks 23 assertions from a fresh boot, labels normal input separately from instrumented probes, and generates comparison fixtures. ROMs, saves and captures stay in ignored local storage.

The core and phase/controller work is implemented. All five Playwright attempts closed their targets during navigation before gameplay checks. Direct browser checks passed the desktop combat/phase loop, healing, item/restart flow and keyboard controls. Mobile follow-up lost its prototype tab, so full automated browser acceptance remains incomplete. Do not mark gates 1-2 fully verified on unit tests alone.

Verification: 23/23 reference checks; 51 unit tests pass with two pending fidelity cases; 15/15 selected audit probes; production build passes after adding the missing Node typings. The existing large Phaser bundle still produces a build-size warning.

Confirmed next implementation gaps are Canto after mounted Rescue and Back after committed Trade, both with explicit pending tests. Exact AI, status timing, progression and events remain later work. No approximation was adopted during this observation pass.
