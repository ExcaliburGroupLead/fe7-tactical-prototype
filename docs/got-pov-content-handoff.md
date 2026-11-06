# Opening-content handoff for the proof-of-value slice

The owner's subsequent tutorial request adds four interactive gates to this
same handoff. Current behavior/verification is in the
[tutorial revision record](got-prologue-tutorial.md). Earlier directed-opening
acceptance counts below remain historical; the original source assets and
fixed story outcomes are retained.

Status: **the pinned source handoff is integrated and the agreed proof-of-value
slice passed source and packaged desktop/mobile acceptance on November 2,
2026.** The former Mac-only source-access blocker is resolved. Completion here
covers the selected opening and neutral tactical slice, not the full campaign
or final story-cast/class balance.

## Pinned source and import scope

The private repository's `origin/codex/others-return` was fetched and resolved
to exact commit **`bcb78602d833d1616acd713418a25e3dda8eab94`**. The owner explicitly
selected the White Walker screen as the opening to use. This records that
selection; imported artwork/provenance metadata is not blanket approval of
every design or of the source branch's later scenes.

The integration imported only the opening's new files:

- `src/got-prologue/` and `tests/got-prologue/`.
- `the-others-return.html`.
- `assets/got-book-one/prologue/`, containing the opening's artwork, reference
  records, prompts, provenance and review evidence.
- The one runtime Walker sprite at
  `assets/got-book-one/pixel-sprites/simplified-v02/native/white_walker.png`.
- `docs/others-return.md` and the opening's design specification.

This was a selective import, not a blanket merge of another working tree.
Existing artwork, reference ROMs, repository configuration and FE7 rules were
preserved. Later Winterfell/wolves/secrets material remains on the source
branch and is not included in this opening handoff. No approval or class/stat
binding for that later story cast is inferred here.

## Opening delivered by the other workstream

The handed-off opening is the directed **The Others Return** prologue:

- Twenty-eight passages with Previous/Next navigation and deterministic scene
  reconstruction when revisiting a passage.
- The patrol approaches and investigates, the Others appear, Waymar falls and
  rises, Will is killed, and Gared escapes. The required story outcomes remain
  directed events, not results of the neutral training combat rules.
- The selected simplified Walker appearance, local character/environment art,
  choreography and exported effects are retained. Optional audio is synthesized
  locally, and sound/reduced-motion controls remain available.

Dialogue and story implementation belong to the other workstream. This adapter
does not reauthor the opening, introduce new story continuation, or derive
combat classes from its costumes. See `docs/others-return.md` and the imported
source/provenance records for adaptation details and historical source testing.
Those historical checks do not replace acceptance of this integrated build.

## Implemented handoff boundary

`got-pov.html` embeds `the-others-return.html?integrated=1` in its own iframe.
This isolates the prologue's global CSS and input listeners from the tactical
UI. Leaving the opening removes its browsing context; the scene also cleans up
its observer/frame work and destroys its audio/game resources on unload.

The source branch's **Chapter I** link is replaced in this integration with a
clearly labeled **Continue to tactical encounter** action. This is an explicit
handoff to the neutral **Signal Drill** briefing, not an invented canonical
sequel. Existing battle progress is preserved when revisiting/leaving the
prologue. Completing a passage or leaving the opening does not itself award
training XP or silently replace the current tactical save.

The child emits the versioned completion message:

```json
{
  "type": "got-prologue-complete",
  "version": 1,
  "contentId": "others-return-tutorial-v1"
}
```

`src/got-pov/prologueBridge.ts` validates its exact shape, content/version,
same-origin sender and the current expected frame window. The parent accepts
messages only while that frame is connected and the opening is active, and
ignores stale frames, other origins, unsupported content and extra command
fields. Resize messages have a separate recognized type and bounded finite
height. Story strings are never evaluated as code, and saves do not select
arbitrary script or asset URLs.

The completion action is available at the ending and guarded against repeated
submission. Normal-input browser checks complete the real 28-passage path and
then select its ending CTA; the optional mechanics entry is not substituted
for opening acceptance. The standalone ending link also reaches the briefing
directly, consuming a view-only parameter without changing rewards.

## Separate persistence and resume policy

The opening has its own passage-boundary checkpoint:

| Field | Value |
| --- | --- |
| Storage key | `got-prologue:save:v2` |
| Schema | `2` |
| Game ID | `got-prologue` |
| Content version | `others-return-bcb7860` |
| Tutorial version | `forest-tutorial-v1` |
| Persisted scene position | Validated `passageIndex` and committed `tutorialProgress` |

The pure prologue model reconstructs story state from that passage index;
the tutorial reducer validates its causal committed milestones. Older v1
story-only checkpoints remain read-only and require an explicit fresh tutorial
start; an old ending index never implies completed interactive lessons.
Arbitrary model flags, elapsed choreography time, script URLs and asset paths
are not accepted from saved data. Unsupported/corrupt/oversized checkpoints are
preserved for explicit recovery; storage errors and unverifiable writes are
reported instead of displaying a false saved status.

The tactical campaign retains its existing `got-pov:save:v1` key and its own
schema/ruleset/content contract (`neutral-training-v1`). It is not recast as a
prologue save or silently migrated into another content version. An explicit
New Campaign action resets both streams; ordinary opening navigation preserves
the tactical run. Restart, partial reload, ending reload and results resume
passed as separate normal-input behaviors in the integrated suite.

## Runtime assets and provenance

The selected runtime opening references **53 PNGs and two notice files**:
eighteen scene/character sprites including the selected Walker, thirty-two
action/movement frames, three exported effects, and the PixelFX license/notices.
The dedicated `node scripts/build-got-pov.mjs` build has both POV and prologue
HTML entries and includes only their runtime dependencies. The output audit
verified all 53 PNGs and both notice files against their exact source bytes.

Preserved source records identify the selected CraftPix winter backgrounds and
their official distribution page. The raw CraftPix pack remains outside the
served/build inputs. PixelFX exports are pinned to source commit
`a84159688af3ca37a4be05a0d422b94451b2e24e`; its MIT license and notices are retained.
The upstream PixelFX gallery, fonts and installer are not runtime inputs. The
private game package must exclude raw packs, research saves, unused masters and
PSDs, credentials, unrelated galleries, and all reference ROMs. Existing Vite
reference-file denials remain required regardless of build packaging.

## Earlier directed-opening evidence and acceptance

The focused integration checks pass **53 prologue/bridge unit cases**, covering
directed model/choreography, passage persistence/recovery and the versioned frame
boundary. The full suite passes **225 unit tests plus one existing FE7 Take
TODO**, all three production builds, **48/48 source browser cases** (24 desktop,
24 mobile touch) and **2/2 exact packaged-build full workflows**. All 62 tested
production files stayed unchanged; all 626 local package requests returned 200,
with no external app requests or page errors. Final README-only packaging
updates do not alter those tested production bytes.

- [x] Exact source ref/commit received and selectively imported.
- [x] Selected opening and neutral-training handoff implemented without a new
  invented story continuation.
- [x] Separate versioned passage checkpoint and guarded frame bridge implemented;
  focused unit checks passed.
- [x] Opening's required runtime assets load and render at desktop/mobile sizes,
  with no missing files or application errors in this integrated build.
- [x] Full directed passage sequence completes through intended normal input;
  Previous, pause, restart and ending navigation work. Browser projects use
  reduced-motion preference; model/choreography checks cover reduced motion.
- [x] Mid-opening and ending reload restore the correct passage, with truthful
  storage/recovery status and no damage to an existing tactical save.
- [x] Completion reaches the tactical briefing exactly once; stale/cross-origin
  messages do not drive the game, and the former scene no longer handles input.
- [x] Opening → encounter → objective/outcome → XP/promotion → save/resume passes,
  including defeat/retry and results reload without duplicate rewards.
- [x] Full regression suite, production build and private-package asset audit
  pass; notices are included and reference inputs are excluded.

The scoped Tuesday proof-of-value acceptance is complete. The private package
is `/workspace/got-pov-integrated/GoT-Playable-Slice.zip`; its README gives the
tested local HTTP path. Package/browser manifests and screenshots live under
that folder's `verification/`. Mobile coverage is emulated touch, not physical
devices, and direct-file opening remains untested. Later chapters, final cast
bindings and expanded mechanics remain follow-up work. No push, publication or
deployment occurred.

## Checklist for future content updates

1. Resolve a supplied private ref to an exact commit using the existing scoped
   repository authentication. Never ask for exposed credentials, reset the
   checkout, blanket-pull, stage unrelated work or overwrite the Mac workstream.
2. Inspect the actual opening entry, dependencies, completion/exit/retry behavior,
   manifests, frame/anchor data, approvals, provenance and licenses. Preserve
   local-only files and separate source evidence from final visual approval.
3. Import only the intended scene and its required assets. Do not import later
   story content or change canonical outcomes simply to fit a guessed adapter.
4. Reconcile content/checkpoint/bridge versions deliberately. Reject incompatible
   saves with recovery controls rather than silently casting or resetting them.
5. Recheck iframe lifecycle, allowed message shape/origin/source, normal-input
   passage completion, all supported reload stages and the complete gameplay
   loop. No arbitrary script evaluation or save-selected asset URLs.
6. Build and inspect the final private package, preserving needed notices and
   excluding ROMs, research/private data, raw unused packs and unrelated work.
