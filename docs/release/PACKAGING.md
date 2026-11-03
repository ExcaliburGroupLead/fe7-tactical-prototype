# Reproduce the private release package

Use Node 24 with the repository dependencies installed. Packaging and the
player launcher use Node only; no ZIP utility or Python installation is needed.

```sh
node scripts/build-got-release.mjs
node scripts/package-got-release.mjs --out /path/to/a-new-release-folder
```

The builder writes only `dist/got-release/` and a separate build receipt. The
prologue HTML receives a release-context meta marker only in this build; the
source and stable demo stay unchanged. It snapshots owned source files and
the 55 explicitly selected runtime art/notice inputs before and after building.
Unexpected or changed art must be reviewed before updating that allowlist.

Packaging refuses a changed source snapshot, changed build output, unexpected
entry, un-hashed/raw/nested build asset, symlink, private path or existing output
folder. It uses only the two release HTML entries, flat content-hashed Vite
assets, the tracked README/credits/license templates and the local launcher.
Neither the repository root nor reference-ROM directory becomes a runtime route.

The output includes extracted game files, `GoT-V1-Release.zip` and a separate
`verification/package-manifest.json`. Verification reports are not ZIP members
or HTTP routes. ZIP member order, timestamp, Unix permissions and stored bytes
are fixed for reproducible archives; the command emits its SHA256. Changing only
these delivery templates needs repackaging and a fresh launcher smoke, while
changed game inputs require a new build and relevant game/browser acceptance.

Do not commit a candidate archive until its exact runtime passes the release
checks. Preserve the earlier demo archive and pending artwork. Physical Mac
and physical devices remain separate checks; Linux WebKit is not Safari-on-Mac
verification.
