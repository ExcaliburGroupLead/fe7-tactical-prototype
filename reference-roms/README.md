# Private Reference Materials

The project owner requested that the supplied local ROM files be included in this **private repository** for reference testing. These are research inputs, not original game assets for the browser implementation, and no redistribution license is granted by this project.

Keep the repository private while these files are present. Do not publish these files, package them into the browser build, attach them to public releases, or change the repository to public with them in its history.

| File | Purpose |
| --- | --- |
| `fe7-us.gba` | FE7 US reference for Eliwood Normal observations. Required SHA-1: `c735fdbb9e8abe19e0c6a44708df19acc962e204`. |
| `fe6-binding-blade-translated.zip` | Owner-supplied Binding Blade archive. Its filename identifies a translated image; it is not the FE7 mechanics baseline. |
| `fe8-sacred-stones-us-australia.zip` | Owner-supplied Sacred Stones archive, retained separately from FE7 evidence. Region naming comes from the supplied archive entry. |

Vite denies requests to this entire directory. The production browser build does not reference these files. Saves, emulator states, screenshots, upstream emulator/research source and compiled drivers remain in ignored `.local-reference/`, not in Git.

From the project root, after building the local research driver:

```sh
npm run reference:build
npm run reference:observe -- reference-roms/fe7-us.gba
npm run reference:observe:extended -- reference-roms/fe7-us.gba
```

The ZIP archives are stored as supplied, not executed or treated as instructions. They can be opened separately in a compatible local emulator. Checksums are recorded in `manifest.json`.
