# Combat visual development arm

Independent branch: `codex/got-visual-overhaul`, based on the remote release
`977b56f5353b20d2a7cd6221665912cd5dc9c171` verified November 5, 2026.
No merge or deployment. The underlying tactical campaign remains the main
workstream; this branch owns its replacement battle presentation.

## Review and restart

```sh
npm ci
npm run dev
# Open http://127.0.0.1:5173/got-visual.html
npm run build:visual
# Serve dist/got-visual with a local HTTP server; open got-visual.html.
```

The workshop is a separate entry, not part of the campaign release package.
Its Open game link appears only in source development; the standalone visual
build contains only the review entry. Use the separate game build to play.
Six studies cover Waymar/Other, wight/Will, defeat, ranged, care and three-strike
exchange. These are presentation fixtures, not story outcomes or new rules.
No save reads/writes or generation services are used by the workshop.

The shared combat player now has a restrained steel/aged-gold frame, explicit
ally/opponent role labels, readable HP panels, layered night arena, accessible
skip/focus states and a responsive layout. Existing game entry points consume
that shared presentation on this branch. Rules, persistence and clip timing
files are unchanged.

## Asset decisions

Inspected native PNGs and their browser rendering, plus the existing
`docs/got-combat-art-handoff.md` and prologue content bindings. Art is kept
unchanged. No new image generation or private reference upload occurred.

- Waymar, the Other and wight: ready and existing prepare/strike/recover poses.
- Waymar and Will: existing fallen frames.
- Will and Gared: ready stills. Will's climbing sequence is not combat art.
- Missing hurt/care/bow poses hold ready or use the existing neutral SVG actors.
- Training classes retain neutral identities; only the isolated review binds
  named cast. The prologue's authored animation and layout are unchanged.

`CombatPlayerOptions.spriteFor` is a repository-owned explicit binding seam.
It takes 64×64 URLs and optional named poses, not arbitrary save data. Source
feet `(32,60)` align with local ground `(32,72)` without aspect distortion.
Images use 2× integer pixel scaling (including narrow screens) and mirror with the whole facing container.
Failed image loads reveal the neutral SVG and do not block clip completion.
Fallen sprites bypass the procedural fall rotation, avoiding a double fall.
The clip remains the sole clock: attack 900 ms/contact 430 ms, care 650 ms/contact
280 ms, reduced motion 180 ms. Atlas export metadata cannot apply damage or XP.

## Agent Sprite Forge evaluation

[Upstream](https://github.com/0x0funky/agent-sprite-forge) was rechecked on
November 5. Its master/registration/retiming/PNG export workflow remains a
useful offline production pipeline. Current upstream capability descriptions
are not evidence that this game imports arbitrary Forge atlases.

Used the existing pinned MIT core at `5324342fdfab72430f4e9604f3fe427009f8596d`
through `tools/character-art/inspect_stills.py`. `asset-inspection.json` records
37 passing files: native size, transparency, integrity, alpha bounds and color
observations. Numeric checks do not approve anatomy, handedness or frame motion.
The existing upstream notice/provenance remains under `tools/vendor/`.

No installer, provider router, live video service or paid generation was used.
Full animation sets still need approved masters, complete poses, anchor/identity
review, per-phase sampling and an explicit atlas importer if atlas delivery is
chosen. A generation request would need an authorized provider and spending cap.

## Validation

- `npm test`: 417 passed, one pre-existing TODO, 35 test files.
- `npm run build:release`: passes, existing Phaser bundle-size warning only.
- `npm run build:visual`: passes, about 86 kB JS + 11 kB CSS before gzip;
  selected sprites are embedded, no unrelated scene/board/reference payloads.
- Playback + workshop Playwright: 14 passed across Chromium desktop and
  390×844 touch emulation. An initial live-edit reload interrupted one queue
  observation; the complete stable rerun passed without test changes.
- Final mobile sprite-size polish and standalone-link change: targeted workshop
  rerun: all 6 workshop tests passed.
- Standalone built-page Chromium smoke: native sprites loaded, final HP correct,
  no horizontal overflow, no dangling game link, no page errors.
- Forge inspection: 37/37 files passed, no generation calls.
Desktop and touch review screenshots are stored beside this file. Browser
coverage includes scene selection, native image loading, local-save isolation,
normal/reduced pose sampling, skip, missing-image fallback and no overflow.
Existing playback tests cover melee, ranged, care, defeat, sequential HP,
reload/load/new-campaign cancellation and no duplicate rewards.

## Remaining work

1. Owner visual review of this frame and sprite scale; tune before merge.
2. Complete bow/care/hurt/defeat art where missing; validate full action strips.
3. Bind approved cast to authored encounters in coordination with main dev.
4. Physical mobile/Safari visual acceptance. Browser emulation is not hardware.

No external access or permission blocker. The referenced
`~/src/browser-harness/SKILL.md` was absent; repository Playwright tests were used.

## Browser review without a download — preparation, not publication

Recommended next step: a new owner-private ChatGPT Site containing only the
visual workshop. Sites' private deployment operation verifies that the current
owner is the sole allowed viewer, with no groups. Private browser access uses
sign-in. Do not fall back to public access if owner-only verification fails.
This is still a production hosting deployment, not merely a local preview.

`npm run prepare:visual-preview` builds and prepares
`dist/got-visual-preview/index.html` plus its two hashed JS/CSS files; a sibling
JSON receipt records source commit, file hashes and bytes. About 97 KB total.
Selected sprite PNGs are embedded in the JS and therefore are part of any
upload. No full repository, Git history, ROMs, saves, galleries or credentials
belong in this upload. A noindex tag discourages indexing but is not security.
This folder has no authentication itself; owner-only hosting must enforce it.
The standalone wordmark links to the hosted root; source development retains
its original workshop entry link.

Nothing was registered, uploaded, published or exposed through a tunnel.
The current local server is loopback-only. The environment advertises remote
desktop support, but this tool session offers no usable viewer/port-forward
handoff; no verified externally reachable private preview URL exists.

Required authorization: create and publish a new owner-private Site, uploading
only this workshop and its selected sprite bytes. No collaborators, public
access, custom domain, API integrations or generation services are needed.
Hosting billing/quotas were not exposed in the available tool documentation;
no claim of free hosting is made. Suggested spending constraint: existing
included capacity only; stop before any new charge or paid upgrade.

After authorization, use the Sites registration/source/packaging workflow in
an isolated sanitized project, retain its returned project ID, push only the
prepared static source, and deploy through the owner-private operation. Do
not point its source synchronization at this entire game repository. Preserve
owner-only access and confirm a succeeded deployment before sharing its URL.

PR #1 CI check on November 5: head `0084aa2`, no status checks, no workflow
runs, and no `.github/workflows` directory. This is missing CI coverage, not a
failing test. Local checks above are the current evidence. Repository visibility
is private. Reading Actions enablement/permissions returned HTTP 403
`Resource not accessible by integration`; account/admin access is needed to
confirm that setting. No credential or permission changes were attempted.
An actionable follow-up is a scoped PR workflow for unit tests, visual build
and Chromium playback checks, after confirming Actions availability/quota.

## Searchable game reference directory (2026-11-06)

[Game reference directory](../game-references/README.md) now indexes 24 repository
entries (including the existing owner fork) and 4 related references, with a
machine-readable JSON catalog, source links, license caveats and maintenance
instructions. Earlier pinned toolbox research is preserved and linked. Willowmere
and the Hugo Duprez post have no verified repositories; PixelFX's source-post
mapping remains tentative. No new dependency, code or art was imported.

Validation: JSON parse, required fields, unique ids/repository URLs and README
coverage passed for 28 entries. Documentation only; game suites were not rerun.
Next: resolve the recorded reference gaps and add future owner-shared links here.
Existing visual acceptance, hosting and merge/deployment gates remain unchanged.

### Catalog handoff (2026-12-17)

The [catalog](../game-references/README.md) now indexes the Hugo Duprez link
under Sprite Fusion Pixel Art Generator, based on the original conversation
and the official product page. The X media remains unverified, and the
hosted generator has no verified source repository. This changes no assets
or runtime code. Catalog consistency was checked; game tests were not rerun.
Next: use the catalog for art references only; the visual review gates above
are unchanged. No service adopted, installed or used to process assets.
