#!/usr/bin/env python3
"""Extract only audited browser runtime files from the immutable v1 ZIP."""
import argparse
import hashlib
import json
import stat
import zipfile
from pathlib import Path, PurePosixPath

EXPECTED_ZIP_SHA256 = '9c7834350144fae27a8fa0a3832d4d9654c3226d2fb131b14d20db8028970918'
EXTRAS = {'CREDITS.txt', 'licenses/Phaser-LICENSE.txt', 'licenses/EventEmitter3-LICENSE.txt'}
ENTRIES = {'got-game.html', 'the-others-return.html'}

def sha(data):
    return hashlib.sha256(data).hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('out', type=Path, help='new, not existing output directory')
    parser.add_argument('--inventory', type=Path, required=True, help='new JSON file outside output')
    args = parser.parse_args()
    if args.out.exists() or args.inventory.exists():
        raise SystemExit('Output and inventory must not exist; refusing to overwrite')
    if args.out.resolve() in args.inventory.resolve().parents:
        raise SystemExit('Inventory must remain outside the served directory')
    raw = args.archive.read_bytes()
    if sha(raw) != EXPECTED_ZIP_SHA256:
        raise SystemExit('ZIP SHA256 differs from the verified release')
    with zipfile.ZipFile(args.archive) as archive:
        infos = archive.infolist()
        names = [info.filename for info in infos]
        if len(names) != 69 or len(set(names)) != len(names):
            raise SystemExit('Unexpected or duplicate ZIP members')
        manifest = json.loads(archive.read('demo-files.json'))
        if manifest.get('version') != 1 or manifest.get('entry') != 'got-game.html':
            raise SystemExit('Unexpected manifest')
        files = manifest['files']
        selected = {name for name in files if name in ENTRIES or name in EXTRAS or name.startswith('assets/')}
        if len(files) != 66 or len(selected) != 65 or not (ENTRIES | EXTRAS) <= selected:
            raise SystemExit('Unexpected selected/manifest file count')
        content = {}
        for name in sorted(selected):
            path = PurePosixPath(name)
            if path.is_absolute() or '..' in path.parts or '\\' in name:
                raise SystemExit('Unsafe archive path')
            if name.startswith('assets/') and len(path.parts) != 2:
                raise SystemExit('Nested asset path is not allowed')
            info = archive.getinfo(name)
            if stat.S_ISLNK(info.external_attr >> 16) or info.is_dir():
                raise SystemExit('Symlink/directory is not allowed')
            data = archive.read(info)
            if sha(data) != files[name]:
                raise SystemExit('Manifest hash mismatch for ' + name)
            content[name] = data
    args.out.mkdir(parents=True, exist_ok=False)
    for name, data in content.items():
        dest = args.out.joinpath(*PurePosixPath(name).parts)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    inventory = {'source_zip_sha256': EXPECTED_ZIP_SHA256, 'count': len(content), 'files': {name: {'sha256': sha(data), 'bytes': len(data)} for name, data in content.items()}}
    args.inventory.write_text(json.dumps(inventory, indent=2) + '\n')
    print('Prepared', len(content), 'verified files at', args.out)

if __name__ == '__main__':
    main()
