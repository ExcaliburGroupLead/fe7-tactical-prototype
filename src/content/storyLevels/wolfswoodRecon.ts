import layout from "../../../content/level-design/wolfswood-recon-v1.json";
import { createPlayableScenario } from "../playableScenario";
import type { GameState } from "../../rules/types";

/** An isolated, unarmed greybox. No release entry or existing save uses it. */
export function createWolfswoodRecon(): GameState {
  const state = createPlayableScenario();
  const scout = state.units.lord;
  scout.id = layout.deployment.id;
  scout.name = "Scout";
  scout.stats.mov = layout.deployment.movement;
  scout.position = { ...layout.deployment.position };
  scout.inventory = [];
  delete scout.equippedItemId;
  state.units = { [scout.id]: scout };
  state.itemInstances = {};
  state.map = {
    width: layout.columns,
    height: layout.rowCount,
    tiles: layout.rows.map(row => [...row].map(symbol => {
      const terrainId = layout.terrain[symbol as keyof typeof layout.terrain];
      if (!terrainId) throw new Error(`Unsupported story-level terrain: ${symbol}`);
      return { terrainId };
    }))
  };
  state.requiredUnitIds = [scout.id];
  state.seizeUnitId = scout.id;
  state.objective = { type: "seize", tile: { ...layout.objective.tile } };
  state.log = [`Reach the clearing and commit "${layout.objective.actionLabel}".`];
  return state;
}
