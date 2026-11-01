import { createReferenceScenario } from "./referenceScenario";
import { normalizeEquipment } from "../rules/stats";

export function createPlayableScenario() {
  const state = createReferenceScenario();
  delete state.units.cavalier;
  delete state.units.flier;
  const positions = {
    lord: [1, 5], knight: [2, 4], cleric: [1, 6], archer: [2, 6],
    bandit: [4, 3], armor: [5, 1], boss: [6, 0]
  };
  for (const [id, [x, y]] of Object.entries(positions)) {
    state.units[id].position = { x, y };
    normalizeEquipment(state, id);
  }
  const rows = [
    "....w.f.", "t...w...", ".tt.....", "...t.t..",
    "...t....", "t....t..", "........"
  ];
  const terrain: Record<string, string> = { ".": "plains", t: "forest", w: "wall", f: "fort" };
  state.map.tiles = rows.map((row) => [...row].map((symbol) => ({ terrainId: terrain[symbol] })));
  state.units.bandit.ai = { profile: "aggressive" };
  state.units.armor.ai = { profile: "attack-in-range" };
  state.units.knight.stats.hp = 18;
  state.log = ["The company reaches the eastern watchpost."];
  return state;
}
