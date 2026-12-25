# Tyrion portrait candidate and story alignment review

**Private review only; no campaign, engine, release-art, or checkpoint change.** This continues draft story/art PR #8 from `8622ebaf5df56f07951efdc800380e8ee2393291`. The integrated campaign remains through the Bloody Gate. The current runtime still displays an explicitly pending Tyrion face; the following crops are offered for owner approval, not as already approved or shipped art.

## Actual source, candidates, and visual proof

The tracked `assets/got-book-one/lannister-family/sheets/tyrion-02-details-v01.png` is a 1448×1086 RGB source sheet, Git blob `77667d2d0ccb73598771c6871133338f29f70aa8`, SHA-256 `fecedd8d1100a6aa65da97f3836b6c2b8496f917ccc9422c31bd577de1481052`. The retrieved original exactly matched both identifiers and was visually inspected. Its [generation receipt](../../assets/got-book-one/lannister-family/review/tyrion-02-details-v01.generation.json) explicitly says **approval pending**. The sheet shows distinct neutral and resolve expressions for Tyrion. No new face was generated. The pale blond hair and mismatched eyes are already present in the source; the review notes flag final hair tone and eye laterality as art-direction considerations.

| Candidate | Exact source rectangle x,y,w,h | Recommended placement |
| --- | --- | --- |
| A · [Neutral](../../dev/story/art-review/tyrion-neutral-candidate.png) | 40, 85, 212, 212 | General Tyrion dialogue default; my recommendation. |
| B · [Resolve](../../dev/story/art-review/tyrion-resolve-candidate.png) | 1200, 85, 212, 212 | Optional High Hall hearing-specific expression if separately approved. |

Both are bounded 160×160 RGB8 outputs of the existing deterministic extraction method (no retouching, palette alteration, interpolation, imported sheet text, or reused character identity). The [candidate manifest](tyrion-face-candidates.json) retains exact source and output SHA-256s. The ten previously verified [runtime portraits](../release/dialogue-portrait-crops.json), the extractor's approved identity whitelist, release allowlist and actual story mappings are unchanged.

Run `npm run dev` then open [the private source review](../../dev/story/tyrion-face-review.html) at `/dev/story/tyrion-face-review.html`. It puts the current placeholder, A/B candidates, unchanged Catelyn reference and narration in the existing speech/narration panels at their actual responsive image-slot sizes. The page has no script, state writes, progression, or gameplay. It imports only the exact existing styles and ordinary images. The release package must continue denying it and both candidate image paths.

**Observed:** actual Firefox headless page rendered at 1280×900 (96px slot), 390×844 and 320×640 (64px), and 844×390 (96px). All three face images loaded at intrinsic 160px. No horizontal overflow, page errors, failed asset responses, external requests, or changes to seeded local/session storage. Narration and speech retain distinct backgrounds; narration and the current placeholder have no image. Reduced-motion preference was active. Both desktop and mobile screenshots were visually inspected. This is not physical touch, Safari or screen-reader evidence. The Python portrait test gate passed six tests, including new source/candidate exact-pixel and approval-boundary checks. Existing hosted browser acceptance now also checks the private source page and immutable-route exclusion; exact new-head CI is the required broader gate.

## Asset gaps for the already-approved journey

| Character / location | Verified evidence at #8 baseline | Next action (not an adopted asset) |
| --- | --- | --- |
| Tyrion | Named original detail sheet and pending receipt; no approved 160px manifest entry or runtime sprite. Current post-Wolfswood speech uses a pending-face placeholder. | Owner approve source face and choose A or B; then extend the pinned release recipe and mapping in a separately tested patch. Costume/body poses remain separate. |
| Osha | The actual post-Wolfswood surrender says portrait pending. No Osha-named asset/model or portrait path occurs in the complete 1,078-entry branch tree. | Locate a supplied named sheet elsewhere; if none, request explicit source-art creation. Never use a generic free-folk soldier face as a named character. |
| Lysa, Bronn, Vardis Egen | No matching named paths in the exact branch tree; post-High-Road/post-Wolfswood reviews already mark cast gaps. | Recover named sources first. No generic actor stand-ins; do not confuse Bronn or Vardis with a soldier. |
| High Hall, godswood, Bloody Gate | Current review uses deliberately labeled environment blockouts; named Eyrie scenery absent from the verified output. | Keep book locations separate, then seek owner-approved art samples for each. No fake final scene. |
| Catelyn, Bran | Existing verified sheets/crops. Catelyn reference above is unchanged; Bran's face crop does not authorize a new ambulatory pose after his fall. | Keep exact verified identity and pose constraints. |

“No matching named path” is a repository inventory observation, not a claim that no such asset exists in a different user library.

## Next story direction — discussion only

**Owner's adaptation principle:** use the TV show to identify major events and, especially, the character conversations that move the story. The book remains the source of truth for chronology, POV, outcomes and character details. When the TV compresses, moves, omits or rewrites a scene, flag the change before adoption; do not copy show scripts or whole book passages. Preserve specific plot-changing conversation content and exact wording when it is supplied by the owner or appropriately licensed. Otherwise use a faithful, concise non-verbatim summary/adaptation rather than fetching or reproducing protected scripts or extensive passages. The owner states that George R.R. Martin expressly permitted this private project; the statement has not been independently verified, and does not supply an exact book passage or establish separate TV screenplay/recording rights. Request the authorized text and identify the edition or licensed source before verbatim inclusion. Do not reconstruct missing wording or write a new scene in this checkpoint. Keep narration visually separate from named speech and one transition label per POV as appropriate. No chapter/level below has been adopted.

The existing Eyrie sequence follows the book's separated hearing and later godswood trial (Catelyn VII), rather than the show's hall/combined staging. Continue this principle; not every clash or plot shift warrants a tactical map.

| Book order anchor | Story-changing conversation / event | Show guidance and important deviation | Proposed format |
| --- | --- | --- | --- |
| Ch. 41 · [Jon V](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Jon_V) | Jon advocates for Sam with Maester Aemon; Sam's useful noncombat skills matter. | S1E7 shows later assignments, but the earlier advocacy scene is [omitted](https://www.westeros.org/GoT/Episode/You_Win_or_You_Die/Book_Spoilers/). Preserve the book's cause/effect if selected. | **Cinematic**, not another training battle. |
| Ch. 42 · [Tyrion VI](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Tyrion_VI) | Tyrion and Bronn face the mountain clans and negotiate safe passage/alliance. | S1E8 [relocates this thread](https://www.westeros.org/GoT/Episode/The_Pointy_End/Book_Spoilers/). Do not place the clans' agreement before the trial, repeat the earlier High Road ambush or turn negotiation into an invented battle. | **Cinematic**, with a clear later Vale/same thread label after the intervening Wall POV. |
| Ch. 43–44 · [Eddard XI](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Eddard_XI) / [Sansa III](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Sansa_III) | The Riverlands petition influences Ned's decision as Hand; his plans for his daughters and Sansa's words affect what he realizes. | S1E6 [advances these beats](https://awoiaf.westeros.org/index.php/A_Golden_Crown) relative to the intervening Jon/Tyrion chapters. Keep book order and POV unless an explicit condensed transition is approved. | **Cinematic**, not sending a player-controlled expedition based solely on the decree. |
| Later Ch. 52 · [Jon VII](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Jon_VII) | After important intervening political/Watch beats, Jon protects Mormont during the real wight attack. | S1E8 identifies the major encounter; book scope is a localized episode, not a siege. | **Decision:** short cinematic or tightly scoped defensive encounter. Do not invent a large rout or alter canon consequences. |
| Much later Ch. 62–63 · [Tyrion VIII](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Tyrion_VIII) / [Catelyn X](https://awoiaf.westeros.org/index.php/A_Game_of_Thrones-Catelyn_X) | Genuine battles at the Green Fork and Whispering Wood. | S1E9 depicts much less battlefield action and [alters Green Fork](https://awoiaf.westeros.org/index.php/Battle_on_the_Green_Fork); book outcome and Tyrion's real participation govern. | **Separate owner discussion** on which actual battle warrants a full tactical chapter, playable POV and outcome. No jump ahead or implementation in this packet. |

These are short plot summaries and format recommendations, not copied dialogue, tactical implementation, or final campaign ordering. Intervening chapter selection remains open. The chapter table sources identify book positions; show comparison guides identify adaptation changes, not a substitute for the novel.

## Next three review steps

1. **Portrait:** approve the face sheet and A/B crop preference or request a revision. Then add a narrowly bounded Tyrion portrait to the runtime manifest and actual speech mapping, prove original crop bytes, correct speaker/narrator behavior and release inclusion.
2. **Art consistency:** recover Osha/Lysa/Bronn/Vardis sources or approve targeted art work; prioritize named-character faces and book-specific High Hall/godswood/Bloody Gate environments. Where appropriate, inspect existing sprite/cel frames and propose presentation-only animation changes without changing mechanics. No generically substituted face or sprite.
3. **Story alignment:** discuss these book-order candidates and show-derived conversation priorities with the owner. Explicitly approve cinematic versus actual combat format, roster and objective before development. Keep the independent mechanics and levels streams free of arbitrary story adoption.

No source original, runtime portrait, story sequence, combat result, rules, classes, maps, saves, build/allowlist, or main/release branch changed.
