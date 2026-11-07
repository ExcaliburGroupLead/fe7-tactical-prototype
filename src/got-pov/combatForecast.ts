import { exchangeForecast, previewCombat } from "./battle";
import { getLoadout, povProgression } from "./catalog";
import { buildFe7Battle } from "./fe7Adapter";
import { getEffectiveStats, getEquippedWeapon, terrainAt } from "../rules/stats";
import type { StrikeForecast } from "../rules/combat";
import type { BattleState, BattleUnit, StrikeRole } from "./types";

export interface PrecombatSide {
  id: string;
  name: string;
  className: string;
  weaponName: string;
  hp: number;
  maxHp: number;
  hpAfter?: number;
  damage: number;
  damageLabel: string;
  hit: number | null;
  crit: number | null;
  attackSpeed: number;
  attackCount: number;
  canAttack: boolean;
  followUp: boolean;
  range: string;
  uses: string;
  details: Array<[string, string]>;
}
export interface PrecombatForecast {
  model: "fe7" | "exchange" | "legacy";
  attacker: PrecombatSide;
  defender: PrecombatSide;
  range: number;
  counter: string;
  followup: string;
  explanation: string;
  order: Array<{ role: StrikeRole; text: string }>;
}

/** Pure presentation adapter. Forecasts never sample RNG, mutate the battle,
 * consume an item, award XP or promise the result of a probabilistic exchange. */
export function buildPrecombatForecast(state: BattleState, attackerId: string, defenderId: string): PrecombatForecast {
  const forecast = previewCombat(state, attackerId, defenderId);
  const attacker = state.units.find(unit => unit.id === attackerId)!;
  const defender = state.units.find(unit => unit.id === defenderId)!;
  const original = forecast.model === "fe7" ? buildFe7Battle(state) : undefined;
  const deterministic = original ? undefined : exchangeForecast(state, attackerId, defenderId);
  const side = (unit: BattleUnit, facts: StrikeForecast): PrecombatSide => {
    const weapon = original ? getEquippedWeapon(original, unit.id) : undefined;
    const fixed = !original && unit.loadoutId ? getLoadout(unit.loadoutId) : undefined;
    const stats = original ? getEffectiveStats(original, unit.id) : undefined;
    const itemId = original?.units[unit.id].equippedItemId;
    const terrain = original ? terrainAt(original, unit.position) : undefined;
    const strikes = deterministic?.strikes.filter(strike => strike.actorId === unit.id);
    const damage = facts.damage;
    const count = strikes?.length ?? facts.attackCount;
    const canAttack = count > 0 && facts.canCounter;
    let damageLabel = canAttack ? `${damage}${count > 1 ? ` × ${count}` : ""}` : "—";
    if (strikes?.length) damageLabel = strikes.every(strike => strike.damage === strikes[0].damage)
      ? `${strikes[0].damage}${count > 1 ? ` × ${count}` : ""}` : strikes.map(strike => strike.damage).join(" + ");
    const range = weapon ? weapon.range.join("–") : original ? "—"
      : unit.minRange === unit.maxRange ? String(unit.minRange) : `${unit.minRange}–${unit.maxRange}`;
    const details: Array<[string, string]> = stats ? [
      ["STR / SKL / SPD", `${stats.str} / ${stats.skl} / ${stats.spd}`],
      ["LCK / DEF / RES", `${stats.lck} / ${stats.def} / ${stats.res}`],
      ["Constitution", String(stats.con)],
      ["Weapon Mt / Wt", weapon ? `${weapon.might} / ${weapon.weight}` : "—"],
      ["Weapon Hit / Crit", weapon ? `${weapon.hit}% / ${weapon.crit}%` : "—"],
      ["Terrain", `${terrain!.name} · DEF +${terrain!.defense} · AVO +${terrain!.avoid}`],
      ["Triangle DMG / HIT", `${facts.triangle.damage >= 0 ? "+" : ""}${facts.triangle.damage} / ${facts.triangle.hit >= 0 ? "+" : ""}${facts.triangle.hit}`]
    ] : [["Power / Guard", `${unit.power} / ${unit.guard}`], ["Weapon might", fixed ? String(fixed.might) : "—"]];
    return {
      id: unit.id, name: unit.name,
      className: povProgression.classDefinitions.find(entry => entry.id === unit.classId)!.name,
      weaponName: weapon?.name ?? fixed?.name ?? (original ? "Unarmed / broken weapon" : "Legacy weapon"),
      hp: unit.hp, maxHp: unit.maxHp,
      ...(deterministic ? { hpAfter: unit.id === attackerId ? deterministic.attackerHpAfter : deterministic.targetHpAfter } : {}),
      damage, damageLabel, hit: canAttack ? facts.hit : null, crit: canAttack ? facts.crit : null,
      attackSpeed: facts.attackSpeed, attackCount: count, canAttack,
      followUp: canAttack && (strikes ? strikes.some(strike => strike.role === "followup") : facts.followUp && facts.attackCount > 1),
      range, uses: original ? itemId && weapon ? `${original.itemInstances[itemId].uses}/${weapon.maxUses}` : "0" : "Unlimited", details
    };
  };
  const a = side(attacker, forecast.attacker), d = side(defender, forecast.defender);
  const counter = d.canAttack ? `Counterattack: ${d.name} can return a strike.`
    : deterministic?.strikes[0].targetHpAfter === 0 ? `No counterattack: ${d.name} falls to the opening strike.`
      : `No counterattack: ${d.weaponName} cannot attack at range ${forecast.range}.`;
  const followup = a.followUp || d.followUp ? `Follow-up: ${(a.followUp ? a : d).name} can strike again.`
    : "No follow-up: speed, range, remaining weapon uses or an early defeat prevent a second attack.";
  const order: PrecombatForecast["order"] = [];
  if (deterministic) {
    for (const strike of deterministic.strikes) {
      const actor = strike.actorId === attackerId ? a : d, victim = strike.targetId === attackerId ? a : d;
      order.push({ role: strike.role, text: `${actor.name} → ${victim.name}: ${strike.damage} damage (${strike.targetHpAfter} HP left).` });
    }
  } else {
    order.push({ role: "initial", text: `${a.name} attacks ${d.name}.` });
    if (d.canAttack) order.push({ role: "counter", text: `${d.name} counters if still able to fight.` });
    if (a.followUp || d.followUp) order.push({ role: "followup", text: `${(a.followUp ? a : d).name} attacks again if both units survive.` });
  }
  return {
    model: forecast.model, attacker: a, defender: d, range: forecast.range, counter, followup, order,
    explanation: original
      ? "HIT uses the original two-roll check. CRIT is the chance after a hit; a critical deals ×3 damage. Damage is per normal hit. A defeat or broken weapon can stop later attacks."
      : "Legacy guaranteed-hit rules: no random misses or criticals. Damage and final HP below are exact; a lethal hit stops the exchange."
  };
}
