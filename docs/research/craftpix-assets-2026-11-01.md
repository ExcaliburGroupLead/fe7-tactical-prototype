# Craftpix asset and environment source

Workstream update: the owner subsequently selected the separate GoT-inspired
game and assigned this chat mechanics/core design, while the other chat handles
characters and scene layouts. The source research below remains useful for
later integration; the proposed terrain/sprite pass is no longer this chat's
immediate task. See `../got-gameplay-design.md`.

The owner requested this source on 2026-11-01 through
[SongSong's post](https://x.com/songsong/status/2116861427415908531).
The post links to [Craftpix Freebies](https://craftpix.net/freebies/), a catalog
of ready-made 2D sprites, tiles, UI and effects. These assets can be adapted and
assembled into game environments; the catalog itself does not generate images.

## Selected first candidate

[Free Medieval Fortress Top-Down Pixel Minigame Kit](https://craftpix.net/freebies/free-medieval-fortress-top-down-pixel-minigame-kit/)
fits a small original top-down tactical encounter. The official page lists:

- Grass/dirt, stone floors, walls/corners, gates, trees, rocks and props.
- Animated gates, torches and campfires, plus interface icons.
- Nine characters with idle, walk, attack and other animation categories.
- PNG/PSD formats and free personal/commercial use.

These are verified page descriptions, not inspected archive contents. Native
tile/frame sizes, movement directions, frame counts, anchors and any mounted
character coverage remain unverified. Do not assume it includes an Alder-ready
cavalier or replace an existing unit with an incompatible sprite.

## Current official license

[File Licenses](https://craftpix.net/file-licenses/) was read in an ordinary
browser on 2026-11-01. The Freebie Products section applies to the candidate:

- Section 2.1 permits use in personal/commercial projects, modification and
  distribution of games containing the assets. Attribution is optional.
- Section 2.2 prohibits reselling source/slightly modified artwork or exposing
  reusable artwork through an asset-saving/exporting app. Its explicit example
  permits art used as part of a game's play. Keep source archives and unused
  artwork out of distributable game packages.
- Section 3.1.1 prohibits using free/premium assets or derivatives for
  "training, fine-tuning, developing, testing, validating, or improving" AI/ML
  and related systems. The page does not explicitly resolve every ordinary
  generative-inference use. Use Craftpix assets through deterministic import,
  editing and game assembly; do not upload them as generative-image references
  or use them to train/test/improve AI systems. Wholly original generation can
  remain a separate pipeline without Craftpix inputs.

Verify the downloaded pack's own notices too. Retain the source URL, retrieval
date, license evidence and hashes. Buying a membership is not authorized or
needed for this free candidate.

## Access prerequisite

The candidate's [free download](https://craftpix.net/download/115741/) returned
a normal HTML page stating **JUST SIGN IN FOR DOWNLOAD**. No Craftpix account
or runtime binding is available here. No login, account creation, purchase,
archive download or runtime asset import occurred.

The owner can sign in through their browser, download the free original ZIP and
attach that ZIP to this task. Do not ask for passwords/session cookies or use a
third-party login workaround. Public-page HTTP requests initially encountered
Cloudflare 403 responses; an ordinary browser reached the license and product
pages without disabling verification or bypassing challenges.

Public-page evidence is retained outside the checkout under
`/workspace/.fe7-cloud/craftpix-research/`. It contains no credentials.

## First implementation pass after the ZIP is available

The owner has selected the separate GoT-inspired game. Coordinate any visual
pass with the character/scene workstream and preserve its pending approvals.
The following earlier pilot outline is reference guidance for later integration,
not authorization for this chat to duplicate the other chat's art/scene work.

1. Inventory only needed PNGs and notices, record hashes and dimensions, and
   inspect sheets before choosing frame sizes. Keep PSDs/archive outside served
   runtime assets. Select a coherent small subset rather than combining packs.
2. Prepare plains, forest, wall and fort visuals for Eastern Watchpost. Fit the
   existing 8 x 7 tactical map; its terrain IDs/costs remain authoritative.
   Current procedural source textures are 32 x 32; verify compatibility instead
   of assuming downloaded tiles have that size.
3. Add one compatible infantry sprite with fixed foot anchor and idle/walk
   timing, then assess mounted coverage separately. Existing source textures
   are 24 x 26 for infantry and 28 x 26 for cavalry; preserve readable scale.
4. Register real Phaser textures/animations with original placeholders retained
   where the pack lacks coverage. Animation consumes resolved battle events;
   frame timing never changes movement legality, damage or battle RNG.
5. Check tile seams, transparency, overlay visibility and character readability
   at native scale and mobile viewport. Run unit tests, build and real-input
   desktop/mobile E2E against the integrated game. Record actual visual results.

## Readiness

The gameplay foundation is ready for the next development milestone. Its last
verified results are 94 unit/controller tests passed with one Take TODO,
18 desktop/mobile browser cases passed, and a passing production build. Still
generation and pinned PNG inspection are available. Production sprite/atlas
import and animation handling need the first real asset pilot; no Craftpix
asset has yet been imported or approved as the final visual design.

Physical-device acceptance and a hosted game URL remain separate unfinished
items. Environment publication does not host the game. Repository privacy,
reference-file serving denials and the existing no-push/no-deployment boundary
remain in force.
