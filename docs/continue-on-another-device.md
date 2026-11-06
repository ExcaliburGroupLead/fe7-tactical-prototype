# Continue on another device

The project repository contains the game source, saved character approval sheets, both sprite editions, generated masters, exact prompts where retained, conversion configs, provenance, exported effects, tests and local preview pages. Generating new AI artwork requires an image-generation tool, but running the game and using the saved art does not require an API key.

## Checkout and run

Install Node.js 22.12 or newer and Git, authenticate a GitHub account with access to this private repository, then:

```sh
git clone https://github.com/ExcaliburGroupLead/fe7-tactical-prototype.git
cd fe7-tactical-prototype
git switch codex/others-return
npm ci
npm run dev
```

Open the Vite URL printed by the command. The default port is 5173:

- `/the-others-return.html` — beyond-the-Wall prologue.
- `/wolves-of-winterfell.html` — Gared's sentence and the direwolf pups.
- `/winterfell-secrets.html` — Robert's visit, Lysa's warning and Bran's playable tower climb.
- `/assets/got-book-one/index.html` — character/world artwork gallery.
- `/assets/got-book-one/pixel-sprites/simplified-v02/index.html` — all 94 simplified sprites.
- `/` — separate FE7 study prototype.

Read `MEMORY.md` and the relevant chapter document before changing game rules or reusable assets. The current working branch is `codex/others-return`; pull that branch on each device before starting, and commit/push before switching devices. Do not copy `node_modules` or `dist`; regenerate them locally.

## Verify and rebuild

```sh
npm test
npm run build
```

The PNG conversion utilities use the repository's `pngjs` dev dependency, installed by `npm ci`. No Codex-specific local package path is needed on another device. Native sprite PNGs and atlases are already saved; extraction scripts intentionally refuse overwriting an existing result. To revise a master, create a new versioned config/output folder and inspect its preview before updating runtime imports.

Optional independent Python image checks:

```sh
python3 -m venv .local-reference/art-venv
.local-reference/art-venv/bin/python -m pip install numpy Pillow
.local-reference/art-venv/bin/python tools/character-art/inspect_stills.py assets/got-book-one/pixel-sprites/simplified-v02/native --require-transparent --report .local-reference/sprite-inspection.json
```

PixelFX exports can be reproduced with `node tools/character-art/export_prologue_fx.mjs`; notices and pinned source are included under `tools/vendor/pixelfx/`. Generated environment conversion uses `tools/character-art/resize_generated_environment.mjs` and records source/output hashes.

The repository is private and includes the owner's separately authorized reference ROMs. Vite excludes `reference-roms/` and `.local-reference/` from browser serving. Original downloaded CraftPix packs and machine-specific research builds remain local; the game includes its needed adapted artwork and source/license records.
