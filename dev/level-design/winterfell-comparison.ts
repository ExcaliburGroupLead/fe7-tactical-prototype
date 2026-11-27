import { createTacticalTowerScenario } from "../../src/got-secrets/tacticalTower";

export type TowerLayout = "original" | "handhold";
export const HANDHOLD = { x: 3, y: 4 } as const;

/** Review-only scenario option. The chapter's own factory is unchanged. */
export function createComparisonTower(layout: TowerLayout) {
  const state = createTacticalTowerScenario();
  if (layout === "handhold") {
    const original = state.map.tiles[HANDHOLD.y][HANDHOLD.x];
    if (original.terrainId !== "wall") throw new Error("The comparison assumes an original D5 wall.");
    state.map.tiles[HANDHOLD.y][HANDHOLD.x] = { ...original, terrainId: "plains" };
  }
  return state;
}
