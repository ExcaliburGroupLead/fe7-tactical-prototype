# Fresh FE7 Take reference evidence

## Scope and current blocker

Prepare a repeatable probe using the project's existing pinned mGBA driver and
its private, already supplied FE7 US reference copy. The ROM SHA-1 must equal
`c735fdbb9e8abe19e0c6a44708df19acc962e204`; mGBA must remain pinned to
`26b7884bc25a5933960f3cdcd98bac1ae14d42e2` unless a separately documented reason
requires a change. Keep Eliwood Normal and normal-input action observations
separate from deliberate setup instrumentation and isolated function probes.

The local integration checkout currently has no `tools/reference` tree, CMake,
mGBA build or reference ROM. The coordinator is materializing the existing text
harness. Inspect it before selecting commands, memory addresses or a setup route.
Do not infer fresh results from historical manifests or guess missing mechanics.

## Requested observations

- Normal-input Take eligibility and passenger/carrier identity transfer.
- Commands and cancellation after Take for foot receivers, mounted receivers
  with remaining movement, and mounted receivers with exhausted movement.
- Legal Drop after Take, including passenger action state and Canto boundaries.
- First Trade after Take: availability, actual inventory exchange, commitment,
  subsequent Back and remaining movement/action state.
- Failed/ineligible cases and repeated/alternate recipient transfers only where
  the existing setup supports a controlled, documented comparison.

The historical manifest confirms only a mounted Take retaining commands and
Back entering Canto. It does not establish the complete eligibility rules or
Trade-after-Take behavior. Any temporary implementation guard remains an open
parity gap until evidence is captured and reviewed.

## Safe execution and publication

Prefer a separate manually dispatched private CI workflow when local reference
execution is unavailable. It must use read-only repository permission and no
persisted checkout credentials, verify the ROM hash before execution, use
only the existing private reference copy and pinned official emulator source,
and keep emulation saves/state/captures in ignored temporary storage.

Publish only a narrowly allowlisted sanitized observation JSON/report: named
inputs, logged setup changes, derived game facts, versions, checksums and
explicit unresolved/failure status. Do not upload ROMs, archives containing them,
raw save/state/memory, artwork, screenshots, or unfiltered driver logs. The
browser release workflow and production inputs are outside this package.

Before any run: inspect build/install requirements and sanitization; report
exact dependencies, setup/state prerequisites and failure paths. Local syntax,
fixture and safety-boundary tests must distinguish preparation from actual
emulator acceptance. The coordinator publishes all scoped local commits. No
merge, deployment, new ROM acquisition or ROM redistribution is authorized.
