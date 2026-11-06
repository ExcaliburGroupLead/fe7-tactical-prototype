# Completed goal: mounted support encounter

Complete the next playable FE7 US / Eliwood Normal milestone: Trade, Rescue,
Drop, and movement-only Canto through the ordinary player interface in an
original encounter, with passing automated desktop and mobile-touch tests.
This file persists the goal and acceptance record in the project; it does not
create a background scheduler or claim work continues when the task is stopped.

## Acceptance record

- [x] Original encounter with a mounted unit and suitable allies.
- [x] Normal UI eligibility, confirmation, cancellation, commitment and turn ending.
- [x] Regression coverage for integrated interactions and edge cases.
- [x] Passing desktop and mobile-viewport E2E tests with real pointer/touch input.
- [x] Full unit suite and production build pass; remaining TODOs recorded.
- [x] Development server left running; completed work and verification documented.

## Boundaries and workspace

Use the existing cloud checkout `/workspace/fe7-tactical-prototype`. The owner's
Mac workspace is not mounted here. At the start of this work, the cloud working tree was clean at
`579d406960709f89bf8f4e47cb9ba03dbf2212e7`. Its GoT review manifest recorded
64 current sheets, 77 expected and 13 pending files, all awaiting approval.
Newer Mac-only artwork cannot be inspected here and must be preserved when
these scoped FE7 changes are integrated locally. No artwork is part of this goal.

Keep the repository private. Do not push, publish, deploy, change visibility, or
include reference ROMs in browser assets/builds. Preserve Vite's denials for
`reference-roms/` and `.local-reference/`. No local commits are required.

Read `AGENTS.md`, `MEMORY.md`, existing tests and the evidence ledger before
resuming. `AGENTS.md` references `~/src/browser-harness/SKILL.md`; that file was
not present in this cloud image after searching the available skill locations.
Use the repository's portable Playwright tests and task-owned Chromium here.

## Evidence and scope

The existing 23-check and 30-check FE7 observation manifests cover a single Trade
exchange and Back commitment, cavalry Rescue/Drop/item Canto, retained terrain
costs, movement exhaustion, Canto cancellation and Wait, and own-phase passenger
ending. No new observation is needed for that scope. See `src/content/evidenceLedger.ts`.
Repeated/multi-partner trades, Take/Give chains, carrier combat/death, flier Canto,
status timing and exact RNG/AI fidelity remain outside this milestone.

## Completed implementation

- Alder starts at D7 with an Iron Sword, a Vulnerary, MOV 7 and the explicitly
  opted-in cavalier Canto class. Existing allies/enemies retain their starting
  positions. A new original horse silhouette identifies the mounted unit.
- Trade offers eligible adjacent allies and occupied/next-empty inventory
  slots, disables impossible choices and previews the exchange. Before
  confirmation, Back unwinds the menus and allows movement rollback. After one
  exchange, ordinary commands remain available; Back preserves the exchange
  and spent movement and enters mounted Canto or ends a foot activation.
- Rescue/Drop use rule-derived target lists, map highlights, confirmation and
  cancellation. Carried allies disappear from the map and cannot act; the
  Company panel labels them as carried. Carriers show effective halved Skill
  and Speed, Aid, passenger identity and the existing combat limitation.
- Canto shows the remaining movement budget and only permits moving and Wait.
  Back restores the committed post-action position and budget without undoing
  the action. Dropping an ally in player phase marks that ally done.
- The portable Playwright harness launches its own browser by default. An
  opt-in CDP connection has worker lifetime, so test tracing finishes before
  disconnect. The mobile test's ambiguous target locator was also fixed.

## Verification — 2026-11-01

Environment: Linux, Node 24.19.0, npm 11.9.0, Chromium 154.0.8037.57.

| Check | Result |
| --- | --- |
| `npm test` | 10 files; 94 passed, 1 explicit Take TODO |
| `npm run build` | TypeScript and production build passed; existing large Phaser chunk warning |
| `npm run test:e2e -- --reporter=line` | 18 passed, no failed/skipped cases; 9 desktop and 9 mobile-touch |
| Optional CDP attachment | 2 keyboard cases passed (desktop/mobile); browser and original sentinel tab survived worker disconnect |
| Desktop input | Actual Playwright pointer clicks and keyboard input; 1280 x 1000 |
| Mobile input | 390 x 844, `isMobile`/`hasTouch`, positive `navigator.maxTouchPoints`, actual `locator.tap()` input |
| Reference serving | HEAD requests to ROM/archive/manifest, absolute Vite filesystem route and a unique ignored research probe all returned 403 |
| Build contents | Only HTML, CSS and JS; no reference ROMs, archives, saves, research storage or GoT assets |
| Scope review | No changes under `assets/`, `reference-roms/` or `tools/reference/`; no dependency/lockfile or Vite protection changes |

Nine new unit/controller regressions cover menu rollback, committed mounted and
foot Trade, empty-slot transfers/rejection, Aid eligibility, rejected selection
and confirmation atomicity, Rescue/Canto/Wait, legal Drop/passenger ending,
exhausted movement and restart. Existing Canto regressions cover exact/exceeded
budgets, terrain costs, forbidden commands and last-unit phase completion.

The eight gameplay E2E flows per project cover movement/combat/phase,
healing, item/restart, narrow layout, keyboard control, a two-turn
Rescue/Canto/Drop sequence, confirmed Trade retention, and empty-partner Trade
eligibility with complete pre-commit rollback. Each project also runs one
reference-route test. No DOM-dispatched clicks, debugger fixtures or test-only
production hooks are used. Screenshots and the current runner result are in
ignored `test-results/`. Historical observation/browser reports are unchanged.

No new emulator run was needed: the mechanic implementations reuse the existing
confirmed observations. The new confirmation screens and one-exchange UI limit
are explicitly labeled original interface choices in the evidence ledger.

## Playable walkthrough

From a fresh encounter, select Alder at D7, choose C6, Rescue Nia at C7 and
confirm. Five movement points remain. Try E6, then Back to restore C6 and the
five-point budget. Choose A7 and Wait. End Player Phase and confirm. On turn 2,
select Alder at A7, choose A7 again, Drop Nia at A6 and confirm. Nia is done;
Alder has seven Canto points and can choose a destination then Wait.

For Trade, start a fresh encounter, select Alder at D7 and choose D7 again.
Choose Trade and Nia at C7, select Alder's Iron Sword and Nia's empty slot, then
Confirm Trade. Items now reflects the transfer. Back starts Canto without
undoing it; choose a destination and Wait. The extra Trade limit is visible.

## Startup and remaining limits

Run `npm run dev -- --port 5173 --strictPort` from the existing checkout.
The server address is `http://127.0.0.1:5173/`, local to the machine running it.
The server was left running after all browser tests completed.
This cloud checkout is not the owner's Mac working directory, and no remote
preview, public listener or deployment is created.

Environment publication saves the filesystem and configuration, not a hosted
game URL. The cloud loopback address cannot open directly from the owner's Mac,
and running processes must restart after publication/reconnection. The server
was restarted and its current support UI/reference-file denials rechecked after
the user reported the inaccessible link. No supported inbound preview or port
forwarding capability is available in the current tools.

Physical-device/touch acceptance remains untested. Take has one explicit TODO;
Give, repeated/multi-partner Trade, carrier combat/death, flier Canto, progression,
status timing and exact FE7 RNG/AI remain deferred. Optional Google Fonts may
remain blocked under cloud network policy; system-font fallback is functional.
No purchase, commit, push, publication, deployment or visibility change occurred.
