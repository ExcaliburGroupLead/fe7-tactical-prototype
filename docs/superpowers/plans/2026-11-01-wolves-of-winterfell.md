# The Wolves of Winterfell Implementation Plan

**Goal:** Deliver the second directed GoT scene through Ned's judgment and the six direwolf pups.
**Architecture:** Separate chapter entry with linear model, pure choreography, Phaser renderer and the existing responsive story UI pattern.
**Tech stack:** Existing TypeScript/Vite/Phaser/Vitest; no new runtime dependencies.
**Spec:** `docs/superpowers/specs/2026-11-01-wolves-of-winterfell-design.md`.

## Tasks

- [ ] Verify book sequence and record adaptation decisions/sources.
- [ ] Generate and review new environment/prop/pup/action artwork with exact prompts and deterministic native conversion.
- [ ] Build `src/got-wolves/story.ts` and `model.ts`; test traversal, rewind, pup count/ownership and pause/reset.
- [ ] Build `choreography.ts`, `assets.ts`, `scene.ts`; test continuity, reversible death/reveal and action durations.
- [ ] Build `main.ts` and chapter HTML, reuse responsive styling, link from prologue ending, add Vite build input.
- [ ] Full tests/build; real browser desktop/mobile traversal and controls; fix observed issues.
- [ ] Save QA and screenshots, update MEMORY and documentation, show the finished chapter.

## Review focus

Rewind must never retain dead Gared or the sixth pup before their events. Sansa/Arya/Rickon only appear at home. Five pups precede Ghost; no duplicated sixth animal or adult-scaled pups. Bran's wolf remains unnamed in this chapter. No future weapon such as Longclaw or Needle in these pre-departure scene poses. Navigation cannot skip unfinished actions. All assets and licenses are local in production; original scene and FE7 remain functional.
