import { describe, expect, it } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { advancePhaseDetailed } from "../../src/rules/phases";
import { committedPhaseDisplay, PHASE_DETAIL_LIMIT } from "../../src/got-pov/phasePresentation";

describe("committed phase display facts", () => {
  it("uses ordered receipt healing and refresh facts, including clamped/full-HP healing, not current HP", () => {
    const state = createReferenceScenario();
    for (const id of ["bandit", "armor", "boss"]) {
      const unit = state.units[id]; unit.hasActed = true;
      state.map.tiles[unit.position.y][unit.position.x].terrainId = "fort";
    }
    state.units.bandit.stats.hp = 10; state.units.armor.stats.hp = 23;
    const receipt = advancePhaseDetailed(state), original = structuredClone(receipt);
    for (const unit of Object.values(state.units)) unit.stats.hp = 1;
    const live = structuredClone(state), display = committedPhaseDisplay(state, receipt);
    expect(display.summary).toBe("Enemy Phase · Turn 1 · 3 action flags refreshed · +5 HP");
    expect(display.details).toEqual([
      "From Player Phase · Turn 1.",
      "Raider: action flag refreshed.", "Guard: action flag refreshed.", "Garron: action flag refreshed.",
      "Raider: Fort +4 HP (10 → 14/22).", "Guard: Fort +1 HP (23 → 24/24).", "Garron: Fort +0 HP (28 → 28/28)."
    ]);
    expect(receipt).toEqual(original); expect(state).toEqual(live);
    const captured = structuredClone(display); receipt.effects.length = 0; state.units.bandit.name = "Changed";
    expect(display).toEqual(captured);
    display.details.length = 0; expect(state.units.bandit.stats.hp).toBe(1);
  });
  it("records skipped phases, no-op refreshes and terminal facts without plain-tile healing noise", () => {
    const state = createReferenceScenario(); state.phase = "enemy"; state.objective = {type:"defend", turns:1};
    const receipt = advancePhaseDetailed(state), display = committedPhaseDisplay(state, receipt);
    expect(display.summary).toBe("Player Phase · Turn 2 · 0 action flags refreshed");
    expect(display.details).toContain("Skipped: NPC.");
    expect(display.details).toContain("Rowan: action flag already ready.");
    expect(display.details).toContain("Victory: defend.");
    expect(display.details.some(line => line.includes("Plains +0"))).toBe(false);
  });
  it("bounds retained details without changing the receipt", () => {
    const state = createReferenceScenario(), receipt = advancePhaseDetailed(state);
    receipt.effects = Array.from({length:150}, () => ({kind:"refresh", unitId:"bandit", hasActedBefore:true, hasActedAfter:false}));
    const display = committedPhaseDisplay(state, receipt);
    expect(display.details).toHaveLength(PHASE_DETAIL_LIMIT);
    expect(display.details.at(-1)).toBe("Further phase details omitted."); expect(receipt.effects).toHaveLength(150);
  });
});
