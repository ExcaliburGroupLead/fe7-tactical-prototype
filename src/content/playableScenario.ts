import { createReferenceScenario } from "./referenceScenario";
import { normalizeEquipment } from "../rules/stats";

export function createPlayableScenario() {
  const state = createReferenceScenario();
  delete state.units.flier;
  const positions = {
    lord: [1, 5], knight: [2, 4], cleric: [1, 6], archer: [2, 6], cavalier: [3, 6],
    bandit: [4, 3], armor: [5, 1], boss: [6, 0]
  };
  state.itemInstances["cavalier-iron-sword"] = { id: "cavalier-iron-sword", definitionId: "ironSword", uses: 46 };
  state.itemInstances["cavalier-vulnerary"] = { id: "cavalier-vulnerary", definitionId: "vulnerary", uses: 3 };
  state.units.cavalier.inventory = ["cavalier-iron-sword", "cavalier-vulnerary"];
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
  state.log = ["The company reaches the eastern watchpost. Alder rides with the rearguard."];
  return state;
}
