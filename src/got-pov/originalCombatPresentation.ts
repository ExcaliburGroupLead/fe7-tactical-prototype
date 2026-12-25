import type { ActionResult } from "../rules/actions";
import { attackSpeed } from "../rules/combat";
import { getEffectiveStats, getEquippedWeapon } from "../rules/stats";
import type { GameState } from "../rules/types";
import type { CombatClip } from "./combatPresentation";
import type { TrialWeapon } from "./trialPixelPoses";
import type { BattleUnit, StrikeRole } from "./types";

/** A visual snapshot only, never an alternate mechanical state. Original names,
 * equipment reach and resolved HP feed the existing neutral animation figures. */
function figure(state: GameState, id: string, hp: number, position: GameState["units"][string]["position"]): BattleUnit {
  const unit = state.units[id], stats = getEffectiveStats(state, id), weapon = getEquippedWeapon(state, id);
  return {
    id, name: unit.name, classId: unit.classId, team: unit.faction === "enemy" ? "enemy" : "player",
    position: { ...position }, hp, maxHp: stats.maxHp, power: stats.str, guard: stats.def,
    movement: stats.mov, minRange: weapon ? Math.min(...weapon.range) : 1, maxRange: weapon ? Math.max(...weapon.range) : 1,
    healingPower: 0, healingCharges: 0, moved: false, acted: unit.hasActed,
    attackSpeed: weapon ? attackSpeed(state, id, weapon) : stats.spd
  };
}

function trialWeapon(state: GameState, id: string): TrialWeapon | undefined {
  const category = getEquippedWeapon(state, id)?.weaponType;
  return category === "sword" || category === "axe" || category === "lance" || category === "bow" ? category : undefined;
}

/** Consume original resolver facts once. No calls to forecastCombat,
 * resolveCombat, performAction, controller methods, RNG or persistence. */
export function buildOriginalCombatClips(before: GameState, after: GameState, results: readonly ActionResult[], actionId = "original-action", trialPixel = false): CombatClip[] {
  const hp = new Map(Object.values(before.units).map(unit => [unit.id, unit.stats.hp]));
  const clips: CombatClip[] = [];
  for (const [exchangeIndex, result] of results.entries()) {
    if (result.kind !== "combat" || !result.rounds.length) continue;
    const first = result.rounds[0], counts = new Map<string, number>();
    const exchangeId = `${actionId}:${exchangeIndex}`;
    for (const [index, strike] of result.rounds.entries()) {
      const actor = before.units[strike.actorId], target = before.units[strike.targetId];
      const actorHp = hp.get(strike.actorId), targetHp = hp.get(strike.targetId);
      if (!actor || !target || actorHp === undefined || targetHp === undefined || actorHp <= 0 || targetHp <= 0) throw new Error("Original combat playback has invalid participants.");
      if (!Number.isSafeInteger(strike.damage) || strike.damage < 0 || strike.damage !== (strike.hit ? strike.baseDamage * (strike.critical ? 3 : 1) : 0) || (!strike.hit && strike.critical)) throw new Error("Original combat playback has invalid hit or damage facts.");
      const amount = Math.min(targetHp, strike.damage);
      if (strike.targetHpAfter !== targetHp - amount) throw new Error("Original combat playback is missing or repeating a resolved strike.");
      const pairSize = getEquippedWeapon(before, strike.actorId)?.brave ? 2 : 1;
      const count = counts.get(strike.actorId) ?? 0;
      const role: StrikeRole = count >= pairSize ? "followup" : strike.actorId === first.actorId ? "initial" : "counter";
      counts.set(strike.actorId, count + 1);
      const position = after.units[strike.actorId]?.position ?? actor.position;
      const targetPosition = after.units[strike.targetId]?.position ?? target.position;
      const visualWeapon = trialPixel ? trialWeapon(before, actor.id) : undefined;
      clips.push({
        ...(visualWeapon ? { trialPixel: { actor: visualWeapon, target: trialWeapon(before, target.id) } } : {}),
        id: `${exchangeId}:${index}`, type: "attack", exchangeId, strikeRole: role,
        actor: figure(before, strike.actorId, actorHp, position), target: figure(before, strike.targetId, targetHp, targetPosition),
        hpBefore: targetHp, hpAfter: strike.targetHpAfter, amount, damage: strike.damage,
        hit: strike.hit, critical: strike.critical, defeated: strike.targetHpAfter === 0,
        ranged: Math.abs(position.x - targetPosition.x) + Math.abs(position.y - targetPosition.y) > 1,
        durationMs: 900
      });
      hp.set(strike.targetId, strike.targetHpAfter);
    }
  }
  return clips;
}
