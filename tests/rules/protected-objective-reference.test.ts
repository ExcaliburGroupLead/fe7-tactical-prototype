import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { actionError, performAction } from "../../src/rules/actions";
import { chooseAiAction } from "../../src/rules/ai";
import { forecastCombat } from "../../src/rules/combat";
import { evaluateObjective } from "../../src/rules/objectives";
import { advancePhaseDetailed, availableUnits, runAiUnit } from "../../src/rules/phases";

/** Synthetic protected-encounter fixture; not the Wolfswood layout or rules. */
function fixture() {
  const state=createReferenceScenario();
  for(const row of state.map.tiles)for(const tile of row)tile.terrainId="plains";
  for(const unit of Object.values(state.units))unit.defeated=true;
  for(const id of ["lord","knight","bandit","cleric","archer"])state.units[id].defeated=false;
  state.units.lord.position={x:0,y:0};
  state.units.knight.position={x:6,y:5};
  state.units.bandit.position={x:3,y:3};
  state.units.cleric.position={x:3,y:4};
  state.units.cleric.faction="npc";state.units.cleric.inventory=[];delete state.units.cleric.equippedItemId;
  state.units.archer.position={x:4,y:3};
  state.units.archer.faction="neutral";state.units.archer.inventory=[];delete state.units.archer.equippedItemId;
  state.units.bandit.ai={profile:"attack-in-range"};
  Object.assign(state.units.cleric.stats,{hp:30,maxHp:30,def:0});
  Object.assign(state.itemDefinitions.ironAxe,{hit:255,crit:0,might:3,range:[1]});
  state.requiredUnitIds=["lord","cleric","archer"];
  state.objective={type:"seize",tile:{x:7,y:6}};
  return state;
}

describe("shared protected unit and non-rout objective capability",()=>{
  test("neutral protected actor is not a legal player attack or support target",()=>{
    const state=fixture();
    state.units.knight.position={x:5,y:3};
    const before=structuredClone(state);
    expect(actionError(state,{type:"attack",attackerId:"knight",defenderId:"archer"})).toMatch(/Invalid enemy target/);
    expect(actionError(state,{type:"rescue",unitId:"knight",targetId:"archer"})).toMatch(/Invalid allied target/);
    // Raw arithmetic is not a target-authorization check.
    expect(forecastCombat(state,"knight","archer").attacker.canCounter).toBe(true);
    const control=new BattleController(()=>structuredClone(state));
    control.clickTile(state.units.knight.position);control.clickTile(state.units.knight.position);
    control.chooseWeapon(state.units.knight.equippedItemId!);
    expect(control.targets()).not.toContain("archer");
    expect(state).toEqual(before);
  });
  test("enemy AI and actual combat can target protected NPC but not neutral",()=>{
    const state=fixture();
    const receipt=advancePhaseDetailed(state);
    expect(receipt.entering.phase).toBe("enemy");
    const before=structuredClone(state);
    expect(actionError(state,{type:"attack",attackerId:"bandit",defenderId:"archer"})).toMatch(/Invalid enemy target/);
    expect(chooseAiAction(state,"bandit")).toEqual({type:"attack",attackerId:"bandit",defenderId:"cleric"});
    const preview=forecastCombat(state,"bandit","cleric");
    expect(preview.attacker.canCounter).toBe(true);expect(preview.defender.canCounter).toBe(false);
    expect(state).toEqual(before);
    const [result]=runAiUnit(state,"bandit");
    expect(result.kind).toBe("combat");
    expect(state.units.cleric.stats.hp).toBeLessThan(before.units.cleric.stats.hp);
    expect(state.units.archer.stats.hp).toBe(before.units.archer.stats.hp);
    expect(evaluateObjective(state)).toEqual({});
  });
  test("protected NPC phase waits without attacking; neutral receives no phase refresh",()=>{
    const state=fixture();
    state.units.archer.hasActed=true;
    advancePhaseDetailed(state); runAiUnit(state,"bandit");
    const npc=advancePhaseDetailed(state);
    expect(npc.entering.phase).toBe("npc");
    expect(availableUnits(state).map(unit=>unit.id)).toEqual(["cleric"]);
    expect(chooseAiAction(state,"cleric")).toEqual({type:"wait",unitId:"cleric"});
    runAiUnit(state,"cleric");
    expect(state.units.cleric.hasActed).toBe(true);
    expect(advancePhaseDetailed(state).entering).toEqual({phase:"player",turn:2});
    expect(state.units.archer.hasActed).toBe(true);
    expect(evaluateObjective(state)).toEqual({});
  });
  test("protected required units fail independently of faction and before stock victory",()=>{
    for(const id of ["cleric","archer"]){
      const state=fixture();
      state.units[id].stats.hp=0;
      state.victoryAchieved="seize";
      const before=structuredClone(state);
      expect(evaluateObjective(state)).toEqual({defeat:"lord-defeated"});
      expect(()=>performAction(state,{type:"wait",unitId:"knight"})).toThrow(/finished/);
      expect(state).toEqual(before);
    }
  });
  test("survival objective finishes only after its turn budget; defeating all enemies is not rout on seize",()=>{
    const state=fixture();
    state.units.bandit.defeated=true;
    expect(evaluateObjective(state)).toEqual({});
    state.objective={type:"defend",turns:2};state.turn=2;
    expect(evaluateObjective(state)).toEqual({});
    state.turn=3;expect(evaluateObjective(state)).toEqual({victory:"defend"});
    state.units.cleric.stats.hp=0;
    expect(evaluateObjective(state)).toEqual({defeat:"lord-defeated"});
  });
});
