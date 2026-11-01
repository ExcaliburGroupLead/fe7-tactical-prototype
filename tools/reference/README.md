# FE7 Runtime Observation Tools

These utilities execute a local FE7 US ROM using pinned mGBA 0.10.5 source, independently of the browser game's rules and renderer.

## Requirements and Run

Tested on macOS arm64 with Node.js 22, a C compiler, Git, and CMake (or `uv` to run CMake in isolation). From the project root:

```sh
npm run reference:build
npm run reference:observe -- "/absolute/path/to/Fire Emblem (U) [!].gba"
npm run reference:observe:extended -- "/absolute/path/to/Fire Emblem (U) [!].gba"
```

Omitting the ROM argument uses `.local-reference/fe7-us/reference.gba`. The required SHA-1 is `c735fdbb9e8abe19e0c6a44708df19acc962e204`. It is checked before the emulator starts. No ROM is downloaded.

The build clones mGBA 0.10.5, verifies commit `26b7884bc25a5933960f3cdcd98bac1ae14d42e2`, and builds its library plus our command driver. It does not install an app or change macOS accessibility permissions.

The observer prepares an isolated save, starts Eliwood Normal Chapter 11 and checks movement cancellation, Trade commitment, mounted Rescue/Canto, combat forecasts, resolution, replay, range, physical misses, follow-ups, weapon breaks, rescue capacity and carrier penalties. It exits nonzero on a mismatch. Expected values are explicit assertions, not automatically accepted observations.

Run the extended observer **after** the first command. It consumes the generated baseline and forecast states, records their SHA-256 hashes and the first manifest's hash, and writes a separate manifest. Its 30 named checks cover Canto commitment/budgets/terrain/cancellation, mounted item use and Drop, partial Take flow, Brave pair boundaries, lethal ordering, reavers, criticals, effectiveness and miss durability. The final formula cases are isolated probes, not claims about complete command eligibility or animation behavior. Item-name getters verify the special-weapon fixture identities; item 56 is Thunder, not Fire.

## Artifacts

- `docs/reference/fe7-us-observations.json`: shareable methods, expected/observed values, input fixtures, source versions and capture hashes. Written only after all checks pass.
- `docs/reference/fe7-us-extended-observations.json`: second-pass assertions, baseline provenance and isolated-probe scope, likewise written only on success.
- `.local-reference/fe7-us/observations.json`: matching local report.
- `.local-reference/fe7-us/observations-*.jsonl`: ordered commands and emulator replies, including instrumentation.
- `.local-reference/fe7-us/captures/`: PNG screenshots and raw RGBA buffers.
- `.local-reference/fe7-us/states/`: emulator states including save data.
- `.local-reference/fe7-us/observed-*.sav`: isolated research saves.

Saves, states, captures, upstream checkouts and build products remain under ignored `.local-reference/`. At the owner's 2026-11-01 request, deliberate copies of the supplied ROM inputs are separately tracked under `reference-roms/` in this private repository; see its README and checksum manifest. Do not publish them or change repository visibility to public with them in history. The observation reports themselves contain no ROM, artwork, dialogue, music or map layout. Observed unit statistics are research inputs, not browser-game campaign content.

Vite excludes both directories from watching and denies serving them, so local emulator sources do not trigger page reloads and ROM/research files are not served with the prototype.

## Methods and Limits

`mgba-driver.c` calls upstream frame, key, memory, state and video APIs. It does not implement emulation or tactical rules. It uses mGBA's software renderer and built-in BIOS. It shares the installed app's release tag, but is not the identical distribution binary.

The observer changes progression metadata in an isolated save and invokes the ROM's own `SaveNewGame(0, 0, 2)` routine to initialize Eliwood Normal. It chooses no tactician. This is instrumented setup, not a claim that Lyn's campaign was played through.

Each result distinguishes normal input, modified-RAM setup and isolated ROM-function probes. Capacity, stat-getter and drop-function probes do not establish every command-menu prerequisite. A `call` leaves the CPU at a return sentinel: reload or reset before running normal frames again. The supplied observer follows that rule.

Addresses are specific to the verified FE7 US ROM. Other regions, hacks, FE6 and FE8 need separate profiles. Exact FE7 RNG sequences, AI, progression, poison/terrain ordering and physical-hardware equivalence are not established by this pass.

Findings and prototype comparison limits: [first pass](../../docs/reference/fe7-runtime-observations-2026-10-31.md), [second pass](../../docs/reference/fe7-runtime-observations-2026-11-01.md). Historical implementation gaps in the first report are superseded by the second report, not silently erased.

RAM writes are limited to GBA working RAM; there is no ROM-write command. This is a local research process, not a network service or an interface for arbitrary untrusted commands.

## Sources

- [Pinned mGBA source](https://github.com/mgba-emu/mgba/tree/26b7884bc25a5933960f3cdcd98bac1ae14d42e2), under MPL-2.0 and its documented third-party licenses. The local checkout retains those notices.
- [Core API](https://github.com/mgba-emu/mgba/blob/26b7884bc25a5933960f3cdcd98bac1ae14d42e2/include/mgba/core/core.h) and [serialization API](https://github.com/mgba-emu/mgba/blob/26b7884bc25a5933960f3cdcd98bac1ae14d42e2/include/mgba/core/serialize.h).
- [Pinned FE7 US research reference](https://github.com/StanHash/fe7_us/tree/5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b), used to identify fields and routine addresses. Original game routines are not copied into our implementation or driver.
