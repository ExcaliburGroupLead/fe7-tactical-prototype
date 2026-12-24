# Reconcile the frozen promotion parent

On November 8, 2026, PR #6 reported a merge conflict with its frozen PR #5
base. The pointer repair had already been carried forward as local `49da014`,
but the ancestry still forked before that repair. The conflict was only in
`src/got-pov/originalControllerView.ts`, around the later phase-history cleanup
in `destroy()`.

Independent read-only review verified that the original repair `b5a5def` and
carried patch `49da014` have identical stable patch ID
`5aad6d0dda8069309a6afbd1b12a37ed7f94c371`. The pointer guard, its eight-test file
and continuation record are byte-identical. Keeping the current PR #6 view
preserves the guard, save-first detailed completion and phase-history cleanup.
The reviewed resolution reconstructs exactly the current tree, with no lost
file, mode or blob. The later anchor-audit addition is documentation only.

Content-neutral local merge commit `1e8bb55db46889d5ff179e65e6f851ed2f6be245`
was published as `b6e8b8f8bae10116c45f0dd2aee2dd9c7d77b84c`, with these exact
ordered remote parents:

1. PR #6 prior head `c9e556922a09826d365188a4d85c2c361ee17f16`.
2. Frozen PR #5 head `7e1d5a6d32de57e6b4ca1dfed048d557e408b880`.

Its remote tree `074117cf47257394e496e81e40facb03c6438432` is exactly the first
parent's tree. The expected-head, non-force ref update and returned branch SHA
were verified. GitHub then reported the correct PR #5 base and `mergeable: true`;
its separate check state was `unstable`, not accepted. Local merge analysis
also returns the unchanged local tree `cc18a35d11ca23d10e0d5b910d70fd176fb4b51f`.

No PR was merged, and neither frozen branch changed. No production/test file
changed, so no test suite was rerun for this ancestry-only correction. The
earlier isolated 1,786-unit/284-Node/type/build checks remain historical evidence
for their recorded implementation. Complete frozen-head native browser,
immutable-package, screenshot/input and nine-observer acceptance is still
required. The runner-allocation blocker is not resolved by mergeability.
