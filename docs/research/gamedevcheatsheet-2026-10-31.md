# Game Dev Cheat Sheet: Reuse and Mechanics Reference

Reviewed: 2026-10-31. Project baseline: **FE7 / The Blazing Blade, US release, Eliwood Normal**.

## Findings

[Game Dev Cheat Sheet](https://gamedevcheatsheet.com/) is primarily a Unity-oriented collection of generators, calculators, API references and troubleshooting guides. It is not a tactical RPG engine, an art/music pack or evidence for original FE7 rules.

The bounded crawl retrieved **47 pages: 27 tools, 13 error articles and 7 supporting pages**, all returning HTTP 200. Every discovered internal non-anchor page was fetched. The full inventory is below; the machine-readable catalog and coverage manifest sit alongside this report.

This is exhaustive for discovered pages and their named reference topics in this snapshot, not every possible generator setting, unlinked page or external dependency. Rendered content was reviewed; interactive controls, generated programs, exports and device claims were not runtime-tested. No game implementation was changed.

### Evidence labels

- **Observed:** the site offers or describes this item. This does not establish correctness.
- **Recommendation:** the FE7/future-game uses, priorities and validation checks below are our synthesis.
- **Unresolved:** actual runtime compatibility, target-device performance and chosen configurations remain to be tested.
- **Not supplied:** FE7 formulas, RNG sequence, growth/experience, rescue/trade timing, chapter scripting and exact enemy AI. Keep those in the FE7 evidence ledger.

### Where to look

- [Searchable catalog](gamedevcheatsheet.catalog.json): one record per tool, error article and supporting page; named subcomponents, priorities, caveats and test proposals.
- [Coverage manifest](gamedevcheatsheet.coverage.json): all 47 URLs, HTTP status, retrieval date and review boundaries.
- [Project memory](../../MEMORY.md): concise decisions and reminders.
- [Existing FE7 reevaluation](../fe7-reevaluation.md): separate mechanics evidence, including the reverse-engineering work. This cheat sheet does not supersede it.

## Reuse Terms

The [terms](https://gamedevcheatsheet.com/terms), dated 22 April 2026, permit personal/commercial use of generated outputs and describe generated code as **MIT-style**, without required attribution. That is the publisher's wording, not a verified SPDX license for the whole website.

The site's prose, interface and design remain its content; any underlying public repository has its own license. Referenced libraries, engines and assets have independent terms. We have saved summaries and links, not mirrored articles or copied a codebase. Before importing an output, record its source, retrieval date, configuration, applicable terms and modifications. Check downloadable-asset terms at adoption, including the compression card.

[My Snippets](https://gamedevcheatsheet.com/my-snippets) is browser-local convenience storage, not durable team memory. This repository is the durable record. The [privacy policy](https://gamedevcheatsheet.com/privacy) and relevant tools describe local-only processing; this review did not audit network behavior.

## Recommended Priorities

1. **Reference loop first:** preserve the pure rules engine, deterministic battle RNG and FE7 evidence fixtures. Borrow no combat or AI rules from this website.
2. **Interaction and clarity:** action-intent input mapping, safe-area layouts, touch arbitration, color-independent faction/action states and cancellation-safe animation.
3. **Presentation:** scoped tweens, damage/HP feedback, original sound mixing and conservative particle effects, all driven by resolved events.
4. **Measure before optimizing:** device tests, frame-time traces, bundle/texture/audio measurements; pool only proven hot allocations.
5. **Separate future designs:** evaluate free movement, physics, flight, ki, transformations and multiplayer only after the reference game works and the user approves their rules.

No recommendation here authorizes an engine switch, new dependency, approximate FE7 mechanic or future-game feature.

## Mechanics and Interaction Opportunities

These are **our proposed applications** of the linked tools, not finished systems supplied by the site.

| Candidate | Supporting references | Useful behavior and boundary |
| --- | --- | --- |
| Select, confirm, cancel, inspect, cycle unit | [Input](https://gamedevcheatsheet.com/input-mapping), [touch](https://gamedevcheatsheet.com/touch-input) | One intent path across devices; preserve FE7 action/cancel legality. |
| Board pan/zoom and touch navigation | [Touch](https://gamedevcheatsheet.com/touch-input), [math](https://gamedevcheatsheet.com/game-maths) | Distinguish gestures from taps; camera movement never commits an action. |
| Movement/path playback | [Easing](https://gamedevcheatsheet.com/easing), [tweens](https://gamedevcheatsheet.com/dotween-reference) | Animate an already-legal grid path. Visual interpolation cannot change movement cost or occupancy. |
| Health, durability and future resource gauges | [Tweens](https://gamedevcheatsheet.com/dotween-reference), [layout](https://gamedevcheatsheet.com/ui-anchoring) | Display resolved values with bounded interpolation; do not infer ki/durability formulas from gauge examples. |
| Hits, misses, criticals and defeat feedback | [Particles](https://gamedevcheatsheet.com/particle-presets), [audio](https://gamedevcheatsheet.com/audio-settings) | Play original effects after resolution. Effects cannot decide damage, trigger extra hits or hide forecasts. |
| Dialogue and event presentation | [Typewriter/sequence recipes](https://gamedevcheatsheet.com/dotween-reference), [async](https://gamedevcheatsheet.com/coroutine-vs-async) | Original text, skip/reveal and scoped sequence cancellation. Recruitment/objective rules still require their own specification. |
| Accessible tactical overlays | [Palette](https://gamedevcheatsheet.com/colour-palette), [screens](https://gamedevcheatsheet.com/screen-reference) | Redundant shape/icon/text signals; color simulation supplements, not replaces, accessibility testing. |
| Free-moving overworld patrol or retreat | [NavMesh](https://gamedevcheatsheet.com/navmesh) | Future optional navigation mode, not a substitute for FE7 enemy activation/target choice. |
| Directional cones and beams | [Dot product/angles](https://gamedevcheatsheet.com/game-maths) | Future targeting geometry; explicitly choose blocking, edge inclusion, range and friendly-fire rules. |
| Radial areas and splash effects | [Circle/AABB math](https://gamedevcheatsheet.com/game-maths), [particles](https://gamedevcheatsheet.com/particle-presets) | Choose diamond/grid/circle geometry in the new ruleset; particle radius is not damage radius. |
| Ricochet or knockback | [Reflection/vectors](https://gamedevcheatsheet.com/game-maths), [layers](https://gamedevcheatsheet.com/physics-layers) | Future collision behavior; decide terrain collisions, edge handling, damage and turn costs separately. |
| Flight and altitude | [Vectors](https://gamedevcheatsheet.com/game-maths), [layers](https://gamedevcheatsheet.com/physics-layers) | Foundation for a new movement profile; define altitude, landing, terrain bypass and target reach. NavMesh is not a 3D flight solver. |
| Ki attacks and charging | [Gauges/timelines](https://gamedevcheatsheet.com/dotween-reference), [audio gain](https://gamedevcheatsheet.com/audio-calculator), [effects](https://gamedevcheatsheet.com/particle-presets) | Feedback only. Costs, regeneration, charge duration, interruption and resource caps need a separate design. |
| Transformations and stances | [Animation states](https://gamedevcheatsheet.com/animator), [shader properties](https://gamedevcheatsheet.com/shader-properties) | Visual state change; prerequisites, duration, stacking, stat changes and reversibility are not supplied. |
| Torches, weather and terrain atmosphere | [Particle presets](https://gamedevcheatsheet.com/particle-presets), [audio categories](https://gamedevcheatsheet.com/audio-settings) | Useful for a GoT-inspired setting. Visual rain/fire must not silently introduce movement, damage or vision rules. |
| Stealth/detection candidates | [Angles/dot product](https://gamedevcheatsheet.com/game-maths), [masks](https://gamedevcheatsheet.com/physics-layers) | Possible future line/cone tests; no supplied stealth system, fog-of-war specification or FE7 observation. |
| Surface-aware steps and ambience | [Audio](https://gamedevcheatsheet.com/audio-settings) | Original variations selected on actual step events; separate cosmetic RNG and mixer buses. |
| Multiplayer/replay/reconnect | [Bandwidth](https://gamedevcheatsheet.com/tick-rate), [hosting](https://gamedevcheatsheet.com/ccu-estimator) | Budget inputs only. An authoritative command protocol, state hashes and reconnect rules remain to be designed. |
| Achievements, saves and interruption recovery | [Platforms](https://gamedevcheatsheet.com/platform-capabilities) | Checklist for future adapters; no persistence implementation or service entitlement is supplied. |

Political intrigue, houses/factions, supply, morale, diplomacy, territory ownership and campaign economies may suit a GoT-inspired game, but this site does **not** provide those systems. Likewise it does not provide Dragon Ball combat balance, power scaling or transformation progression. Keep these as separate design questions, not recovered mechanics.

## Validation Before Adoption

| Scenario | Expected result |
| --- | --- |
| Same seeded battle at several render rates, with effects enabled/disabled | Identical rules state, RNG consumption and combat outcomes. |
| Skip an attack animation halfway through | Each resolved event applies once; HP/durability/death match unskipped playback. |
| Restart during enemy delay, dialogue or tween | Old callbacks cannot mutate the new battle; listeners/timers are released. |
| Drag or pinch over an attack target | Camera responds, but no attack or move is committed. |
| Cancel at movement/action/forecast stages using pointer, keyboard and controller | Each device reaches the same permitted prior state defined by FE7 evidence. |
| Small viewport, large text, landscape rotation, DPR/zoom changes | Commands and forecast remain readable; rendered and clicked tiles agree. |
| Grayscale and simulated color-vision deficiencies | Factions, selection, exhausted units and legal target states remain distinguishable without color alone. |
| Two pooled effects reuse a slot before the first timer fires | Old timer cannot release the new effect; state and callbacks do not leak. |
| Mute at zero, restore volume and overlap many effects | No invalid gain/log values, unintended unmute, clipping or RNG changes. |
| Real encoded texture on unsupported GPU format | Verified fallback loads; alpha edges/text remain readable. |
| Production build and fresh checkout | All original assets load; no dev-only shader, path or dependency assumptions. |
| Future flight/beam/transform rule prototype | New rule fixtures explicitly define boundaries; original FE7 fixtures still pass unchanged. |

These are proposed tests, not claims that tests were run or that the current application already supports the features.

## Accuracy and Safety Flags

- The [changelog](https://gamedevcheatsheet.com/changelog) records a 21 October 2026 accuracy pass. Refresh the relevant page and official engine/library documentation before adoption.
- [Physics layers](https://gamedevcheatsheet.com/physics-layers): editor built-in-layer labeling and FAQ user-layer count need version reconciliation.
- [Screen reference](https://gamedevcheatsheet.com/screen-reference): 41 observed table entries versus 42 in introductory copy.
- [Texture previews](https://gamedevcheatsheet.com/texture-compression) are simulations. Format/alpha/support tables are not encoder or browser tests.
- [Audio settings](https://gamedevcheatsheet.com/audio-settings) mix categorical mono advice with content-dependent exceptions; do not interpret the footsteps description as an instruction to play a sound every frame.
- [Destroyed-reference guidance](https://gamedevcheatsheet.com/errors/missingreferenceexception): pooling is not a guarantee against stale references or reuse races.
- [Burst troubleshooting](https://gamedevcheatsheet.com/errors/unexpected-error-in-burst-compilation) includes security-disabling/exclusion advice. We do not adopt that recommendation. Diagnose trusted toolchains and use narrow, approved remediation instead.
- Platform support, hardware budgets, cloud pricing, quotas, frame budgets and codec settings are context-dependent, not production guarantees.

## Adoption Ledger

All entries currently have **candidate/reference** status. Nothing was imported or approved for implementation by this review.

When adopting an item, record: item ID; destination subsystem; engine/package versions; source URL/date; generated configuration if any; applicable terms; evidence status; implementation decision; validation fixture; measured result; FE7 deviation (normally none); approval if a rule differs; review trigger.

For uncertain behavior, ask before substituting an approximation. Keep Unity-specific pointers as references rather than adding a generalized engine framework prematurely.

## Full Tool Inventory

Priority `now` means useful to current work, not already implemented. `later` requires a demonstrated need. `engine-specific` is a bookmark, not a dependency. `reference` is supporting material.
### 1. Easing functions

[Source](https://gamedevcheatsheet.com/easing) | Priority: `now` | Reuse: `portable-math-and-recipes`

- **Curves:** Linear; Sine In; Sine Out; Sine InOut; Quad In; Quad Out; Quad InOut; Cubic In; Cubic Out; Cubic InOut; Quart In; Quart Out; Quart InOut; Quint In; Quint Out; Quint InOut; Expo In; Expo Out; Expo InOut; Circ In; Circ Out; Circ InOut; Back In; Back Out; Back InOut; Elastic In; Elastic Out; Elastic InOut; Bounce In; Bounce Out; Bounce InOut.
- **Recipes:** Panel slide in; Camera follow; Floating damage; Jump arc; Bounce landing; Button press; Loading spinner; Chest opening.
- **Tools:** Two-curve comparison; Duration control; DOTween export; LeanTween export; AnimationCurve export; Raw C# export; Godot export.

**FE7 application:** Animate cursor, movement paths, menus and resolved damage without changing battle timing or outcomes.

**Future application:** Presentation for leaps, knockback, charge anticipation and transformation reveals; these do not define their rules.

**Cautions:** Overshooting curves are inappropriate for authoritative HP, resources and grid coordinates. Keep cosmetic randomness separate from battle RNG.

**Validation:** At duration zero and normal duration, skip/reduced-motion and cancel paths reach the same final state exactly once; clamp displayed HP.

### 2. DOTween API and recipes

[Source](https://gamedevcheatsheet.com/dotween-reference) | Priority: `now` | Reuse: `port-concepts-not-csharp`

- **Transform APIs:** DOMove; DOLocalMove; DORotate; DOLocalRotate; DOScale; DOJump; DOPunchPosition; DOPunchRotation; DOPunchScale; DOShakePosition; DOShakeRotation; DOShakeScale; DOPath; DOLookAt.
- **Material/sprite:** Material DOColor; Material DOFade; SpriteRenderer DOColor; SpriteRenderer DOFade.
- **UI:** DOAnchorPos; DOSizeDelta; CanvasGroup DOFade; DOFillAmount; DOText.
- **Sequence controls:** Append; Join; AppendInterval; AppendCallback; SetLoops.
- **Modifiers:** Ease; Delay; Loop; OnComplete; OnUpdate; Relative; From; AutoKill; ID; Kill by ID; Kill all.
- **Recipes:** Button press; Health drain; Screen shake; Panel slide; Fade then destroy; Floating damage; TMP typewriter; Idle hover/breathing.

**FE7 application:** Translate scoped timelines into Phaser tweens for forecasts, panels and strike feedback.

**Future application:** Cinematic chains, dialogue reveals, charge-up feedback and character entrances.

**Cautions:** DOTween is a separate Unity dependency with its own terms; not a Phaser plugin. Avoid global kill-all and stale callbacks; visual completion must not apply damage twice.

**Validation:** Restart during a sequence, skip text and cancel a panel transition; no orphaned callbacks or state mutation.

### 3. Animator reference

[Source](https://gamedevcheatsheet.com/animator) | Priority: `later` | Reuse: `state-machine-concepts`

- **Parameters:** SetBool; SetTrigger; SetFloat; SetInteger; ResetTrigger.
- **States:** Play; CrossFade; CrossFadeInFixedTime.
- **Queries:** GetCurrentAnimatorStateInfo; IsInTransition; normalizedTime.
- **Layers:** SetLayerWeight; Layer-index state queries.
- **Composition:** 1D blend tree; 2D blend tree; Avatar masks; Upper/lower body separation; Aim while moving; Carrying; Face animation; Hit reactions.
- **Recipes:** Locomotion blend; Attack to idle; One-shot death completion.

**FE7 application:** Small presentation states such as idle, moving, attacking, hurt and defeated can consume resolved battle events.

**Future application:** Stances and transformation visuals; upper-body aiming during movement for a future 3D game.

**Cautions:** Unity controllers, masks and skeletal blending are not portable files. Animation state is not authoritative tactical state or a transformation rules implementation.

**Validation:** Interrupted attacks and repeated death events cannot duplicate gameplay effects or revive a defeated unit.

### 4. Frame budget calculator

[Source](https://gamedevcheatsheet.com/frame-budget) | Priority: `now` | Reuse: `calculator-and-profiling-checklist`

- **Targets:** 30 FPS; 60 FPS; 90 FPS; 120 FPS; 144 FPS; Custom FPS.
- **Buckets:** Game logic; Physics; Rendering; Audio; UI; Overhead.
- **Profiling topics:** CPU time; GPU time; Draw calls; Overdraw; Batching; Shadows/LOD; Collision filtering; Static/dynamic UI; Allocation/pooling; Voice limits; Cached queries; Event-driven updates.

**FE7 application:** Measure board rendering, overlay changes and input response on desktop/mobile. Frame interval is 1000/FPS milliseconds.

**Future application:** Budget richer particles, animation and larger battles from measured device performance.

**Cautions:** Preset allocations and platform estimates are illustrative, not measured limits. CPU and GPU can overlap; adding percentages is not a complete profiler.

**Validation:** Capture frame-time distributions and worst interactions on target devices; compare with VFX and overlays enabled/disabled.

### 5. Texture compression comparison

[Source](https://gamedevcheatsheet.com/texture-compression) | Priority: `later` | Reuse: `planning-tool-not-encoder`

- **Formats:** ASTC 4x4; ASTC 5x5; ASTC 6x6; ASTC 8x8; ASTC 10x10; ASTC 12x12; ETC2 RGB; ETC2 RGBA; ETC1; BC1/DXT1; BC3/DXT5; BC7; PVRTC 4bpp.
- **Comparison:** One-to-four formats; Bits per pixel; Alpha; Quality; Platform support; Crunch; VRAM sizes 256-4096.

**FE7 application:** Choose texture/atlas delivery only after inspecting original pixel art and UI on actual browser devices.

**Future application:** Larger terrain, portraits and 3D texture sets can use capability-selected formats and fallbacks.

**Cautions:** Preview is simulated, not actual encoder output. Browser GPU format support must be detected; platform tables are not guarantees. BC1 alpha is simplified in the table; check the actual format variant. Count mipmaps, block rounding and copies separately from download bytes.

**Validation:** Encode real assets, inspect alpha and small text, measure downloaded and GPU-resident sizes, and exercise unsupported-format fallback.

### 6. Audio gain calculator

[Source](https://gamedevcheatsheet.com/audio-calculator) | Priority: `now` | Reuse: `portable-math`

- **Conversions:** Linear gain to dB; dB to linear gain; Quadratic volume slider; Inverse slider mapping.
- **Preset labels:** Silence; Ambient; Dialogue; SFX; Music; UI; Master.

**FE7 application:** Independent master/music/effects/UI volume settings with explicit mute; gain=s*s, dB=20*log10(gain), gain=10^(dB/20).

**Future application:** Dialogue ducking and charge/ambient mixing may reuse the same gain controls.

**Cautions:** Zero gain needs a silence branch, not log10(0); a -80 dB floor is not exact mute. Quadratic slider and preset levels are starting choices, not universal perceptual loudness targets.

**Validation:** Round-trip nonzero values; slider endpoints and persisted mute work; overlapping effects do not clip.

### 7. Build size analyzer

[Source](https://gamedevcheatsheet.com/build-size) | Priority: `later` | Reuse: `workflow-concept-unity-tool`

- **Inputs:** Unity Editor.log; Library/LastBuild.buildreport.
- **Categories:** Textures; Meshes; Animations; Sounds; Shaders; Levels; Other assets; Headers.
- **Analysis:** Latest build selection; Asset-path deduplication; Sorting/filtering; Removal estimates; Resources flags; Asset-level versus summary totals.

**FE7 application:** Apply the measurement workflow to Vite bundles and original asset manifests, not the Unity report parser.

**Future application:** Track delivery size, decoded memory and optional/downloadable content separately.

**Cautions:** The site states local-only analysis; network behavior was not independently audited. Uncompressed asset totals are not compressed download size; remote content is outside the local report. Store-size limits and savings estimates need fresh verification.

**Validation:** Compare an actual production build, compressed transfer and first-load network trace; ensure required assets are never removed solely for size.

### 8. Screen/device reference

[Source](https://gamedevcheatsheet.com/screen-reference) | Priority: `now` | Reuse: `test-matrix`

- **Device groups:** iOS; Android; PC monitors; Consoles; Handhelds.
- **Aspect ratios:** 4:3; 4.3:3; 16:10; 16:9; 19.5:9; 20:9; 21:9; 32:9.
- **Tools:** Device filters; Resolution/PPI; Up to four-device comparison; Safe-area preview; Aspect-ratio matching; 120 Hz filter; 4K filter; Notch/Dynamic Island filter; OLED filter; Ultrawide filter.

**FE7 application:** Build a viewport/safe-area test matrix for map, unit inspector, action menu and combat forecast.

**Future application:** Handheld and ultrawide layouts; input-target sizing across platforms.

**Cautions:** Observed table has 41 entries while introductory copy says 42; it is a snapshot, not a complete device database. Physical pixels, logical points and browser CSS pixels are different; read actual viewport/insets instead of copying device constants.

**Validation:** Small portrait, landscape, desktop and ultrawide views: no clipped commands or pointer-to-tile drift across DPR and zoom.

### 9. Game mathematics

[Source](https://gamedevcheatsheet.com/game-maths) | Priority: `now` | Reuse: `portable-formulas-with-domain-checks`

- **Recipes:** Euclidean distance; atan2 angle; MoveTowards; Lerp; Dot product; Cross product; Normalize; Reflection; Point in circle; Point in AABB; Sine wave; Uniform random point in circle; SmoothDamp camera; Remap with InverseLerp/Lerp.

**FE7 application:** Use for visual interpolation, camera and hit testing only where appropriate. Do not replace weighted grid traversal or Manhattan targeting with Euclidean distance.

**Future application:** Design candidates: directional beams, cones, radial areas, reflected projectiles, free-flight vectors and hover motion.

**Cautions:** Normalize needs zero-vector handling; remap needs zero-width handling; frame-dependent Lerp is not constant speed. Choose future area geometry explicitly. Presentation sampling must not consume combat RNG.

**Validation:** Test zero distance, exact boundaries, diagonals, elapsed-time variation and seeded cosmetic sampling independently of tactical fixtures.

### 10. Cross-engine input mapping

[Source](https://gamedevcheatsheet.com/input-mapping) | Priority: `now` | Reuse: `mapping-reference-not-browser-bindings`

- **Keyboard:** 1; 2; 3; 4; 5; A; Backspace; C; D; DownArrow; E; Enter/Return; Escape; F; F1; F2; F3; F4; F5; LeftAlt; LeftArrow; LeftCtrl; LeftShift; Q; R; RightArrow; S; Space; Tab; UpArrow; W; X; Z.
- **Gamepad:** A/Cross; B/Circle; D-pad down; D-pad left; D-pad right; D-pad up; Left bumper; Left stick press; Left stick X; Left stick Y; Left trigger; Right bumper; Right stick press; Right stick X; Right stick Y; Right trigger; Select/Back/View; Start/Menu; X/Square; Y/Triangle.
- **Mouse:** Delta; Left; Middle; Right; Scroll down; Scroll up.
- **Exports:** Unity old Input; Unity Input System; Unreal; Godot.

**FE7 application:** Centralize select, confirm, cancel, inspect, cycle unit and end-phase intents; map pointer/keyboard/controller to the same controller.

**Future application:** Rebinding, contextual prompts and separate movement/aim/ability actions.

**Cautions:** The 59 mappings are engine examples, not browser key codes or universal controller layouts. Physical key versus character intent matters for non-QWERTY layouts. Avoid browser-reserved shortcuts.

**Validation:** Keyboard-only and controller-only select/move/forecast/cancel; held input, dead zones, focus loss, hot-plug and remapped confirm/cancel.

### 11. Platform capabilities matrix

[Source](https://gamedevcheatsheet.com/platform-capabilities) | Priority: `later` | Reuse: `requirements-checklist`

- **Features:** Ray tracing; HDR; Variable refresh rate; Display/render resolution; Advanced haptics; Gyroscope; Touchscreen; Keyboard/mouse; Local multiplayer; Cloud saves; Achievements; Background audio; Suspend/resume; RAM for games; Storage speed.
- **Example platforms:** PS5; Xbox Series X; Xbox Series S; Nintendo Switch; Steam Deck LCD; Steam Deck OLED; PC high; PC mid; iOS flagship; iOS budget; Android flagship; Android budget.

**FE7 application:** Prioritize runtime browser capability checks, touch fallback and interruption-safe state; no engine migration is justified.

**Future application:** Optional haptics, achievements, save adapters and platform-specific quality tiers.

**Cautions:** Broad yes/no rows and hardware figures are not API contracts, guaranteed budgets or certification guidance. Actual peripherals, browser policies, OS lifecycle and service access vary; recheck official sources when targeting a platform.

**Validation:** Disable optional capabilities and suspend/resume mid-interaction; core battle remains operable without controllers, vibration or background audio.

### 12. Audio import/settings reference

[Source](https://gamedevcheatsheet.com/audio-settings) | Priority: `later` | Reuse: `asset-pipeline-concepts`

- **Categories:** Background music; Ambient loops; Sound effects; UI sounds; Voice/dialogue; Footsteps; Long one-shot; Looping SFX.
- **Controls:** Streaming; Compressed in memory; Decompress on load; PCM; ADPCM; Vorbis; Quality; Sample rate; Preload; Background load; Mono/stereo; Platform overrides.
- **Source formats:** WAV; AIFF; FLAC; Ogg; MP3.
- **Techniques:** Seamless loops; Music crossfade; Mixer groups; Dialogue ducking; Subtitle timing; Surface footstep variations; Animation-synced steps; Distance attenuation.

**FE7 application:** Keep lossless original masters, preload short feedback, and load long tracks/voices deliberately.

**Future application:** Surface audio, layered ambience, voiced dialogue and continuous charge/flight sounds.

**Cautions:** Unity importer settings do not translate directly to Web Audio codecs or scheduling. Preset quality/sample-rate/stream limits require listening and device tests. Footsteps should follow step events, not every rendered frame; mono/stereo is content-dependent despite categorical wording in parts of the page.

**Validation:** First-interaction audio unlock, muted start, loop seam, rapid repeats, interruption/resume, memory use and subtitle sync on mobile.

### 13. Shader property reference

[Source](https://gamedevcheatsheet.com/shader-properties) | Priority: `engine-specific` | Reuse: `unity-native-reference`

- **Pipelines:** Standard; URP; HDRP; Sprite; UI.
- **Properties:** `_Color`; `_MainTex`; `_BumpMap`; `_BumpScale`; `_Metallic`; `_Glossiness`; `_MetallicGlossMap`; `_EmissionColor`; `_EmissionMap`; `_OcclusionMap`; `_OcclusionStrength`; `_Cutoff`; `_DetailAlbedoMap`; `_DetailNormalMap`; `_DetailNormalMapScale`; `_Parallax`; `_BaseColor`; `_BaseMap`; `_BaseColorMap`; `_NormalMap`; `_NormalScale`; `_MaskMap`; `_EmissiveColor`; `_EmissiveColorMap`; `_AlphaCutoff`; `_RendererColor`; `_StencilComp`; `_Stencil`.
- **Operations:** Get/set values; Texture tiling/offset; MaterialPropertyBlock.

**FE7 application:** Concepts only: faction tint, selection flash, transparency and masking in the existing renderer.

**Future application:** Emissive auras, material changes and 3D armor/surface presentation.

**Cautions:** These identifiers belong to specific Unity shaders, not Phaser/WebGL uniforms. Property changes may require keywords and render-state changes; material instances and shared state have different costs.

**Validation:** If adapted later, verify effect isolation between units, alpha sorting and target renderer/color-space behavior.

### 14. Physics layer collision matrix

[Source](https://gamedevcheatsheet.com/physics-layers) | Priority: `later` | Reuse: `filtering-concept`

- **Presets:** Default; Platformer; Top-down shooter; Physics puzzle.
- **Editor:** Ten visible layer slots; 55 unordered pairs including self-pairs; Symmetric collision toggles; Layer names; C# export.
- **Concepts:** Collision masks; Raycast masks; 2D versus 3D settings; Collider-owner layer; Runtime overrides.

**FE7 application:** Do not replace tactical occupancy, ally pass-through, terrain movement or enemy blocking with physics collisions.

**Future application:** Explicit interaction categories for ground/air entities, projectiles, environment and triggers in a separately designed action ruleset.

**Cautions:** Page editor marks 0-5 built-in, while its FAQ describes 27 user layers; verify Unity version rather than copying indices. A collision mask is not an alliance/target-eligibility policy.

**Validation:** For any future physics mode, test pair symmetry, triggers, nested objects and projectile ownership independently of tactical legality.

### 15. Coroutine versus async

[Source](https://gamedevcheatsheet.com/coroutine-vs-async) | Priority: `now` | Reuse: `async-ownership-patterns`

- **Paired examples:** Wait duration; Wait condition; Sequential work; Parallel work; Cancellation; Return a value.
- **APIs:** Coroutines/yield; Task; Awaitable; CancellationToken.
- **Tradeoffs:** Object ownership; Pause/time scale; Exceptions; Main-thread access.

**FE7 application:** Use explicit ownership and cancellation for AI delays, combat playback and scene restarts; keep rules transitions synchronous/deterministic.

**Future application:** Asset loading and scripted sequences can use browser promises and AbortController with explicit cleanup.

**Cautions:** Unity Awaitable/coroutine semantics are not JavaScript promise semantics. Async work can outlive a scene; cancellation must prevent stale work from affecting a replacement battle.

**Validation:** Restart while waiting for AI/animation/assets; stale completions have no effect and pending work is cleaned up.

### 16. UI anchoring

[Source](https://gamedevcheatsheet.com/ui-anchoring) | Priority: `now` | Reuse: `layout-patterns`

- **Anchor presets:** Top left; Top centre; Top right; Top stretch; Middle left; Centre; Middle right; Middle stretch horizontal; Bottom left; Bottom centre; Bottom right; Bottom stretch; Stretch left; Stretch centre; Stretch right; Stretch both.
- **Patterns:** Health bar; Minimap; Full-screen overlay; Centered popup; Bottom navigation; Score text.
- **Scaling:** Constant pixel size; Scale with screen size; Constant physical size; Safe-area root; Orientation updates.

**FE7 application:** Translate to CSS layout, bounded panels and accurate canvas coordinate conversion for map/commands/forecast.

**Future application:** HUD resource bars, tactical minimaps, inventories and dialogue.

**Cautions:** Unity RectTransform numbers are not CSS/Phaser settings. Prevent overlays stealing unintended board actions; safe areas and text expansion require real layout tests.

**Validation:** Resize, rotate and zoom with a forecast open; controls stay visible, text fits, and pointer coordinates remain correct.

### 17. Touch and gesture reference

[Source](https://gamedevcheatsheet.com/touch-input) | Priority: `now` | Reuse: `gesture-design-and-port`

- **Touch phases:** Began; Moved; Stationary; Ended; Canceled.
- **Unity APIs:** Input.touches; Touchscreen; EnhancedTouch; Touch simulation.
- **Gestures:** Tap duration/distance thresholds; Swipe direction; Two-finger pinch; Stable finger IDs; Multi-touch.
- **Godot APIs:** InputEventScreenTouch; InputEventScreenDrag; InputEventMagnifyGesture; InputEventPanGesture.

**FE7 application:** Explicit tap-to-select/confirm versus drag-to-pan, with zoom and cancellation that never accidentally commit an action.

**Future application:** Optional ability targeting gestures only after equivalent accessible controls exist.

**Cautions:** EnhancedTouch supplies touch tracking, not a full rebinding system. Thresholds need CSS-space/device testing; two fingers and pointer cancellation must not become combat clicks.

**Validation:** Drag across a unit, pinch above a target, cancel a pointer and leave/re-enter the window; no unintended move/attack.

### 18. NavMesh agent reference

[Source](https://gamedevcheatsheet.com/navmesh) | Priority: `later` | Reuse: `free-movement-concepts-only`

- **Properties:** speed; angularSpeed; acceleration; stoppingDistance; radius; height; isStopped; hasPath; remainingDistance; pathStatus; areaMask.
- **Operations:** SetDestination; pathPending checks; Arrival checks; NavMeshSurface; BuildNavMesh; UpdateNavMesh; SamplePosition; CalculatePath.
- **Environment:** Area costs; Area masks; Local avoidance; Obstacle carving.
- **Recipes:** Waypoint patrol; Flee; Stop/resume; NavMesh versus A* comparison.

**FE7 application:** No direct substitution: retain weighted grid reachability, discrete occupancy and explicitly evidenced AI.

**Future application:** Optional free-moving overworld patrol/retreat and dynamic obstacles, with a separate navigation policy.

**Cautions:** NavMesh surface navigation is not FE7 AI or volumetric 3D flight. A route reaching near a destination is not automatically a valid tactical endpoint.

**Validation:** If adopted for a separate mode, test unreachable/partial routes, obstacles added mid-route, stopping distance and movement cancellation.

### 19. Shader keyword reference

[Source](https://gamedevcheatsheet.com/shader-keywords) | Priority: `engine-specific` | Reuse: `unity-native-reference`

- **Shared keywords:** `_NORMALMAP`; `_EMISSION`; `_ALPHATEST_ON`.
- **Standard keywords:** `_METALLICGLOSSMAP`; `_SPECGLOSSMAP`; `_PARALLAXMAP`; `_DETAIL_MULX2`; `_ALPHABLEND_ON`; `_ALPHAPREMULTIPLY_ON`.
- **URP keywords:** `_METALLICSPECGLOSSMAP`; `_OCCLUSIONMAP`; `_SPECULAR_SETUP`; `_RECEIVE_SHADOWS_OFF`; `_SURFACE_TYPE_TRANSPARENT`.
- **Management:** Enable/disable/check; LocalKeyword; Local versus global scope; Shader variant collections; Build stripping; shader_feature versus multi_compile; Render queue/blend/ZWrite.

**FE7 application:** No Unity keyword dependency. General lesson: verify custom visual effects in production builds, not only a dev preview.

**Future application:** Feature-controlled aura, transparency and material pipelines in a future renderer.

**Cautions:** Setting a property is not necessarily enabling its shader path; renderer and version determine requirements. Variant counts can multiply. Do not enable all variants globally just to hide a missing-variant bug.

**Validation:** Test the exact target build with each intended effect combination, including disabled effects and fallback quality.

### 20. Unity error decoder

[Source](https://gamedevcheatsheet.com/errors) | Priority: `reference` | Reuse: `debugging-workflow`

- **Categories:** Runtime; Compiler; Editor; Build.
- **Features:** Stack-trace matching; Multiple candidate results; Local matching per site claim; Ranked checks; Version notes; 13 linked error articles.

**FE7 application:** Use the habit of reducing an error to its origin, ownership, type or dependency boundary; do not apply Unity fixes to TypeScript.

**Future application:** Reusable troubleshooting checklist if a separate Unity project is approved.

**Cautions:** Matching is a diagnostic hint, not a verified cause. The site says logs stay in-browser; this review did not perform a network privacy audit. Redact private data before sharing logs elsewhere.

**Validation:** Reproduce the smallest failure, inspect the first relevant stack frame and verify any fix with a targeted regression test.

### 21. Concurrent-user hosting estimator

[Source](https://gamedevcheatsheet.com/ccu-estimator) | Priority: `later` | Reuse: `scenario-calculator-not-quote`

- **Inputs:** Peak CCU; Dedicated server; Autoscaling; P2P relay; Tick rate; Bytes per player/tick; Region count.
- **Providers:** AWS; Google Cloud; Azure; Hetzner; Edgegap.
- **Outputs:** Monthly cost bands; Cost per CCU; Traffic; Instances.
- **Assumptions:** Instance capacity; Headroom; Utilization hours; Regional rounding; Self-hosted versus managed relay.

**FE7 application:** No networking required for the reference prototype.

**Future application:** Estimate alternative multiplayer architectures after measuring a real protocol; turn-based games may need command/event synchronization rather than continuous ticks.

**Cautions:** Provider rates and capacities are illustrative snapshots, not live quotations or commitments. Default concurrency utilization, regional splits and overhead can dominate the result; relay tariffs differ.

**Validation:** Use measured payloads, concurrent sessions and regional distributions; obtain current provider quotes and include operational costs.

### 22. Tick-rate and bandwidth calculator

[Source](https://gamedevcheatsheet.com/tick-rate) | Priority: `later` | Reuse: `portable-budget-math`

- **Inputs:** Tick rate; Upstream bytes per tick/client; Downstream bytes per tick/client; Player count; Session duration.
- **Outputs:** Per-player rates; Per-session traffic; Aggregate monthly traffic.
- **Genre examples:** Turn-based; MMO; Co-op; PvP; Fighting; Competitive FPS.

**FE7 application:** Keep simulation turn-based; render frame rate and network send frequency are separate concerns.

**Future application:** Budget command logs, snapshots, replay/reconnect and state checksums once multiplayer is deliberately scoped.

**Cautions:** Traffic per direction equals payload bytes times sends per second; include protocol overhead and actual duty cycle. Simulation tick need not equal transmission rate. Genre ranges are suggestions, not requirements.

**Validation:** Measure real serialization, acknowledgments and reconnect snapshots; deterministic peers must agree independently of render FPS.

### 23. Colour palette and accessibility checks

[Source](https://gamedevcheatsheet.com/colour-palette) | Priority: `now` | Reuse: `palette-output-and-design-tests`

- **Presets:** Retro Platformer; Dark Fantasy; Pastel Cosy; Neon Cyberpunk; Earthy Survival; Ocean Depths; Desert Sands; Frozen Tundra.
- **Harmonies:** Complementary; Triadic; Analogous; Split complementary; Tetradic.
- **Vision simulations:** Normal; Protanopia; Deuteranopia; Tritanopia; Achromatopsia.
- **Checks:** Pairwise contrast; Silhouette on grass; Silhouette on sky; Silhouette on stone; Silhouette on cave.
- **Outputs:** Unity C#; CSS variables; Hex values; PNG swatches; Randomize/share.

**FE7 application:** Design distinct factions, movement/attack overlays and selected/exhausted states with redundant icons/shapes.

**Future application:** Faction themes and transformation/resource palettes that remain distinguishable under effects.

**Cautions:** Vision simulation is not user testing. Text contrast scores alone do not cover focus, non-text contrast or color-only semantics. Verify sRGB/linear conversion against the actual renderer before importing numeric colors.

**Validation:** Grayscale and simulated deficiency checks plus keyboard focus, overlay contrast and readable HP/forecast text on real terrain.

### 24. Particle preset generator

[Source](https://gamedevcheatsheet.com/particle-presets) | Priority: `later` | Reuse: `adaptable-configurations-not-art-pack`

- **Presets:** Campfire; Smoke puff; Sparks/impact; Rain; Blood splatter; Magic trail; Dust poof.
- **Parameters:** Lifetime; Speed; Size; Color; Rate/burst emission; Shape; Gravity; Size/color over lifetime; Noise; Trails; Blend mode; World/local space; Sub-emitters; Collision.

**FE7 application:** Original dust, hit sparks and spell feedback driven by resolved events; visual rain must not change weather rules.

**Future application:** Torches/siege smoke, flight trails, charge auras and beam impacts. These applications are our design ideas.

**Cautions:** Generator settings are Unity-oriented, not ready-made Phaser sprites/assets. Use original textures; cap particles and honor reduced motion/flash settings. Blood effects are optional, not a default requirement.

**Validation:** Rapid overlapping effects, restart cleanup, transparency/overdraw and low-end performance; effects never obscure target/legal-action information.

### 25. Git for game development

[Source](https://gamedevcheatsheet.com/git-gamedev) | Priority: `now` | Reuse: `workflow-and-selected-templates`

- **Templates:** Unity .gitignore; Unreal .gitignore; Godot .gitignore.
- **Repository topics:** Generated caches; IDE/OS clutter; Build artifacts; Profiler/recording output; Asset metadata; Package manifests/locks; Already-tracked ignored files.
- **LFS:** Track binary types; Commit .gitattributes; Team setup.
- **Workflows:** Feature branch; Revert; Stash; Merge conflict; Release tag.
- **Asset strategies:** Git LFS; git-annex; Perforce; External binary storage.

**FE7 application:** Keep TypeScript/Vite conventions, reproducible lockfiles and original asset sources. Consider LFS only when binary growth justifies it.

**Future application:** Separate source assets from build output and record licenses/provenance for every imported asset.

**Cautions:** Unity ignore templates are not the correct root template for this project; Unity .meta guidance applies only there. Do not run deletion/history-rewrite commands from examples without reviewing scope and obtaining needed authorization. File-size quotas change.

**Validation:** A clean checkout can install/build and find every referenced asset; ignored caches/builds are regenerable.

### 26. Scripting lifecycle reference

[Source](https://gamedevcheatsheet.com/scripting-order) | Priority: `now` | Reuse: `ownership-and-ordering-concepts`

- **Initialize:** Awake; OnEnable; Start.
- **Physics/input:** FixedUpdate; OnTriggerEnter/Stay/Exit; OnCollisionEnter/Stay/Exit; OnMouseDown/Up/Over/Enter/Exit.
- **Frame:** Update; LateUpdate.
- **Render:** OnBecameVisible/Invisible; OnPreRender/OnPostRender; OnRenderObject; OnGUI.
- **Yield:** null; WaitForFixedUpdate; WaitForEndOfFrame; WaitForSeconds.
- **Teardown:** OnDisable; OnDestroy; OnApplicationQuit.
- **Tools:** Lifecycle flowchart; Callback search; Timing/code examples.

**FE7 application:** Specify initialization, event subscription, presentation update and disposal responsibilities in Phaser/controller code.

**Future application:** Long-lived services must not retain scene-owned views or targets across loads.

**Cautions:** Unity callbacks and simplified ordering diagrams are not browser scheduling guarantees. Do not use render visibility, frame callbacks or shutdown hooks as the sole authority for battle transitions or saving.

**Validation:** Repeated start/restart/dispose cycles keep listener/timer counts stable and produce identical seeded battle outcomes.

### 27. Object pool generator

[Source](https://gamedevcheatsheet.com/object-pool) | Priority: `later` | Reuse: `pooling-pattern`

- **Implementations:** Unity built-in pool; Custom pool.
- **Configuration:** Object type; Initial size; Maximum size; Unlimited option; Auto-expand; OnGet; OnRelease; Timed return; Debug logs; Optional singleton.
- **Applications:** Projectiles; Particle effects; Floating damage; Repeated UI indicators.

**FE7 application:** Pool short-lived visual objects only if profiling shows allocation or lifecycle costs.

**Future application:** Dense projectile/impact/charge effects can share bounded pools.

**Cautions:** Do not pool authoritative battle units merely because a generator exists. Reset timers, references, transforms and callbacks. A previous timed return must not reclaim a reused object; use lease/generation ownership. Singleton is optional, not required.

**Validation:** Exhaust and reuse a small pool; stale timers cannot deactivate new leases, and release clears all per-use state.

## Troubleshooting Inventory

All 13 articles are Unity references. The transferable lessons below are our interpretation, not browser-specific fixes.

### Scene absent from build

[Source](https://gamedevcheatsheet.com/errors/scene-not-in-build-settings)

- **Checks:** Scene inclusion/enabled flag; Name/path mismatch; Moved scene; Empty identifier; CI scene list; Invisible characters.
- **Transferable lesson:** Validate content identifiers and the production asset manifest, not just dev loading.
- **Caution:** Unity scene registration APIs are engine-specific; test actual built output.

### Null reference

[Source](https://gamedevcheatsheet.com/errors/nullreferenceexception)

- **Checks:** Missing assignment; Missing component; Failed lookup; Initialization order; Empty collection entry.
- **Transferable lesson:** Validate content at load time and inspect the first relevant stack frame.
- **Caution:** Do not hide a required dependency failure with indiscriminate optional chaining.

### Destroyed object reference

[Source](https://gamedevcheatsheet.com/errors/missingreferenceexception)

- **Checks:** Cached stale target; Work after destruction; Scene replacement; Unremoved listeners.
- **Transferable lesson:** Cancel scene-owned async work and re-resolve targets after state changes.
- **Caution:** Pooling does not guarantee semantic reference validity; an object can be reused for a different lease.

### Unassigned reference

[Source](https://gamedevcheatsheet.com/errors/unassignedreferenceexception)

- **Checks:** Empty serialized field; Instance versus prefab default; Scene reference in reusable asset; Field rename/migration.
- **Transferable lesson:** Validate reusable content defaults and make schema migrations explicit.
- **Caution:** Unity serialization attributes do not migrate JSON; author a deliberate migration if schemas change.

### Coroutine on inactive object

[Source](https://gamedevcheatsheet.com/errors/coroutine-gameobject-inactive)

- **Checks:** Deactivation order; Inactive parent; Scene transition; Lifetime race.
- **Transferable lesson:** Give each sequence an owner with a known lifetime and cancellation policy.
- **Caution:** Moving work to a global manager can create leaks; do not blindly make everything persistent.

### Zero direction vector

[Source](https://gamedevcheatsheet.com/errors/look-rotation-viewing-vector-is-zero)

- **Checks:** Coincident positions; Stationary input/velocity; Invalid target; Degenerate transform.
- **Transferable lesson:** Retain facing when stationary; guard computed vectors before normalization/orientation.
- **Caution:** Choose a scale-appropriate epsilon; a zero direction is not a meaningful facing.

### Non-convex dynamic collision

[Source](https://gamedevcheatsheet.com/errors/non-convex-meshcollider)

- **Checks:** Dynamic versus static body; Convex hull; Compound colliders; Kinematic mover.
- **Transferable lesson:** Distinguish visual geometry from collision geometry when designing a separate physics mode.
- **Caution:** Convexification changes the playable shape. No mesh physics is needed for FE7 grid movement.

### Missing type or namespace

[Source](https://gamedevcheatsheet.com/errors/cs0246)

- **Checks:** Spelling/case; Imports; Earlier compiler errors; Assembly dependency; Editor-only code; Missing/excluded package.
- **Transferable lesson:** Resolve the first compiler error, pin dependencies and test production builds.
- **Caution:** Translate the diagnosis to TypeScript modules, not Unity assembly settings.

### Missing member

[Source](https://gamedevcheatsheet.com/errors/cs1061)

- **Checks:** Name/case; Wrong receiver type; Access boundary; Extension namespace; Versioned API.
- **Transferable lesson:** Inspect the actual type and installed version before copying tutorial code.
- **Caution:** Do not widen encapsulation merely to suppress an error.

### Script class cannot attach

[Source](https://gamedevcheatsheet.com/errors/script-class-cannot-be-found)

- **Checks:** Compile errors; File/class mismatch; Component base class; Abstract/generic/nested type; Assembly constraints.
- **Transferable lesson:** Distinguish registrable components from plain model classes; verify imports/registration.
- **Caution:** Unity MonoBehaviour attachment restrictions do not apply to our rules objects.

### Missing script binding

[Source](https://gamedevcheatsheet.com/errors/referenced-script-missing)

- **Checks:** Deleted/renamed source; Lost metadata/GUID; Compiler failure; Removed package; Changed base class.
- **Transferable lesson:** Use stable content IDs, preserve provenance and verify references before removal.
- **Caution:** Do not mass-delete missing bindings as a first response; restore or migrate intentionally.

### Duplicate dependency assemblies

[Source](https://gamedevcheatsheet.com/errors/multiple-precompiled-assemblies)

- **Checks:** Bundled versus managed copy; Two package copies; Accidental duplicate; Platform overlap; Unused integration.
- **Transferable lesson:** Audit dependency ownership and compatibility; test every consumer after deduplication.
- **Caution:** Do not automatically delete a dependency or keep the newest version without checking contracts.

### Burst compilation failure

[Source](https://gamedevcheatsheet.com/errors/unexpected-error-in-burst-compilation)

- **Checks:** Inner exception; Cache consistency; OS/security block; Toolchain integrity; Package/engine compatibility; Target SDK.
- **Transferable lesson:** Diagnose the inner error, verify trusted toolchain versions and reproduce in a clean build.
- **Caution:** Do not adopt advice to disable OS security or broadly exclude files from scanning. Use approved tooling and narrow, reviewed remediation; Burst is not used here.

## Supporting Pages

- [Catalog homepage](https://gamedevcheatsheet.com/): Discovery index for the 27 tools; not an additional gameplay subsystem.
- [XML sitemap](https://gamedevcheatsheet.com/sitemap.xml): Coverage and later refresh discovery; compare added/removed URLs.
- [Changelog](https://gamedevcheatsheet.com/changelog): Refresh trigger. Latest observed entry: 21 October 2026 accuracy pass. Advice and table data can change.
- [Privacy policy](https://gamedevcheatsheet.com/privacy): Site describes browser-local preferences/snippets and no account/analytics. These are publisher statements, not an independent security audit.
- [Terms of use](https://gamedevcheatsheet.com/terms): Generated outputs are permitted for personal/commercial use per the site; generated code is described as MIT-style. Do not label the entire site MIT-licensed.
- [My Snippets](https://gamedevcheatsheet.com/my-snippets): Browser-local saved outputs are convenient scratch storage, not repository memory or a backed-up team library. Record adopted outputs and provenance in this project.
- [Compression test card](https://gamedevcheatsheet.com/compression-test-card): Generated 1024x1024 PNG with color bars, skin tones, linear/radial gradients, rings, checkerboards, diagonals, sharp edges, text and shadow/highlight zones. Candidate QA asset; download and actual codec tests were not performed.

## Maintenance

Revisit on engine/renderer changes, mobile rollout, major asset growth, multiplayer scoping or any imported snippet. Compare the live sitemap/changelog against the dated manifest. Preserve historical decisions and mark superseded entries rather than silently rewriting evidence. This snapshot is project-local memory, not an account-wide saved memory or an automatic monitoring service.

