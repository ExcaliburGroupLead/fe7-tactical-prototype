# GoT story and graphics track

This track owns Book One adaptation, original dialogue, portraits, cinematic art, and their presentation. It does not own tactical rules, save formats, encounter layouts, deployment, or the release branch. Use [the existing integrated candidate](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/pull/4) for historical context, not as proof that any newer art revision has passed its release gate.

## First playable slice: story handoff

| Existing chapter | Book anchor | Art and copy priorities | Boundary for level design |
| --- | --- | --- | --- |
| The Others Return | The patrol follows an unsettling lead; Will witnesses Waymar's confrontation and does not return; Gared survives to appear south of the Wall. [Publisher's Prologue excerpt](https://penguinrandomhouselibrary.com/book/?isbn=9780345535528) | Start with humans readable against ordinary forest darkness, then introduce unnatural cool light sparingly. Distinguish the first Other from the risen Waymar by silhouette as well as color. Replace whole-body speech placeholders only when there are matching faces. | Approach, clues, selected clash, and escape can teach inputs. Waymar's clash is an authored scene; do not show fabricated numerical odds or imply it can change the fixed outcome. Gared's escape is an adaptation bridge, not a witnessed book event. |
| Wolves of Winterfell | Bran witnesses Ned carry out the sentence. The party finds the mother and five pups on the way back; Jon separately finds a sixth. [Publisher's Bran I excerpt](https://penguinrandomhouselibrary.com/book/?isbn=9780553381689) | Summer snow in daylight, warmer than the prologue. Show the broken antler as a physical clue, distinguish the tiny pups from eventual companions, and preserve the late contrast of Jon's pup. [Detailed adaptation record](../../assets/got-book-one/wolves-of-winterfell/references/source-and-adaptation.md) | Do not turn the sentence or pup decision into a skirmish. Inspection and exploration are available pacing tools; avoid inventing actors present at the discovery. |
| Winterfell Secrets | Robert's offer in the crypts precedes the private coded message and Bran's later fall. [Existing source and adaptation record](../../assets/got-book-one/winterfell-secrets/references/source-and-adaptation.md) | Separate cold crypt light from warm chambers. Use an unambiguous act of betrayal without explicit sexual content or graphic impact. Use appropriately aged, pre-fall Bran until the aftermath. | Safe ledges and listening are playable. A correctly executed route must not prevent the fixed betrayal; the player still needs a clear meaningful immediate objective. |

These are treatments of the three existing story chapters, not a claim that the full book is playable. Later Book One chapters stay in backlog until this slice is coherent. Trials are labeled practice, not established book events.

## Original copy candidates (not wired into the game)

Use these as short replacement candidates **within existing beats**, not as orders to change stage IDs, progression, text counts, or input. Book facts above are summarized from the novel; the lines here are newly written.

| Stage or scene | Kind | Speaker | Candidate |
| --- | --- | --- | --- |
| Forest / warning | Speech | Gared | The light's gone. If we wait any longer, we'll be feeling for the trail with our hands. |
| Forest / approach | Narration | Narrator | Gared gathers both reins. Up the slope, Will follows the one gap he can still see between the trees. |
| Forest / discovery | Speech | Will | I could point to where they lay. I can't tell you where they went. |
| Forest / fallen | Narration | Narrator | Will grips the branch until his hands hurt. By the time he looks down, the clearing is empty except for Waymar. |
| Wolves / approach to bridge | Speech | Bran | Are they old enough to eat? |
| Wolves / inspection | Narration | Narrator | The snow has frozen around the mother's fur. Under her jaw, the antler is still lodged deep. |
| Wolves / after bridge | Narration | Narrator | Jon turns back. The pup he carries up the bank is the only one already looking at him. |
| Secrets / crypts | Speech | Ned | Ask me again above ground. I won't answer for my family down here. |
| Secrets / private message | Speech | Catelyn | Lysa wrote it in the code we used as girls. That tells me who wrote it. It doesn't tell me who killed him. |
| Secrets / climb | Narration | Narrator | A voice carries through the opening. Bran stops with one hand on the sill. |

Keep each replacement brief enough for two short lines where possible. Speech belongs to the named speaker and their face; narration has its own label, no borrowed portrait, and a separate Journal entry or clearly labeled clause. Do not add quoted novel dialogue, TV catchphrases, actor likenesses, or branded art. Keep scenes understandable with audio muted. In dialogue, activation of other controls must not leak through to Next; elsewhere, use broad tap-to-advance, never rewind the live event, and read previous text in Journal.

## Art gates and next work

1. **Portrait gap:** audit known sheets and wire matching, source-verifiable Will/Waymar/Gared face crops if they exist. If they do not, retain the documented temporary sprites, and commission original matching model sheets for review rather than mislabeling a full-body sprite as sheet art. [Portrait and fixture inventory](portrait-inventory.md).
2. **Forest polish:** retain `Original` baseline; use Frost as a dev-only candidate. Compare identical actual-art camera, lighting, grid, forecast and action states. Unit readability beats mood: preserve blue player, red enemy, green nonplayable, yellow temporary support, and reinforce roles with distinct non-color shapes. Confirm on a real fixture before calling yellow verified; the forest set is not that fixture. [Role-reading captures](../visual-review/forest-role-vision.md).
3. **Continuity pass:** compare portrait, sprite palette, and silhouette for the named cast; compare the Wolves newborn reveal and Secrets crypt/letter/climb transitions against the book records. Hand level design visual requirements such as identifiable objectives and occlusion hazards, not fixed grid coordinates.
4. **Acceptance:** fresh browser run of normal embedded chapter entry (not just dev lab) on desktop and narrow touch view; capture one speech/narration pair per chapter with Journal and one safe board/forecast view. No portrait on narration, no art over an objective or action, no cropped portrait/text, no focus loss, no changes to authored outcome or saves. This documentation commit has no runtime change and does not claim those browser checks passed. Keep rights/source records and keep the fan project private under the current no-publication instruction.

## Next sequence after the first slice

[After High Road: three sequence candidates](after-high-road-review.md) covers the Eyrie arrival, the already-selected capital cinematic, and the trial treatment for owner decision. No later runtime progression has been added.

Crossroads presentation refinement (story branch): the existing 160px Catelyn face now sits beside speech in a compact exchange card; narration has its own unillustrated style. No passage text, stage order, input/save rules, briefing objective, cast, or source asset changed. Journal remains separate from Next. TypeScript, all 50 focused story tests, and the guarded 143-file release build passed locally. The expanded real browser acceptance checks speech/narration visibility, crop fit, journal non-advancement, and tap/keyboard continuation; local Chromium is unavailable and exact-head browser CI remains the verification gate.

[King's Landing cinematic review](kings-landing-cinematic-review.md) is a dev-only working preview of the already-selected cinematic (not a proposed tactical encounter). Its source asset inventory documents the verified named faces and sprites and the unverified/missing street, escort and injury art. Review before choosing its location in the campaign.

[Post-High-Road connected review](post-high-road-connected-review.md) follows the owner-approved Eyrie → King's Landing → Bran V rescue briefing. It introduces a guarded chapter slot and explicit typed #9 encounter handoff; the isolated source preview does not write any campaign saves or ship the rescue. Hearing/trial remain later cinematics.

[Post-Wolfswood cinematic review](post-wolfswood-connected-review.md) stages Osha's surrender and return for questioning, then distinct High Hall hearing, later godswood duel and Bloody Gate departure. It is a guarded story-only review, neutral to either validated rescuer, with no new combat or later chapter.

[Private Tyrion portrait comparison and next-story alignment](tyrion-face-review-and-story-alignment.md) offers two bounded candidates from the exact tracked but approval-pending detail sheet, compared at actual dialogue size against the current placeholder and the approved Catelyn crop. It records current cast gaps and the book-truth/TV-conversation-guide principle for owner discussion without changing any runtime art or adopting later scenes.
