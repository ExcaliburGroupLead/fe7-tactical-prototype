# Project Memory

Last updated: 2026-11-01.

## User Requirements

- Build an original tactical RPG around observable **FE7 / The Blazing Blade, US release, Eliwood Normal** mechanics and interaction flow.
- Original placeholder assets, maps, music and dialogue; do not copy campaign content or original binary code.
- Keep confirmed evidence, inference, unresolved rules and intentional deviations distinct. Ask before approximating uncertain FE7 behavior.
- Long-term separate GoT/DBZ-inspired games may add flight, ki, transformations and different progression. Do not blend these into the FE7 baseline.
- Current project stack is TypeScript/Vite/Phaser with Vitest/Playwright. Consult the actual package versions before implementation.
- The 2026-10-31 request was website research and durable reference capture, not new gameplay implementation.

## FE7 Runtime Validation

- On 2026-10-31 the user authorized testing and learning. FE7 US is now available locally; its SHA-1 matches `c735fdbb9e8abe19e0c6a44708df19acc962e204`.
- Installed mGBA 0.10.5 booted FE7. Repeatable observations use mGBA library source `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`, because macOS accessibility blocked UI automation. No permission settings were changed.
- Current runtime evidence: [findings](docs/reference/fe7-runtime-observations-2026-10-31.md), [23-check manifest](docs/reference/fe7-us-observations.json), [replay/build guide](tools/reference/README.md), and `tests/rules/reference-observations.test.ts`. Two checks establish setup; this is selected mechanics coverage, not full FE7 validation.
- Eliwood Normal Chapter 11 is initialized in an isolated save using FE7's own new-game routine. Progression metadata and controlled RAM changes are logged. Keep normal-input observations distinct from isolated function probes.
- Confirmed sampled cases: pre-commit cancellation; Trade commitment/Back; mounted Rescue/Canto; ordinary melee/range-two forecasts; physical-miss durability; AS 3/4 threshold; last-use break; Aid equality; carrier stat rounding; own-phase Drop ending; AS floor.
- The initial two gaps were fixed on 2026-11-01 with failing-then-passing controller/rules tests: committed foot Trade/Back now ends without rollback, and opted-in rider Rescue enters Canto. See [second-pass findings](docs/reference/fe7-runtime-observations-2026-11-01.md), [30-check manifest](docs/reference/fe7-us-extended-observations.json), `tests/rules/canto.test.ts`, and `npm run reference:observe:extended`.
- Second pass confirms retained Canto movement costs, exact/exceeded budget, post-action cancellation anchor, exhausted Rescue ending, mounted healing-item use and Drop, foot Rescue ending, and a partial Take/Back flow. Canto mapping is explicit per class; only the cavalier reference class is opted in so far. Take is observed but unimplemented, with one pending test. Give and transfer chains remain separate questions.
- Brave last-use exception is now confirmed and implemented: the current two-strike pair finishes even when the first strike breaks the weapon; a later pair cannot start with that broken weapon. One/two/three-use boundary fixtures pass. Double reavers restore the ordinary triangle instead of reversing/doubling it. Isolated probes also cover critical multiplication, effectiveness ordering and physical versus magical miss durability; do not overstate these as complete menu/weapon eligibility tests.
- Forecast multiplier now accounts for durability and Brave pairs. At AS gap four, Brave one/two/three uses shows x2/x2/x4, confirmed through manual FE7 captures; an ordinary one-use weapon shows no follow-up multiplier. Browser component text was verified with an instrumented original-unit fixture and DOM-dispatched clicks, separately from pointer E2E coverage.
- Special item identity is checked through the ROM name getter. Item 56 is Thunder, not Fire; an exploratory mislabel was corrected before publication. ROM function addresses/probes stay in research tools, not our rules implementation.
- Poison/terrain timing remains unresolved. Its stale fixed-three-damage ledger entry was removed. Exact AI, progression, special weapons, full movement/weather/fog and scripted events still need observations.
- On 2026-11-01 the owner explicitly requested including the supplied ROMs in the project's own private GitHub repository. Track only the deliberate copies in `reference-roms/` (FE7 US GBA, FE6 translated ZIP and FE8 US/Australia ZIP), with checksums in its manifest. Keep this repository private; do not put ROMs into browser assets or public releases. Other ROM copies, saves, captures, states and upstream builds remain in ignored `.local-reference/`. Keep FE6/FE8 evidence separate from FE7.
- Vite excludes both `.local-reference/` and `reference-roms/` from watching and file serving. Preserve that isolation when changing dev-server configuration; Git ignore alone does not stop Vite from serving or watching files. Direct requests for the tracked FE7 ROM and FE6 archive returned 403 after this change.
- Latest verification: 23 original plus 30 extended named emulator checks; 85 passing unit/controller tests plus one explicit Take TODO; production build passes with the existing large Phaser bundle warning. Direct desktop rollback and 390 x 844 Chrome viewport combat passed. A controlled mounted-unit browser fixture verified actual Canto/Wait-only/Back/Wait rendering and restored the normal encounter afterward. Playwright still closes its target before navigation; automated and physical-mobile/touch acceptance remain incomplete.
- The stock encounter is unchanged and has no rider or Trade/Rescue/Drop menus. Rules/controller support is not the same as stock UI integration. The Canto browser test used a debugger-injected original-unit fixture, left no permanent test hooks and did not add original FE7 assets.

## Durable References

- [Book-one character art review](assets/got-book-one/index.html): user authorized character approval sheets on 2026-10-31, then requested substantially more depth, all six Stark children (including Jon), their six direwolves, and the Lannister family. User clarified Lannister scope: Tywin, Cersei, Jaime, Tyrion, Kevan, Lancel, Tyrek, Joffrey, Myrcella, Tommen, plus a separate historical Joanna reference. Minor appendix branches are researched references, not part of this artwork batch.
- Current art direction is a proposal: book-based pixel-art model/material boards, expression/costume/equipment boards, and dedicated direwolf anatomy/behavior boards. Approval is pending; no sprites, animation or battles are approved by these sheets. Keep book evidence distinct from costume, palette and wolf-scale choices. The GoT game is the user's first intended new game; keep its assets/rules separate from the FE7 baseline.
- On 2026-11-01 the user requested Arya use daggers like a thief. Add two modest short daggers/sheaths, left-handed action poses and keep Needle as an alternate. This is user-authorized art direction, not a book-one canon claim or approved combat mechanic.
- Add Ned and Catelyn as two-page parent packs inside the Stark gallery. Keep the older standalone Ned sheet as superseded history. Ice uses a plain proposed pommel, not Longclaw’s wolf-head design.
- The expanded artwork scope includes Robert, Stannis, Renly, Selyse and Shireen in the [Baratheon gallery](assets/got-book-one/baratheon-family/index.html); link the existing Cersei/Joffrey/Myrcella/Tommen packs rather than duplicating them. Use book-one roles; explicitly label stable later-book appearance evidence.
- [World design review](assets/got-book-one/world-design/index.html) covers separate Others and wights packs, and civilian/military boards for the North, Vale, Riverlands, Westerlands, Reach, Stormlands, Dorne, Crownlands, Iron Islands and Free Folk. Three original adults per board; regional clothes vary with work, wealth, terrain and employer. No invented canonical uniform or Night King leader. Sources and adaptation boundaries live in `world-design/references/`.
- The expanded review inventory targets 77 current sheets (22 Stark, 21 Lannister, 10 new Baratheon, 24 world). `review/manifest.json` records saved files; galleries display actual image availability. All visual approvals remain pending.
- Built-in image generation supplies art. A minimal pinned Agent Sprite Forge offline core is now vendored under `tools/vendor/agent-sprite-forge/` with its MIT notice; `tools/character-art/inspect_stills.py` performs read-only file/dimension/alpha/color checks. Its API router/global installer are not used.

- [FE7 reevaluation](docs/fe7-reevaluation.md) and [mechanics evidence ledger](src/content/evidenceLedger.ts) remain separate authorities for the reference project.
- [Game Dev Cheat Sheet research](docs/research/gamedevcheatsheet-2026-10-31.md)
- [Searchable component catalog](docs/research/gamedevcheatsheet.catalog.json)
- [47-page coverage manifest](docs/research/gamedevcheatsheet.coverage.json)
- Source: https://gamedevcheatsheet.com/; reviewed 2026-10-31. 27 tools, 13 error articles, 7 supporting pages. Full discovered-page coverage, not runtime verification of every generator/configuration.
- [Agent Sprite Forge assessment](docs/research/agent-sprite-forge-2026-10-31.md): user's fork at https://github.com/ExcaliburGroupLead/agent-sprite-forge, reviewed at commit `5324342fdfab72430f4e9604f3fe427009f8596d` (v0.4.0).
- [Ten-repository game development toolbox](docs/research/game-development-toolbox-2026-10-31.md) and [searchable catalog](docs/research/game-development-toolbox.catalog.json): primary-source assessment with exact reviewed commits, licenses and adoption checks.

## Reuse Decisions

- Best near-term candidates: easing/scoped tweens, action-intent input mappings, touch gesture arbitration, responsive/safe-area layout, color-independent tactical states, audio gain controls, lifecycle cancellation and measured performance checks.
- Later candidates: original particle presets, texture/codec QA, audio asset strategy, profiled pooling, production asset budgets.
- Unity C#, Animator/NavMesh, shader names/keywords and importer settings are references to adapt, not drop-in Phaser components. Do not switch engines because most examples use Unity.
- No FE7 combat formulas, growths, RNG stream, rescue/trade timing or vanilla AI are supplied by this site.
- Grid costs/ranges/occupancy remain tactical rules; Euclidean math, collision layers and NavMesh must not replace them.
- Presentation consumes resolved events; render FPS, skipped animations and effects must not change battle outcomes. Keep cosmetic randomness separate from battle RNG.
- Future flight/ki/transformations need explicit separate rules. Site examples support math/presentation only, not those mechanics.
- Game Dev Cheat Sheet outputs are reusable per that site's terms; it calls generated code MIT-style. This is NOT a blanket MIT license for its prose/design or third-party dependencies. Record provenance and recheck terms before importing.
- Browser-local My Snippets is not durable memory. Keep decisions and adopted outputs in project files.
- No source code/assets were imported and no gameplay changes were made during this review.

## Agent Sprite Forge

- Candidate offline original-art pipeline, not a gameplay engine or a reason to replace Phaser. Not installed, executed or integrated during the 2026-10-31 assessment.
- Useful components: approved master still, sprite-sheet processing, consistent anchors/body scale, palette/color locks, visual QA, measured loops/timing, PNG plus Aseprite-style JSON exports, terrain and prop preparation.
- Recommendation: one original infantry unit's idle/walk pilot before a roster. Test small map-sprite readability and actual Phaser imports; exported event/pivot metadata may need explicit adaptation.
- Upstream limitations: macOS untested; Phaser/editor imports only parse-tested; numeric QA cannot approve identity/anatomy; animation generation can require retakes. HD is default, so request pixel finish explicitly for map sprites.
- Keep generated map navigation and animation hit timing out of the FE7 rules engine. Rendering must not change battle RNG, damage or action legality.
- Code/documentation have an actual MIT license; preserve its notice if reused. Generated art is separately subject to provider/input rights. Do not assume showcase assets or franchise designs are cleared.
- The router treats configured keys as permission and has no default spending caps. Do NOT inherit that policy: obtain a scoped generation request, choose the route and enforce approved call/budget limits before use. Never inspect or expose credentials for a research-only request.
- Prefer a clean pinned checkout and isolated asset-build environment for an eventual approved pilot. No installation, paid generation or global configuration change is authorized merely by this reference.

## Additional Game Development Toolbox

- Evaluated the user's ten-repository list on 2026-10-31. All remain reference candidates; nothing installed, compiled or added to dependencies.
- Closest fit: Effekseer for original effect sheets/sequences, Material Maker for exported texture images. Prefer offline asset output to adding runtime engines; preserve Agent Sprite Forge as the separate character-art candidate.
- FastNoise2: later seeded noise/node-graph generation for original map or texture candidates, with explicit connectivity/objective validation. Noise is not a playable-map specification.
- Future 3D only: Jolt Physics for collision/physical simulation; ozz-animation for authored skeletal playback; Recast/Detour for surface navigation/crowd avoidance; meshoptimizer for mesh/glTF optimization. None replaces FE7 grid rules, strategic AI or bitmap sprites.
- Future Godot terrain: Terrain3D is a heightfield terrain/foliage extension; Zylann's Voxel Tools handles volumetric terrain, caves and edits. Choose based on real requirements; verify engine/build/platform compatibility.
- The Forge is UNRELATED to Agent Sprite Forge. Defer it: native custom-engine scope, not our browser runtime. Its GitHub README directs ongoing development to https://codeberg.org/The-Forge/The-Forge and describes separately licensed console support.
- Root licenses checked: eight MIT projects, Recast Zlib, The Forge Apache-2.0. Third-party components and asset/SDK rights still need their own checks.
- Jolt's own README confirms use in Horizon Forbidden West and Death Stranding 2, but it is their physics subsystem, not their whole engine. The list is a set of building blocks, not every AAA game system.
- For any pilot: pin a stable release, verify actual imports/performance, preserve provenance and notices, and ensure presentation cannot change battle outcomes or RNG. Ask before adopting new mechanics or changing engines.

## Caveats Worth Remembering

- Observed inconsistencies: screen table 41 entries versus 42 in intro; physics-layer labeling versus FAQ. Texture previews are simulated; platform/budget/pricing presets require fresh checks.
- Pooling does not eliminate stale references. Scope timers/callbacks to an effect lease or battle generation.
- Do not follow troubleshooting advice that broadly disables security tools. Diagnose and use narrow approved remediation.
- Validate adopted snippets against official documentation for the installed version, targeted tests and real devices.
- Prioritize the faithful FE7 reference loop. All website applications are recommendations, not approvals or implemented features.

This file is durable project-local memory. It is not evidence of account-wide memory storage or automatic future monitoring.
