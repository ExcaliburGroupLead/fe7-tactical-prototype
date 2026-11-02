# The Others Return — directed intro implementation plan

> Execute these bounded tasks without adding an approval gate. The user explicitly requested Previous, automatic character animation tied to the text, and removal of investigation mechanics.

**Goal:** Deliver the complete prologue as a reversible, directed sequence from the Night's Watch patrol through Gared's escape.

**Architecture:** A separate Vite HTML entry imports a pure linear story model, deterministic time-based choreography and Phaser rendering. DOM Previous / Next controls expose the current passage; the journal, settings, pause and replay remain. Local assets and exported effects enter the build. FE7 remains unchanged.

**Stack:** Existing TypeScript, Vite, Phaser and Vitest; no new browser runtime dependency.

**Spec:** `docs/superpowers/specs/2026-11-01-others-return-design.md`

## 1. Artwork and effects

- [x] Preserve the adapted CraftPix winter scenery and its source records; do not claim the unused Forest Objects pack.
- [x] Export 32 character frames as eight four-frame movement/action cycles, plus existing idle/fallen/risen artwork.
- [x] Export PixelFX parry, sword slash and ice shatter. Pin upstream commit `a84159688af3ca37a4be05a0d422b94451b2e24e` in `tools/vendor/pixelfx/UPSTREAM.json`.
- [x] Add local MIT-license and notices imports and links, preserving the copied core's Hollow Crown attribution.
- [x] Verify actual resource loading, visual alignment and production notice artifacts after the full integration builds.

## 2. Linear, reversible story model

Files: `src/got-prologue/model.ts`, `story.ts`, `tests/got-prologue/model.test.ts`.

- [x] Give every narrative stage authored text and a fixed linear order.
- [x] Expose `advance()`, `previous()`, `canPrevious`, current index/total, pause, start and restart. Title precedes the first content beat; ending follows the last.
- [x] Reconstruct canonical state on Previous, including position/actor, clues, fates and journal, so backtracking cannot retain future outcomes.
- [x] Remove interactive objectives, movement, ground navigation and inspection from the active progression contract.
- [x] Test complete traversal, backward/forward cycles, action-boundary outcomes, pause and restart before accepting the model.

## 3. Choreography and renderer

Files: `src/got-prologue/choreography.ts`, `scene.ts`, `assets.ts`.

- [x] Define deterministic staging for each passage from elapsed time, with automatic walking, search, climb, encounter, death/rising and escape.
- [x] Render the character frame cycles and three local PixelFX exports with scene-specific positions and timing.
- [x] Guard Next until a beat's action finishes; allow Previous during an action and reset staging immediately.
- [x] Freeze the scene clock on pause; restart clears it. Reduced motion suppresses frame cycling and effects.
- [x] Run focused choreography tests and integrated visual review, correcting discontinuities or state leaks found.

## 4. Directed UI and documentation

Files: `main.ts`, `styles.css`, `audio.ts`, `the-others-return.html`, user documentation and this spec/plan.

- [x] Replace objective buttons and Inspect with Previous / Next and passive chapter/progress context.
- [x] Wire left arrow to Previous and right arrow/Enter/Space to Next, retaining native focused-control behavior.
- [x] Keep menu, help, journal, optional local audio, reduced-motion preference, restart/replay and visible loading failure recovery.
- [x] Remove obsolete WASD/ground-click/clue instructions and static-pose-only claims.
- [x] Mark the earlier investigation browser report superseded; preserve it as historical evidence.
- [x] Verify responsive layout, focus behavior, journal backtracking and new credits links in the integrated application.

## 5. Verification and handoff

- [x] Run focused and existing tests, TypeScript and production build; report actual results and any outstanding limitation.
- [x] Perform a new real-browser directed playthrough with Previous during an action, pause/resume, restart, replay, reduced motion and timing guards.
- [x] Check desktop and mobile viewport widths, keyboard and pointer controls, no horizontal overflow and no browser resource errors. Distinguish viewport emulation from physical-device testing.
- [x] Save directed-edition QA and screenshots under `assets/got-book-one/prologue/review/` and update the current verification section in `docs/others-return.md`.
- [x] Complete independent review, show the working local scene and preserve FE7 separation.
