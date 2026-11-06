# The Wolves of Winterfell

Continue the existing local GoT story in the same approved simplified pixel style, with Previous/Next narration and automatic character actions. The user's request supplies the next sequence: Ned executes Gared for desertion, the returning party finds a dead direwolf and six surviving pups, and each Stark child receives one, including Jon and Ghost.

## Scope and staging

Three new environments: a northern execution hill, a roadside bridge/stream clearing, and a short Winterfell courtyard homecoming. Reuse the approved Ned, Stark children, Gared and household guard sprites; generate young pups, the dead mother with an antler, a bound Gared pose, Ned's sword action and selected walk frames. Keep the execution restrained: a downward sword action and short fade, then a covered still body; no graphic detail. Preserve book sequence and identify the compressed courtyard distribution and later-name labels as adaptation. Do not put Sansa, Arya or Rickon at the execution. Original narration only.

Ned, Robb, Jon and Bran accompany the event; supporting party is represented where relevant. Show five pups first, Jon's appeal, Ned's condition that the children care for them, then the separate white sixth pup. Jon names Ghost. At home present six clear pairings: Robb/Grey Wind, Sansa/Lady, Arya/Nymeria, Bran/his as-yet-unnamed pup (later Summer), Rickon/Shaggydog, Jon/Ghost. Do not imply Bran names Summer before his fall.

## Implementation decisions

Use a separate `wolves-of-winterfell.html` entry, `src/got-wolves/` modules and `assets/got-book-one/wolves-of-winterfell/`. Reuse prologue CSS and optional synthesized ambience. Link from the first scene's ending, and offer a return link. No combat rules, choices, inspections or manual movement. Preserve FE7 and the first scene. Rewind reconstructs poses and outcomes from the selected passage; pause freezes animation; Next waits for the current action. Responsive and keyboard controls remain.

## Acceptance

Full linear traversal to all six pairings, Previous over the execution and Ghost reveal, replay/restart, pause, normal/reduced motion, desktop and 390px browser checks, meaningful pure model/choreography tests, full existing suite and production build. Save source/provenance/QA and show a working local page. Existing user authorization covers this next chapter and implementation choices within the established format; no additional approval gate or public publishing.
