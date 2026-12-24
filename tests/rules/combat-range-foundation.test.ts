import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { actionError, performAction } from "../../src/rules/actions";
import { chooseAiAction } from "../../src/rules/ai";
import { forecastCombat, resolveCombat } from "../../src/rules/combat";
import { makeFixedRandom } from "../../src/rules/random";
import { attackableTilesFromReach } from "../../src/rules/movement";
import type { GameState, WeaponDefinition } from "../../src/rules/types";

const profiles = [
  { label: "melee", ranges: [1], legal: [1], rejected: [2, 3, 10] },
  { label: "adjacent-capable ranged", ranges: [1, 2], legal: [1, 2], rejected: [3, 9] },
  { label: "ordinary ranged", ranges: [2, 3], legal: [2, 3], rejected: [1, 4, 10] },
  { label: "siege-distance capability", ranges: [3, 10, 11], legal: [3, 10, 11], rejected: [1, 2, 4, 9, 12] },
] as const;

function setWeapon(state: GameState, actor: "knight" | "bandit", ranges: readonly number[]) {
  const id = `test-range-${actor}`;
  const unit = state.units[actor];
  const template = state.itemDefinitions.ironSword as WeaponDefinition;
  state.classes[unit.classId].weaponRanks = {sword:"E"};
  state.itemDefinitions[id] = {...template, id, name:"Synthetic range probe", range:[...ranges], might:6, hit:255, crit:0};
  state.itemInstances[id] = { id, definitionId:id, uses:3 };
  // Hold legal fallback gear when previewing another weapon. Do not mutate
  // regular scenarios, author a siege loadout, or infer mount behavior.
  unit.inventory.unshift(id);
  return id;
}
function fixture(ranges: readonly number[], distance: number, defenderRanges: readonly number[] = [1]) {
  const state = createPlayableScenario();
  state.map = {
    width: 16, height: 7,
    tiles: Array.from({length:7}, () => Array.from({length:16}, () => ({terrainId:"plains"}))),
  };
  const target = { x:distance, y:3 };
  state.units.knight.position = {x:0,y:3};
  state.units.bandit.position = target;
  // Existing walls block movement, not attacks, and target cover still applies.
  if (distance > 1) state.map.tiles[3][1].terrainId = "wall";
  state.map.tiles[target.y][target.x].terrainId = "forest";
  const attacker = setWeapon(state, "knight", ranges);
  const defender = setWeapon(state, "bandit", defenderRanges);
  state.units.bandit.equippedItemId = defender;
  for (const id of ["knight", "bandit"]) {
    Object.assign(state.units[id].stats,{hp:30,maxHp:30,str:5,skl:0,spd:5,lck:0,def:3,con:5});
  }
  return { state, target, attacker, defender };
}
function openController(state: GameState, weapon: string) {
  const controller = new BattleController(() => structuredClone(state));
  const from = controller.state.units.knight.position;
  controller.clickTile(from);
  controller.clickTile(from);
  controller.chooseWeapon(weapon);
  return controller;
}
const action = { type:"attack", attackerId:"knight", defenderId:"bandit" } as const;

describe("shared combat range foundation", () => {
  for (const {label,ranges,legal,rejected} of profiles) {
    for (const distance of legal) test(`${label}: controller previews and commits range ${distance}`, () => {
      const { state,target,attacker,defender } = fixture(ranges,distance);
      const controller = openController(state,attacker);
      const before = structuredClone(controller.state);
      expect(controller.targets()).toContain("bandit");
      controller.clickTile(target);
      const preview = controller.forecast()!;
      expect(preview.range).toBe(distance);
      expect(preview.attacker).toMatchObject({canCounter:true,attackCount:1,damage:7,hit:100,crit:0});
      expect(preview.defender.canCounter).toBe(distance===1);
      expect(controller.state).toEqual(before);
      controller.cancel();
      expect(controller.state).toEqual(before);
      controller.clickTile(target);
      expect(controller.forecast()).toEqual(preview);
      const result = controller.confirmCombat();
      expect(result.kind).toBe("combat");
      if (result.kind !== "combat") throw new Error("Missing combat result");
      expect(result.rounds.map(round=>[round.actorId,round.hit,round.critical,round.damage])).toEqual([
        ["knight",true,false,preview.attacker.damage],
        ...(preview.defender.canCounter ? [["bandit",true,false,preview.defender.damage]] : []),
      ]);
      expect(controller.state.units.bandit.stats.hp).toBe(30-preview.attacker.damage);
      expect(controller.state.units.knight.stats.hp).toBe(30-(preview.defender.canCounter ? preview.defender.damage : 0));
      expect(controller.state.itemInstances[attacker].uses).toBe(2);
      expect(controller.state.itemInstances[defender].uses).toBe(preview.defender.canCounter ? 2 : 3);
      expect(controller.state.units.knight.hasActed).toBe(true);
    });
    for (const distance of rejected) test(`${label}: target/action both reject range ${distance}`, () => {
      const { state,target,attacker } = fixture(ranges,distance);
      const controller = openController(state,attacker);
      expect(controller.targets()).not.toContain("bandit");
      controller.clickTile(target);
      expect(controller.mode).toBe("target");
      expect(controller.forecast()).toBeUndefined();
      const illegal = controller.previewState();
      const before = structuredClone(illegal);
      expect(forecastCombat(illegal,"knight","bandit").attacker.attackCount).toBe(0);
      expect(actionError(illegal,action)).toMatch(/outside weapon range/);
      expect(() => performAction(illegal,action)).toThrow(/outside weapon range/);
      expect(illegal).toEqual(before);
    });
  }

  test("a diagonal is Manhattan distance and an eligible defender can answer at range 11", () => {
    const {state,attacker} = fixture([10,11],11,[11]);
    state.units.bandit.position = {x:9,y:5};
    const controller = openController(state,attacker);
    controller.clickTile(state.units.bandit.position);
    expect(controller.forecast()).toMatchObject({range:11,attacker:{canCounter:true},defender:{canCounter:true}});
    expect(controller.confirmCombat()).toMatchObject({kind:"combat",rounds:[{actorId:"knight"},{actorId:"bandit"}]});
  });

  test("the shared attack-area overlay highlights distant tiles and leaves range gaps", () => {
    const { state, attacker } = fixture([3,10,11],11);
    state.units.knight.stats.mov = 0;
    state.units.knight.inventory = [attacker];
    state.units.knight.equippedItemId = attacker;
    const area = attackableTilesFromReach(state,"knight");
    for (const x of [3,10,11]) expect(area).toContain(`${x},3`);
    for (const x of [1,2,4,9,12]) expect(area).not.toContain(`${x},3`);
  });

  test("enemy AI uses the same explicit range, not a continuous interval", () => {
    const { state } = fixture([1],11,[3,11]);
    state.phase="enemy";
    for (const actor of Object.values(state.units)) if (actor.faction === "player" && actor.id !== "knight") actor.hidden = true;
    expect(chooseAiAction(state,"bandit")).toEqual({type:"attack",attackerId:"bandit",defenderId:"knight"});
    state.units.bandit.position = {x:10,y:3};
    state.units.bandit.ai = {profile:"attack-in-range"};
    expect(chooseAiAction(state,"bandit")).toEqual({type:"wait",unitId:"bandit"});
  });
});

describe("conditional last-use follow-up", () => {
  for(const actor of ["knight","bandit"] as const) {
    const controls = [
      {uses:1,consumes:false,guaranteed:false,rolls:[99,99,0,0],hits:[false,true]},
      {uses:1,consumes:false,guaranteed:false,rolls:[0,0],hits:[true]},
      {uses:1,consumes:true,guaranteed:false,rolls:[99,99],hits:[false]},
      {uses:1,consumes:false,guaranteed:true,rolls:[99,99],hits:[true]},
      {uses:2,consumes:false,guaranteed:false,rolls:[99,99,0,0],hits:[false,true]},
    ];
    controls.forEach((control,index) => test(`${actor} last-use control ${index+1}`, () => {
      const {state} = fixture([2],2,actor==="bandit" ? [2] : [1]);
      state.map.tiles[3][2].terrainId="plains";
      for (const id of ["knight","bandit"] as const) {
        const unit = state.units[id], weaponId = `test-range-${id}`;
        unit.inventory=[weaponId];
        unit.equippedItemId=weaponId;
        state.itemInstances[weaponId].uses=id===actor ? control.uses : 3;
        Object.assign(state.itemDefinitions[weaponId], {might:6,hit:id===actor&&!control.guaranteed ? 70 : 255,
          crit:0,weight:0,consumeOnMiss:id===actor&&control.consumes});
        Object.assign(unit.stats,{hp:30,maxHp:30,str:5,skl:0,spd:id===actor ? 13 : 5,lck:0,def:3,con:5});
      }
      const before=structuredClone(state), forecast=forecastCombat(state,"knight","bandit");
      expect((actor==="knight" ? forecast.attacker : forecast.defender).attackCount).toBe(control.uses);
      expect(state).toEqual(before);
      const result=resolveCombat(state,"knight","bandit",makeFixedRandom(control.rolls));
      expect(result.rounds.filter(round=>round.actorId===actor).map(round=>round.hit)).toEqual(control.hits);
      expect(Boolean(state.units.knight.defeated)).toBe(false);
      expect(Boolean(state.units.bandit.defeated)).toBe(false);
    }));
  }
});
