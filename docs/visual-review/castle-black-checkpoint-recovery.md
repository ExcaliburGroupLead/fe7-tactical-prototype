# Castle Black initial-checkpoint recovery

Enter from the normal story chapter menu in the packaged `got-game.html`. If
the first read fails or the checkpoint is damaged, the tutorial stays playable
in memory and does not overwrite the slot. Use **Retry loading checkpoint**:

- A readable empty slot offers **Save open practice**. There is no automatic
  catch-up write; explicitly saving persists the open lesson boundary.
- A valid slot offers **Resume saved practice**. It does not replace your
  current practice unless chosen, and resuming does not rewrite the slot.
- **Restart damaged practice** asks before replacing corrupt bytes and then
  verifies that the original bytes still match before writing lesson 1. Cancel
  keeps both the open lesson and the stored bytes. A failed or stale write
  leaves the open practice intact.

The existing checkpoint guard compares stored bytes before write/readback;
this protects against sequential changes, not simultaneous atomic writes.
Combat playback, the chapter sequence, and save format are unchanged. No
other checkpoint is written and no archive conversion is attempted.

## Local packaged verification

The pre-fix build reproduced the missing recovery controls while the open
tutorial reached the sparring drill, both after an initial read failure and
with a corrupt record. Its ZIP matched the previous release receipt
(`f4a209a88c4bb3a113b15d29db2462ccab78c6787cb7292c9f1ca3a77307dce4`).

Build and package with `npm run build:release` and
`npm run package:release -- --out dist/castle-recovery`. Run the packaged
`play-demo.mjs --no-open` from that directory, then execute the named suites
with `GOT_RELEASE_URL` set to the printed origin and
`GOT_RELEASE_PACKAGE=1 npm run test:release -- release-castle-black release-trial-pixel --project=chromium-desktop --project=chromium-touch`.
The recovery tests inject synthetic browser storage failures and model another
write during confirmation; they do not introduce test hooks in the release.
No physical iPhone, Safari, hosted CI, or deployment is claimed.

Chromium 158: **28 packaged desktop and emulated-touch cases passed**,
including all four recovery cases in both configurations and the original
sparring / Company Trials playback checks. The recovery cases verify a
resumed initial read, explicit saving to empty verified storage, retention
through a failed write and subsequent reload, explicit resume of a valid
save, corrupt-replacement cancellation and confirmation, and preservation of
a newer save appearing while confirmation is open. Unrelated seeded story,
archive and Trials slots remain byte-identical. The focused story and POV
unit suites passed 355 tests; TypeScript, the release build and packaging
passed. Among the 256 build inputs, the Castle Black view was the only
change from the baseline archive.

Fixed ZIP SHA-256:
`75cc55fe52e7abe95bf6edf06319fd007e94ff861c8116169e3b00ecc6a2c0c6`.
