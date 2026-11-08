# Complete reusable mechanics before campaign expansion

## Latest direction and completion meaning

The original grid prototype is the authoritative starting point. GoT supplies
story, art and UI, not independent combat, movement or action reducers. The owner
also requests unfinished reusable mechanics be completed now instead of deferred
to a later campaign. The earlier end-of-day deadline is withdrawn. Quality and
verified behavior determine completion.

A playable current slice is not a finished shared engine or a finished full
campaign. Original baseline TODOs and intentionally blocked features must remain
visible in the inventory until implemented and tested, or explicitly resolved as
out of the intended shared contract. Passing unchanged baseline tests alone does
not prove the GoT entry uses those rules.

## Current foundation and parallel ownership

- Original-controller presentation: direct `BattleController` commands, original
  movement/range/action legality, inventory/equip, support actions, Canto, phases,
  objective status and readable viewport menus. No copied rule reducer.
- Canonical state/content/save: original `GameState`, scenario-only content,
  strict versioned snapshots, original AI/phase execution and explicit legacy
  saves. Preserve raw older saves; never silently reinterpret them.
- Host/forecast/presentation lifecycle: integrate canonical view with story/menu,
  original forecast without RNG consumption, committed result presentation,
  cancellation/disposal and repeated navigation.
- Independent verification: legal original-controller trial plans, parity across
  distinct campaign fixtures, normal-input actions and complete browser flows.
- Integration: remote checkpoints, strict build/asset boundary, immutable CI,
  screenshots and browser-access packaging.

## Verified advancement checkpoint

The separate authored-neutral Company Trials progression edition runs all three
maps through original actions/controller, with carried EXP/levels/equipment/WEXP,
RNG and protected v2 current/checkpoint saves. Fixed-v1 remains unchanged.
Local full tests/build and independent adapter review pass; actual progression source/package browser acceptance at9135f61 passed and
remains passing at e9db2545. All eight private
reference observers pass on that exact head, including new bounded Give cases.
Give live adoption and repaired native UI flows pass at e9db2545; exact-head
image/final gate review continues. Full promotion application and live
condition/fog systems remain open. The isolated poison queue/HP-result helper is not a live scheduler.

## Shared mechanics inventory to resolve

The detailed implemented/different behavior is in
[original mechanics parity](got-original-mechanics-parity.md). The following
unfinished categories are separate from simply restoring that baseline:

1. Support/action edge cases: Take, Give, repeated Trade, carrier combat/death,
   flier Canto, inventory/equipment commitment and full cancel/rollback semantics.
2. Advancement: EXP and weapon EXP, growth/caps, class progression/promotions and
   their persistence. The old GoT fixed-growth/level-five system is not proof of
   original-engine progression, which was absent.
3. Map and condition systems: status, weather/fog, terrain effects and relevant
   targeting/AI visibility. Existing unsupported-condition guards are not an
   implementation and must not be silently bypassed.
4. Campaign systems: events/recruitment, objective transitions and durable
   cross-map unit/inventory/progression persistence, isolated from story rendering.
5. Fidelity boundaries: exact AI and RNG-stream reproduction have unresolved
   evidence. Distinguish validated formulas/probabilities and deterministic save
   replay from a claim of exact FE7 ROM identity.

First complete the per-feature specification/evidence inventory, then implement
independent shared modules and their acceptance fixtures. Use existing verified
observations where available; document assumptions needing owner decisions.
Do not expand scope from unrelated FE7 lore, or invent results from incomplete
reference evidence. The historical one-Trade limit and other original deliberate
restrictions require explicit treatment, not hidden removal.

## Quality gates

- One original/shared controller owns battle state. Two distinct campaign fixtures
  demonstrate the same movement, combat, turn, support and equipment behavior.
- Forecast and execution use the same formulas/data; previews do not consume RNG.
  Animation consumes committed events and never reruns resolution.
- Legal and illegal actions, interruptions, repeated clicks, cancel/back, reload,
  rescue chains, item depletion, death, phase transitions and objectives have tests.
- Versioned persistence preserves committed results/RNG/inventory; raw legacy or
  corrupt saves are not silently discarded or migrated.
- Full current story/trial flows run through normal desktop/touch input against
  the exact artifact, with screenshots inspected. Discovery is not execution.
- Production contains only selected runtime content/notices. Source sheets,
  masters, source code and ROM/reference inputs remain excluded.
- Hosted play needs approved destination/access, verified real URL and smoke test.
  Physical Mac/Safari and mobile are distinct gates from browser emulation.

## Working estimates, not commitments

- Expanded current playable slice: roughly 1–2 focused hours including remaining
  exact-head browser review/fix cycles, low-to-medium confidence. Publication
  service stalls can add elapsed time without changing the code work estimate.
- Complete reusable shared layer including unfinished categories above: initial
  3–7 day range, low confidence until feature/spec/evidence inventory is complete.
- Polished current tutorial, two story chapters and three trials on that complete
  shared engine: initial 5–10 day range, low confidence, dependent on final art,
  cast/balance decisions and device acceptance.
- A full expanded GoT campaign has no reliable date until campaign length,
  encounters, cast/classes and missing asset inventory are defined.

These ranges supersede the withdrawn tonight plan. Re-estimate by independently
verified packages as the inventory closes; never reduce acceptance to fit a date.

## Next three deliverables

1. Canonical-controller current slice with complete supported-action UI and
   cross-entry parity evidence. Close missing shared modules in parallel once
   their input/output contracts and reference expectations are defined.
2. Exact browser artifact acceptance, then approved private hosting and real-URL
   smoke check. Hosting preparation can proceed alongside testing, not upload.
3. Completed shared-mechanics inventory and cross-campaign acceptance report,
   followed by explicit campaign/art scope and final product handoff. A partial
   build must retain its limits rather than being labeled the full finished game.
