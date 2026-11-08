# Resolve two FE7 condition source bindings

Status: **bounded static-source pass pending**, November 8, 2026. Owned path:
this document only. Branch `codex/phase-transaction-continuation`, private PR6;
starting HEAD `da6cf24d1c501eae13cd8b58f533c0189ba40f64`. The parent independently
reviews and publishes each scoped checkpoint.

## Intent and checklist

Resolve only the numeric `gProcs` pool binding and the definitions/call semantics
of `_call_via_r1` and `_call_via_r2` left open by the reviewed
[condition-anchor audit](fe7-condition-anchor-audit.md), original reviewed commit
`67ba979cad4b56728d9c3ed95ad2632e9463113a`, document blob
`cf1c14be6845d8afc4e7e794c034ecbbea632434`.

- [x] Read repository instructions, relevant MEMORY guidance and the existing
  audit; confirm its original reviewed blob and the active branch/status.
- [ ] Read the source tree and relevant symbol/link/build definitions at existing
  FE7 source pin `StanHash/fe7_us@5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`.
- [ ] Record useful verified bindings with exact commits, Git blob identities
  and line links, distinguishing source definitions from runtime evidence.
- [ ] Record exact unresolved dependencies and stop this bounded pass if a
  required link artifact, compiler binary, incbin or dynamic runtime fact is
  absent; check and commit only this owned document for independent review.

Only already-pinned source/build metadata is in scope. No conventional GBA
address or compiler-stub behavior may substitute for a definition. No ROM or
raw reference input is read, and no dependency/download, compilation, emulator,
browser, CI, driver, producer, workflow, runtime or settings change is in scope.
No full machine manifest or expanded hook/capture scope is authorized.

The existing audit is unchanged. Source-defined does not mean image/opcode
matched or executed. All real-reader, producer, runtime-equivalence and final
acceptance gates remain open. Model Packages A and B are reviewed only within
their synthetic scope; final browser/reference CI remains blocked before runner
allocation. This initial checkpoint records intent only, not investigation
results or tests.
