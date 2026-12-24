import { describe, expect, test } from "vitest";
import { applyBattleAction } from "../../src/got-pov/battle";
import { createPovState, startEncounter } from "../../src/got-pov/campaign";
import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { buildOriginalPrecombatForecast, buildPrecombatForecast } from "../../src/got-pov/combatForecast";
import { buildFe7Battle } from "../../src/got-pov/fe7Adapter";
import { forecastCombat, resolveCombat } from "../../src/rules/combat";
import { makeFixedRandom } from "../../src/rules/random";

function prepared(model: "fe7" | "exchange" = "fe7") {
  const state = startEncounter(createPovState("fixed", model));
  return applyBattleAction(state.battle, { type: "move", unitId: "guard", to: { x: 4, y: 4 } }).state;
}

describe("restored precombat comparison", () => {
  test("displays the original forecast fields without consuming any battle state or RNG", () => {
    const battle = prepared();
    const before = structuredClone(battle);
    const original = buildFe7Battle(battle);
    const canonical = forecastCombat(original, "guard", "foe-scout");
    const shown = buildPrecombatForecast(battle, "guard", "foe-scout");
    expect(shown.model).toBe("fe7");
    for (const key of ["attacker", "defender"] as const) {
      expect(shown[key]).toMatchObject({
        damage: canonical[key].damage, hit: canonical[key].hit, crit: canonical[key].crit,
        attackSpeed: canonical[key].attackSpeed, attackCount: canonical[key].attackCount,
        canAttack: canonical[key].canCounter
      });
      expect(shown[key]).not.toHaveProperty("hpAfter");
    }
    expect(shown.attacker.weaponName).toBe("Iron Sword");
    expect(shown.defender.weaponName).toBe("Iron Axe");
    expect(shown.defender.hit).toBeLessThan(100);
    expect(shown.explanation).toContain("two-roll");
    expect(buildPrecombatForecast(battle, "guard", "foe-scout")).toEqual(shown);
    expect(battle).toEqual(before);
  });

  test("the committed action and original resolver use the same forecast and saved RNG", () => {
    const battle = prepared();
    const original = buildFe7Battle(battle);
    const resolved = resolveCombat(original, "guard", "foe-scout");
    const shown = buildPrecombatForecast(battle, "guard", "foe-scout");
    const committed = applyBattleAction(battle, { type: "attack", unitId: "guard", targetId: "foe-scout" });
    for (const [side, id] of [["attacker", "guard"], ["defender", "foe-scout"]] as const) {
      expect(shown[side]).toMatchObject({ damage: resolved.forecast[side].damage, hit: resolved.forecast[side].hit, crit: resolved.forecast[side].crit });
      expect(committed.state.units.find(unit => unit.id === id)!.hp).toBe(original.units[id].stats.hp);
    }
    expect(buildFe7Battle(committed.state).rngState).toBe(original.rngState);
  });

  test("the same forecast can miss, hit or crit; its UI never invents a certain final HP", () => {
    const battle = prepared();
    const target = battle.units.find(unit => unit.id === "foe-scout")!;
    target.fe7!.skill = 20;
    const shown = buildPrecombatForecast(battle, "guard", "foe-scout");
    const low = resolveCombat(buildFe7Battle(battle), "guard", "foe-scout", makeFixedRandom([0]));
    const high = resolveCombat(buildFe7Battle(battle), "guard", "foe-scout", makeFixedRandom([99]));
    expect(low.forecast).toEqual(high.forecast);
    expect(shown.defender.crit).toBe(low.forecast.defender.crit);
    expect(low.rounds.some(strike => strike.critical)).toBe(true);
    expect(high.rounds.some(strike => !strike.hit)).toBe(true);
    expect(low.rounds).not.toEqual(high.rounds);
    expect(shown.attacker.hpAfter).toBeUndefined();
    expect(shown.defender.hpAfter).toBeUndefined();
  });

  test("terrain and current weapon uses are read from the same original rules state", () => {
    const battle = prepared();
    // The real board has a forest at F4. Move both fixture units one row up.
    battle.units.find(unit => unit.id === "guard")!.position = { x: 4, y: 3 };
    const target = battle.units.find(unit => unit.id === "foe-scout")!; target.position = { x: 5, y: 3 };
    const source = battle.units.find(unit => unit.id === "guard")!;
    source.fe7!.speed = 30; source.fe7!.weaponUses = 1;
    const original = forecastCombat(buildFe7Battle(battle), "guard", "foe-scout");
    const shown = buildPrecombatForecast(battle, "guard", "foe-scout");
    expect(shown.attacker.damage).toBe(original.attacker.damage);
    expect(shown.attacker.hit).toBe(original.attacker.hit);
    expect(shown.attacker.attackCount).toBe(1);
    expect(shown.attacker.followUp).toBe(false);
    expect(Boolean(shown.attacker.conditionalFollowUp)).toBe(original.attacker.followUp && original.attacker.hit < 100);
    expect(shown.attacker.uses).toMatch(/^1\//);
    expect(shown.defender.details.find(([name]) => name === "Terrain")?.[1]).toContain("AVO +20");
  });

  test("ranged preview marks an ineligible counter as unavailable, not a zero-percent roll", () => {
    const state = startEncounter(createPovState("fixed", "fe7"));
    const battle = applyBattleAction(state.battle, { type: "move", unitId: "bow", to: { x: 3, y: 4 } }).state;
    const shown = buildPrecombatForecast(battle, "bow", "foe-scout");
    expect(shown.range).toBe(2);
    expect(shown.defender).toMatchObject({ canAttack: false, hit: null, crit: null, damageLabel: "—", attackCount: 0 });
    expect(shown.counter).toContain("No counterattack");
    expect(shown.order.map(strike => strike.role)).not.toContain("counter");
  });

  test("legacy comparisons remain truthful, exact and clearly separate", () => {
    const battle = prepared("exchange");
    const before = structuredClone(battle);
    const shown = buildPrecombatForecast(battle, "guard", "foe-scout");
    const committed = applyBattleAction(battle, { type: "attack", unitId: "guard", targetId: "foe-scout" });
    expect(shown.model).toBe("exchange");
    expect(shown.attacker.hit).toBe(100); expect(shown.attacker.crit).toBe(0);
    expect(shown.explanation).toContain("Legacy guaranteed-hit");
    for (const side of [shown.attacker, shown.defender]) expect(side.hpAfter).toBe(committed.state.units.find(unit => unit.id === side.id)!.hp);
    expect(battle).toEqual(before);
  });
});


describe("canonical original-controller forecast", () => {
  test("the GoT comparison is the controller's original forecast, including a selected weapon", () => {
    const controller = new BattleController(createPlayableScenario);
    controller.state.units.bandit.position = { x: 2, y: 5 };
    controller.clickTile({ x: 1, y: 5 }); controller.clickTile({ x: 1, y: 5 });
    const sword = controller.state.units.lord.inventory.find(id => controller.state.itemInstances[id].definitionId === "ironSword")!;
    controller.chooseWeapon(sword); controller.clickTile({ x: 2, y: 5 });
    const before = structuredClone(controller.state), rng = controller.state.rngState;
    const expected = controller.forecast()!;
    const shown = buildOriginalPrecombatForecast(controller.previewState(), "lord", "bandit");
    for (const side of ["attacker", "defender"] as const) expect(shown[side]).toMatchObject({
      damage: expected[side].damage, hit: expected[side].hit, crit: expected[side].crit,
      attackSpeed: expected[side].attackSpeed, attackCount: expected[side].attackCount
    });
    expect(shown.attacker.name).toBe(controller.state.units.lord.name);
    expect(shown.attacker.className).toBe(controller.state.classes.lord.name);
    expect(controller.state).toEqual(before); expect(controller.state.rngState).toBe(rng);
    const direct = controller.previewState(); resolveCombat(direct, "lord", "bandit");
    controller.confirmCombat();
    expect(controller.state.units.lord.stats.hp).toBe(direct.units.lord.stats.hp);
    expect(controller.state.units.bandit.stats.hp).toBe(direct.units.bandit.stats.hp);
    expect(controller.state.rngState).toBe(direct.rngState);
  });

  test("canonical carrier effective stats and unarmed counters are not replaced with neutral defaults", () => {
    const state = createPlayableScenario();
    state.units.cavalier.position = { x: 3, y: 5 };
    state.units.bandit.position = { x: 4, y: 5 };
    state.units.cavalier.rescuedUnitId = "archer"; state.units.archer.carriedBy = "cavalier";
    const actual = forecastCombat(state, "cavalier", "bandit");
    const shown = buildOriginalPrecombatForecast(state, "cavalier", "bandit");
    expect(shown.attacker.attackSpeed).toBe(actual.attacker.attackSpeed);
    expect(shown.attacker.hit).toBe(actual.attacker.hit);
    delete state.units.bandit.equippedItemId; state.units.bandit.inventory = [];
    const unarmed = buildOriginalPrecombatForecast(state, "cavalier", "bandit");
    expect(unarmed.defender).toMatchObject({ hit: null, crit: null, damageLabel: "—", canAttack: false, uses: "0" });
  });
});

describe("conditional last-use presentation",()=>{
  for(const actor of ["knight","bandit"] as const) {
    const controls=[
      {uses:1,consumes:false,guaranteed:false,conditional:true},
      {uses:1,consumes:true,guaranteed:false,conditional:false},
      {uses:1,consumes:false,guaranteed:true,conditional:false},
      {uses:2,consumes:false,guaranteed:false,conditional:false},
    ];
    controls.forEach((control,index)=>test(`${actor} final-use presentation control ${index+1}`,()=>{
      const state=createReferenceScenario();
      for(const [id,x] of [["knight",1],["bandit",2]] as const) {
        const unit=state.units[id], weaponId=`presentation-${id}`;
        unit.position={x,y:1}; state.map.tiles[1][x].terrainId="plains";
        Object.assign(unit.stats,{hp:30,maxHp:30,str:5,skl:0,spd:id===actor?13:5,lck:0,def:3,con:5});
        state.classes[unit.classId].weaponRanks={sword:"E"};
        state.itemDefinitions[weaponId]={...state.itemDefinitions.ironSword as import("../../src/rules/types").WeaponDefinition,
          id:weaponId,range:[1],might:6,hit:id===actor&&!control.guaranteed?70:255,crit:0,weight:0,consumeOnMiss:id===actor&&control.consumes};
        state.itemInstances[weaponId]={id:weaponId,definitionId:weaponId,uses:id===actor?control.uses:3};
        unit.inventory=[weaponId]; unit.equippedItemId=weaponId;
      }
      const before=structuredClone(state);
      const canonical=forecastCombat(state,"knight","bandit");
      const shown=buildOriginalPrecombatForecast(state,"knight","bandit");
      const key=actor==="knight"?"attacker":"defender";
      expect(Boolean(shown[key].conditionalFollowUp)).toBe(control.conditional);
      expect(shown[key].attackCount).toBe(canonical[key].attackCount);
      expect(shown.followup.includes("Conditional follow-up")).toBe(control.conditional);
      expect(shown.order.some(entry=>entry.role==="followup"&&entry.text.includes("first strike misses"))).toBe(control.conditional);
      expect(state).toEqual(before);
    }));
  }
});
