# Integration verification

## Current checkpoint

The primary browser entry `got-game.html` now opens the tactical release, a chapter menu, both imported authored chapters, and the visual workshop. Story scenes remain isolated in same-origin frames with source/content validation. Wolves continues to Secrets; Secrets returns to the existing tactical checkpoint. The tutorial also offers a story continuation from the first briefing. Named cast is used in authored scenes and visual review, not silently assigned tactical stats.

Story chapters have separate versioned passage saves, corruption preservation and explicit reset. Reloading the unfinished Secrets climb restarts uncommitted climbing/listening. New tactical game deliberately leaves chapter saves intact; UI explains the distinction.

## Actual checks

- Fresh dependency installation with a writable temporary npm cache passed (47 packages).
- Chapter/bridge/persistence focused suite: 43 passed, including 18 new adapter tests.
- Packaging/launcher suite: 26 passed.
- TypeScript passed after chapter integration and after main-menu integration.
- Temporary five-entry Vite compatibility probe passed the strict input/output guards. This is not the game build.
- Full unit suite after shell integration: 467 passed, 1 pre-existing FE7 TODO.
- Full production build, package and browser acceptance: pending. Seven >1 MB existing PNG backgrounds cannot be fetched through the current connector. Original Git blobs remain unchanged on the remote branch; no placeholders were used.

## Private CI

A proposed `Integrated browser game` workflow checks the private checkout with read-only contents permission and no persisted credentials. It runs units/types/build/browser tests and retains a private runtime-only build artifact. A short-lived artifact of the seven existing runtime backgrounds enables exact local visual verification. There is no deployment, public release, checkout/source artifact, credential generation or visibility change.

Independent review also identified and fixed chapter-transition scrolling and nested workshop navigation. The workshop now stays in its frame when embedded; standalone links target the explicit game page. Browser regressions are being added.

Physical Mac/Safari and physical mobile remain untested. A successful Linux Chromium run will not establish those gates.
