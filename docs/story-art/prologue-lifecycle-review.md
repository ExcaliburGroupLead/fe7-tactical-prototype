# Archived prologue unload/reload lifecycle follow-up

This is separate from the completed review accessibility patch `bd78aef0f70f0d20ae95fd19027f0d82e55e1ba1`. The added narrow Firefox pointer experiment exposed a reproducible page disposal race, not a combat or campaign rule failure. No unrelated runtime, mechanic, asset, save namespace or story choice changed.

## Exact reproduction

Using that immutable package (ZIP SHA-256 `b68f58edd28fdc3e67672a6dce3a0ad40c913fcb9341f8cae9c4c8216ace2277`), six separate real Firefox contexts at alternating 390×844 and 390×650 used the normal archive menu with a seeded **valid, uncommitted** lesson-16 checkpoint. Each selected Waymar and the Other, confirmed the forecast, observed the parry resolution, reloaded, and resumed the archive through its normal menu. Four of six emitted:

```
TypeError: can't access property "sys", this.scene is undefined
setTexture → ForestScene.apply → paint → setTutorialView → tutorialUI.render
→ main.render → openMenu → EventListener
```

All six recovered the committed passage; nevertheless the pageerror is real. Firefox can dispatch visibilitychange while the document is being torn down. Beforeunload/pagehide cleanup previously called Phaser destroy but left ready/game set and the document visibility listener installed. The late hidden event opened the pause menu and repainted destroyed scene images.

## Scoped correction

- Mark disposal and ready=false early and detach the current game handle before destruction.
- Remove and guard the named visibility pause listener; live-page automatic visibility pause is preserved.
- Guard render, menu entry and late ready callback after disposal; tutorial UI render/focus respect their existing disposed state.
- Keep idempotent beforeunload/pagehide cleanup. On actual persisted pageshow, reload from the validated checkpoint rather than revive a destroyed Phaser scene (same lifecycle approach as existing Wolves and Secrets).
- No resolver, lesson, asset, audio content or saved progress changes.

## Acceptance

152 focused prologue test cases and TypeScript passed. Real Firefox source and immutable-package suites each passed the 390×650/844 semantic-heading/12px legend/per-color-marker checks and a new four-context actual commit→reload→resume→close regression. Across those eight actual post-fix reload runs: zero pageerrors, exact committed tutorial checkpoint bytes retained, same parry resolution. Tests capture full pageerror stacks and use real normal archive controls. No removal or relaxation of the protected mobile-touch full-flow marker/reload error assertion.

Guarded 143-file release and 150-file package passed; all 147 actual served HTTP hashes matched. Final package SHA-256 `83a02904edc111b2c896f902c15220f183d066fbdea29dec5d8f0bc082a67c93`, 13,167,742 bytes. Exact hosted Chromium desktop/touch CI pending; no claim of physical-device or real Safari BFCache testing.
