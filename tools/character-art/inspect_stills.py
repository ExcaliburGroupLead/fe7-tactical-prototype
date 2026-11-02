#!/usr/bin/env python3
"""Read-only technical observations for still character boards or sprite PNGs.

Uses the pinned Agent Sprite Forge loader, alpha geometry, file references,
and no-clobber JSON writer. Never changes input images or approves their art.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import platform
import sys

sys.dont_write_bytecode = True
VENDOR = Path(__file__).resolve().parents[1] / "vendor/agent-sprite-forge"
sys.path.insert(0, str(VENDOR / "skills/generate2dsprite/scripts"))

import numpy as np
import PIL
import forge_core

COMMIT = "5324342fdfab72430f4e9604f3fe427009f8596d"


def check(name: str, value: object, expected: object, passed: bool) -> dict:
    return {"id": name, "value": value, "expected": expected,
            "status": "pass" if passed else "fail"}


def inspect(path: Path, args: argparse.Namespace, base: Path) -> dict:
    image, info = forge_core.load_rgba(path)
    pixels = np.asarray(image, dtype=np.uint8)
    alpha = pixels[..., 3]
    width, height = image.size
    visible = alpha > 0
    rgb = pixels[..., :3][visible].astype(np.uint32)
    packed = (rgb[:, 0] << 16) | (rgb[:, 1] << 8) | rgb[:, 2]
    colors, counts = np.unique(packed, return_counts=True)
    order = np.lexsort((colors, -counts))[:12]
    top_colors = [{"hex": f"#{int(colors[i]):06X}", "pixels": int(counts[i])}
                  for i in order]
    checks = [check("png_format", info["format"], "PNG", info["format"] == "PNG"),
              check("still_image", info["frames"], 1, info["frames"] == 1),
              check("nonempty_visible_pixels", int(visible.sum()), "> 0", bool(visible.any()))]
    if args.width is not None:
        checks.append(check("width", width, args.width, width == args.width))
    if args.height is not None:
        checks.append(check("height", height, args.height, height == args.height))
    if args.require_transparent:
        checks.append(check("transparent_pixels", int((alpha == 0).sum()), "> 0",
                            bool((alpha == 0).any())))
    info.pop("path")
    return {
        "input": forge_core.file_ref(path, base),
        "status": "fail" if any(c["status"] == "fail" for c in checks) else "pass",
        "checks": checks,
        "image": info,
        "alpha": {
            "minimum": int(alpha.min()), "maximum": int(alpha.max()),
            "transparent_pixels": int((alpha == 0).sum()),
            "partial_pixels": int(((alpha > 0) & (alpha < 255)).sum()),
            "opaque_pixels": int((alpha == 255).sum()),
            "binary": bool(np.all((alpha == 0) | (alpha == 255))),
            "geometry_threshold": forge_core.ALPHA_GEOMETRY_THRESHOLD,
            "geometry_bbox_xyxy": forge_core.subject_bbox(pixels),
            "bbox_interpretation": "Alpha coverage only; this does not identify body parts, weapons, or clipping.",
        },
        "palette_observation": {
            "exact_visible_rgb_color_count": int(colors.size),
            "most_frequent_visible_rgb": top_colors,
            "note": "Counts all visible RGB values, including any background/text; observations are not an approved palette.",
        },
    }


def positive(text: str) -> int:
    value = int(text)
    if value < 1:
        raise argparse.ArgumentTypeError("must be positive")
    return value


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", nargs="+", type=Path, help="still PNG files or directories of PNGs")
    parser.add_argument("--report", type=Path, help="new JSON path; refuses to overwrite an existing file")
    parser.add_argument("--width", type=positive, help="optional expected width")
    parser.add_argument("--height", type=positive, help="optional expected height")
    parser.add_argument("--require-transparent", action="store_true",
                        help="only for isolated cutouts; opaque approval boards normally omit this")
    args = parser.parse_args()
    paths = []
    for source in args.inputs:
        if source.is_dir():
            paths.extend(sorted(p for p in source.iterdir() if p.is_file() and p.suffix.lower() == ".png"))
        else:
            paths.append(source)
    paths = list(dict.fromkeys(p.resolve() for p in paths))
    if not paths:
        raise ValueError("No PNG inputs found")
    base = args.report.resolve().parent if args.report else Path.cwd()
    records = []
    for path in paths:
        try:
            records.append(inspect(path, args, base))
        except (OSError, ValueError) as error:
            records.append({"input": {"path": forge_core.portable_path(path, base)},
                            "status": "fail", "error": str(error)})
    document = {
        "schema": "character-art.still-inspection.v1",
        "status": "fail" if any(r["status"] == "fail" for r in records) else "pass",
        "tool": {"name": "inspect_stills", "version": "1.0.0",
                 "forge_commit": COMMIT, "forge_version": forge_core.FORGE_PACKAGE_VERSION,
                 "python": platform.python_version(), "numpy": np.__version__, "pillow": PIL.__version__},
        "scope": "File integrity, dimensions, alpha coverage and RGB observations only.",
        "not_proven": ["Identity, anatomy, costume accuracy, age, text and continuity require visual review.",
                       "Technical checks do not establish runtime readiness or approval as animation masters.",
                       "No animation, grid-cell, motion or game-size readability checks were run."],
        "files": records,
    }
    if args.report:
        forge_core.write_json(args.report, document)
        print(json.dumps({"status": document["status"], "report": str(args.report), "files": len(records)}))
    else:
        print(json.dumps(document, indent=2))
    return 1 if document["status"] == "fail" else 0


if __name__ == "__main__":
    raise SystemExit(forge_core.run_cli(main))
