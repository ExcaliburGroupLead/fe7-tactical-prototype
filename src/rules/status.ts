import type { PhaseEffectFact } from "./phaseReceipt";
import type { GameState, Phase } from "./types";
import { isOnMap, terrainAt } from "./stats";

export function applyStartOfPhaseEffects(state: GameState, phase: Phase, effects?: PhaseEffectFact[]): void {
  const units = Object.values(state.units).filter((unit) => unit.faction === phase && isOnMap(unit));
  if (units.some((unit) => unit.statuses.length)) throw new Error("Status timing has not been validated");
  for (const unit of units) {
    const terrain = terrainAt(state, unit.position);
    const amount = Math.floor(unit.stats.maxHp * terrain.healPercent / 100);
    const hpBefore = unit.stats.hp;
    unit.stats.hp = Math.min(unit.stats.maxHp, unit.stats.hp + amount);
    effects?.push({kind: "terrain-heal", unitId: unit.id, terrainId: terrain.id,
      position: {...unit.position}, maxHp: unit.stats.maxHp, healPercent: terrain.healPercent,
      amount, hpBefore, hpAfter: unit.stats.hp, effectiveHealing: unit.stats.hp - hpBefore});
  }
}
