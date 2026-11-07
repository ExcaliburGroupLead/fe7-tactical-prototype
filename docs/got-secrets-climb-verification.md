# Secrets climb browser repair

## Active diagnosis

The first revised viewport CI run `42422884202` at `f622bd5` failed the full
Secrets climb on both desktop and touch: the route reached balcony 1 but did not
reach balcony 2. The existing route unit assumes uninterrupted 60 Hz input;
the browser script splits its run, jump and grip inputs across separate awaited
operations. Investigate that timing boundary against the unchanged tower model
before attributing the failure to the physics.

Scope: the full-climb input helper/case, tower-specific model regressions and, only
if required by evidence, tower scene/rules. Preserve actual held keyboard/touch
input, authored physics, save isolation, listening retry and full ending gates.
Do not set checkpoints, seed climb state, force input or change outcomes to pass.

Local Chromium startup is already blocked by executor socket restrictions and
will not be retried. Model tests, type checks and test discovery are available;
actual desktop/touch acceptance must rerun in private CI. This diagnosis is not
a browser pass. The chapter scenery-tap repair belongs to a separate worker.
