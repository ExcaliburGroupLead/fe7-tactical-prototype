#!/usr/bin/env python3
"""Read-only independent verification of all three Wolves actor/prop folders.

Pillow/NumPy independently decode and compare exact source samples. No images
are written or altered. Run from any directory; new JSON reports are exclusive.
"""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

BASE = Path(__file__).resolve().parents[2]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    total = []
    for folder in ("cast", "props", "pups"):
        base = BASE / folder
        records = []
        for report_file in sorted(base.glob("*-extraction-report.json")):
            report = json.loads(report_file.read_text())
            source = (base / report["source"]["path"]).resolve()
            assert sha(source) == report["source"]["sha256"]
            config = (base / report["processing"]["config"]).resolve()
            assert sha(config) == report["processing"]["config_sha256"]
            master = np.array(Image.open(source).convert("RGBA"))
            atlas_file = base / report["atlas"]["file"]
            assert sha(atlas_file) == report["atlas"]["sha256"]
            atlas = np.array(Image.open(atlas_file).convert("RGBA"))
            frames = json.loads(atlas_file.with_suffix(".json").read_text())["frames"]
            w, h = report["processing"]["canvas"]
            ax, ay = report["processing"]["anchor"]
            for entry in report["sprites"]:
                native_file = base / entry["file"]
                assert sha(native_file) == entry["sha256"]
                image = Image.open(native_file)
                assert image.mode == "RGBA" and image.size == (w, h)
                native = np.array(image)
                scale = entry["sampling_scale"]["numerator"] / entry["sampling_scale"]["denominator"]
                yy, xx = np.indices((h, w))
                sx = np.floor(entry["source_anchor"][0] + (xx + .5 - ax) / scale).astype(int)
                sy = np.floor(entry["source_anchor"][1] + (yy + .5 - ay) / scale).astype(int)
                selected = np.zeros((h, w), dtype=bool)
                source_selected = np.zeros(master.shape[:2], dtype=bool)
                for x0, y0, x1, y1 in entry["source_regions_xyxy"]:
                    selected |= (sx >= x0) & (sx < x1) & (sy >= y0) & (sy < y1)
                    source_selected[y0:y1, x0:x1] = True
                expected = np.zeros((h, w, 4), dtype=np.uint8)
                expected[selected] = master[sy[selected], sx[selected]]
                assert np.array_equal(native, expected), f"Source sampling: {entry['id']}"
                core = master[:, :, 3] > 127  # diagnostic only, never an edit
                crossings = 0
                for axis in (0, 1):
                    before, after = [slice(None)] * 2, [slice(None)] * 2
                    before[axis], after[axis] = slice(None, -1), slice(1, None)
                    before, after = tuple(before), tuple(after)
                    crossings += int(((source_selected[before] != source_selected[after]) & core[before] & core[after]).sum())
                assert crossings == 0, f"ROI cuts substantial alpha: {entry['id']}"
                f = frames[entry["id"]]["frame"]
                assert np.array_equal(native, atlas[f["y"]:f["y"]+h, f["x"]:f["x"]+w])
                alpha = native[:, :, 3]
                assert not np.any(np.concatenate((alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1])))
                assert np.any(alpha > 0) and np.any(alpha == 0)
                records.append({"id": entry["id"], "canvas": [w, h], "anchor": [ax, ay],
                                "source_rgba_samples_verified": w*h, "atlas_rgba_pixels_verified": w*h,
                                "source_alpha127_boundary_crossings": crossings,
                                "exact_source_sampling": True, "atlas_roundtrip": True,
                                "nonempty": True, "transparent_border": True,
                                "partial_alpha_pixels": int(((alpha > 0) & (alpha < 255)).sum())})
        assert len({r["id"] for r in records}) == len(records)
        result = {"schema": "chapter-native-independent-verification.v1", "status": "passed",
                  "method": "Read-only independent Pillow/NumPy source sampling and atlas comparison; alpha127 is diagnostic only.",
                  "sprite_count": len(records), "source_rgba_pixels_verified": sum(r["source_rgba_samples_verified"] for r in records),
                  "atlas_rgba_pixels_verified": sum(r["atlas_rgba_pixels_verified"] for r in records), "entries": records}
        report_path = base / "review/independent-verification-v01.json"
        if report_path.exists():
            assert json.loads(report_path.read_text()) == result, "Existing verification differs; choose a new report version."
        else:
            with report_path.open("x") as out:
                json.dump(result, out, indent=2); out.write("\n")
        total.extend(records)
        print(folder, len(records), result["source_rgba_pixels_verified"], "exact source pixels passed")
    assert len(total) == 37
    print("All 37 native assets passed;", sum(r["source_rgba_samples_verified"] for r in total), "source samples verified.")


if __name__ == "__main__":
    main()
