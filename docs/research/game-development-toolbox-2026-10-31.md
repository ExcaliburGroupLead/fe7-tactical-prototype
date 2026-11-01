# Game Development Toolbox: Ten Repository Assessment

Reviewed: 2026-10-31. Status: **research/reference only; nothing installed, adopted or executed**.

## Bottom Line

This is a useful set of specialized tools, not every system of a AAA game and not a single compatible stack. For our **FE7 US Eliwood Normal browser prototype**, the most practical additions to evaluate are **Effekseer as an offline effects authoring tool** and **Material Maker as an offline texture authoring tool**. Neither requires replacing Phaser when we consume exported images.

Keep the existing Agent Sprite Forge pilot small. These new references complement it; they do not justify pausing rules fidelity to build a custom engine.

The other repositories primarily address 3D physics, skeletal animation, surface navigation, terrain or geometry. They belong in the future-game reference library until a concrete requirement justifies their integration.

## Evidence and Scope

- Checked all ten canonical primary repositories, their default-branch commit snapshots, READMEs and root licenses; selected official documentation was also inspected for exports and current project location.
- The detailed records below distinguish source-described capabilities from our proposed uses, limits and acceptance checks. These recommendations are not implementation approval.
- Large READMEs were reviewed selectively for architecture, relevant features, platform and licensing statements. No full source, security, transitive-dependency or performance audit was performed.
- No source code, assets or binaries were downloaded into the game, no installers/build scripts were executed, and no game or package configuration was changed.
- Canonical repositories were matched by the supplied names; the t.co redirects are not the durable reference and their redirect behavior was not audited.
- [Machine-readable catalog](game-development-toolbox.catalog.json) stores all ten exact reviewed commits, primary links, components, priorities, caveats and validation proposals.
- [Project memory](../../MEMORY.md) contains the distilled decisions. [Agent Sprite Forge assessment](agent-sprite-forge-2026-10-31.md) and [Game Dev Cheat Sheet research](gamedevcheatsheet-2026-10-31.md) remain complementary references.

## Practical Shortlist

| Priority | Tools | Intended use |
| --- | --- | --- |
| Near-term offline candidates | Effekseer; Material Maker | Original combat-effect frames and textures, imported into the existing renderer. |
| Later procedural content | FastNoise2 | Generate original terrain/biome candidate data or texture variation; constrain and validate it. |
| Future 3D simulation/animation | Jolt Physics; ozz-animation | Physics and skeletal playback for a separately scoped game, not bitmap FE7 units. |
| Future free movement | Recast Navigation | Surface paths and local avoidance, not tactical-grid or unrestricted-flight rules. |
| Future Godot terrain | Terrain3D; Voxel Tools | Select heightfield or volumetric terrain based on the design; do not bundle both by default. |
| Future 3D asset optimization | meshoptimizer | Optimize glTF/mesh data when a 3D pipeline exists and has measured bottlenecks. |
| Defer | The Forge | Native custom-engine program; disproportionate to the present browser prototype. |

## Corrections to the Pitch

1. **Jolt is used by the named games, but is not their entire engine.** Its own README supports the Horizon Forbidden West and Death Stranding 2 claim specifically as a physics/collision library.
2. **Physics does not create authored motion quality.** Poses, animation assets, timing, transitions, camera behavior and input responsiveness still require design and production work.
3. **Navigation is not game AI.** Navmeshes/crowd avoidance do not supply tactical target evaluation, recruitment, objectives, morale or faithful FE7 activation logic.
4. **Huge terrain is not a complete world.** Streaming budgets, world design, persistence, traversal, navigation updates, NPC behavior and content pipelines still need engineering.
5. **The Forge is not Agent Sprite Forge.** The former is a native graphics/platform framework; the latter is an offline sprite-generation/preparation workflow.
6. **The Forge's GitHub page is no longer the whole current upstream story.** It directs release 1.64 onward to [Codeberg](https://codeberg.org/The-Forge/The-Forge). The public snapshot is Apache-2.0, while its README describes console support as separately licensed.
7. **Open source does not mean zero integration or license work.** Preserve required notices; separately inspect third-party components, sample assets, fonts, materials, SDKs and provider-generated inputs. The root licenses alone do not settle every shipped artifact.
8. **This list omits substantial game systems.** Audio, save/load, game-state rules, networking/authority, progression, content editing, UI/accessibility, localization, platform services, packaging and production QA are not collectively solved by these ten links. Some frameworks supply parts, but not the integrated product.

For the relevant primary evidence, see each repository's pinned README and license below. The Forge explicitly lists physics, networking and sound among missing systems.

## Detailed Inventory
### 1. Jolt Physics

[Repository](https://github.com/jrouwe/JoltPhysics) | [Reviewed README](https://github.com/jrouwe/JoltPhysics/blob/9a9a65e6fd62ade874ceb79c6d00286148046f8f/README.md) | [Root license](https://github.com/jrouwe/JoltPhysics/blob/9a9a65e6fd62ade874ceb79c6d00286148046f8f/LICENSE)

- **Category:** Physics library.
- **Root license:** MIT; third-party and asset notices remain separate.
- **Priority:** `future-3d`.
- **Reviewed commit:** `9a9a65e6fd62ade874ceb79c6d00286148046f8f`.
- **Reusable components:** Rigid bodies and continuous collision detection; Primitive, compound, mesh and heightfield shapes; Constraints and motors; Ray/shape casts and sensors; Ragdoll/animation pose mapping; Rigid and virtual character controllers; Vehicles; Soft bodies; Buoyancy; Optional double-precision worlds.

**Source-described behavior:** C++17 physics/collision library. Its README explicitly lists Horizon Forbidden West and Death Stranding 2: On the Beach as users, and links a separate JoltPhysics.js WebAssembly project.

**Current-project fit:** No FE7 rules dependency. A later browser 3D experiment would need a separate binding/runtime and deliberate physics ownership.

**Future use, our recommendation:** Physical debris, knockback, ragdolls, destructible prop motion and collision queries in a separate action or 3D tactics game.

**Limits:** It is a physics subsystem used by those games, not their complete engine. No guarantee of identical simulation across arbitrary builds/platforms; check upstream determinism constraints. Capsule collision and physical motion do not define FE7 movement costs, occupancy or action timing.

**Before adoption:** Prototype fixed-step simulation, collision layers, fast projectiles, pause/resume and representative-device performance. Validate any determinism requirement independently.

**Additional references:** [Reference 1](https://github.com/jrouwe/JoltPhysics.js).

### 2. ozz-animation

[Repository](https://github.com/guillaumeblanc/ozz-animation) | [Reviewed README](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/README.md) | [Root license](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/LICENSE.md)

- **Category:** Skeletal animation runtime/toolchain.
- **Root license:** MIT; third-party and asset notices remain separate.
- **Priority:** `future-3d`.
- **Reviewed commit:** `744eb9d99f606eda849acb0b1204f7a3dc20bca1`.
- **Reusable components:** Animation loading; Pose sampling; Blending; Offline skeleton/clip conversion; Optimized runtime structures; Renderer-agnostic integration; Data-oriented/SIMD processing.

**Source-described behavior:** C++17, 3D skeletal animation library with offline converters. Upstream describes WebAssembly, Linux, macOS and Windows testing; it is renderer- and engine-agnostic.

**Current-project fit:** No direct use for our frame-based 2D sprites. Do not confuse it with Agent Sprite Forge's frame-generation workflow.

**Future use, our recommendation:** Blend locomotion, attacks and stances on authored 3D rigs; reusable presentation foundation for future transformation visuals.

**Limits:** It plays authored skeletal data; it does not generate characters or animations. WASM support is not a drop-in Phaser or Three.js integration. Conversion tools have dependencies beyond the lean runtime; transformation prerequisites/stat changes remain game rules.

**Before adoption:** Load a representative rig, preserve root motion/attachments, blend actions and verify event timing, skinning output and memory/performance.

### 3. Recast Navigation

[Repository](https://github.com/recastnavigation/recastnavigation) | [Reviewed README](https://github.com/recastnavigation/recastnavigation/blob/9f4ce64458dfae86e1239c525ddc219c4e9e06f1/README.md) | [Root license](https://github.com/recastnavigation/recastnavigation/blob/9f4ce64458dfae86e1239c525ddc219c4e9e06f1/License.txt)

- **Category:** Navmesh toolkit.
- **Root license:** Zlib; third-party and asset notices remain separate.
- **Priority:** `future-free-movement`.
- **Reviewed commit:** `9f4ce64458dfae86e1239c525ddc219c4e9e06f1`.
- **Reusable components:** Recast navmesh construction; Detour pathfinding and mesh queries; DetourTileCache tiled mesh/cache support; DetourCrowd movement and avoidance; DebugUtils navigation visualization; RecastDemo integration examples.

**Source-described behavior:** C++ navigation modules generate polygonal navigation surfaces from geometry, query routes and simulate crowd movement/avoidance.

**Current-project fit:** Do not replace our weighted grid search, ally pass-through, enemy blocking or Manhattan attack ranges.

**Future use, our recommendation:** Ground-based overworld navigation, patrol paths and crowd avoidance in a separately specified mode.

**Limits:** Navmesh pathfinding is not strategic AI, FE7 target selection or formation logic. Surface navigation is not a general volumetric solver for unrestricted flight. A browser binding and actual renderer/worker integration would need their own assessment; none was selected.

**Before adoption:** Test agent radius, narrow passages, disconnected islands, dynamic obstacles, streamed tiles and off-mesh transitions; ensure paths cannot cross closed doors.

### 4. Terrain3D

[Repository](https://github.com/TokisanGames/Terrain3D) | [Reviewed README](https://github.com/TokisanGames/Terrain3D/blob/cdcd382cd639f0b043444d7d161f1a6c00d30977/README.md) | [Root license](https://github.com/TokisanGames/Terrain3D/blob/cdcd382cd639f0b043444d7d161f1a6c00d30977/LICENSE.txt)

- **Category:** Godot terrain extension.
- **Root license:** MIT; third-party and asset notices remain separate.
- **Priority:** `future-godot`.
- **Reviewed commit:** `cdcd382cd639f0b043444d7d161f1a6c00d30977`.
- **Reusable components:** Godot 4 GDExtension; Regional heightmap terrain; Terrain mesh LOD; Texture painting and detiling; Sculpting and holes; Color/wetness painting; Foliage instancing and LOD; Heightmap import.

**Source-described behavior:** Godot 4 C++ extension for large editable terrain, texture painting and instanced foliage. README advertises size/LOD limits, not measured performance for our devices.

**Current-project fit:** Not a Phaser extension. Only reconsider for an explicitly approved Godot 3D project or an offline scene-authoring experiment.

**Future use, our recommendation:** Mountains, valleys, roads and outdoor battle regions for a 3D fantasy campaign.

**Limits:** A heightfield is not volumetric terrain: caves/overhangs need other geometry or a voxel approach. Large advertised world dimensions do not establish acceptable streaming, memory or mobile performance. Verify Godot version, extension binaries, renderer and export platform compatibility before adoption.

**Before adoption:** Build one representative terrain region with foliage, collisions and LOD transitions; profile frame time and memory on intended platforms.

### 5. Voxel Tools for Godot

[Repository](https://github.com/Zylann/godot_voxel) | [Reviewed README](https://github.com/Zylann/godot_voxel/blob/045ff9326a32fd10ac6fdac6357b5a098aaf2093/README.md) | [Root license](https://github.com/Zylann/godot_voxel/blob/045ff9326a32fd10ac6fdac6357b5a098aaf2093/LICENSE.md)

- **Category:** Volumetric terrain system.
- **Root license:** MIT; third-party and asset notices remain separate.
- **Priority:** `future-godot`.
- **Reviewed commit:** `045ff9326a32fd10ac6fdac6357b5a098aaf2093`.
- **Reusable components:** Editable volumetric terrain; Chunked meshes and streaming; Blocky terrain/materials; Smooth terrain with Transvoxel LOD; Custom voxel generators; Voxel storage channels; Godot physics/alternate block collisions; Surface instancing.

**Source-described behavior:** Godot 4 C++ module/extension project for editable volumetric terrain, including tunnels/overhangs and paged chunks.

**Current-project fit:** No direct Phaser reuse. Destructible terrain is a new mechanic, not an art-only upgrade to the FE7 reference.

**Future use, our recommendation:** Craters, tunnels, excavation and persistent terrain destruction in a separately designed 3D game.

**Limits:** Verify the module versus extension feature/build matrix for the chosen Godot release. Terrain edits do not automatically solve persistence, multiplayer synchronization, navigation rebuilding or gameplay balance. Third-party components require their own notices. Do not assume all platforms support the same build path.

**Before adoption:** Edit across chunk boundaries; update collisions/navigation; save/reload deltas; stress LOD seams, background work and memory bounds.

### 6. FastNoise2

[Repository](https://github.com/Auburn/FastNoise2) | [Reviewed README](https://github.com/Auburn/FastNoise2/blob/721400f9560831be2fc9790be9b72c44bee7d33f/README.md) | [Root license](https://github.com/Auburn/FastNoise2/blob/721400f9560831be2fc9790be9b72c44bee7d33f/LICENSE)

- **Category:** Procedural noise library/editor.
- **Root license:** MIT; third-party and asset notices remain separate.
- **Priority:** `later-procedural-content`.
- **Reviewed commit:** `721400f9560831be2fc9790be9b72c44bee7d33f`.
- **Reusable components:** Perlin, Simplex, SuperSimplex and Value noise; Cellular noise variants; FBm and ridged fractals; Arithmetic and smooth blend operators; Remap/terrace/domain transforms; Domain warping; 2D/3D/4D sampling and 2D tiling; Serializable node graphs; Visual node editor; SIMD and WASM support.

**Source-described behavior:** C++17 node-based noise library with a visual editor, serialized graph strings, multiple SIMD targets and a WASM editor.

**Current-project fit:** Optional offline texture/terrain variation later. No need to add it to the small handcrafted reference scenario.

**Future use, our recommendation:** Biome masks, elevation fields, terrain variation and procedural region candidates for original campaigns.

**Limits:** Noise is not a playable map generator; connectivity, starting positions, objectives and tactical fairness require explicit constraints. Versioned seeds/graphs and numeric behavior need testing before promising reproducible worlds across builds. FastNoise Lite is separately suggested upstream for simpler needs; neither is automatically selected here.

**Before adoption:** Store seed, graph and version; test tile seams/chunk borders; verify generated objectives remain reachable and outputs satisfy authored constraints.

### 7. Material Maker

[Repository](https://github.com/RodZill4/material-maker) | [Reviewed README](https://github.com/RodZill4/material-maker/blob/7d6daae3c74c09720afe4138ce09699ab3591ce1/README.md) | [Root license](https://github.com/RodZill4/material-maker/blob/7d6daae3c74c09720afe4138ce09699ab3591ce1/LICENSE.md)

- **Category:** Texture/material authoring tool.
- **Root license:** MIT; third-party and asset notices remain separate.
- **Priority:** `near-term-offline-candidate`.
- **Reviewed commit:** `7d6daae3c74c09720afe4138ce09699ab3591ce1`.
- **Reusable components:** Node-based procedural textures; Node-based brushes; 3D model painting; Pattern/noise/filter/transform nodes; Material maps; PNG/EXR export; Engine-specific material exports; Batch command-line export.

**Source-described behavior:** Godot-based authoring application. Official documentation describes exporting PNG material maps, PNG/EXR for Blender, and optional engine-specific files.

**Current-project fit:** Can author original stone, grass, water, road or prop textures offline, then import image outputs without using Godot as our game engine.

**Future use, our recommendation:** Shared procedural material families for environments, armor and props in later 3D games.

**Limits:** Detailed PBR textures are not automatically readable pixel-art tiles; art direction and low-resolution cleanup remain necessary. Check seams, scale and color space; do not add normal/roughness runtime complexity without a renderer need. Check licenses of imported community graphs/textures. Some engine-export documentation uses older terminology; validate versions rather than copying commands.

**Before adoption:** Export a small original texture set; inspect at actual tile scale and nearest-neighbor enlargement, across repeated seams and under tactical overlays.

**Additional references:** [Reference 1](https://rodzill4.github.io/material-maker/doc/export.html); [Reference 2](https://rodzill4.github.io/material-maker/doc/command_line.html).

### 8. Effekseer

[Repository](https://github.com/effekseer/Effekseer) | [Reviewed README](https://github.com/effekseer/Effekseer/blob/b5700082b49bc5f919610880dafddc90211a9a4e/README.md) | [Root license](https://github.com/effekseer/Effekseer/blob/b5700082b49bc5f919610880dafddc90211a9a4e/LICENSE)

- **Category:** Particle effect authoring/runtime.
- **Root license:** MIT; third-party and asset notices remain separate.
- **Priority:** `near-term-offline-candidate`.
- **Reviewed commit:** `b5700082b49bc5f919610880dafddc90211a9a4e`.
- **Reusable components:** Node-based particle effects; Sprites, ribbons, rings, tracks and model rendering; Position/rotation/scale and F-curves; Spawn, force, depth and culling controls; Material editing; Sprite-sheet/individual-frame recording; Alpha and blend/additive recording options; Native and WebGL runtimes.

**Source-described behavior:** Official documentation confirms 2D animation recording and 3D effect runtimes. The recorder supports sheet/sequence export with explicit frame bounds, frequency and transparency modes.

**Current-project fit:** Best first candidate from this list: author one original hit spark or healing effect offline, then import recorded image frames into Phaser.

**Future use, our recommendation:** Spell casts, sword trails, beams, auras, impacts and transformation presentation without making effects authoritative for damage.

**Limits:** A WebGL runtime exists, but its presence is not proof of a plug-and-play Phaser 4 integration. Baked frames cannot preserve arbitrary 3D camera response or all scene-dependent distortion/depth effects. Mixed alpha/additive effects may need separate layers. Check all applicable bundled notices and sample-asset terms. README warns against production use of master; official site lists a released 1.80.8 on review date, while README branch wording still calls 1.8 WIP.

**Before adoption:** Check transparent edges over light/dark terrain, additive layering, frame duration, clipping, flash intensity, pause/skip cleanup and unchanged seeded battle state.

**Additional references:** [Reference 1](https://effekseer.github.io/en/); [Reference 2](https://effekseer.github.io/Help_Tool/en/ToolReference/record.html); [Reference 3](https://effekseer.github.io/Help_Tool/en/ToolReference/index.html).

### 9. The Forge

[Repository](https://github.com/ConfettiFX/The-Forge) | [Reviewed README](https://github.com/ConfettiFX/The-Forge/blob/cd5046893faba2dc7869243873bf01f02a6f0df9/README.md) | [Root license](https://github.com/ConfettiFX/The-Forge/blob/cd5046893faba2dc7869243873bf01f02a6f0df9/LICENSE)

- **Category:** Native cross-platform framework.
- **Root license:** Apache-2.0; third-party and asset notices remain separate.
- **Priority:** `defer-custom-engine`.
- **Reviewed commit:** `cd5046893faba2dc7869243873bf01f02a6f0df9`.
- **Reusable components:** Graphics/platform abstraction; Asynchronous resource loading; ozz-based animation integration; Math and memory utilities; Input/gestures; File-system abstraction; UI and ECS integrations; Shader translation and graphics samples.

**Source-described behavior:** The supplied GitHub README describes native engine-building components and explicitly excludes scene/resource streaming, physics, networking and sound from its provided stack. It points release 1.64 onward to Codeberg.

**Current-project fit:** Do not adopt for this project. It would create a major native/custom-engine effort with no demonstrated benefit for the browser FE7 prototype.

**Future use, our recommendation:** Reference only if a deliberate native engine program later justifies platform and rendering control.

**Limits:** The Forge is unrelated to Agent Sprite Forge. GitHub's public snapshot is Apache-2.0; README says console support requires accreditation and a separate commercial license. Verify current Codeberg source and terms before adoption; this review did not audit the migrated codebase. Not a complete game engine, a browser-first runtime or a substitute for production tooling and game systems.

**Before adoption:** Before any implementation, require an approved engine decision, target-platform build proof, licensing review and staffing/maintenance budget.

**Additional references:** [Reference 1](https://codeberg.org/The-Forge); [Reference 2](https://codeberg.org/The-Forge/The-Forge).

### 10. meshoptimizer

[Repository](https://github.com/zeux/meshoptimizer) | [Reviewed README](https://github.com/zeux/meshoptimizer/blob/f0a684f11ead064e176775c9b796f82a55910e92/README.md) | [Root license](https://github.com/zeux/meshoptimizer/blob/f0a684f11ead064e176775c9b796f82a55910e92/LICENSE.md)

- **Category:** Mesh optimization toolchain.
- **Root license:** MIT; third-party and asset notices remain separate.
- **Priority:** `future-3d-assets`.
- **Reviewed commit:** `f0a684f11ead064e176775c9b796f82a55910e92`.
- **Reusable components:** Indexing/remapping; Vertex cache and fetch optimization; Overdraw optimization; Quantization/filtering; Mesh compression; Attribute-aware simplification; Meshlets/clustering; Efficiency analyzers; gltfpack; JavaScript interfaces for selected algorithms.

**Source-described behavior:** C/C++ mesh optimization library, with selected JavaScript interfaces and gltfpack for optimizing glTF files.

**Current-project fit:** No benefit to current bitmap unit/terrain sprites. It becomes relevant if a separate 3D or glTF asset pipeline is approved.

**Future use, our recommendation:** Reduce 3D download size, mesh complexity and rendering cost for characters, terrain props and environments.

**Limits:** It does not optimize PNG sprite art or solve texture/shader bottlenecks by itself. Simplification/quantization can alter silhouettes, UV seams and skinned deformation; validate visual loss. Compressed assets need a compatible decoder/loader. Render mesh changes should not silently alter collision/navigation data.

**Before adoption:** Measure transfer size, decode time, GPU costs and peak memory on representative assets; compare silhouettes, materials, skinning and loader compatibility.

## Lowest-Risk Experiments

These are proposed tests, not completed work or authorization to install anything.

### Effekseer: One Combat Effect

Create one original hit spark or healing effect in a stable release. Record a small sheet/sequence with explicit bounds and frame sampling, then use those frames in Phaser. Preserve the editable source.

The [recorder documentation](https://effekseer.github.io/Help_Tool/en/ToolReference/record.html) distinguishes transparency modes and separate blend/additive output. Test the effect over both dark and light terrain; do not flatten mixed blend modes and assume the appearance will survive. Verify clipping, timing, pause/restart, reduced effects and overlay readability. Damage still comes from the battle resolver, never a particle collision or duplicate animation event.

The official [Effekseer site](https://effekseer.github.io/en/) lists version 1.80.8 on the review date; the repository warns that master is for development. Select and pin an appropriate stable package when the pilot is approved rather than treating this research commit as the recommended installation.

### Material Maker: One Terrain Family

Author a small original road/stone/grass texture family and export image files. The [export documentation](https://rodzill4.github.io/material-maker/doc/export.html) confirms image output alongside optional engine material files; the latter are unnecessary for our simple 2D import path.

Check tile seams, native-size readability, repeated-pattern visibility, palette consistency, atlas padding and contrast beneath range overlays. Use a controlled low-resolution art pass if procedural detail becomes noisy. These textures must not change the authoritative terrain IDs or movement costs.

### FastNoise2: Constrained Map Candidates

Only after original procedural maps are in scope: generate fields with a saved seed, graph and tool version, then map them into authored terrain categories. A separate validation stage must reject unreachable objectives, blocked starts, unusable doors/bridges and unintended movement exploits. Noise alone does not guarantee a playable battle.

## Future Game Boundaries

For a political-fantasy game, these tools could support landscapes, castle materials, physical props, ground crowds and battlefield effects. They do not implement diplomacy, allegiance, supply, morale, inheritance or campaign economics.

For a martial-arts science-fantasy game, the candidates include Jolt collision/physical reactions, skeletal animation for 3D combat, Effekseer beams/auras, and voxel terrain if persistent destruction is an approved mechanic. They do not define ki costs, power scaling, flight/altitude rules, lock-on targeting or transformation progression. Recast's ground-surface routes are not unrestricted 3D flight paths.

If choosing an established 3D engine later, inspect its existing physics, animation and navigation integration before layering standalone libraries on top. If remaining in a browser, native C++/Godot support does not prove browser integration; evaluate actual bindings and target-device budgets. A new engine decision requires explicit discussion.

## Integration Invariants

- FE7 turn phases, movement costs, occupancy, ranges, combat, durability and action availability remain owned by the pure rules engine and evidence ledger.
- Presentation consumes resolved events. Effects, animation skips, frame rate, physics decoration and camera updates cannot change battle state or consume battle RNG.
- Generated map/terrain art does not determine collision or movement rules implicitly.
- Keep render meshes, physics geometry, navigation surfaces and tactical cells separate wherever they serve different contracts.
- Prefer asset-only adoption first. Add a runtime dependency only after demonstrating a necessary capability and a passing representative-device test.
- Do not build ten abstraction layers in anticipation of these libraries. Preserve the current data-driven rules/content boundaries and add adapters when a real integration is approved.

## Source Maintenance

Every record has an exact default-branch commit, not a promise that this commit is a stable release. Recheck releases, platform compatibility and notices before use. The Forge's migrated Codeberg codebase was not audited here; the new location was confirmed from its GitHub README and Codeberg organization listing.

Record adoption separately: chosen release/commit, dependencies/binding, license obligations, assets/provenance, destination subsystem, measured cost, acceptance fixtures, deviations and approval. At this snapshot all ten entries are **reference candidates**, and all runtime verification fields are false.

