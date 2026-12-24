import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { forecastCombat } from "../../src/rules/combat";
import { movementCost } from "../../src/rules/movement";
import { calculateAid, canUseItem } from "../../src/rules/stats";
import type { ClassDefinition, GameState, WeaponDefinition } from "../../src/rules/types";

/**
 * Standalone FE6 function-reference fixtures, NOT campaign definitions.
 * No named cast, growth, balance, promotion policy or release registration.
 * Source: fireemblem6j 8df37fdea73817ab3fc97d2a1f79c167fe31a2c6,
 * data/gamedata/jinfo.h and terrain_info.h (see reference design notes).
 * Reference rank and Move values exercise the engine with original synthetic
 * actors; these are not decisions about a campaign recruit's ranks or stats.
 */
export const fourClassReference = [
  { name:"Mercenary", movementType:"foot", tags:["infantry"], ranks:{sword:"D"}, mov:5, forest:2, mountain:4, mounted:false, canto:false, promotion:"Hero", ballistaReference:false },
  { name:"Knight", movementType:"armor", tags:["armor"], ranks:{lance:"D"}, mov:4, forest:2, mountain:undefined, mounted:false, canto:false, promotion:"General", ballistaReference:false },
  { name:"Cavalier", movementType:"cavalry", tags:["mounted"], ranks:{sword:"E",lance:"D"}, mov:7, forest:3, mountain:undefined, mounted:true, canto:true, promotion:"Paladin", ballistaReference:false },
  { name:"Archer", movementType:"foot", tags:["infantry"], ranks:{bow:"D"}, mov:5, forest:2, mountain:4, mounted:false, canto:false, promotion:"Sniper", ballistaReference:true }
] as const;

type Reference = typeof fourClassReference[number];
export function referenceFixture(reference: Reference): GameState {
  const state = createReferenceScenario();
  const actor=state.units.knight;
  const definition: ClassDefinition={
    id:"function-reference", name:reference.name, movementType:reference.movementType,
    tags:[...reference.tags], weaponRanks:{...reference.ranks},
    mounted:reference.mounted, canto:reference.canto,
    ...(reference.mounted ? {gender:"male" as const} : {})
  };
  state.classes[definition.id]=definition;
  actor.classId=definition.id;
  actor.stats.mov=reference.mov;
  actor.stats.con=8; // common synthetic constitution; not a class stat
  actor.position={x:1,y:1};
  actor.inventory=[];
  actor.equippedItemId=undefined;
  state.units.bandit.position={x:3,y:1};
  state.map.tiles[1][1].terrainId="plains";
  state.map.tiles[1][2].terrainId="forest";
  state.map.tiles[1][3].terrainId="mountain";
  return state;
}

function probe(state: GameState, category: WeaponDefinition["weaponType"], rank: WeaponDefinition["rank"], range=[1]) {
  const id=`probe-${category}-${rank}`;
  state.itemDefinitions[id]={...state.itemDefinitions.ironSword as WeaponDefinition,id,name:id,weaponType:category,rank,range};
  state.itemInstances[id]={id,definitionId:id,uses:3};
  state.units.knight.inventory.push(id);
  return id;
}

describe("FE6 class function reference fixtures (not campaign adoption)", () => {
  for(const reference of fourClassReference) {
    test(`${reference.name}: Move, forest and mountain functional reference`,()=>{
      const state=referenceFixture(reference), actor=state.units.knight;
      expect(actor.stats.mov).toBe(reference.mov);
      expect(movementCost(state,actor,{x:1,y:1})).toBe(1);
      expect(movementCost(state,actor,{x:2,y:1})).toBe(reference.forest);
      expect(movementCost(state,actor,{x:3,y:1})).toBe(reference.mountain);
      expect(calculateAid(state,actor.id)).toBe(reference.mounted ? 17 : 7);
      expect(state.classes[actor.classId].canto).toBe(reference.canto);
    });
    test(`${reference.name}: exact reference weapon categories and rank gates`,()=>{
      const state=referenceFixture(reference);
      for(const category of ["sword","lance","axe","bow"] as const) {
        const rank=(reference.ranks as ClassDefinition["weaponRanks"])?.[category];
        for(const requested of ["E","D","C"] as const) {
          expect(canUseItem(state,"knight",probe(state,category,requested))).toBe(Boolean(rank&&"EDC".indexOf(rank)>="EDC".indexOf(requested)));
        }
      }
    });
  }

  test("armor effectiveness remains a stats rule, not an immunity or a class-name special case",()=>{
    const armored=referenceFixture(fourClassReference[1]), infantry=referenceFixture(fourClassReference[0]);
    for(const state of [armored,infantry]) {
      state.units.bandit.position={x:2,y:1};
      state.map.tiles[1][1].terrainId="plains";
      state.itemDefinitions.armorProbe={...state.itemDefinitions.ironAxe as WeaponDefinition,id:"armorProbe",name:"Armor probe",effectiveAgainst:["armor"]};
      state.itemInstances.armorProbe={id:"armorProbe",definitionId:"armorProbe",uses:3};
      state.units.bandit.inventory=["armorProbe"];
      state.units.bandit.equippedItemId="armorProbe";
    }
    expect(forecastCombat(armored,"bandit","knight").attacker.effectiveMultiplier).toBeGreaterThan(1);
    expect(forecastCombat(infantry,"bandit","knight").attacker.effectiveMultiplier).toBe(1);
  });

  test("Archer's reference ballista flag does not turn a normal bow into siege equipment",()=>{
    const state=referenceFixture(fourClassReference[3]);
    state.units.knight.equippedItemId=probe(state,"bow","D",[2]);
    expect(forecastCombat(state,"knight","bandit").attacker.canCounter).toBe(true);
    state.units.bandit.position={x:2,y:1};
    expect(forecastCombat(state,"knight","bandit").attacker.canCounter).toBe(false);
    state.units.bandit.position={x:11,y:1};
    state.map.width=12;
    for(const row of state.map.tiles) while(row.length<12) row.push({terrainId:"plains"});
    expect(forecastCombat(state,"knight","bandit").attacker.canCounter).toBe(false);
  });
});
