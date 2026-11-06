# FE7 Tactical Prototype

An original browser tactical RPG prototype modeled on observable mechanics and interaction flow from **Fire Emblem: The Blazing Blade, US release, Eliwood Normal mode**.

The battle core and playable interaction loop are implemented. Runtime passes check 23 original plus 30 extended assertions against FE7 US in mGBA. This is selected mechanics coverage, not exhaustive validation. See the [latest findings](docs/reference/fe7-runtime-observations-2026-11-01.md), [extended manifest](docs/reference/fe7-us-extended-observations.json), and [evidence ledger](src/content/evidenceLedger.ts).

The original browser implementation does not reproduce FE7 source code, art, music, dialogue, maps, or campaign content. Its scenario uses original placeholder names, terrain, and units. At the owner's request, this private repository separately includes supplied ROM reference files under [reference-roms](reference-roms/README.md). They are not browser assets or licensed for redistribution. Keep this repository private.

## Run

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173/`.

Select a player unit, choose a reachable destination and a command. Attack opens weapon selection and a forecast before confirmation. Back cancels uncommitted steps. End Player Phase runs the documented prototype AI policy.

## Game of Thrones story prototype

The separate GoT prototype uses the reviewed simplified pixel sprites and original scene narration. Run the same dev server, then open:

- [The Others Return](http://127.0.0.1:5173/the-others-return.html): directed prologue with animated patrol, encounter and escape.
- [The Wolves of Winterfell](http://127.0.0.1:5173/wolves-of-winterfell.html): Ned’s judgment, the direwolf discovery and six Stark pairings.
- [Winterfell Secrets](http://127.0.0.1:5173/winterfell-secrets.html): Robert’s visit, Lysa’s letter and playable Bran climbing/listening.
- [Character and world artwork](assets/got-book-one/index.html), including all 94 [simplified sprites](assets/got-book-one/pixel-sprites/simplified-v02/index.html).

**[Continue on another device](docs/continue-on-another-device.md)** for clone, branch and setup instructions. Generated masters, prompts, provenance, native sprites, animation frames, environments and conversion tools are stored in this repository. Running the game needs no image-generation account or API key. The GoT chapters have separate rules and do not change the FE7 baseline.

## Verify

```bash
npm test
npm run build
npm run test:e2e -- tests/e2e/prototype.spec.ts
```

Browser tests attach to existing Chrome with remote debugging enabled. They do not launch or close the user's browser. `FE7_CDP_ENDPOINT` can select an existing endpoint and `FE7_URL` a running prototype. Playwright still closes its target before navigation. Direct desktop and 390 x 844 Chrome viewport checks passed; instrumented original-unit fixtures separately verified Canto and Brave forecasts. Full automated and physical-mobile/touch acceptance remains incomplete. See the [browser record](docs/reference/browser-validation-2026-11-01.json).

## Implemented Scope

- Pure TypeScript rules engine separate from Phaser rendering.
- Data-driven classes, terrain, item definitions, units, objective, and evidence ledger.
- Legal movement, occupancy, activation budgets, ordinary targeting, forecasts, confirmation and cancellation.
- Ordinary combat, seeded 2RN probabilities, durability, equipment normalization, Brave-pair break handling and double-reaver rules.
- Phase control, Wait, healing staff/items, trade, rescue/drop, opt-in class Canto, defeat and original objectives.
- Playable command/inventory UI and an explicitly non-vanilla enemy policy.

Not yet implemented: Take/Give, full progression, recruitment or scripted events. Trade/Back and the observed Canto rules are implemented in the rules/controller, but the stock encounter has no rider or Trade/Rescue/Drop menus yet. Carrier combat is disabled pending passenger-death validation. Unvalidated status timing and unsupported fog/weather fail explicitly. Exact FE7 RNG sequences remain deferred.

## Independent Audit

```bash
node scripts/audit-reevaluation.mjs
```

This diagnostic executes our rules only and reports source hashes; its recorded audit predates the second runtime pass. The historical FE7-only suite had 85 passing tests and one explicit Take TODO; run `npm test` for the current combined suite. Passing checks do not establish fidelity for untested systems.

## Reference Research

```sh
npm run reference:build
npm run reference:observe -- reference-roms/fe7-us.gba
npm run reference:observe:extended -- reference-roms/fe7-us.gba
```

The research driver independently executes the owner's supplied ROM using pinned mGBA 0.10.5 source, checks the ROM hash and records inputs, state and results. It does not use the TypeScript rules to produce reference outcomes. Saves, states and emulator builds remain in ignored local storage. Vite denies the tracked ROM folder and local research storage. See the [tool guide](tools/reference/README.md).

The [October 14 reevaluation](docs/fe7-reevaluation.md) is retained as a historical source/code audit, not a description of today's implementation or test counts. The new runtime findings supersede its lack of reference access; exact AI, progression, status timing, special cases and events still need validation.
