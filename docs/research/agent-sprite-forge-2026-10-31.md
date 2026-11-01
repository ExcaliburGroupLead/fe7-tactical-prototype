# Agent Sprite Forge: Asset Pipeline Assessment

Reviewed: 2026-10-31. Status: **candidate for an offline asset pilot; not installed or executed**.

- User's fork: [ExcaliburGroupLead/agent-sprite-forge](https://github.com/ExcaliburGroupLead/agent-sprite-forge).
- Observed upstream: `0x0funky/agent-sprite-forge`.
- Pinned review: [`5324342fdfab72430f4e9604f3fe427009f8596d`](https://github.com/ExcaliburGroupLead/agent-sprite-forge/commit/5324342fdfab72430f4e9604f3fe427009f8596d), described as v0.4.0, dated 2026-10-06.
- Scope: README, license, requirements, known limitations, routing reference, selected validation-record sections and the sprite export implementation. This is a suitability review, not an exhaustive code/security audit or independent reproduction of upstream tests.

## Recommendation

Use it as a potential **offline original-art preparation pipeline** alongside our TypeScript/Vite/Phaser project. Start with transparent PNG frames and an Aseprite-style JSON atlas. Do not replace the renderer, battle engine, FE7 evidence, movement rules or AI with Forge's example runtimes.

This is more directly applicable to producing assets than the Game Dev Cheat Sheet. Its strongest idea is a consistent approved character master followed by registered, palette-controlled animation frames with explicit timing and visual review. The existing project can keep its stack and consume the finished files.

The recommendations in this document are ours. Capabilities and limitations attributed to the repository below are upstream documentation or static code observations, not proof of compatibility on this Mac or with our installed Phaser version.

## Reusable Components

The [README tool inventory](https://github.com/ExcaliburGroupLead/agent-sprite-forge/blob/5324342fdfab72430f4e9604f3fe427009f8596d/README.md#tools) describes five cooperating skill packages:

| Package | Components worth retaining | Application here |
| --- | --- | --- |
| `generate2dsprite` | Master-image approval; sheet guides; slicing/keying; frame registration; cross-cell spill and drift checks; shared scaling; palettes; animation clips; engine exports | Original unit sprites, weapon/item icons, props, spell and impact sheets. |
| `video2dsprite` | One image-to-video clip per action; review/retake workflow; soft-matte keying; common anchors/body scale; loop selection; one-shot retiming; HD/pixel finishing; color lock | Candidate method for larger battle animations; small map sprites need a separate readability trial. |
| `generate2dmap` | Ground-only backgrounds; separated prop packs; footprints/anchors; terrain tiles; seam checks; layered previews; Tiled/Godot/LDtk exports | Original terrain art, forts, villages and battle backgrounds. Author tactical terrain and objectives separately. |
| `generate2dmedia` | Provider routing; capability records; receipts; request/artifact hashes; job ledger; route diagnostics | Provenance and cost accounting patterns. Do not inherit automatic spending or provider fallbacks without an approved scope. |
| `codeart2d` | Pixel specifications; exact-palette output; SVG rigs; FK/IK; FX; autotiles; layout and parallax tools | Optional deterministic placeholder/FX tooling when explicitly chosen; not a promise of polished character art. |

Other useful tools include `sheet_qc.py`, `palette_tool.py`, `pixel_reduce.py`, `scale_frames.py`, `build_animation_clips.py`, `register_clip.py`, `gait_loop.py`, `finish_frames.py`, `colour_lock.py`, `export_engine.py`, and `validate_animation.py`. Their QA is useful for detecting technical defects, not for approving anatomy, silhouette, weapon consistency or motion quality.

## Confirmed Static Observations

- The [export implementation](https://github.com/ExcaliburGroupLead/agent-sprite-forge/blob/5324342fdfab72430f4e9604f3fe427009f8596d/skills/generate2dsprite/scripts/export_engine.py#L673) writes PNG atlas pages and Aseprite-style JSON containing frame rectangles, per-frame millisecond durations, action tags and anchors. Events are encoded in tag `data`; anchor metadata uses slices. The exporter also performs its own parse/pixel round-trip checks.
- The [README](https://github.com/ExcaliburGroupLead/agent-sprite-forge/blob/5324342fdfab72430f4e9604f3fe427009f8596d/README.md#engine-exports) lists Phaser/PixiJS among intended consumers. This does **not** prove that our loader honors every timing, loop, anchor and event field automatically. A narrow importer/adapter may be necessary; verify first.
- Forge also describes `animation.json` 3.0, alpha WebM and packed-alpha MP4 exports. Packed MP4 requires compositing; it is not an ordinary transparent video. PNG atlases avoid adding that playback complexity to the first pilot.
- The [requirements file](https://github.com/ExcaliburGroupLead/agent-sprite-forge/blob/5324342fdfab72430f4e9604f3fe427009f8596d/requirements.txt) specifies `numpy>=1.26`, `Pillow>=10.1`, and `scipy>=1.11`. The README specifies Python 3.10+, ffmpeg 5.1+ with the appropriate encoders for video, and optional Node/SVG tooling. These are lower bounds, not a locked environment.
- The packages call one another by relative path. An eventual installation should preserve their expected layout and use a clean pinned checkout, not copy one arbitrary script into our game.

## Risks and Unresolved Questions

The repository is unusually explicit about its [known limitations](https://github.com/ExcaliburGroupLead/agent-sprite-forge/blob/5324342fdfab72430f4e9604f3fe427009f8596d/docs/known-limitations.md). Preserve those caveats when evaluating it:

1. **Phaser integration is unproven.** Its engine outputs are parse-tested, not imported into Phaser or the named editors. Our package manifest currently declares `phaser: ^4.2.1`; test the actually installed version rather than assuming generic Phaser compatibility.
2. **macOS is untested upstream.** Recorded development/testing is Windows-based. We have not installed dependencies, checked ffmpeg encoders, or run Forge on this machine.
3. **Small sprites are a distinct art problem.** The showcased side-view animations do not establish quality for tiny tactical map sprites, four-direction identity or consistent weapon handedness. HD is the default; request pixel finishing explicitly and inspect at the real display size.
4. **QA cannot replace visual review.** Upstream's [live validation record](https://github.com/ExcaliburGroupLead/agent-sprite-forge/blob/5324342fdfab72430f4e9604f3fe427009f8596d/docs/validation-2026-10-06.md) reports retakes, color drift, changed weapon shapes, weak loops and manual intervention. Its automated test counts and measurements are upstream reports, not results we reproduced.
5. **Generation may consume money or quota automatically.** The [routing reference](https://github.com/ExcaliburGroupLead/agent-sprite-forge/blob/5324342fdfab72430f4e9604f3fe427009f8596d/skills/generate2dmedia/references/route-media.md) treats a configured API key as permission and has no default caps. That is its policy, not authorization from this user. Choose an explicit provider, request limit and budget before a live trial; key presence alone is insufficient. Do not use auto-fallback to send reference art to additional providers without approval.
6. **Provider capability/pricing tables can age.** Some routes are mocked-contract tested only, prices are not all verified, and dollar caps may be unavailable for a chosen model. Recheck official provider documentation; enforce a request cap and stop if a required budget cannot be enforced.
7. **Map checks do not establish FE7 movement.** Forge does not compare collision data to painted art, and its navigation checks have their own assumptions. Our grid terrain, movement costs, occupancy, range and objective data remain authoritative.
8. **Determinism is qualified.** Encoded bytes can differ across dependency builds and CPUs. Compare decoded pixels where appropriate and pin the asset-build environment for reproducibility.
9. **Installer scope needs review.** The upstream limitations note that the installer can copy untracked non-dot files. Installation writes to skill directories; sharing the link did not request installation or global configuration changes.

## Rights and Provenance

The actual [LICENSE](https://github.com/ExcaliburGroupLead/agent-sprite-forge/blob/5324342fdfab72430f4e9604f3fe427009f8596d/LICENSE) is MIT, copyright 2026 0x0funky. Preserve its notice when copying or distributing substantial code portions.

The README explicitly distinguishes repository code/documentation from generated images and video, which remain subject to the generation provider's terms and the rights in supplied inputs. Do not treat showcase images, reference art or generated recognizable franchise characters as cleared merely because the tool is MIT. Our FE7 reference project still uses original characters, environments and effects.

For adopted assets, retain: tool commit; toolchain versions; provider/model and route; generation settings/prompts; approved reference provenance; source/output hashes; palette and anchor conventions; dimensions; frame durations and looping; visual reviewer decision; relevant usage terms; cost/receipt where available. Keep credentials out of manifests and version control.

## Proposed First Pilot

Not executed or approved by this review:

1. Define one original infantry unit for the tactical map, not a full roster or campaign. Agree on silhouette, palette, facing, equipment and foot anchor before generating animation.
2. Review and approve a master still using our available image-generation workflow. Use a separate, explicitly approved route if image-to-video is needed. An existing native image tool may avoid the external API router for the still; this does not establish a video route.
3. Produce idle and walk first, explicitly in pixel finish. The current placeholders use 32x32 terrain textures and 24x26 unit canvases; those are a useful initial fit test, not compulsory output sizes or FE7 evidence. Do not simply shrink a detailed 48x64 or HD character and assume it will read well.
4. Inspect contact sheets at native and enlarged nearest-neighbor scale. Reject inconsistent weapon shapes, changing body proportions, missing feet, key-color halos, clipped limbs and palette flicker.
5. Export a PNG atlas and JSON; verify actual Phaser loading, anchors, loop boundaries and durations. Interpret any custom metadata explicitly rather than silently dropping it.
6. Only after that pilot passes, consider direction variants, hurt/attack clips, faction recolors, icons and terrain. Side-view battle animation and top-down map animation are different deliverables.

### Acceptance Checks

- Sprite remains recognizable beside current units at the actual board scale; selection and HP overlays stay legible.
- Fixed foot anchor and shared body scale prevent jitter between frames and actions; nothing clips at canvas boundaries.
- Expected frame count, durations and loop behavior survive the real Phaser importer, including restart and pause/resume.
- Transparent edges are clean on light, dark and terrain backgrounds; nearest-neighbor rendering does not introduce blur.
- Faction recolors preserve readable outlines and non-color identity cues.
- Render speed, animation skip and asset choice do not change seeded battle state or consume battle RNG. Animation hit events are presentation cues, not a second damage authority.
- Generation stays within approved calls/cost; every accepted asset has provenance and a review record.

## Future Use

This pipeline could produce original house/faction uniforms, heraldic icons, terrain props and siege effects for a political-fantasy game, or flight poses, beam/impact sheets and transformation visuals for a martial-arts science-fantasy game. That is an art opportunity, not an implementation of diplomacy, morale, ki, flight or transformations. Keep future rulesets separate from faithful FE7 mechanics.

## What Changed in This Review

Only this assessment and project memory were updated. No repository clone, skill installation, credentials inspection, provider request, generation, dependency change or game-code integration was performed.
