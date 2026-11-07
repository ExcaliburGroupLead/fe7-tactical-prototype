#!/usr/bin/env python3
"""Reproduce approved face crops from unchanged private character detail sheets.

Python 3 + Pillow are needed only to decode the existing source PNGs. Output uses
explicit pixel-center nearest sampling and stored PNG/DEFLATE bytes, so encoder
versions, timestamps and image metadata cannot change the published crop hashes.
The release build consumes the checked-in small crops, never these source sheets.
"""
import argparse
import binascii
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import struct
import sys
import zlib

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE_COMMIT = "8ec0674e364794ac78a356e208b103043f18a627"
PORTRAIT_IDS = {"eddard", "jon", "catelyn", "bran", "robb", "sansa", "arya", "cersei", "jaime", "robert"}
SHEET_PREFIX = PurePosixPath("assets/got-book-one")
OUTPUT_PREFIX = "assets/got-book-one/dialogue-portraits/"
MAX_SOURCE_BYTES = 32 * 1024 * 1024


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def regular_path(root, relative, must_exist=True):
    root = root.resolve()
    require(not relative.is_absolute() and all(p not in ("", ".", "..") for p in relative.parts), "Unsafe portrait path.")
    target = root
    for part in relative.parts:
        target = target / part
        require(not target.is_symlink(), "Portrait paths must not contain symlinks.")
    require(target.is_relative_to(root), "Portrait path escaped its root.")
    if must_exist:
        require(target.is_file() and target.stat().st_size <= MAX_SOURCE_BYTES, "Missing or oversized portrait input.")
    return target


def png_chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", binascii.crc32(kind + data) & 0xFFFFFFFF)


def encode_rgb_png(width, height, pixels):
    """PNG RGB8, filter None, RFC 1950/1951 stored blocks. No mutable metadata."""
    require(len(pixels) == width * height * 3, "Invalid output pixel count.")
    raw = b"".join(b"\x00" + pixels[y * width * 3:(y + 1) * width * 3] for y in range(height))
    blocks = []
    for offset in range(0, len(raw), 65535):
        block = raw[offset:offset + 65535]
        final = offset + len(block) == len(raw)
        blocks.append(bytes([1 if final else 0]) + struct.pack("<HH", len(block), len(block) ^ 0xFFFF) + block)
    compressed = b"\x78\x01" + b"".join(blocks) + struct.pack(">I", zlib.adler32(raw) & 0xFFFFFFFF)
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + png_chunk(b"IHDR", header) + png_chunk(b"IDAT", compressed) + png_chunk(b"IEND", b"")


def extract(source, entry):
    require(digest(source) == entry["source_sha256"], f'Source SHA256 mismatch: {entry["id"]}')
    blob = hashlib.sha1(b"blob " + str(len(source)).encode("ascii") + b"\0" + source).hexdigest()
    require(blob == entry["source_git_blob"], f'Source Git blob mismatch: {entry["id"]}')
    with Image.open(io.BytesIO(source)) as image:
        require(image.format == "PNG" and list(image.size) == entry["source_dimensions"], "Unexpected source image dimensions or format.")
        require(image.width * image.height <= 8_000_000, "Portrait source exceeds the pixel limit.")
        image = image.convert("RGB")
        x, y, width, height = entry["crop_xywh"]
        require(all(type(v) is int for v in (x, y, width, height)) and x >= 0 and y >= 0 and width > 0 and height > 0 and x + width <= image.width and y + height <= image.height, "Crop rectangle exceeds source image.")
        out_width, out_height = entry["output_dimensions"]
        require((out_width, out_height) == (160, 160), "Only bounded 160 by 160 face crops are permitted.")
        source_pixels = image.load()
        pixels = bytearray()
        for oy in range(out_height):
            sy = y + min(height - 1, ((2 * oy + 1) * height) // (2 * out_height))
            for ox in range(out_width):
                sx = x + min(width - 1, ((2 * ox + 1) * width) // (2 * out_width))
                pixels.extend(source_pixels[sx, sy])
        return encode_rgb_png(out_width, out_height, bytes(pixels))


def run(manifest_path, sheet_root, output_root, check=False):
    manifest = json.loads(manifest_path.read_text())
    require(manifest["version"] == 1 and manifest["source_commit"] == SOURCE_COMMIT, "Unsupported portrait source manifest.")
    require(manifest["method"] == "pixel-center-nearest-rgb8-stored-png-v1", "Unsupported portrait extraction method.")
    portraits = manifest["portraits"]
    require(isinstance(portraits, list) and 1 <= len(portraits) <= len(PORTRAIT_IDS), "Invalid portrait count.")
    ids = [entry["id"] for entry in portraits]
    require(len(set(ids)) == len(ids) and set(ids) <= PORTRAIT_IDS, "Invalid or duplicate portrait identity.")
    prepared = []
    for entry in portraits:
        source_path = PurePosixPath(entry["source_path"])
        relative = source_path.relative_to(SHEET_PREFIX)
        require(len(relative.parts) == 3 and relative.parts[0] in ("stark-family", "lannister-family", "baratheon-family") and relative.parts[1] == "sheets" and relative.name.startswith(entry["id"] + "-02-details-v") and relative.suffix == ".png", "Only the matching existing detail sheet may be used.")
        require(entry["output_path"] == OUTPUT_PREFIX + entry["id"] + ".png", "Invalid portrait output path.")
        original = regular_path(sheet_root, relative).read_bytes()
        output = extract(original, entry)
        require(digest(output) == entry["output_sha256"], f'Portrait output hash mismatch: {entry["id"]}')
        target = regular_path(output_root, PurePosixPath(entry["output_path"]), must_exist=check)
        if check:
            require(target.read_bytes() == output, f'Committed portrait differs from its exact crop: {entry["id"]}')
        prepared.append((target, output))
    # Validate every original/crop before writing any runtime output.
    if not check:
        for target, output in prepared:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(output)
    return len(prepared)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, default=ROOT / "docs/release/dialogue-portrait-crops.json")
    parser.add_argument("--sheet-root", type=Path, default=ROOT / "assets/got-book-one")
    parser.add_argument("--output-root", type=Path, default=ROOT)
    parser.add_argument("--check", action="store_true", help="Verify source-to-crop equivalence without writing files.")
    args = parser.parse_args()
    try:
        count = run(args.manifest, args.sheet_root, args.output_root, args.check)
        print(f'{"Verified" if args.check else "Wrote"} {count} existing-sheet portraits; originals unchanged.')
    except (ValueError, OSError, KeyError, TypeError) as error:
        print(f"Portrait extraction refused: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
