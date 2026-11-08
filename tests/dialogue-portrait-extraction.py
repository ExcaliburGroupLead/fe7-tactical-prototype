"""Optional asset-tool regression gate: python tests/dialogue-portrait-extraction.py."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("portrait_extractor", ROOT / "scripts/extract-dialogue-portraits.py")
extractor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(extractor)


class PortraitExtractionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="portrait-extraction-test-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.sheets = self.root / "sheets"
        self.output = self.root / "output"
        self.source = self.sheets / "stark-family/sheets/eddard-02-details-v02.png"
        self.source.parent.mkdir(parents=True)
        image = Image.new("RGB", (256, 256))
        image.putdata([(x, y, (x + y) % 256) for y in range(256) for x in range(256)])
        image.save(self.source)
        self.original = self.source.read_bytes()
        entry = {"id": "eddard", "source_path": "assets/got-book-one/stark-family/sheets/eddard-02-details-v02.png", "source_sha256": extractor.digest(self.original), "source_git_blob": hashlib.sha1(b"blob " + str(len(self.original)).encode() + b"\0" + self.original).hexdigest(), "source_dimensions": [256, 256], "crop_xywh": [12, 14, 180, 180], "output_path": extractor.OUTPUT_PREFIX + "eddard.png", "output_dimensions": [160, 160]}
        entry["output_sha256"] = extractor.digest(extractor.extract(self.original, entry))
        self.manifest = {"version": 1, "source_commit": extractor.SOURCE_COMMIT, "method": "pixel-center-nearest-rgb8-stored-png-v1", "portraits": [entry]}
        self.manifest_path = self.root / "manifest.json"
        self.target = self.output / entry["output_path"]

    def run_recipe(self, check=False):
        self.manifest_path.write_text(json.dumps(self.manifest))
        return extractor.run(self.manifest_path, self.sheets, self.output, check)

    def test_exact_pixels_reproducible_and_source_unchanged(self):
        self.assertEqual(self.run_recipe(), 1)
        first = self.target.read_bytes()
        self.assertEqual(self.run_recipe(), 1)
        self.assertEqual(first, self.target.read_bytes())
        self.assertEqual(self.source.read_bytes(), self.original)
        self.assertEqual(self.run_recipe(check=True), 1)
        with Image.open(self.target) as image:
            self.assertEqual(image.size, (160, 160))
            for x, y in [(0, 0), (31, 79), (159, 159)]:
                sx, sy = 12 + ((2 * x + 1) * 180) // 320, 14 + ((2 * y + 1) * 180) // 320
                self.assertEqual(image.getpixel((x, y)), (sx, sy, (sx + sy) % 256))

    def test_source_hash_and_git_identity_checked_before_writes(self):
        entry = self.manifest["portraits"][0]
        original_sha = entry["source_sha256"]
        entry["source_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "Source SHA256"):
            self.run_recipe()
        entry["source_sha256"] = original_sha
        entry["source_git_blob"] = "0" * 40
        with self.assertRaisesRegex(ValueError, "Git blob"):
            self.run_recipe()
        self.assertFalse(self.target.exists())

    def test_full_sheet_output_and_unbounded_rectangle_rejected(self):
        entry = self.manifest["portraits"][0]
        entry["output_path"] = entry["source_path"]
        with self.assertRaisesRegex(ValueError, "output path"):
            self.run_recipe()
        entry["output_path"] = extractor.OUTPUT_PREFIX + "eddard.png"
        entry["crop_xywh"] = [0, 0, 300, 300]
        with self.assertRaisesRegex(ValueError, "rectangle"):
            self.run_recipe()
        entry["crop_xywh"] = [0, 0, 160, 160]
        entry["output_dimensions"] = [256, 256]
        with self.assertRaisesRegex(ValueError, "bounded"):
            self.run_recipe()
        self.assertFalse(self.target.exists())

    def test_changed_output_detected_without_rewriting_it(self):
        self.run_recipe()
        self.target.write_bytes(b"changed crop")
        with self.assertRaisesRegex(ValueError, "differs"):
            self.run_recipe(check=True)
        self.assertEqual(self.target.read_bytes(), b"changed crop")

    def test_wrong_character_and_symlinked_source_rejected(self):
        self.manifest["portraits"][0]["source_path"] = "assets/got-book-one/stark-family/sheets/arya-02-details-v02.png"
        with self.assertRaisesRegex(ValueError, "matching existing"):
            self.run_recipe()
        self.manifest["portraits"][0]["source_path"] = "assets/got-book-one/stark-family/sheets/eddard-02-details-v02.png"
        elsewhere = self.root / "original.png"
        self.source.rename(elsewhere)
        self.source.symlink_to(elsewhere)
        with self.assertRaisesRegex(ValueError, "symlinks"):
            self.run_recipe()


if __name__ == "__main__":
    unittest.main()
