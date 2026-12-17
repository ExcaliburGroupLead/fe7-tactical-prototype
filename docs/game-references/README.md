# Game reference directory

A durable, searchable index of owner-shared game repositories and links, plus labeled references from project research.
Last catalog update: 2026-12-17. This directory records 26 repository entries (including an owner fork) and 7 non-repository references. Existing detailed research remains in place and is linked rather than overwritten.

## Search

- Browse this page or use your editor's search across `docs/game-references/`.
- [catalog.json](catalog.json) is the machine-readable index. Search names, tags, use cases, licenses, source links and uncertainty notes.
- From the repository root: `grep -inE 'sprite|animation|GPL|unresolved' docs/game-references/catalog.json`.
- Related detailed catalogs: [ten-repository toolbox](../research/game-development-toolbox.catalog.json) and [Game Dev Cheat Sheet](../research/gamedevcheatsheet.catalog.json).

## Related project research

### Modern Conflict (Tidewater pilot reference)

- [Repository](https://github.com/ahmad-alismail/modern-conflict) at `98195e1d982dd63556bdf9f73baa437b96219613`; [Apache-2.0 license](https://github.com/ahmad-alismail/modern-conflict/blob/98195e1d982dd63556bdf9f73baa437b96219613/LICENSE) and [upstream NOTICE](https://github.com/ahmad-alismail/modern-conflict/blob/98195e1d982dd63556bdf9f73baa437b96219613/NOTICE).
- An isolated Godot encounter reference, not a user-shared link or the original Tidewater campaign. The upstream preset is Windows-only; the browser pilot was a separate adaptation.
- Candidate for checkpoint/reload testing once the original campaign is recovered. No campaign integration or adoption. Check upstream and Godot notices and added-asset attribution before distributing any derived build.

## Repositories

These are repository identities, not blanket integration or licensing approvals. Prior assessments retain their dates and uncertainties. Root code licenses do not automatically cover assets, dependencies, models, voices or generated outputs. Recheck the selected revision before copying, installing or distributing anything.

### Agent Sprite Forge

- Repository: https://github.com/0x0funky/agent-sprite-forge
- License summary: MIT
- What it is: Character-image to sprite-sheet workflow.
- Possible use: Offline sprite QA and approved animation pilot.
- Tags: sprites, animation, art
- Evidence: Prior conversation assessment and existing pinned project integration; upstream not re-audited in this catalog pass.
- Source: https://x.com/wherecall1/status/2117989696110575859
- Caution: Pinned offline subset already used in this project; generation/provider terms and costs are separate. See ../visual-review/README.md.

### Agent Sprite Forge (owner fork)

- Repository: https://github.com/ExcaliburGroupLead/agent-sprite-forge
- License summary: MIT
- What it is: Owner fork previously assessed at 5324342fdfab72430f4e9604f3fe427009f8596d.
- Possible use: Preserve existing pinned provenance.
- Tags: sprites, animation, fork
- Evidence: Existing project research from 2026-10-31.
- Source: https://github.com/ExcaliburGroupLead/agent-sprite-forge
- Caution: Related to upstream 0x0funky/agent-sprite-forge, not a separate engine.

### Blender

- Repository: https://github.com/blender/blender
- License summary: GPL
- What it is: 3D creation suite.
- Possible use: Offline 3D scenes rendered into sprite frames.
- Tags: 3d, sprites, art
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174

### ComfyUI

- Repository: https://github.com/Comfy-Org/ComfyUI
- License summary: GPL-3.0
- What it is: Node-based generative media workflow.
- Possible use: Offline image-generation experiments, not game interface construction.
- Tags: art, generation
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174
- Caution: Models and custom nodes have separate licenses and security considerations.

### Effekseer

- Repository: https://github.com/effekseer/Effekseer
- License summary: MIT
- What it is: Official documentation confirms 2D animation recording and 3D effect runtimes. The recorder supports sheet/sequence export with explicit frame bounds, frequency and transparency modes.
- Possible use: Best first candidate from this list: author one original hit spark or healing effect offline, then import recorded image frames into Phaser.
- Tags: near-term-offline-candidate, Particle effect authoring/runtime
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: b5700082b49bc5f919610880dafddc90211a9a4e.
- Source: https://github.com/effekseer/Effekseer
- Caution: A WebGL runtime exists, but its presence is not proof of a plug-and-play Phaser 4 integration.
- Caution: Baked frames cannot preserve arbitrary 3D camera response or all scene-dependent distortion/depth effects.
- Caution: Mixed alpha/additive effects may need separate layers. Check all applicable bundled notices and sample-asset terms.
- Caution: README warns against production use of master; official site lists a released 1.80.8 on review date, while README branch wording still calls 1.8 WIP.
- Detail: [Effekseer assessment](../research/game-development-toolbox-2026-10-31.md)

### FastNoise2

- Repository: https://github.com/Auburn/FastNoise2
- License summary: MIT
- What it is: C++17 node-based noise library with a visual editor, serialized graph strings, multiple SIMD targets and a WASM editor.
- Possible use: Optional offline texture/terrain variation later. No need to add it to the small handcrafted reference scenario.
- Tags: later-procedural-content, Procedural noise library/editor
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: 721400f9560831be2fc9790be9b72c44bee7d33f.
- Source: https://github.com/Auburn/FastNoise2
- Caution: Noise is not a playable map generator; connectivity, starting positions, objectives and tactical fairness require explicit constraints.
- Caution: Versioned seeds/graphs and numeric behavior need testing before promising reproducible worlds across builds.
- Caution: FastNoise Lite is separately suggested upstream for simpler needs; neither is automatically selected here.
- Detail: [FastNoise2 assessment](../research/game-development-toolbox-2026-10-31.md)

### Godot

- Repository: https://github.com/godotengine/godot
- License summary: MIT
- What it is: 2D and 3D game engine.
- Possible use: Separate future projects; no engine migration approved.
- Tags: engine, 2d, 3d
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174

### Jolt Physics

- Repository: https://github.com/jrouwe/JoltPhysics
- License summary: MIT
- What it is: C++17 physics/collision library. Its README explicitly lists Horizon Forbidden West and Death Stranding 2: On the Beach as users, and links a separate JoltPhysics.js WebAssembly project.
- Possible use: No FE7 rules dependency. A later browser 3D experiment would need a separate binding/runtime and deliberate physics ownership.
- Tags: future-3d, Physics library
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: 9a9a65e6fd62ade874ceb79c6d00286148046f8f.
- Source: https://github.com/jrouwe/JoltPhysics
- Caution: It is a physics subsystem used by those games, not their complete engine.
- Caution: No guarantee of identical simulation across arbitrary builds/platforms; check upstream determinism constraints.
- Caution: Capsule collision and physical motion do not define FE7 movement costs, occupancy or action timing.
- Detail: [Jolt Physics assessment](../research/game-development-toolbox-2026-10-31.md)

### Material Maker

- Repository: https://github.com/RodZill4/material-maker
- License summary: MIT
- What it is: Godot-based authoring application. Official documentation describes exporting PNG material maps, PNG/EXR for Blender, and optional engine-specific files.
- Possible use: Can author original stone, grass, water, road or prop textures offline, then import image outputs without using Godot as our game engine.
- Tags: near-term-offline-candidate, Texture/material authoring tool
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: 7d6daae3c74c09720afe4138ce09699ab3591ce1.
- Source: https://github.com/RodZill4/material-maker
- Caution: Detailed PBR textures are not automatically readable pixel-art tiles; art direction and low-resolution cleanup remain necessary.
- Caution: Check seams, scale and color space; do not add normal/roughness runtime complexity without a renderer need.
- Caution: Check licenses of imported community graphs/textures. Some engine-export documentation uses older terminology; validate versions rather than copying commands.
- Detail: [Material Maker assessment](../research/game-development-toolbox-2026-10-31.md)

### meshoptimizer

- Repository: https://github.com/zeux/meshoptimizer
- License summary: MIT
- What it is: C/C++ mesh optimization library, with selected JavaScript interfaces and gltfpack for optimizing glTF files.
- Possible use: No benefit to current bitmap unit/terrain sprites. It becomes relevant if a separate 3D or glTF asset pipeline is approved.
- Tags: future-3d-assets, Mesh optimization toolchain
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: f0a684f11ead064e176775c9b796f82a55910e92.
- Source: https://github.com/zeux/meshoptimizer
- Caution: It does not optimize PNG sprite art or solve texture/shader bottlenecks by itself.
- Caution: Simplification/quantization can alter silhouettes, UV seams and skinned deformation; validate visual loss.
- Caution: Compressed assets need a compatible decoder/loader. Render mesh changes should not silently alter collision/navigation data.
- Detail: [meshoptimizer assessment](../research/game-development-toolbox-2026-10-31.md)

### Mindustry

- Repository: https://github.com/Anuken/Mindustry
- License summary: GPLv3
- What it is: Java factory, tower-defense and RTS game.
- Possible use: Study versioned saves, unit definitions and separation of rules from visuals.
- Tags: architecture, saves, rts
- Evidence: Prior conversation source assessment from 2026-11-05; not re-audited here.
- Source: https://x.com/songsong/status/2118154759521878509
- Caution: Study patterns and independently implement; copying GPL code creates distribution obligations.

### OpenVoice

- Repository: https://github.com/myshell-ai/OpenVoice
- License summary: MIT (V1 and V2)
- What it is: Voice cloning toolkit.
- Possible use: Only consented original voice experiments.
- Tags: voice, audio
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174
- Caution: Voice consent and input/model rights require separate review.

### ozz-animation

- Repository: https://github.com/guillaumeblanc/ozz-animation
- License summary: MIT
- What it is: C++17, 3D skeletal animation library with offline converters. Upstream describes WebAssembly, Linux, macOS and Windows testing; it is renderer- and engine-agnostic.
- Possible use: No direct use for our frame-based 2D sprites. Do not confuse it with Agent Sprite Forge's frame-generation workflow.
- Tags: future-3d, Skeletal animation runtime/toolchain
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: 744eb9d99f606eda849acb0b1204f7a3dc20bca1.
- Source: https://github.com/guillaumeblanc/ozz-animation
- Caution: It plays authored skeletal data; it does not generate characters or animations.
- Caution: WASM support is not a drop-in Phaser or Three.js integration.
- Caution: Conversion tools have dependencies beyond the lean runtime; transformation prerequisites/stat changes remain game rules.
- Detail: [ozz-animation assessment](../research/game-development-toolbox-2026-10-31.md)

### PixelFX

- Repository: https://github.com/patch-gg/pixelfx
- License summary: MIT; gallery font excluded
- What it is: Pixel-art combat effects and sprite-sheet export.
- Possible use: Candidate sword and frost effects for the visual branch.
- Tags: effects, pixel-art, animation
- Evidence: Prior conversation source assessment from 2026-11-03; mapping uncertainty retained.
- Source: https://x.com/songsong/status/2117424693452136731
- Caution: Repo identification from indexed description was tentative; direct X-link mapping remains unverified. Preserve notices and excluded-font terms.

### PokéAPI Sprites

- Repository: https://github.com/PokeAPI/sprites
- License summary: CC0 1.0 repository statement, with an express image-copyright notice for The Pokémon Company. This is not blanket permission to reuse Pokémon art or branding.
- What it is: A downloadable Pokémon sprite collection with default front/back, female and shiny PNG variants, generation-specific art, Dream World SVGs, official-artwork PNGs and Showdown GIFs.
- Possible use: The owner's **future Pokémon x Fire Emblem** concept: roster/selection portraits, variant indexing and front/back battle presentation. Tactical-map directions and walk/attack/hurt/defeat coverage need separate assessment. Keep this future idea separate from the current FE7 baseline and GoT release.
- Tags: pokemon, pokémon, fire-emblem, future-pokemon-x-fire-emblem, sprites, portraits, battle-animation, png, svg, gif, asset-rights
- Evidence: Post/thread retrieved on 2026-11-07. The independently verified [README](https://github.com/PokeAPI/sprites/blob/1b3b7c0a538dd2226ae08d0d2f8955125075bbd4/README.md) and [license](https://github.com/PokeAPI/sprites/blob/1b3b7c0a538dd2226ae08d0d2f8955125075bbd4/LICENCE.txt) are pinned at `1b3b7c0a538dd2226ae08d0d2f8955125075bbd4`. No installation, execution or asset import.
- Source: https://x.com/dextune/status/2119097545620410461
- Thread link: https://x.com/dextune/status/2119097545981042942
- Unresolved link: The thread names https://github.com/dextune/pokeapi-sprites, which returned 404 through both GitHub API and webpage retrieval. Its relationship to PokeAPI/sprites is unverified; do not describe it as a verified fork or usable download.
- Media limit: Retrieval returned no image/media URLs. No attached media was visually inspected; absence of media in the response is not proof that the post has none.
- Caution: The README credits Smogon's custom B&W-style sprites for Pokémon IDs above 650 and other contributors. Individual provenance and rights still need review before reuse or distribution.
- Caution: Styles and dimensions vary. Species/form completeness, tactical animation coverage and engine-ready timing were not audited.

### Recast Navigation

- Repository: https://github.com/recastnavigation/recastnavigation
- License summary: Zlib
- What it is: C++ navigation modules generate polygonal navigation surfaces from geometry, query routes and simulate crowd movement/avoidance.
- Possible use: Do not replace our weighted grid search, ally pass-through, enemy blocking or Manhattan attack ranges.
- Tags: future-free-movement, Navmesh toolkit
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: 9f4ce64458dfae86e1239c525ddc219c4e9e06f1.
- Source: https://github.com/recastnavigation/recastnavigation
- Caution: Navmesh pathfinding is not strategic AI, FE7 target selection or formation logic.
- Caution: Surface navigation is not a general volumetric solver for unrestricted flight.
- Caution: A browser binding and actual renderer/worker integration would need their own assessment; none was selected.
- Detail: [Recast Navigation assessment](../research/game-development-toolbox-2026-10-31.md)

### Ren'Py

- Repository: https://github.com/renpy/renpy
- License summary: Mostly MIT; dependencies have additional licenses
- What it is: Visual novel engine.
- Possible use: Study branching dialogue and narrative presentation; not a tactics engine replacement.
- Tags: dialogue, narrative
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174

### RVC

- Repository: https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI
- License summary: MIT
- What it is: Retrieval-based voice conversion.
- Possible use: Only consented original voice processing.
- Tags: voice, audio
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174
- Caution: Review each voice model and obtain speaker consent; code license does not grant voice rights.

### Stable Baselines3

- Repository: https://github.com/DLR-RM/stable-baselines3
- License summary: MIT
- What it is: Reinforcement-learning algorithms.
- Possible use: Future explicitly scoped AI research, not default tactical rules.
- Tags: ai, reinforcement-learning
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174

### Terrain3D

- Repository: https://github.com/TokisanGames/Terrain3D
- License summary: MIT
- What it is: Godot 4 C++ extension for large editable terrain, texture painting and instanced foliage. README advertises size/LOD limits, not measured performance for our devices.
- Possible use: Not a Phaser extension. Only reconsider for an explicitly approved Godot 3D project or an offline scene-authoring experiment.
- Tags: future-godot, Godot terrain extension
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: cdcd382cd639f0b043444d7d161f1a6c00d30977.
- Source: https://github.com/TokisanGames/Terrain3D
- Caution: A heightfield is not volumetric terrain: caves/overhangs need other geometry or a voxel approach.
- Caution: Large advertised world dimensions do not establish acceptable streaming, memory or mobile performance.
- Caution: Verify Godot version, extension binaries, renderer and export platform compatibility before adoption.
- Detail: [Terrain3D assessment](../research/game-development-toolbox-2026-10-31.md)

### The Forge

- Repository: https://github.com/ConfettiFX/The-Forge
- License summary: Apache-2.0
- What it is: The supplied GitHub README describes native engine-building components and explicitly excludes scene/resource streaming, physics, networking and sound from its provided stack. It points release 1.64 onward to Codeberg.
- Possible use: Do not adopt for this project. It would create a major native/custom-engine effort with no demonstrated benefit for the browser FE7 prototype.
- Tags: defer-custom-engine, Native cross-platform framework
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: cd5046893faba2dc7869243873bf01f02a6f0df9.
- Source: https://github.com/ConfettiFX/The-Forge
- Caution: The Forge is unrelated to Agent Sprite Forge.
- Caution: GitHub's public snapshot is Apache-2.0; README says console support requires accreditation and a separate commercial license.
- Caution: Verify current Codeberg source and terms before adoption; this review did not audit the migrated codebase.
- Caution: Not a complete game engine, a browser-first runtime or a substitute for production tooling and game systems.
- Detail: [The Forge assessment](../research/game-development-toolbox-2026-10-31.md)

### TripoSR

- Repository: https://github.com/VAST-AI-Research/TripoSR
- License summary: MIT
- What it is: Single-image 3D reconstruction.
- Possible use: Offline prop prototypes, with topology and rights review.
- Tags: 3d, assets
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174

### Unity ML-Agents

- Repository: https://github.com/Unity-Technologies/ml-agents
- License summary: Apache-2.0
- What it is: Learning-agent toolkit for Unity.
- Possible use: Future Unity experiments; not drop-in Phaser AI.
- Tags: ai, unity
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174

### Voxel Tools for Godot

- Repository: https://github.com/Zylann/godot_voxel
- License summary: MIT
- What it is: Godot 4 C++ module/extension project for editable volumetric terrain, including tunnels/overhangs and paged chunks.
- Possible use: No direct Phaser reuse. Destructible terrain is a new mechanic, not an art-only upgrade to the FE7 reference.
- Tags: future-godot, Volumetric terrain system
- Evidence: Existing pinned primary-source review; not re-audited in this catalog pass. Pinned revision: 045ff9326a32fd10ac6fdac6357b5a098aaf2093.
- Source: https://github.com/Zylann/godot_voxel
- Caution: Verify the module versus extension feature/build matrix for the chosen Godot release.
- Caution: Terrain edits do not automatically solve persistence, multiplayer synchronization, navigation rebuilding or gameplay balance.
- Caution: Third-party components require their own notices. Do not assume all platforms support the same build path.
- Detail: [Voxel Tools for Godot assessment](../research/game-development-toolbox-2026-10-31.md)

### Whisper

- Repository: https://github.com/openai/whisper
- License summary: MIT
- What it is: Speech recognition.
- Possible use: Transcription, subtitle preparation and dialogue workflow.
- Tags: audio, transcription
- Evidence: Source-based research reported on 2026-11-06; not installed or runtime tested.
- Source: https://x.com/roundtablespace/status/2118519989041029174

## References without verified repositories

Do not fabricate a repository or infer a permissive license from a public demo or social post.

### Craftpix Freebies

- Source: https://x.com/songsong/status/2116861427415908531
- Status: reference-site; license: Freebie Products terms; not open-source code.
- Previously researched 2D art source.
- Possible use: Authorized deterministic asset assembly only after provenance/terms review.
- Existing detail: ../research/craftpix-assets-2026-11-01.md. Source-art resale/reusable-art export restricted; recorded AI clause prohibits training/developing/testing/improving AI systems with these assets/derivatives. Do not send assets to generative tools.

### Game Dev Cheat Sheet

- Source: https://gamedevcheatsheet.com/
- Status: reference-site; license: Site-specific terms; not a blanket MIT license.
- Previously researched game-development reference site.
- Possible use: Search the existing component catalog for rendering, input and lifecycle ideas.
- Existing detail: ../research/gamedevcheatsheet-2026-10-31.md and ../research/gamedevcheatsheet.catalog.json. Generated snippets and third-party dependencies need their own terms checks.

### Sprite Fusion Pixel Art Generator (Hugo Duprez shared post)

- Sources: [Original X post](https://x.com/hugoduprez/status/2118383938871664784) · [Official generator](https://www.spritefusion.com/pixel-art-generator).
- Evidence: The November 5, 2026 Dot reply identified the product. The official page confirms the service; the original X media was not independently reverified.
- Status: Hosted reference only. No generator repository or open-source license verified. Pixel Snapper is a separate tool, not the generator's source repository.
- Possible use: Reference for art workflow research only; no adoption, upload or generation approved.
- Caution: The [service terms](https://www.spritefusion.com/terms) require rights to uploads and allow eligible free or promotional outputs to appear in the gallery. Paid gallery privacy is not offline processing; the [privacy policy](https://www.spritefusion.com/privacy) notes that direct output links may be accessible to anyone who has them.

### SpriteCook sprite stacking guide

- Source: https://www.spritecook.ai/blog/sprite-stacking-pixel-art (shared 2026-11-17).
- Status: reference-site; rights: Article and example asset reuse rights not assessed.
- Explains how to render offset pixel-art slices to give props apparent 3D volume.
- Possible use: Reference for a reusable tactical RPG presentation layer, independent of combat, movement and turn rules.
- Tags: pixel art, rendering, sprite stacking, tactical RPG.
- Related implementation: [Sprite Stacking Renderer draft PR](https://github.com/ExcaliburGroupLead/Experiments-/pull/13), not integrated into the game.
- Evidence: Article reviewed 2026-11-19. Standalone renderer review on 2026-11-27: 59 Node tests, Chromium desktop and 390 px emulated touch, and exact-pixel checks for authored PNG import. The pinned benchmark measured about 60 callback FPS through 50 props and 52.6 at 100 on its test host; no physical-device or GoT integration result. [Pinned standalone review and benchmark](https://github.com/ExcaliburGroupLead/Experiments-/blob/92ec516f30f77b18316610531f0e52210e1db7c5/packages/sprite-stack/docs/review/README.md).

### Willowmere

- Source: https://x.com/zer0point_eth/status/2118636210474119276 ; https://willowmere-nu.vercel.app/
- Status: repository-unresolved; license: Unknown.
- Cozy browser 3D pixel-art game. The creator describes code-generated visuals in HTML and JavaScript, iterating on each visual element separately, and a separate art and animation pass. The rendering library is unverified.
- Evidence: Original source review on 2026-11-06; creator's post linking the exact demo checked 2026-11-29. Not installed or runtime tested. [Creator's write-up](https://www.reddit.com/r/ClaudeCode/comments/1wxhftq/i_let_opus_55_iterate_on_this_cozy_3d_pixel_art/).
- Possible use: Study visual presentation only until repository and asset permissions are verified.
- Demo: https://willowmere-nu.vercel.app/ . No verified source repository or license.

### Starwatch

- Repository and license: Unverified.
- Reference: Browser tower defense game shared as a visual quality benchmark. The creator describes concept images, 3D asset work in Blender and Tripo, and separate sound effects.
- Possible use: Study lighting, silhouettes, smoke and effects readability; treat asset creation and scene polish as distinct steps.
- Tags: browser, visual-reference, lighting, asset-workflow, tower-defense
- Evidence: Kevin Ngo’s original post and production replies; not a source or license audit.
- Sources: [Creator post](https://x.com/kevin_t_ngo/status/2125706215699460335) · [Browser demo](https://starwatch-game.vercel.app/)
- Project application: [Forest encounter visual lab](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/42353bdd4241cd6cb1c34ae13bbd69edfec209c1/docs/visual-review/encounter-visual-lab.md).
- Caution: No verified repository or license. Study presentation only; do not reuse assets or code.

### Sumi Washi developer panel

- Repository and license: Unverified.
- Reference: Developer-panel demonstration from Sumi Washi, a game-jam action roguelike. The panel exposes live camera, filter, lighting and encounter controls.
- Possible use: Use live tuning and repeatable reset to compare treatments under the same scene conditions.
- Tags: dev-panel, live-tuning, repeatable-reset, visual-iteration, lighting
- Evidence: Shared developer-panel post and creator Joe’s OpenGame Jam prototype announcement.
- Sources: [Shared panel](https://x.com/beyondtheboxcn/status/2125907432581026278) · [Creator’s prototype post](https://x.com/kurorosage/status/2124855502827897310)
- Project application: [Forest encounter visual lab](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/blob/42353bdd4241cd6cb1c34ae13bbd69edfec209c1/docs/visual-review/encounter-visual-lab.md).
- Caution: No verified repository, license or playable release. Workflow reference, not an adoption decision.

## Add or update an entry

1. Capture every new game repo/link when received, including an unresolved social post. Preserve its source URL, date, name if known, and what is actually verified. Strip tracking parameters, not meaningful identifiers.
2. Deduplicate by canonical repository URL. Keep owner forks explicit, and add multiple source URLs to an existing entry rather than duplicating it. A list post should produce one entry per verified repository; preserve unresolved items without guessing.
3. Edit `catalog.json` and the matching section of this README together. Required fields follow existing entries: stable id, name, kind, repository_url (null if unknown), source_urls, dates, reviewed_commit (null if unpinned), license and evidence source, evidence, summary, possible_use, tags, status, notes. The license_source may be the repository landing page when no exact license path was verified; it is not proof of an audited license file.
4. Distinguish suggestions from implemented features. Record pinned commits, actual checks and adoption state. Do not erase historical review dates; change reviewed_on only when a fresh review occurs. Unknown means unknown, not unlicensed or free to use.
5. Before adoption, verify the current official repository, version, license text, dependencies and asset/model rights. Keep generated art/provider terms and voice consent separate. Preserve notices. Do not change engines or gameplay rules just because a reference exists.
6. Follow AGENTS.md: inspect the latest remote head, preserve concurrent work, commit and push every update to the active feature branch, verify it remotely, and update the existing PR handoff. Keep the repository private. This directory does not authorize installs, spending, uploads, merging or deployment.

## Catalog-pass validation and limits

- JSON parses; ids and canonical repository URLs are unique; all 33 entries have required fields, source URLs, explicit evidence and license summaries. README includes every entry.
- This is a documentation/index change. Game runtime, dependency, browser and build suites were not rerun. No upstream code, art, models or binaries were copied or installed.
- Next research gaps: resolve the DEXTUNE mirror link and selected Pokémon asset rights/animation coverage before adoption; independently verify the Hugo Duprez post media if needed; find a verified Willowmere repository/license if the author publishes one; confirm PixelFX's original-post mapping. Existing research dates are preserved, not represented as new audits.
