# Prologue frame animations

32 fresh generated PNG frames form eight four-frame clips. Each image is 64×64 RGBA with origin `(32, 60)`. The four actors have right-facing walk cycles; action rows show Waymar's guard/parry/thrust/recovery, the Other's ice-blade attack, Will climbing and risen Waymar grabbing. Static idle and fallen poses remain separate assets.

`manifest.json` lists frame paths, origins, source hashes and suggested playback rates. `prologue-walk-v01-atlas.png` and `prologue-actions-v01-atlas.png` are 256×256 sheets with matching JSON frame maps. `review/index.html` plays all clips locally for inspection. Actions repeat in that preview only; scene events control their production timing.

Built-in imagegen created the new poses from the approved patrol and White Walker references. Each actor row uses one shared sampling scale and explicit body anchors. Generated masters, prompts and provenance are preserved. Local export performs nearest-neighbor RGBA sampling and transparent padding only. It does not redraw, quantize, threshold or clean pixels. Reduction discards detail; partial alpha is retained.

All 131,072 native RGBA samples and 131,072 atlas pixels passed independent source-coordinate verification. All 32 frames have clear outer borders and no source-region cuts through adjacent substantial-alpha pixels. Every action frame's main silhouette, including hands and blade, is continuous under an eight-neighbor alpha>127 diagnostic. Forge still-image checks passed for all 32 PNGs. Those alpha thresholds are read-only diagnostics, never edits.

The clips use four compact keyframes and only the right-facing side/three-quarter view. They are not separate north/south directional animations. Motion and story staging still require review in the actual scene.
