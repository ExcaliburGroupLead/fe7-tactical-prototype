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

- [x] A clear title/home screen offers New game and valid Continue; starting,
  loading, canceling and returning home preserve the intended campaign.
- [x] The four-lesson prologue hands off to all three encounters; final victory
  produces an explicit ending, saved completion and replay/new-game options.
- [x] Fixed loadouts and speed are readable in inspection and forecasts.
  Counter/follow-up order, range restrictions and lethal interruption agree
  between forecasts, actual damage, animation, AI, XP and saves.
- [x] Existing fixed progression/promotions, support/objective XP and per-stage
  checkpoints remain reliable; follow-ups cannot multiply participation XP.
- [x] Back, confirmation, Skip, reduced motion, interrupted reload, Save/Load,
  defeat/retry and repeated end/continue flows have focused regressions.
- [x] Controls, feedback, help, keyboard access and phone layouts are usable;
  product screens explain player decisions rather than developer internals.
- [x] Unit suite, TypeScript and all existing builds plus the isolated release
  build pass. The stable demo's 68 browser cases remain intact.
- [x] Release browser tests use real desktop/touch input. Run meaningful
  Chromium, Firefox and Linux WebKit checks where supported; record exact
  unsupported engines/dependencies rather than substituting a title smoke.
- [x] A reproducible ROM-free package contains the tested build, required
  notices and a local-only Node launcher. Fresh extraction, hash verification,
  protected paths, repeated launch/shutdown and developer restart are checked.
- [x] Tested source, package and concise acceptance/restart notes are committed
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

### Browser-accessible handoff investigation

After the local ZIP handoff, the owner clarified that the game should open in
a browser. The task is to prepare a narrowly scoped hosted option from the
verified ROM-free production outputs, keeping the repository and reference
files inaccessible. A cloud-local Vite address and a downloadable ZIP do not
satisfy that request. Deployment, provider/account selection, audience, new
credentials, terms acceptance and visibility changes remain unauthorized;
do not create or publish a site while preparing the option.

The current opening is explicitly recorded in `docs/release/CREDITS.txt` as an
adaptation of *A Game of Thrones* with supplied story/dialogue/art. The record
does not establish rights for unrestricted public distribution. Review rights
and audience before publication. The bare `dist/got-release` output also omits
the credits and dependency licenses included in the local ZIP, so a hosting
artifact needs the applicable notices as well as only the approved runtime
files. Investigate static routing, browser saves, access control, cost and
provider prerequisites; verify the exact prepared artifact locally. Preserve the
tested branch, pending artwork, original package and serving protections.

Investigation: this private repository has no configured Pages site, and the
read-only GitHub Pages API returned 403 for the current integration, so its
actual entitlement and settings are unknown. No configured hosting account,
provider CLI or deployment credentials were found. A candidate is Cloudflare
Pages Direct Upload, which can receive only an audited static directory without
connecting the private repository. Its `pages.dev` URL is provider-assigned;
the exact address, account eligibility, price/limits and access controls depend
on the account and chosen configuration. A normal public URL exposes all
delivered HTML, JavaScript and art to its visitors. Do not assume a public URL
is private or that an access policy was configured before the first upload.
[Direct Upload documentation](https://developers.cloudflare.com/pages/get-started/direct-upload/),
[Pages limits](https://developers.cloudflare.com/pages/platform/limits/),
and [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
Cloudflare documents Free-plan static asset requests without Functions as free
and unlimited, with 20,000 files/site and 25 MiB/file limits; account eligibility,
terms and any access-control charges are unverified. Direct Upload cannot later
be switched to Git integration. Its preview-only access policy does **not**
protect production: the production domain requires separately configured
access. An empty project before upload is documented, but protection of every
production alias before the first nonempty upload has not been established for
an available account. Do not upload the actual content until the selected
audience, rights and access protection have been explicitly resolved. See
[pricing](https://developers.cloudflare.com/pages/functions/pricing/),
[preview access](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
and [production access caveats](https://developers.cloudflare.com/pages/platform/known-issues/).

Scoped audit of the existing 62-file release found no exact hash match to the
three reference ROM files, source maps, reference-ROM paths or common credential
patterns. All 53 PNGs contain only image-data chunks, without textual/EXIF
metadata. This is a targeted scan, not proof that all secrets or rights issues
are absent. The application uses browser localStorage; saves do not sync across
devices and a new hosted origin will not inherit local-launcher saves.
`docs/release/CREDITS.txt` documents the adapted story, while the two forest
provenance records identify CraftPix image references used in generation.
[CraftPix research](research/craftpix-assets-2026-11-01.md) records that its
terms leave this inference use unresolved. Neither a violation nor clearance
has been established; review rights/terms and intended audience before sharing.

Prepared candidate: `/workspace/got-v1-host-preparation/site` contains 65 files:
the 62 hash-verified production outputs, credits and two runtime dependency
licenses. It excludes the launcher, manifest, source, ROMs and unrelated art.
An independent extraction matches every byte; the largest file is 1,425,129
bytes and total content is 3,370,031 bytes. The candidate is local and has not
been deployed. To reproduce it from the private tracked ZIP on a development
machine with Python 3:

```sh
python3 scripts/prepare-got-v1-static.py \
  deliverables/got-v1-release/GoT-V1-Release.zip \
  /path/to/new-static-directory \
  --inventory /path/to/new-inventory.json
```

Both output paths must be new, and the inventory must be outside the served
directory. The script verifies the accepted ZIP SHA256, manifest hashes,
expected file counts and safe paths. Compare its inventory with
[`got-v1-static-inventory-2026-11-02.json`](reference/got-v1-static-inventory-2026-11-02.json).
Upload only the new static directory if a future deployment is authorized;
never upload the checkout or `reference-roms/`. Open `/got-game.html` on the
chosen HTTPS origin; there is no default `index.html`. Disable directory
listings and keep the game and tutorial on the same origin. Browser saves are
specific to that origin and profile.

Local static validation passes: 4/4 existing Chromium desktop/touch actual-input
cases, plus nested-path start/tutorial/reload/Continue on both profiles. All 65
HTTP file hashes match; source, ROM, launcher, manifest and traversal probes
return 404. The nested smoke initially asserted that an intentionally hidden
status was visible; its corrected text assertion passed. A favicon request
returns 404 without blocking play. These checks establish neither production
provider configuration nor physical-device/Safari coverage. Full local reports
are under `/workspace/got-v1-host-preparation/` while this environment lasts.

The finite local v1 is implemented and its automated acceptance is complete.
The package and acceptance notes were pushed and the private branch/artifact
were verified at commit `cc6276c44cbc71ee6c19a45af97353063ff99df4` (Git blob
`68559e5833488b24016b83e08ae1ba8f64a7ceb4`). The broader game-development
goal remains open for the owner’s character/story integration and platform
checks; no additional gameplay feature is needed for this finite contract.

| Gate | Result |
| --- | --- |
| Full unit suite | 417 pass; one pre-existing FE7 Take TODO |
| TypeScript and production builds | Pass; all four builds |
| Stable demo source regressions | 68/68, no failures/skips/flaky results |
| Release source interactions | 21 distinct cases pass: initial 17 plus corrected WebKit-touch 4-case recheck |
| Exact extracted release package | 20/20, no failures/skips/flaky results |
| Fresh tracked-source reproduction | Pass at `d5a3ef1`; dependencies reused the installed cache |
| Clean extraction and launcher | Pass; 85 HTTP checks, restart/shutdown, corruption refusal |
| ROM/private file protection | Pass; source and package protections preserved |
| Physical Mac/Finder, Safari, physical mobile | Untested |
| Fresh network dependency installation | Untested |

The five packaged browser profiles each pass four actual-input workflows:
Chromium desktop/touch, Firefox desktop, Linux WebKit desktop/touch. Each
profile completes the real tutorial, all three encounters, promotions and
ending, then checks help/Back, full exchange forecasts/playback, interrupted
Home/Continue/Save/Load, storage failure/corruption and keyboard entry. Source
coverage additionally verifies preservation of populated legacy saves. These
are real mouse/keyboard/tap journeys; no DOM-dispatched gameplay or debugger
state fixture substitutes for completion. Mobile coverage is emulation.

Linux WPE WebKit reports `navigator.maxTouchPoints` as zero despite enabled
emulated touch. Its initial four source cases stopped at that fixture check,
before gameplay. The corrected fixture observes an actual trusted native
`touchstart` with at least one touch from Playwright's tap; it does not spoof
the property or dispatch an event. The four-case source recheck and all twenty
package cases pass. The initial failed report is retained, not represented as
a clean 21-case first run. Task-local verified Linux libraries enabled actual
WebKit launches; no operating-system settings or credentials changed. Linux
WebKit coverage is not a Safari or physical-device claim.

The final archive is 3,403,201 bytes, SHA256
`9c7834350144fae27a8fa0a3832d4d9654c3226d2fb131b14d20db8028970918`:
62 production files, 66 served files and 69 ZIP members. Fresh tracked source
reproduces all outputs and the whole archive byte for byte. The Node-only ZIP
writer fixes an actual external-Python subprocess timeout; independent Python
ZIP reading verified CRCs, fixed dates, permissions and every member's bytes.
Python is not required to build/package/play. The earlier failed candidate is
preserved outside Git. A missing staged HTML entry was caught and corrected in
`d5a3ef1` before the fresh tracked-source gate; no missing source input remains.

The clean-start audit launches from a path with spaces and unrelated working
directory, without `node_modules`, using port 5174 while development occupies
5173. It verifies all served hashes, HEAD/GET behavior, private/ROM/traversal and
Host denials, POST rejection, SIGINT/SIGTERM shutdown, same-port restart and
refusal of a damaged extraction before listening. The stable demo ZIP remains
unchanged. [Durable acceptance summary](reference/got-v1-release-validation-2026-11-02.json).

## Play and restart

Download the [private release ZIP](../deliverables/got-v1-release/GoT-V1-Release.zip)
from `codex/got-v1-release`. Extract the whole archive, install Node 24 if
needed, then run `node play-demo.mjs` in the extracted folder and open its
printed URL. Mac users may try `Start-Demo.command`; physical Finder and
Gatekeeper behavior remains unverified. Keep the Terminal open; Ctrl+C stops
the launcher. Use the same browser/profile and printed origin to resume saves.

For development, use a clean separate checkout of `codex/got-v1-release`;
preserve other worktrees' pending artwork. Run `npm ci`, `npm run dev`, then
open `http://127.0.0.1:5173/got-game.html` using Vite's actual printed port.
The cloud-local address is not a hosted owner-accessible demo. A Published
environment snapshot does not deploy the game.

Validation commands: `npm test`, `npx tsc --noEmit`, `npm run build`,
`node scripts/build-gameplay-lab.mjs`, `node scripts/build-got-pov.mjs`,
`npm run build:release`, `npm run test:e2e`, and `npm run test:release`.
See [packaging prerequisites](release/PACKAGING.md). The cloud browser cache
used `PLAYWRIGHT_BROWSERS_PATH=/workspace/.cache/pw-release` and
`PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1` because system ldconfig could
not see the verified task-local WebKit libraries. Actual engine execution
remained mandatory; these machine-specific paths are not a player prerequisite.

Next external check: on the owner's Mac, record Node/browser versions, launch
from a full extraction, start/continue/save/reload and stop with Ctrl+C. Record
physical touch separately if tested. No automated defect remains open in this
finite contract; final character art, wider story and deferred systems require
separate scope. No merge or deployment is part of this handoff.
