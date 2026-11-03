# GoT tactical game: finite v1 release contract

Active goal: deliver a finished usable local tactical game, with the existing
White Walker tutorial and three connected original encounters. The playable
target remains **November 3, 2026 at 18:00 America/Chicago**. That target is a
milestone; a release claim also needs the gates below. This is not an expanded
commercial campaign or new story/cast brief.

Starting state: `53c15b0`, clean tracked work, with imported art/review metadata
preserved untracked. Development branch: `codex/got-v1-release`. The accepted
demo branch, commit `c639385`, and ZIP blob
`70d050884291174dcb052100158846e331eea500` remain the stable fallback.

## Reversible product assumptions

The coordinator relayed the owner's “get me to a finished product for all 3”
instruction and selected option 2 as a reversible product-manager default.
This is **an assumption, not a user-selected combat rule**: fixed neutral
loadouts, deterministic damage, range-eligible counters and speed follow-ups
at an attack-speed gap of four. Minimum damage remains one. No random hit,
critical rolls, durability, inventory management, weapon triangle or new art
spending is added. Preserve the separate FE7 reference implementation.

The release uses a new source entry `/got-game.html`; `/got-pov.html` remains
the stable single-strike demo. Release battle and tutorial saves use separate
namespaces; old demo saves are preserved without inferred migration. The
current original squads, maps, class paths and neutral combat figures are
intentional v1 content. Do not assign the named story cast or expand chapters.

Numeric neutral loadouts/speed/balance and UI organization are routine,
visible implementation choices. Record them and verify sensible play routes;
they are not FE7 evidence or final cast stats. Pending art stays separate.

## Must-have backlog and acceptance

- [ ] A clear title/home screen offers New game and valid Continue; starting,
  loading, canceling and returning home preserve the intended campaign.
- [ ] The four-lesson prologue hands off to all three encounters; final victory
  produces an explicit ending, saved completion and replay/new-game options.
- [ ] Fixed loadouts and speed are readable in inspection and forecasts.
  Counter/follow-up order, range restrictions and lethal interruption agree
  between forecasts, actual damage, animation, AI, XP and saves.
- [ ] Existing fixed progression/promotions, support/objective XP and per-stage
  checkpoints remain reliable; follow-ups cannot multiply participation XP.
- [ ] Back, confirmation, Skip, reduced motion, interrupted reload, Save/Load,
  defeat/retry and repeated end/continue flows have focused regressions.
- [ ] Controls, feedback, help, keyboard access and phone layouts are usable;
  product screens explain player decisions rather than developer internals.
- [ ] Unit suite, TypeScript and all existing builds plus the isolated release
  build pass. The stable demo's 68 browser cases remain intact.
- [ ] Release browser tests use real desktop/touch input. Run meaningful
  Chromium, Firefox and Linux WebKit checks where supported; record exact
  unsupported engines/dependencies rather than substituting a title smoke.
- [ ] A reproducible ROM-free package contains the tested build, required
  notices and a local-only Node launcher. Fresh extraction, hash verification,
  protected paths, repeated launch/shutdown and developer restart are checked.
- [ ] Tested source, package and concise acceptance/restart notes are committed
  and pushed on the private feature branch, with remote identity verified.

## Deferred and external gates

Random hit/critical/durability systems, ranks, inventory/trade/rescue, extra
classes/chapters/recruitment, permanent loss, named-cast/stat bindings, final
character frames and public hosting are deferred. None is invented as a
prerequisite for finishing this finite game.

Physical Mac Finder/Gatekeeper launch and physical devices remain unverified
until tested there. Linux WebKit is not Safari or physical iOS validation.
These limit platform claims; emulation must never be labeled physical testing.
No deployment, merge, visibility change, credentials, ROM disclosure or paid
service is authorized. Preserve existing reference-file serving protections.

## Current execution

Parallel packages: deterministic exchange backend; ordered battle presentation;
release home/forecast/end UX; separate tutorial persistence; cross-browser
normal-input journeys; safe launcher/reproducible packaging. Next concrete
checkpoint is an integrated release campaign with passing focused unit/input
checks before broad acceptance and a downloadable release candidate.

First implementation checkpoint: separate release home/continue/ending,
loadout/speed inspection and ordered full-exchange forecasts, keyboard map
controls/help, deterministic backend, ordered counter/follow-up animation,
isolated tutorial/battle persistence and reproducible packaging are implemented.
The integrated unit suite passes **417 tests plus one existing FE7 Take TODO**;
TypeScript and all four build commands pass. Four focused Chromium desktop/touch
cases pass (including interrupted exchanges and storage recovery); complete
campaign and cross-browser acceptance remain pending. Chromium, Firefox and
Linux WebKit actual engine launches now work; WebKit uses verified task-local
Linux libraries, with no system or credential changes. This is not a physical
Mac or Safari claim. Do not label the candidate a final release before the
remaining gates pass.

Packaging found and fixed an actual failure: the external Python ZIP subprocess
timed out before creating an archive. The packager now uses a bounded Node-only
ZIP_STORED writer. Standard CRC values, deterministic ordering and unsafe-member
guards pass; Python's independent ZIP reader then verified every member's CRC,
bytes, fixed date and executable mode in the actual archive. Two independent
package outputs are byte-identical. Candidate 02 is 3,403,201 bytes, SHA256
`9c7834350144fae27a8fa0a3832d4d9654c3226d2fb131b14d20db8028970918`,
with 62 production, 66 served and 69 packaged files. Candidate 01 and its failure
are preserved. No candidate archive is committed before browser/package gates.

Broad gates now running: the earlier 68-case source regressions and 21 release
source cases across Chromium desktop/touch, Firefox desktop, and Linux WebKit
desktop/touch. The release cases cover the actual tutorial/three-trial ending,
counter/follow-up forecasts and playback, interruption/Save/Load, storage
recovery, keyboard entry and legacy-save preservation. Individual completed
screenshots are progress evidence, not a substitute for final passing reports.
