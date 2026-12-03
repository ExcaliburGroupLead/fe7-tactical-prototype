# Story checkpoint stale-save protection

Draft #8 base: 635b4dafc8705d3812f3ca9112434483d0ca3612.

The earlier packaged game reproduced sequential save loss via the normal
chapter menu in isolated Chromium desktop profiles. For Wolves, the Forest
tutorial, and the optional historical Winterfell chapter, A and B opened the
same checkpoint at zero-based passage 1 (visible passage 2). B advanced and
saved passage 4 (visible 5); A advanced and wrongly wrote passage 2 (visible 3).
In the canonical tower, both opened at passage 15 with Bran at (1,6). B
committed Wait at (5,5); A committed Wait at (2,5) and replaced B's checkpoint.

The chapter adapters and tutorial now hold the exact bytes observed by their
initial loader or last verified write. They compare at the actual write
boundary. A detected change preserves the stored bytes; **Reload saved
progress** opens a fresh validated checkpoint without writing. Canonical tower
commits run the same check for both movement and acknowledged exchanges. The
legacy tower's partial climb and listening are still intentionally unsaved;
its story passage checkpoint is protected.

Single-tab restart and replay remain deliberate actions. Invalid-save
replacement keeps its existing confirmation, which only authorizes the
checkpoint observed for that recovery. The confirmation uses a keyboard-accessible
in-page dialog so Chromium can deliver cross-tab storage changes while it is open.
Restarting from an unreadable initial
state still requires confirmation and a readable unchanged checkpoint at
confirmation time. No stored format, namespace, authored dialogue, or game rule
changed. A fresh tab can still explicitly restart the checkpoint it loaded.

This is sequential protection, not an atomic lock, multi-device sync, or a
promise about simultaneous writes. A change-and-restore to indistinguishable
bytes between checks cannot be detected.

## Local validation

- 250 unit tests in story, tower, and tutorial passed.
- TypeScript/release build passed. The test package used the exact touched
  draft #8 inputs including the existing prologue visual projector hook and
  compatible lab modules, atop other combined integration inputs. This is not
  a pristine exact #8 source tree.
- Manifest verification passed for all 146 served files. ZIP SHA-256:
  4f01d2d64500f9d6dfc677006d693efb4ababaa6e53ecb2b9d8fdb8f15faabdb.
- Regression source: `tests/e2e/release-story-stale.spec.ts`.
- No merge, hosting, production, personal save data, physical devices, or
  Safari/Firefox were involved.

## Independent integration acceptance

The final combined package above passed all 20 existing integrated-story and
canonical-tower Chromium checks across desktop and emulated touch, including full
chapter playthroughs, the canonical ending, reload, replay, and malformed-save
recovery. The combined source passed all 1,878 tests across 122 files after rerun
with a 20-second per-test ceiling for five unchanged tactics tests that reached
the original five-second limit under concurrent load.

All 146 allowlisted loopback routes matched their manifested hashes and six
protected routes were denied. The owner-review static mirror redirected to the
game and passed the Wolves replacement-confirmation race locally. The integrated
tactical entry and all 112 production PNGs remained byte-identical to the previous
Company Trials package. The mirror is not hosted; no service authorization,
cross-device saves, physical devices or Safari were tested.

## December 2: hosted source-only chapter reload timing

On draft #8 at `c14bfb25`, the [hosted browser run](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/actions/runs/46912749298)
passed all 183 applicable packaged Chromium cases across story, tower, and
tactics. Each of those jobs tested the same ZIP, SHA-256
`a1d855ced0b5d592d00c199ff93580cb5cf2417ce55c32b60a9a86415f15f30d`.
The Vite tactics job recorded 141 passed, eight skipped, and five failed.
The five failures reached the explicit Reload saved progress action after
the stale-write byte check and successful restoration in a fresh tab.

The Wolves desktop trace shows the original iframe entering loading after
the click and then displaying the correct `5 / 25`, with the chapter ready,
in the timeout snapshot 5.51 seconds after the passage assertion began.
This locates the problem at the source reload readiness check; the snapshot
does not establish the precise instant the UI became ready.

The follow-up reuses the 15-second source startup budget for that passage
assertion after explicit reload. The package assertion still has five seconds.
The canonical tower assertion, exact restored passage, final save bytes,
and independent-slot checks are unchanged. No runtime files changed. A fresh
hosted run must confirm the correction; the earlier package pass does not
certify the development-server job. Physical Safari and hosting are separate.
