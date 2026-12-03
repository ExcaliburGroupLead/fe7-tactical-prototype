# Three-track browser checkpoint

Private review only. The three feature branches remain separate. This is not a merged or deployed release.

## Exact inputs

- Frozen integration base [PR #4](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/pull/4): `28af47530bc3b921ba22fe38a77e4953808d0eec`.
- Mechanics [PR #7](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/pull/7): `feedd0dbaccd6610f8f41f8ea055e71dabcbdc05`.
- Story/art [PR #8](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/pull/8): `f063f278501ad90e6070fa410940b669af8a514f`, plus the package-only copy and keyboard cases in this checkpoint. Those tests do not change package bytes.
- Level design [PR #9](https://github.com/ExcaliburGroupLead/fe7-tactical-prototype/pull/9): `30f49d18b9871487123f2d30be1aa77c8d042528`.

The local review used an overlay of the disjoint changed source paths. All 118 selected runtime assets matched the pinned Git blob and SHA-256 entries. The frozen baseline independently reproduced its previously recorded package SHA-256 `2c8c33838aed461dfd02e337f0d6f9da1e7098759ad310aad45ab83e726ffeb9`. The combined candidate digest is `ee9fcf5c997c0841f747ebe02900c0c788e918725d6a57f012671c4a99971ccd` with 142 production, 146 served and 149 packaged files.

## Verified and open

- Strict TypeScript and release build passed. Vitest passed 1,855/1,855 across 120 files (`--maxWorkers=2 --testTimeout=20000` to bound resource contention). This is not FE6 parity; the campaign still selects existing arithmetic.
- Chromium 158, true package entry `/got-game.html` and tutorial iframe: five focused cases passed. Actual embedded forecast passed at 390×844 and 390×650 touch, revised copy and exact resume passed on desktop and touch, and desktop keyboard reached the forecast, escaped/backed out without committing, then explicitly confirmed the original parry and reloaded it. Three inapplicable project combinations were skipped.
- Earlier pinned combined package passed four production tactical forecast checks in Chromium desktop and touch, including prediction vs. resolved result and cancel without a roll. The underlying legacy combat code is unchanged between these candidates.
- The earlier combined-source Wolfswood dev preview passed 2-turn mouse and 5-turn touch routes with the shared controller, explicit Inspect, and zero save writes. It is not included in the release route. The Winterfell two-turn saving is a test candidate only. No new story route or FE6 policy is selected here.
- On the exact candidate above, packaged Chromium checks passed **99**: 35 story and workshop (five intentional project/mode skips), 60 tactics, and four canonical tower cases. The story verifier checked all 146 served resources byte-for-byte, six protected-path denials, and the unchanged archive hash after browsing. Tactics and tower ran the same package with isolated Playwright outputs; both suites completed cleanly. The full campaign-slice checks include the tutorial, both story chapters, all three original-controller trials, promotion and support, corrupted-save recovery, and resumed chapter endings.
- Physical devices, Safari/WebKit gameplay, full FE6 reference parity and review/deployment remain open. See the Firefox results below. Initial concurrent story/tower defaults shared a Playwright artifact directory and produced ENOENT trace errors; those runs are not a valid acceptance result.

## Reproduce

In a clean private workspace apply the pinned changes without updating the three branches. Run `npm ci --ignore-scripts`, `npm run build:release`, and `npm run package:release -- --out dist/review-package`. Run `node scripts/verify-got-package.mjs dist/review-package story` for the exact mounted player route, and the `tower` and `tactics` suites sequentially, or in separate work directories to avoid conflicting artifact directories. To test the dev-only level preview, use `CHROME_BIN=/path/to/chromium node scripts/level-design/wolfswood-browser.mjs` separately.

## Later branch-only candidates

- Mechanics #7 `0d74a90b72d0fde7c0510e30a657f792129cef6c` adds enemy-phase evidence/tests, not gameplay changes.
- Story/art #8 `362515cd7bbadbee0eb35693430a3559df4d2602` adds an optional non-color faction-cue A/B in the dev lab. Its guarded production archive matches this digest byte for byte.
- Level design #9 `63e37a1f61d3f51cf27869856b430d73fb93175e` adds a standalone Winterfell preview. Used the combined engine to re-run Original (five turns) and Handhold (three turns) with keyboard and touch; all four finished only after Listen and the same three exchanges and left saves unchanged. The preview is intentionally absent from the packaged campaign.

## Documentation-only refresh

The shipped guide now distinguishes scripted forest outcomes from probabilistic
tactical combat and describes the actual trial names, objectives, and controls.
The refreshed ZIP SHA-256 is
`42c8415a07b260bd831ac0165b9aa958b21a39f28089d437bf541211fc60b16f`.
All 142 gameplay files are byte-identical to the 99-check candidate above.
The only differences inside the ZIP are the README and its manifest hash.
The launcher served all 146 allowlisted files with matching bytes, denied
six protected paths, and passed the normal Chromium forecast/cancel/commit
smoke on the refreshed archive. The original 99 checks apply to the unchanged
gameplay files; they were not rerun for the guide.

A separate staging directory was also verified against the 146-file allowlist
for a potential owner-only browser handoff. Keep the ZIP, portable launchers,
manifest, and verification receipts out of the web root. At an approved stable
HTTPS origin, verify access to both the entry and direct assets, single-origin
chapter loading and save/resume. Saves are per origin and browser profile, not
shared across devices. Nothing has been hosted or deployed.

## Direct browser staging and Firefox follow-up

- On the refreshed archive above, Playwright Firefox 157 desktop on Linux passed **30/30** packaged tactics tests, no skips. This includes the tutorial-to-three-trials path, forecast cancellation and resolution, promotion, support, persistence and interrupted saves. Scope is desktop tactics; not separate Firefox story and tower suites.
- Firefox browser fixture used the exact archive bytes, a disposable local origin and synthetic saves. Playwright WebKit 27.2 was blocked before browser launch by missing system libraries. No Linux WebKit or Apple Safari gameplay is verified.
- A separate prospective static web root contains the 146 hash-verified files and a same-origin `index.html` entry forwarding to `./got-game.html`. Chromium verified the root redirect, normal embedded tutorial, keyboard forecast, explicit Attack and reload. The ZIP, launcher, manifest, receipts, reference ROM and source routes are absent and returned 404 from the local staging check. No Site exists for this build yet. For the private handoff, confirm owner-only access and deny signed-out requests to both HTML and direct static assets before sharing a stable URL.

## Winterfell save-guide refresh

The guide now distinguishes the default tactical tower, which resumes committed
moves and acknowledged exchanges, from the separately selected legacy climb,
which resumes the passage but resets the climb itself. No runtime or map changed.

The latest ZIP SHA-256 is
`d62854483dde3276ea8d499bad6b7c491221c5afb728a7226d489a92881e981f`.
All 142 production files match the prior archive exactly. The only ZIP member
changes are the README and its manifest hash. The actual launcher passed its
146-file hash check, protected-path denials, and a Chromium forecast smoke.
The 147-file private staging candidate was also checked on loopback: owned
entry redirect, no protected paths, and default resume plus legacy reset on
Chromium desktop and emulated touch (four checks). Nothing was hosted.

## Reduced motion across story and tactics

Tested the same ZIP on loopback in Chromium desktop using fresh browser
profiles and the normal menu. With system motion set to no preference, checking
**Reduce motion and flashes** in the embedded forest did not check **Reduced
motion** in Company Trials, including after reload. Checking the Trials control
did not check the forest control, including after reentry and reload. With no
saved choices and system Reduce enabled, both controls started checked.
Toggling either control left existing campaign and chapter save bytes unchanged.

In two fresh fixed-v1 training runs, the same confirmed Armorslayer attack
produced identical pre- and post-attack save bytes across both modes. Both
showed a combat receipt: normal playback moved the actor horizontally, while
reduced playback kept the actor stationary. This was a local Chromium check,
not a photosensitivity audit or a physical-device test.

Candidate for review: let a new explicit choice apply across the integrated
chapters and Trials on the same browser origin. Keep existing separate choices
when they conflict until the player chooses again, and preserve standalone and
dev lab behavior. Verify both directions, reload, system defaults, motion and
save parity again before adopting. No behavior or release package changed in
this checkpoint.
