import { describe, expect, test } from "vitest";
import observations from "../../docs/reference/fe7-us-observations.json";
import extended from "../../docs/reference/fe7-us-extended-observations.json";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { forecastCombat, resolveCombat } from "../../src/rules/combat";
import { makeFixedRandom } from "../../src/rules/random";
import { calculateAid, canRescue, getEffectiveStats } from "../../src/rules/stats";
import { performAction } from "../../src/rules/actions";
import { BattleController } from "../../src/battleController";

const observed = (id: string) => {
  const check = observations.checks.find((entry) => entry.id === id);
  if (!check?.passed) throw new Error(`Missing successful reference observation: ${id}`);
  return check.expected;
};

function combatFixture() {
  const state = createReferenceScenario();
  const { attacker, defender } = observations.fixtures.combatUnits;
  for (const [id, source] of [["knight", attacker], ["bandit", defender]] as const) {
    Object.assign(state.units[id].stats, {
      maxHp: source.maxHp, hp: source.hp, str: source.pow, mag: 0,
      skl: source.skl, spd: source.spd, def: source.def, res: source.res, lck: source.lck, con: source.con
    });
  }
  state.units.knight.position = { x: 1, y: 1 };
  state.units.bandit.position = { x: 2, y: 1 };
  Object.assign(state.itemDefinitions.ironSword, observations.fixtures.weapons.ironSword);
  Object.assign(state.itemDefinitions.ironAxe, observations.fixtures.weapons.ironAxe);
  state.itemDefinitions.javelin = {
    id: "javelin", name: "Javelin", itemType: "weapon", weaponType: "lance", damageKind: "physical",
    rank: "E", range: [1, 2], ...observations.fixtures.weapons.javelin
  };
  state.itemInstances["probe-javelin"] = { id: "probe-javelin", definitionId: "javelin", uses: 20 };
  state.units.knight.inventory = ["knight-iron-sword", "probe-javelin"];
  return state;
}

describe("comparison with FE7 US runtime observations", () => {
  test("melee forecast matches the captured triangle, damage, AS, hit and critical rates", () => {
    const state = combatFixture();
    const forecast = forecastCombat(state, "knight", "bandit");
    const side = (strike: typeof forecast.attacker, defense: number) => ({
      canCounter: Number(strike.canCounter), triangleHit: strike.triangle.hit, triangleMight: strike.triangle.damage,
      attack: strike.damage + defense, defense: 0, as: strike.attackSpeed, hit: strike.hit, crit: strike.crit
    });
    const actor = side(forecast.attacker, state.units.bandit.stats.def);
    actor.defense = state.units.knight.stats.def;
    const target = side(forecast.defender, state.units.knight.stats.def);
    target.defense = state.units.bandit.stats.def;
    expect({ actor, target }).toEqual(observed("REF-COMBAT-01-melee-forecast"));
  });

  test("ordinary successful strikes reproduce captured HP and durability changes", () => {
    const state = combatFixture();
    // Outcomes are fixed explicitly; this does not claim FE7 RNG-stream fidelity.
    performAction(state, { type: "attack", attackerId: "knight", defenderId: "bandit", randomNumbers: [99, 0, 0] });
    expect({ actorHp: state.units.knight.stats.hp, targetHp: state.units.bandit.stats.hp,
      actorUses: state.itemInstances["knight-iron-sword"].uses, targetUses: state.itemInstances["bandit-iron-axe"].uses,
      ended: state.units.knight.hasActed }).toEqual(observed("REF-COMBAT-03-resolution"));
  });

  test("range-two Javelin forecast matches the capture and prevents a melee counter", () => {
    const state = combatFixture();
    state.units.knight.position.x = 0;
    state.units.knight.equippedItemId = "probe-javelin";
    const forecast = forecastCombat(state, "knight", "bandit");
    expect({ damage: forecast.attacker.damage, as: forecast.attacker.attackSpeed, hit: forecast.attacker.hit,
      crit: forecast.attacker.crit, counter: Number(forecast.defender.canCounter) }).toEqual(observed("REF-COMBAT-05-range-two"));
    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([99, 99]));
    expect(result.rounds).toHaveLength(1);
    expect(result.rounds[0].hit).toBe(false);
    expect(state.itemInstances["probe-javelin"].uses).toBe(20);
    expect(state.units.bandit.stats.hp).toBe(20);
  });

  test.each([8, 9])("speed %i reproduces the observed ordinary follow-up boundary", (speed) => {
    const state = combatFixture();
    state.units.knight.stats.spd = speed;
    const forecast = forecastCombat(state, "knight", "bandit");
    resolveCombat(state, "knight", "bandit", makeFixedRandom([99, 0, 0]));
    expect({ gap: forecast.attacker.attackSpeed - forecast.defender.attackSpeed,
      targetHp: state.units.bandit.stats.hp, actorUses: state.itemInstances["knight-iron-sword"].uses })
      .toEqual(observed(`REF-COMBAT-07-as-gap-${speed - 5}`));
  });

  test("a last-use sword breaks before an otherwise eligible follow-up", () => {
    const state = combatFixture();
    state.units.knight.stats.spd = 9;
    state.itemInstances["knight-iron-sword"].uses = 1;
    expect(forecastCombat(state, "knight", "bandit").attacker.attackCount).toBe(1);
    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([99, 0, 0]));
    expect(result.rounds.filter((strike) => strike.actorId === "knight")).toHaveLength(1);
    expect(state.units.bandit.stats.hp).toBe(10);
    expect(state.units.knight.inventory).toEqual(["probe-javelin"]);
  });

  test.each([14, 15])("rescue Aid equality is inclusive for target Con %i", (con) => {
    const state = createReferenceScenario();
    state.units.cavalier.stats.con = 11;
    state.units.cleric.stats.con = con;
    expect({ aid: calculateAid(state, "cavalier"), targetCon: con,
      allowed: Number(canRescue(state, "cavalier", "cleric")) }).toEqual(observed(`REF-RESCUE-03-aid-${con}`));
  });

  test("carrying rounds odd Skill and Speed down", () => {
    const state = createReferenceScenario();
    Object.assign(state.units.cavalier.stats, { skl: 15, spd: 11 });
    state.units.cavalier.rescuedUnitId = "cleric";
    const stats = getEffectiveStats(state, "cavalier");
    expect({ skl: stats.skl, spd: stats.spd }).toEqual(observed("REF-RESCUE-04-carrier-stat-floor"));
  });

  test("REF-FLOW-04: controller Back after a committed foot trade ends the action without rollback", () => {
    const control = new BattleController(createReferenceScenario);
    control.clickTile({ x: 1, y: 1 });
    control.clickTile({ x: 0, y: 2 });
    control.execute({ type: "trade", unitId: "knight", targetId: "cleric", unitSlot: 3, targetSlot: 1 });
    expect(control.mode).toBe("command");
    control.cancel();
    expect(control.mode).toBe("idle");
    expect(control.state.units.knight.hasActed).toBe(true);
    expect(control.state.units.knight.position).toEqual({ x: 0, y: 2 });
    expect(control.state.units.cleric.inventory).toContain("knight-vulnerary");
    expect(control.state.activation).toBeUndefined();
  });

  test.each([1, 2, 3])("EXT-BRAVE: %i uses finish the current pair but do not borrow a backup weapon", (uses) => {
    const state = combatFixture();
    state.itemDefinitions.braveSword = { ...state.itemDefinitions.ironSword, ...extended.fixtures.specialWeapons.braveSword,
      id: "braveSword", name: "Brave Sword", itemType: "weapon", weaponType: "sword", damageKind: "physical", rank: "C", range: [1], brave: true };
    state.itemInstances.brave = { id: "brave", definitionId: "braveSword", uses };
    state.units.knight.inventory = ["brave", "probe-javelin"];
    state.units.knight.equippedItemId = "brave";
    state.units.knight.stats.spd = 11;
    state.units.bandit.stats.maxHp = state.units.bandit.stats.hp = 60;
    expect(forecastCombat(state, "knight", "bandit").attacker.attackCount).toBe(uses === 3 ? 4 : 2);
    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([0, 0, 99, 0, 0, 99, 0, 0, 0, 0, 99, 0, 0, 99]));
    const expected = extended.checks.find((entry) => entry.id === `EXT-BRAVE-0${uses}`)!;
    expect(expected.passed).toBe(true);
    expect(result.rounds.map((strike) => ({ defender: strike.actorId === "bandit", miss: !strike.hit, damage: strike.damage })))
      .toEqual((expected.expected as { rounds: unknown }).rounds);
    expect(state.units.knight.stats.hp).toBe(18);
    expect(state.units.bandit.stats.hp).toBe(uses === 3 ? 4 : 32);
    expect(state.units.knight.inventory).toEqual(["probe-javelin"]);
    expect(state.itemInstances["probe-javelin"].uses).toBe(20);
    expect(state.itemInstances.brave.uses).toBe(0);
  });

  test.each([
    [false, false, 1, 15], [true, false, -2, -30], [false, true, -2, -30], [true, true, 1, 15]
  ] as const)("EXT-REAVER: actor %s and defender %s", (actor, target, damage, hit) => {
    const state = combatFixture();
    if (state.itemDefinitions.ironSword.itemType === "weapon") state.itemDefinitions.ironSword.reaver = actor;
    if (state.itemDefinitions.ironAxe.itemType === "weapon") state.itemDefinitions.ironAxe.reaver = target;
    expect(forecastCombat(state, "knight", "bandit").attacker.triangle).toEqual({ damage, hit });
  });

  test("EXT-COMBAT-01: a lethal first strike prevents counterattacks and their durability cost", () => {
    const state = combatFixture();
    state.units.bandit.stats.hp = 10;
    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([99, 0, 0]));
    expect(result.rounds).toHaveLength(1);
    expect(result.rounds[0].damage).toBe(10);
    expect(state.units.bandit.stats.hp).toBe(0);
    expect(state.units.bandit.defeated).toBe(true);
    expect(state.units.knight.stats.hp).toBe(23);
    expect(state.itemInstances["bandit-iron-axe"].uses).toBe(45);
  });

  test("EXT-CRITICAL: the controlled critical triples damage after defense", () => {
    const state = combatFixture();
    state.units.bandit.stats.hp = state.units.bandit.stats.maxHp = 60;
    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([0, 0, 0]));
    expect(result.rounds[0]).toMatchObject({ critical: true, baseDamage: 10, damage: 30, targetHpAfter: 30 });
  });

  test.each([["lance", 22], ["sword", 24], ["axe", 26]] as const)("EXT-EFFECTIVE: triangle against %s is included before doubling might", (weaponType, attack) => {
    const state = combatFixture();
    // Abstract numeric fixture, not a claim about personal-weapon eligibility.
    state.itemDefinitions.rapier = { id: "rapier", name: "Effectiveness probe", itemType: "weapon", weaponType: "sword",
      damageKind: "physical", rank: "E", range: [1], effectiveAgainst: ["mounted"], ...extended.fixtures.specialWeapons.rapier };
    state.itemInstances.rapier = { id: "rapier", definitionId: "rapier", uses: 40 };
    state.units.knight.inventory = ["rapier"];
    state.units.knight.equippedItemId = "rapier";
    state.units.knight.stats.str = 10;
    state.classes.bandit.tags.push("mounted");
    state.classes.bandit.weaponRanks = { [weaponType]: "C" };
    if (state.itemDefinitions.ironAxe.itemType === "weapon") state.itemDefinitions.ironAxe.weaponType = weaponType;
    const forecast = forecastCombat(state, "knight", "bandit");
    expect(forecast.attacker.effectiveMultiplier).toBe(2);
    expect(forecast.attacker.damage + state.units.bandit.stats.def).toBe(attack);
  });

  test("EXT-MISS-56: a magical miss spends one use and leaves HP unchanged", () => {
    const state = combatFixture();
    state.classes.mercenary.weaponRanks!.anima = "C";
    state.itemDefinitions.thunder = { id: "thunder", name: "Thunder", itemType: "weapon", weaponType: "anima", damageKind: "magical",
      rank: "E", range: [1, 2], ...extended.fixtures.specialWeapons.thunder };
    state.itemInstances.thunder = { id: "thunder", definitionId: "thunder", uses: 5 };
    state.units.knight.inventory = ["thunder"];
    state.units.knight.equippedItemId = "thunder";
    state.units.knight.position.x = 0;
    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([99, 99]));
    expect(result.rounds[0].hit).toBe(false);
    expect(state.itemInstances.thunder.uses).toBe(4);
    expect(state.units.bandit.stats.hp).toBe(20);
  });

  test("a lethal first Brave strike stops the pair instead of striking a defeated target", () => {
    const state = combatFixture();
    state.itemDefinitions.braveSword = { id: "braveSword", name: "Brave Sword", itemType: "weapon", weaponType: "sword",
      damageKind: "physical", rank: "C", range: [1], brave: true, ...extended.fixtures.specialWeapons.braveSword };
    state.itemInstances.brave = { id: "brave", definitionId: "braveSword", uses: 2 };
    state.units.knight.inventory = ["brave"];
    state.units.knight.equippedItemId = "brave";
    state.units.bandit.stats.hp = 10;
    expect(forecastCombat(state, "knight", "bandit").attacker.attackCount).toBe(2);
    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([0, 0, 99]));
    expect(result.rounds).toHaveLength(1);
    expect(state.itemInstances.brave.uses).toBe(1);
    expect(state.itemInstances["bandit-iron-axe"].uses).toBe(45);
  });

  test("EXT-TAKE-01/02: Take retains commands and mounted Back enters Canto", () => {
    const control = new BattleController(createReferenceScenario);
    control.state.units.cavalier.position = { x: 2, y: 5 };
    control.state.units.knight.position = { x: 3, y: 5 };
    control.state.units.knight.rescuedUnitId = "lord";
    control.state.units.lord.carriedBy = "knight";
    control.clickTile(control.state.units.cavalier.position);
    control.clickTile(control.state.units.cavalier.position);
    control.beginSupport("take"); control.clickTile(control.state.units.knight.position); control.confirmSupport();
    // Abstract IDs map the observed passenger 1 and receiving carrier 3.
    const ids: Record<string, number> = { lord: 1, cavalier: 3 };
    const command = extended.checks.find(entry => entry.id === "EXT-TAKE-01-retains-command")!;
    const back = extended.checks.find(entry => entry.id === "EXT-TAKE-02-back-canto")!;
    expect(command.passed && back.passed).toBe(true);
    expect({ ended: control.state.units.cavalier.hasActed, canto: Boolean(control.state.activation?.canto),
      passenger: ids[control.state.units.cavalier.rescuedUnitId!],
      oldCarrierPassenger: control.state.units.knight.rescuedUnitId ? -1 : 0,
      passengerCarrier: ids[control.state.units.lord.carriedBy!] }).toEqual(command.expected);
    control.cancel();
    expect({ ended: control.state.units.cavalier.hasActed, canto: Boolean(control.state.activation?.canto) }).toEqual(back.expected);
  });
});
