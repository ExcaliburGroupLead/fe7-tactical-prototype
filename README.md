# FE7 Tactical Prototype

The finite v1 release candidate is now at `/got-game.html` on branch
`codex/got-v1-release`. It adds home/continue/ending flows and deterministic
counter/follow-up combat with fixed loadouts. [Release contract and gates](docs/got-v1-release.md).
Broad release acceptance is pending; the verified earlier demo below remains
available unchanged as the fallback. Build with `npm run build:release`, test
with `npm run test:release`, and package with `npm run package:release -- --out`
followed by a new output-folder path; see [packaging prerequisites](docs/release/PACKAGING.md).

The separate GoT-inspired slice at `/got-pov.html` now opens with an interactive
White Walker tutorial, **The Others Return**. Four lessons teach selection,
movement previews/Back/Wait, attack forecasting and commitment, ending the
player phase, and Escape. The existing story outcomes and artwork are retained.
Three connected neutral encounters—Signal Drill, Ridge Patrol and Beacon
Road—now have animated melee, bow shots, care, hit reactions and defeat, plus
earned XP, fixed promotions, cross-encounter saves and checkpoint retry.
Enemy inspection, threat/weapon range and mobile map/menu navigation support
decisions before committing an action. The [first-levels record](docs/got-first-levels.md)
tracks the active checklist, actual validation, limits and next work.
Skip and reduced motion preserve the same resolved result. Combat figures are
original prototype archetypes; finished character frames remain separate art
work. See the [combat record](docs/got-combat-animation.md),
[tutorial record](docs/got-prologue-tutorial.md),
[delivery goal](docs/got-pov-delivery-goal.md) and
[design roadmap](docs/got-gameplay-design.md). The separate class/advancement
comparison tool remains at `/mechanics-lab.html`; final cast roles, balance and
later chapters remain further development.
The latest private build is the [ROM-free playable ZIP](deliverables/got-first-levels/GoT-First-Levels-Demo.zip).
Download that file from the private branch, extract it and open
`Start-Demo.command` on a Mac with Node installed, or run `node play-demo.mjs`.
Its launcher verifies and serves only the packaged game on loopback.
Development is pushed on `codex/first-three-tactical-levels`; follow the restart
steps in the first-levels record from a clean checkout, preserving unfinished
artwork in other working trees. Ordinary branch commits/pushes with notes are
authorized; merge, deployment and visibility changes require separate approval.
The FE7 reference encounter below remains separate. Build the lab and POV
after the main game with `node scripts/build-gameplay-lab.mjs` then
`node scripts/build-got-pov.mjs`.

An original browser tactical RPG prototype modeled on observable mechanics and interaction flow from **Fire Emblem: The Blazing Blade, US release, Eliwood Normal mode**.

The battle core and playable interaction loop are implemented. Runtime passes check 23 original plus 30 extended assertions against FE7 US in mGBA. This is selected mechanics coverage, not exhaustive validation. See the [latest findings](docs/reference/fe7-runtime-observations-2026-11-01.md), [extended manifest](docs/reference/fe7-us-extended-observations.json), and [evidence ledger](src/content/evidenceLedger.ts).

The original browser implementation does not reproduce FE7 source code, art, music, dialogue, maps, or campaign content. Its scenario uses original placeholder names, terrain, and units. At the owner's request, this private repository separately includes supplied ROM reference files under [reference-roms](reference-roms/README.md). They are not browser assets or licensed for redistribution. Keep this repository private.

## Run

```bash
npm ci
npm run dev
```

Open the entry for the game you want to run:

- GoT tutorial and three encounters: `http://127.0.0.1:5173/got-pov.html`.
- Separate FE7 reference encounter: `http://127.0.0.1:5173/`.
- Class/advancement comparison lab: `http://127.0.0.1:5173/mechanics-lab.html`.

These examples assume port 5173. If Vite prints another port because that port
is occupied, use its printed port with the same page path.

This address works on the computer running Vite. A cloud environment's
**Published** status saves its development snapshot; it does not host this
game as a website, forward its ports to your Mac, or preserve running servers.
Restart Vite after an environment restart. To play on your Mac, run this
checkout locally and open the GoT entry above, or download the
[private playable ZIP](deliverables/got-first-levels/GoT-First-Levels-Demo.zip).
Extract the whole ZIP; with Node 24 installed, open `Start-Demo.command` or run
`node play-demo.mjs` from its extracted folder and open the printed URL.
Chromium is the tested browser engine. Safari/Firefox, physical Mac launch and
direct file opening remain unverified; use Chrome/Chromium for the closest
match to the automated checks.
Do not expose the repository root or reference files to create a preview.

In the separate FE7 reference encounter, select a player unit, choose a reachable destination and a command. Attack opens weapon selection and a forecast before confirmation. Back cancels uncommitted steps. End Player Phase runs the documented prototype AI policy.

Alder, the original cavalier at D7, can Trade with adjacent Nia or Rescue her.
Support commands preview their target/exchange before confirmation. A confirmed
Trade leaves commands available; Back preserves the exchange and enters Canto
when movement remains. Rescue and Drop likewise retain only the movement still
available. In Canto, choose a destination (or the current tile), then Wait; Back
undoes only that destination. A dropped ally has ended its action for this phase.
See the [completed milestone and playable walkthrough](docs/fe7-playable-milestone.md).

## Verify

```bash
npm test
npm run build
node scripts/build-gameplay-lab.mjs
node scripts/build-got-pov.mjs
npm run test:e2e
```

Use Node 24. Browser tests launch a separate Chromium by default, with desktop
and 390 x 844 mobile-touch projects. Linux system Chromium is detected;
`FE7_CHROME_PATH` selects another executable. If neither is available, install
the matching browser with `npx playwright install chromium`. `FE7_URL` selects
an already running instance of this checkout; otherwise tests manage Vite.
An explicit `FE7_CDP_ENDPOINT` opts into attaching to an existing browser
WebSocket endpoint and disconnects after test artifacts finish, preserving the
browser and its unrelated tabs.

Current FE7 validation: **18 browser tests passed**, including real pointer clicks
and emulated touch taps through the stock encounter, plus reference-route
protections. Mobile emulation is not physical-device validation. The historical
[browser record](docs/reference/browser-validation-2026-11-01.json) retains its
original failed attempts and instrumented-fixture limits; the
[milestone record](docs/fe7-playable-milestone.md) documents the current suite.
The combined browser command also runs 16 mechanics-lab cases, ten POV cases,
four prologue-control cases, eight combat-playback cases, two campaign-sequence
cases, eight inspection/navigation cases and two startup-focus cases, for
**68 passing cases** in total (34 desktop, 34 mobile touch), with no skips or
flaky retries in the final single-worker gate. The source flows complete the actual 28-passage
opening, including all four real tutorial lessons, before playing the mission.
The latest lab design is recorded in the
[class and advancement working draft](docs/got-classes-and-advancement.md).
The current demo passed eight packaged workflows: normal-motion combat, full
tutorial-to-victory, all three encounters/progression/replay, and delayed-asset
startup input on desktop and mobile touch through its actual Node launcher.
All runtime bytes stayed unchanged. Final README/manifest delivery notes were
then updated with an additional fresh launcher/hash/HTTP smoke; all 62 game
files and both launchers remain identical. Earlier tutorial/POV ZIPs remain
historical checkpoints. Physical devices, direct-file opening and Finder
double-click behavior remain untested; the local HTTP launcher is verified.

## Implemented Scope

- Pure TypeScript rules engine separate from Phaser rendering.
- Data-driven classes, terrain, item definitions, units, objective, and evidence ledger.
- Legal movement, occupancy, activation budgets, ordinary targeting, forecasts, confirmation and cancellation.
- Ordinary combat, seeded 2RN probabilities, durability, equipment normalization, Brave-pair break handling and double-reaver rules.
- Phase control, Wait, healing staff/items, trade, rescue/drop, opt-in class Canto, defeat and original objectives.
- Playable Trade, Rescue, Drop, Canto and command/inventory UI, an original mounted-unit encounter, and an explicitly non-vanilla enemy policy.

Not yet implemented: Take/Give, full progression, recruitment or scripted events.
The UI allows one Trade exchange per activation pending repeated/multi-partner
observations; that is an explicit prototype limit, not an asserted FE7 rule.
Carrier combat is disabled pending passenger-death validation. Unvalidated
status timing and unsupported fog/weather fail explicitly. Exact FE7 RNG
sequences remain deferred.

## Independent Audit

```bash
node scripts/audit-reevaluation.mjs
```

This diagnostic executes our rules only and reports source hashes; its recorded audit predates the second runtime pass. The current combined unit suite has 369 passing tests and one explicit FE7 Take TODO, covering FE7, the class lab, prologue/tutorial, tactics, combat presentation and the launcher. Passing checks do not establish fidelity for untested systems.

## Reference Research

```sh
npm run reference:build
npm run reference:observe -- reference-roms/fe7-us.gba
npm run reference:observe:extended -- reference-roms/fe7-us.gba
```

The research driver independently executes the owner's supplied ROM using pinned mGBA 0.10.5 source, checks the ROM hash and records inputs, state and results. It does not use the TypeScript rules to produce reference outcomes. Saves, states and emulator builds remain in ignored local storage. Vite denies the tracked ROM folder and local research storage. See the [tool guide](tools/reference/README.md).

The [October 14 reevaluation](docs/fe7-reevaluation.md) is retained as a historical source/code audit, not a description of today's implementation or test counts. The new runtime findings supersede its lack of reference access; exact AI, progression, status timing, special cases and events still need validation.
