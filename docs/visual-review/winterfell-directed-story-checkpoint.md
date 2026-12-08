# Directed Winterfell story and archived checkpoint compatibility

Draft base: 68963d8f4b1114d16336a2eb40dc634f9f4837e9.

## Storyboard and controls

1. **The Others Return** stays the White Walker tutorial. Its lessons,
   outcomes and checkpoint are unchanged.
2. **Wolves of Winterfell** stays directed. Taps or Next reveal the existing
   direwolf discovery and arrival of Ghost; there is no combat input.
3. **Winterfell Secrets** defaults to directed scenes. Keep the arrival,
   crypt and letter beats. When Bran climbs, the camera and sprite advance
   automatically; there is no board, move, jump, Wait or Listen input.
   Next reveals the existing Cersei, Jaime and Cersei exchanges, then the
   existing reveal, slip, pull to the sill, push and aftermath. Existing
   authored dialogue and outcomes are in their original order.
4. Spoken lines use the existing deterministic character-sheet portrait
   crops where available (Cersei and Jaime in the window sequence).
   Narration has no portrait. Journal keeps exactly the displayed passages
   and each of the three exchanges once. No simulated player actions are
   added to the directed Journal.

## Checkpoint compatibility

| Existing stream | Treatment |
| --- | --- |
| Wolves and White Walker tutorial | Their existing namespaces, formats and resume remain unchanged. |
| Archived tower grid | Never migrated, reset, or read into the main story. Original position, turn, heard exchanges and validated envelope retain their exact namespace. **Resume archived tower grid** appears when saved bytes are present. |
| Archived platform climb | Its original passage-only checkpoint remains byte-for-byte, and partial climb/listening remain session-only as before. **Resume archived tower climb** appears when saved bytes are present. |
| New directed Winterfell | Uses its own `got-story:secrets-directed:save:v1` stream and directed content identity. No automatic import from either archive. Continue resumes a directed checkpoint, while a user who only has an archived checkpoint sees explicit archive resume. |

The old prototypes can also be opened explicitly with `?tower=canonical` or
`?tower=legacy`; neither is selected by the unqualified story route.
This deliberately avoids guessing a mapping from a board position, partial
exchange or old passage index to a new scene. Invalid bytes are not read as
another edition. Directed replacement remains a deliberate, guarded
confirmation, and a changed value after confirmation opens is preserved.
The shared stale/unreadable save resolver remains in place.

## Local verification

- Unit coverage compares every directed line with the historical source order,
  proves the historical gate is unchanged, rejects cross-edition records, and
  verifies that writing the new slot leaves both archive keys untouched.
- Packaged browser coverage starts at the game's chapter menu, follows Wolves
  into directed Winterfell, checks exact dialogue, source-sheet crops and the
  Journal, records a real archived grid movement, reopens the directed chapter,
  and verifies each archive still resumes independently with exact bytes.
- A separate local combined build retains the existing integration overlays.
  Its SHA-256 is
  cb08b89853cf4d67c91093f630f49528008c28bfaa414649a6d3a9db1b0226b5.
  The exact-input draft host package (other integration inputs retained for
  the check) is
  00ac875affd71a248b1b60ae32ad9dfd285d65729f1edb117857dce89e815d52.
- All 112 runtime art files are unchanged. The combined package verifier
  checked 146 served files, and the local private static mirror holds 147
  files including its entry page. No merge, hosting, deployment, real saves,
  physical-device or Safari/Firefox claims.

## Motion comparison (browser check pending)

Run the same packaged directed route in two fresh profiles, explicitly set to
normal and reduced motion. Take early, middle, and late samples of the automatic
climb and the fall. Check that the normal climb visibly advances without a
control, and record translation, rotation, and fade separately during the
reduced-motion fall. The source holds the reduced climb at the upper window but
still translates and fades the falling sprite; the existing single still does
not verify how much of that motion is visible.

Compare the exact narration, Journal order, and directed checkpoint bytes in
both profiles. Verify that neither path exposes Move, Wait, or Listen and that
archive storage stays untouched. If the browser shows a substantial sweep in
reduced mode, bring a reduced-only static keyframe or cut to visual review.
Keep the normal animation and approved story outcome unchanged. This checklist
is not a browser result or a change to the cutscene.
