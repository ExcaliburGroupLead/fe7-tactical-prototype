# The Others Return — private tactical game v1

Download [GoT-V1-Release.zip](GoT-V1-Release.zip) from the private
`codex/got-v1-release` branch. Extract the **whole** archive. With **Node 24**
installed, run `node play-demo.mjs` in the extracted folder and open the printed
URL. Keep Terminal open; Ctrl+C stops the local server. Mac users may try
`Start-Demo.command`; physical Finder/Gatekeeper behavior remains unverified.
The launcher installs nothing and serves only verified packaged files on loopback.
Use the same browser/profile and printed origin to resume your saves.

The White Walker tutorial leads into three connected encounters with animated
fights, fixed classes/promotions, earned XP, checkpoints, save/continue and a
saved campaign ending. Combat uses fixed neutral loadouts, deterministic
counters and speed follow-ups, the documented reversible release assumption.
Current company roles and prototype fighters are not final story-cast bindings.

SHA256: `9c7834350144fae27a8fa0a3832d4d9654c3226d2fb131b14d20db8028970918`.
Size: **3,403,201 bytes**. Contents: **69 files**, including 62 production
outputs and 66 served files. No ROM, source master, raw art pack, credentials or
player save is included. The stable earlier ZIP is unchanged.

The exact extracted package passed **20/20** actual-input browser cases:
four each on Chromium desktop/touch, Firefox desktop and Linux WebKit
desktop/touch. All five profiles complete the tutorial/three-trial campaign,
then check interruption/repeated flows, controls, forecasts and save recovery.
Fresh tracked source reproduces the entire ZIP byte for byte. Clean extraction,
hashes, protected HTTP paths, repeated launch/shutdown and damaged-copy refusal
pass. [Full acceptance/restart record](../../docs/got-v1-release.md) and
[durable validation](../../docs/reference/got-v1-release-validation-2026-11-02.json).

Touch means browser emulation. Physical Mac/Finder, physical devices, Safari,
direct-file opening and fresh network dependency installation remain untested.
This is a private Git branch artifact, not a public Release or deployed site.
Keep the repository private.
