# Resolve two FE7 condition source bindings

Status: **bounded static-source pass complete; both requested bindings remain
unresolved**, November 8, 2026. Owned path:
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
- [x] Read the source tree and relevant symbol/link/build definitions at existing
  FE7 source pin `StanHash/fe7_us@5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`.
- [x] Record useful verified bindings with exact commits, Git blob identities
  and line links, distinguishing source definitions from runtime evidence.
- [x] Record exact unresolved dependencies and stop this bounded pass if a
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
allocation. Initial intent was committed before investigation at
`f453def600583b736d67427aa2b5778b4421e1fd`; findings follow below.

## Result and stop boundary

The pinned source identifies the pool's definition and its input-section order,
and names the archive member expected to supply both trampolines. It does **not**
establish the pool's numeric linked address or the trampoline bodies. A source
configuration separately labels the two trampoline addresses and Thumb mode;
these are annotations, not linked-symbol, opcode or execution verification.

The pass stops at absent linked artifacts and an unpinned compiler-library
dependency. No alternative compiler checkout, guessed layout, conventional stub,
ROM read or broader tracing scheme was used. No new machine hook is approved.

## Immutable evidence

Every upstream FE7 source link below uses the same existing commit
`5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b`. The connected GitHub read tools
returned file/blob text and these identities; the complete pinned
[recursive tree][tree] reported `truncated: false`. Its 82 entries include
74 blobs and no committed `.map`, `.elf`, `.o` or `.a` artifact, `tools/agbcc`
subtree, or submodule entry. This is a statement about that commit, not every
possible local build or external artifact.

| Evidence | Git blob | Relevant lines |
| --- | --- | --- |
| Linker script | `1fc494511c44b165a96b65de302407a74d5508f5` | [fe7_us.lds:4–9][L-memory], [40–48][L-library], [159–184][L-pool] |
| Pool declaration | `a271738dc7151108ed0c77179fda9138213e47d9` | [src/proc.c:5–17][pool] |
| Section attribute | `d5f00656e54cfc9fc904aec318191bf636bd7c15` | [include/attributes.h:8–14][section] |
| Pool count and layout | `d6405d19e6e4a89b743f15c4f1a70041fc9cdd4f` | [include/proc.h:6–15][count], [79–95][header] |
| Initialization and existing call sites | `5967caa0d4a332d30ff0f5daa096c95fc452fb00` | [asm/code_1.s:7524–7583][init]; individual call links below |
| Symbol/address configuration | `f5b1e6fb0ca57b4bca9b6fdce59afaad70a0ef92` | [tools/fe7_us.cfg:7506–7510][labels] |
| Build recipe | `4989f41af90232744df73ab1359b1463438706d7` | [Makefile:24–46][compiler], [54–69][flags], [96–110][link] |
| Compiler installer text, not executed | `efff7ad1593e26febf0a079f2f5e787b6bc41874` | [tools/install_agbcc.sh:6–14][installer] |

The current project's existing build and source-manifest metadata were also
checked at local snapshot `da6cf24d1c501eae13cd8b58f533c0189ba40f64`, published
as `c1c3b46de048333e1ce9eda75fe263f04ae7f2fe`. The four exact blob identities
below were reverified against that remote commit before correcting their links:

| Existing project metadata | Git blob | Relevant lines |
| --- | --- | --- |
| Reference build recipe | `9e74db9e340fcc54b9e9886acbd8119bc050f0ba` | [tools/reference/build.mjs:6–29][local-build] |
| Synthetic source model | `a86e759b146e603517266ad59dd00e362fdb483e` | [condition-schedule-report.mjs:12][local-model] |
| Condition source pins | `a8986ea32359dccbcb6d4d13bc2a202c24e992bf` | [conditions-report.mjs:5–7][local-pins] |
| Historical manifest source metadata | `02472633555e4a91db5d017f3a6ffc4226604d2a` | [fe7-us-observations.json:10–21][local-manifest] |

These pin mGBA and the already-known FE7 commit/source blobs, not an FE7 compiler
or `libgcc.a`. The project build recipe builds mGBA and its host driver; its
mGBA/CMake settings do not identify the FE7 target compiler library. The existing
historical manifest's source metadata provides no separate compiler pin. No raw
reference/state input was read and no build recipe was executed for this check.

## `gProcs`: source allocation identified, numeric binding unresolved

**Verified in source:** `src/proc.c:5–12` defines a `ProcDummy` array named
`gProcs`, using `PROC_HEADER`, padding through offset `0x2c`, and sixteen `u32`
reserved fields. `PROC_COUNT` is `0x40`. The `EWRAM_DATA` macro assigns the
`ewram_data` input section. The separate allocator list, head and tree roots
follow as declarations; none is an absolute-address definition.

`InitProcs` loads the symbolic `gProcs` literal into r7, increments its slot
offset by `0x6c`, and iterates indices 0 through `0x3f`
([7524–7558][init-loop]). Its pool literal at source address `08004484` is
`.4byte gProcs` ([7579–7582][init-literals]). **That address is the literal's
location, not the numeric value it will contain and not the pool base.**

The linker script declares EWRAM origin `0x02000000`. Its `.ewram_data`
output section starts its internal layout with `. = 0x020140`, then selects,
in order and with `ALIGN(4)`, `src/hardware.o(ewram_data)`,
`src/async_upload.o(ewram_data)`, `src/audio.o(ewram_data)` and
`src/proc.o(ewram_data)`. It provides no `gProcs = <absolute address>` assignment.
The section start is not the pool base. Declaration order and arithmetic over
C source are not a verified replacement for the emitted input-section sizes,
alignment and symbol offsets.

**Exact unresolved dependency:** a pinned linked symbol/map result for
`gProcs` (the build names `fe7_us.elf` and `fe7_us.map`), or independently
verified emitted layout for the four input objects above under the exact
compiler/linker inputs. None is supplied in the inspected pinned tree. The
recipe uses `tools/agbcc/bin/old_agbcc` by default but supplies no immutable
compiler identity; the installer selects a moving branch, as described below.
No numeric pool base is recorded or approved. Runtime pool bounds, census,
slot/lifetime identity and reuse proof remain separate unresolved requirements.

## `_call_via_r1` and `_call_via_r2`: provider and labels, not bodies

**Verified in source metadata:** `fe7_us.lds:46` selects
`*libgcc.a:_call_via_rX.o(.text)` in the ROM text layout. The link recipe adds
`-L../tools/agbcc/lib` and `-lgcc`. The symbol configuration labels:

- `_call_via_r1`: `thumb_func 0x080BFC50`.
- `_call_via_r2`: `thumb_func 0x080BFC54`.

These declarations narrow the expected provider and annotated locations. They
do not prove the linked values, either instruction body, an exact opcode,
register preservation, LR handling, mode transfer or a matching return path.
Spacing between configuration entries cannot establish the missing instructions.

The four already-audited call sites retain only their source-visible operand
preparation and direct `BL` to the named unresolved symbol:

| Existing site | Source-visible preparation before `BL` | Source |
| --- | --- | --- |
| End callback, `08004556` to `_call_via_r1` | r1 loaded from process+8 and tested nonzero; r0 receives the process pointer | [7686–7690][end-call] |
| Repeat callback, `08004672` to `_call_via_r1` | r1 loaded from process+0x0c; r0 receives the process pointer | [7852–7864][repeat-call] |
| CALL handler, `08004902` to `_call_via_r2` | r1 loads process+4; r2 loads that command's +4 field; command PC is advanced by 8 and stored before the call; r0 remains the process pointer | [8285–8295][command-call] |
| Interpreter dispatch, `08004BBC` to `_call_via_r1` | Signed command halfword is scaled by 4 into table `08B858A4`; selected word loads into r1; r0 receives the process pointer | [8701–8720][dispatch-call] |

This reconfirms argument/target-register preparation, not what the missing
trampoline then does or whether any call executes. No complete target set is
established; the command table remains incbin-backed under the existing audit.

**Exact unresolved dependency:** the actual `_call_via_rX.o` member of the
`libgcc.a` selected by the pinned build, with immutable provenance and its
definitions for the two named symbols, plus linked address evidence. The tree
does not include that archive/member or a linked result. Its installer names
`https://github.com/StanHash/agbcc.git`, branch `tpcs_frame`, and checks out
`origin/$agbcc_branch`; it does not pin a dependency commit. Therefore no compiler
dependency source was inspected and no standard `BX r1`/`BX r2` body was inferred
from the names. A separately approved immutable dependency/artifact would be
needed to resume this gap; merely rereading the moving branch would not close it.

## Validation and preserved gates

Completed: read-only pinned tree/file/blob inspection, exact line-citation and
call-operand checks, reviewed-audit blob identity check, and owned-path
diff/whitespace checks. Only this document is staged and committed. No raw
source/reference file is added to the repository. The existing audit is not
modified; this supplement narrows two dependencies without clearing either
machine binding.

No compile, unit test, application build, emulator, browser, CI or runtime
operation was run for this documentation pass. No producer, driver, workflow,
settings or capture scope changed. Synthetic Packages A and B remain synthetic;
real opcode/retirement verification, complete dynamic/exception paths, incbin
schedule/selector bindings, real reader/producer review, three-arm equivalence,
bounded private pilot and final browser/reference acceptance remain open.

[tree]: https://api.github.com/repos/StanHash/fe7_us/git/trees/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b?recursive=1
[L-memory]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/fe7_us.lds#L4-L9
[L-library]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/fe7_us.lds#L40-L48
[L-pool]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/fe7_us.lds#L159-L184
[pool]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/src/proc.c#L5-L17
[section]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/attributes.h#L8-L14
[count]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/proc.h#L6-L15
[header]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/include/proc.h#L79-L95
[init]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s#L7524-L7583
[init-loop]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s#L7524-L7558
[init-literals]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s#L7579-L7582
[labels]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/tools/fe7_us.cfg#L7506-L7510
[compiler]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/Makefile#L24-L46
[flags]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/Makefile#L54-L69
[link]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/Makefile#L96-L110
[installer]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/tools/install_agbcc.sh#L6-L14
[end-call]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s#L7686-L7690
[repeat-call]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s#L7852-L7864
[command-call]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s#L8285-L8295
[dispatch-call]: https://github.com/StanHash/fe7_us/blob/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b/asm/code_1.s#L8701-L8720
[local-build]: https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c1c3b46de048333e1ce9eda75fe263f04ae7f2fe/tools/reference/build.mjs#L6-L29
[local-model]: https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c1c3b46de048333e1ce9eda75fe263f04ae7f2fe/tools/reference/condition-schedule-report.mjs#L12
[local-pins]: https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c1c3b46de048333e1ce9eda75fe263f04ae7f2fe/tools/reference/conditions-report.mjs#L5-L7
[local-manifest]: https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/c1c3b46de048333e1ce9eda75fe263f04ae7f2fe/docs/reference/fe7-us-observations.json#L10-L21

## Independent review

Read-only review of immutable `5710b2db0caa988d604ed88b9271d9b1d6b3aaf6`
(document blob `a4528dc13cdc641caccdb0aedd442b4469672dfe`) found no must-fix.
All eight upstream blobs, the complete 82-entry tree, source citations and four
local metadata blobs were checked. Both unresolved dependencies below remain
unresolved. This clears only the bounded report, not a numeric runtime binding,
opcode body, machine manifest, reader or execution result.
