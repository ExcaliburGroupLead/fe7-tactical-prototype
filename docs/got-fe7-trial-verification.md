# Restored combat trial verification

## Scope and current status

The three neutral Company Trials must be replayed under the restored original
FE7 combat engine. Previous deterministic release plans and acceptance results
are not evidence for the new rules. Named story characters are outside this
verification; neutral stat defaults remain provisional and documented by the
combat adapter.

Work in progress: replace browser command plans with legal new-rules plans,
verify the same plans through public campaign commands, and preserve cancellation,
playback interruption, retry, save/reload, progression and old-save isolation.
New games use a separate FE7 checkpoint namespace. Existing deterministic saves
must remain untouched and visibly identified when explicitly continued.

Plans may depend on the application's documented initial RNG state. Tests must
not choose a favorable seed, alter outcomes, inject a valid campaign checkpoint,
or force hidden controls. Planning uses public legal commands and forecasts;
only the normal committed resolver may consume battle RNG. Forecast percentages
come from the shared original rules, not invented guaranteed-hit values.

## Verification limits

Local Chromium is blocked before page interaction by executor socket restrictions.
Do not retry browser startup in this environment. Unit execution, TypeScript and
browser test discovery are local checks; actual desktop/touch interaction must
pass private CI before browser acceptance is claimed. Physical Mac/Safari and
physical mobile remain separate untested gates.

## Next checks

1. Wait for the FE7 combat/save adapter to land, then derive and commit legal
   three-trial plans without altering the application's RNG or balance.
2. Verify damage, miss/critical facts, durability, XP and checkpoint identity
   through the engine; forecasts must not consume RNG or mutate saved state.
3. Run updated actual-input release tests in private CI and review failures and
   retained screenshots/traces. Keep canceled and interrupted flows covered.
