#!/usr/bin/env python3
"""Read-only independent verification of the generated-art native manifest.

Pillow/NumPy decode source and output assets; this script never writes images.
An optional new JSON report records the checks without overwriting prior reports.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text())
    assert manifest["schema"] == "got-native-sprite-manifest.v1"
    base = args.manifest.parent
    atlas_path = base / manifest["atlas"]["image"]
    assert sha(atlas_path) == manifest["atlas"]["sha256"]
    atlas = np.array(Image.open(atlas_path).convert("RGBA"))
    masters = {}
    records = []
    for entry in manifest["entries"]:
        sprite_path = base / entry["native_path"]
        assert sha(sprite_path) == entry["sha256"], entry["id"]
        image = Image.open(sprite_path)
        assert image.mode == "RGBA" and image.size == (64, 64), entry["id"]
        native = np.array(image)
        master_path = (base / entry["source_master"]).resolve()
        if master_path not in masters:
            assert sha(master_path) == entry["source_master_sha256"]
            masters[master_path] = np.array(Image.open(master_path).convert("RGBA"))
        master = masters[master_path]
        scale = entry["sampling_scale"]["numerator"] / entry["sampling_scale"]["denominator"]
        ax, ay = entry["anchor_px"]
        sx0, sy0 = entry["source_anchor"]
        yy, xx = np.indices((64, 64))
        sx = np.floor(sx0 + (xx + 0.5 - ax) / scale).astype(int)
        sy = np.floor(sy0 + (yy + 0.5 - ay) / scale).astype(int)
        selected = np.zeros((64, 64), dtype=bool)
        source_selected = np.zeros(master.shape[:2], dtype=bool)
        for x0, y0, x1, y1 in entry["source_regions_xyxy"]:
            selected |= (sx >= x0) & (sx < x1) & (sy >= y0) & (sy < y1)
            source_selected[y0:y1, x0:x1] = True
        # Diagnostic only: no alpha or source pixels are changed. A pair of
        # neighboring substantial-alpha pixels must not be split by an ROI.
        core = master[:, :, 3] > 127
        boundary_crossings = 0
        for axis in (0, 1):
            before = [slice(None), slice(None)]
            after = before.copy()
            before[axis], after[axis] = slice(None, -1), slice(1, None)
            before, after = tuple(before), tuple(after)
            crossing = (source_selected[before] != source_selected[after]) & core[before] & core[after]
            boundary_crossings += int(crossing.sum())
        assert boundary_crossings == 0, f"Source ROI cuts substantial alpha: {entry['id']}"
        expected = np.zeros((64, 64, 4), dtype=np.uint8)
        expected[selected] = master[sy[selected], sx[selected]]
        assert np.array_equal(native, expected), f"Source sampling mismatch: {entry['id']}"
        frame = entry["frame"]
        x, y, w, h = (frame[key] for key in ("x", "y", "w", "h"))
        assert np.array_equal(native, atlas[y:y+h, x:x+w]), f"Atlas mismatch: {entry['id']}"
        alpha = native[:, :, 3]
        assert not np.any(np.concatenate((alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1])))
        assert np.any(alpha == 0) and np.any(alpha > 0)
        records.append({"id": entry["id"], "source_rgba_samples_verified": 4096,
                        "atlas_rgba_pixels_verified": 4096, "canvas": [64, 64],
                        "border_clear": True, "exact_source_sampling": True,
                        "source_alpha127_boundary_crossings": boundary_crossings,
                        "atlas_roundtrip": True, "partial_alpha_pixels": int(np.sum((alpha > 0) & (alpha < 255)))})
    assert len(records) == manifest["counts"]["expected"]
    assert len({r["id"] for r in records}) == len(records)
    result = {"schema": "native-independent-verification.v1", "status": "passed",
              "method": "Independent Pillow/NumPy decoding and inverse nearest-neighbor coordinate calculation; read-only image inspection.",
              "manifest_sha256": sha(args.manifest), "sprites": len(records),
              "source_rgba_pixels_verified": len(records)*4096,
              "atlas_rgba_pixels_verified": len(records)*4096,
              "masters": len(masters), "entries": records}
    if args.report:
        with args.report.open("x") as file:
            json.dump(result, file, indent=2)
            file.write("\n")
    print(json.dumps({k: v for k, v in result.items() if k != "entries"}, indent=2))


if __name__ == "__main__":
    main()
