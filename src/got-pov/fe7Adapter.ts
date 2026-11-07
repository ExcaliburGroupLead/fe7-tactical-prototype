import { createReferenceScenario } from "../content/referenceScenario";
import type { GameState } from "../rules/types";
import { getEncounter, getFe7Weapon } from "./catalog";
import type { BattleState } from "./types";

export { getFe7Weapon } from "./catalog";
const referenceTerrain = createReferenceScenario().terrain;

/**
 * A fresh, isolated original-engine state. Previewing/inspecting this adapter can
 * never consume the campaign RNG or equipment. See docs/got-fe7-combat.md for
 * the explicit neutral stat/equipment mapping and retained campaign deviations.
 */
export function buildFe7Battle(source: BattleState): GameState {
  if (source.combatModel !== "fe7" || source.rngState === undefined) throw new Error("FE7 combat state is required");
  const encounter = getEncounter(source.encounterId);
  const state: GameState = {
    turn: source.turn, phase: source.phase,
    map: { width: encounter.width, height: encounter.height,
      tiles: encounter.tiles.map(row => row.map(terrain => ({ terrainId: terrain === "plain" ? "plains" : terrain }))) },
    terrain: structuredClone(referenceTerrain), classes: {}, itemDefinitions: {}, itemInstances: {}, units: {},
    objective: { type: "rout" }, requiredUnitIds: [], seizeUnitId: "guard",
    rngState: source.rngState, reference: { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal" }, log: []
  };
  for (const unit of source.units) {
    const data = unit.fe7;
    if (!data) throw new Error("FE7 combat inputs are missing");
    const weapon = getFe7Weapon(data.weaponId);
    const itemId = `${unit.id}:weapon`;
    state.itemDefinitions[weapon.id] = weapon;
    state.itemInstances[itemId] = { id: itemId, definitionId: weapon.id, uses: data.weaponUses };
    // All trial combatants are neutral foot infantry, with only this fixed
    // equipment available. No canonical cast class, mastery or crit bonus.
    state.classes[unit.classId] ??= { id: unit.classId, name: unit.classId, movementType: "foot", tags: ["infantry"], weaponRanks: {} };
    const ranks = state.classes[unit.classId].weaponRanks!;
    const previous = ranks[weapon.weaponType];
    if (!previous || "EDCBAS".indexOf(previous) < "EDCBAS".indexOf(weapon.rank)) ranks[weapon.weaponType] = weapon.rank;
    state.units[unit.id] = {
      id: unit.id, name: unit.name, faction: unit.team, classId: unit.classId,
      stats: { hp: unit.hp, maxHp: unit.maxHp, str: unit.power, def: unit.guard, mov: unit.movement,
        mag: data.magic, skl: data.skill, spd: data.speed, lck: data.luck, res: data.resistance, con: data.constitution },
      position: { ...unit.position }, inventory: data.weaponUses > 0 ? [itemId] : [],
      ...(data.weaponUses > 0 ? { equippedItemId: itemId } : {}),
      hasActed: unit.acted, statuses: [], defeated: unit.hp <= 0
    };
  }
  return state;
}
