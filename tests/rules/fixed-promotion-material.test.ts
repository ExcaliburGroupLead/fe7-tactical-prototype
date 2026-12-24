import {describe,expect,test} from "vitest";
import {planFixedPromotionMaterials,type FixedPromotionMaterials,type FixedPromotionMaterialPolicy} from "../../src/rules/progression/fixedPromotionMaterial";
import type {FixedPromotionCatalog} from "../../src/rules/progression/fixedPromotionRoute";

const catalog:FixedPromotionCatalog={
  minimumLevel:8,
  classes:[{classId:"base",promotesTo:"advanced"},{classId:"advanced",promotesTo:null}],
  items:[{itemId:"material",fromClassIds:["base"]}],
};
const source=():FixedPromotionMaterials=>({
  actor:{id:"fixture",classId:"base",stats:{maxHp:20,hp:12,str:9,mag:1,skl:5,spd:6,lck:3,def:6,res:2,con:4,mov:5},
    inventory:["token","sword","lance","bow"],equippedItemId:"sword"},
  progress:{level:8,experience:34,weaponExperience:{sword:5,lance:0,axe:0,bow:2,anima:0,light:0,dark:0,staff:0},growthProfileId:"fixture-growth",classHistory:["base"]},
  items:[{id:"token",definitionId:"material",uses:2},{id:"sword",definitionId:"fixture-sword",uses:9},
    {id:"lance",definitionId:"fixture-lance",uses:4},{id:"bow",definitionId:"fixture-bow",uses:8}]
});
const bound=(delta:number,min=0,max=30,overflow:"clamp"|"reject"="reject")=>({delta,min,max,overflow});
const policy=():FixedPromotionMaterialPolicy=>({
  route:{fromClassId:"base",toClassId:"advanced",itemId:"material"},
  stats:{maxHp:bound(5,1),str:bound(4,0,10,"clamp"),mag:bound(0),skl:bound(1),spd:bound(-1),lck:bound(0),
    def:bound(2),res:bound(0),con:bound(1),mov:bound(2)},
  ranks:{sword:bound(0),lance:bound(3),axe:bound(0),bow:bound(-1),anima:bound(0),light:bound(0),dark:bound(0),staff:bound(0)},
  level:{mode:"reset",level:2,experience:7,maxLevel:15,maxExperience:50},
  hp:{mode:"preserve-missing",overflow:"reject"},
  item:{consumeUses:1,slot:0},
  equipment:{allowedCategories:["sword","lance","bow"],ifInvalid:"first-eligible",
    definitions:{material:{kind:"other"},"fixture-sword":{kind:"weapon",category:"sword",minimumPoints:4},
      "fixture-lance":{kind:"weapon",category:"lance",minimumPoints:3},"fixture-bow":{kind:"weapon",category:"bow",minimumPoints:2}}}
});
const success=(s=source(),p=policy())=>{
  const before=structuredClone(s), plan=planFixedPromotionMaterials(s,"token",catalog,p);
  expect(s).toEqual(before);
  expect(plan.ok).toBe(true);
  if(!plan.ok)throw new Error(plan.detail);
  return plan.plan;
};
const failure=(s:FixedPromotionMaterials,p:FixedPromotionMaterialPolicy,reason:string,item="token")=>{
  const before=structuredClone(s), policyBefore=structuredClone(p);
  const result=planFixedPromotionMaterials(s,item,catalog,p);
  expect(result).toMatchObject({ok:false,reason});
  expect(s).toEqual(before);expect(p).toEqual(policyBefore);
};
describe("detached neutral promotion material planner",()=>{
  test("deterministic explicit reset, caps, HP deficit, points and partial item use",()=>{
    const s=source(),p=policy(),pBefore=structuredClone(p);
    const plan=success(s,p);
    expect(plan).toEqual(success(s,p));expect(p).toEqual(pBefore);
    expect(plan.after.actor).toMatchObject({id:"fixture",classId:"advanced",stats:{maxHp:25,hp:17,str:10,skl:6,spd:5,def:8,con:5,mov:7},equippedItemId:"sword"});
    expect(plan.after.progress).toMatchObject({level:2,experience:7,growthProfileId:"fixture-growth",classHistory:["base","advanced"],weaponExperience:{lance:3,bow:1,sword:5}});
    expect(plan.consumed).toEqual({itemInstanceId:"token",beforeUses:2,afterUses:1});
    expect(plan.after.actor.inventory).toEqual(s.actor.inventory);
    expect(plan.after.items[0].uses).toBe(1);
  });
  test("exhausted material disappears from the actor projection with explicit receipt",()=>{
    const s=source();s.items[0].uses=1;
    const plan=success(s);
    expect(plan.after.actor.inventory).toEqual(["sword","lance","bow"]);
    expect(plan.after.items.map(x=>x.id)).toEqual(["sword","lance","bow"]);
    expect(plan.consumed.afterUses).toBe(0);
    failure(plan.after,policy(),"route","sword");
  });
  test("before, after and input share no mutable material aliases",()=>{
    const s=source(), plan=success(s);
    plan.before.actor.inventory.pop();plan.after.actor.stats.str=0;plan.after.progress.classHistory.pop();plan.after.items[0].uses=0;
    expect(s).toEqual(source());
    expect(plan.before.actor.stats.str).toBe(9);
  });
  test("preserve versus explicit reset level; HP preserve and full are separate",()=>{
    const p=policy();p.level={mode:"preserve",maxLevel:15,maxExperience:50};p.hp={mode:"preserve",overflow:"reject"};
    const preserved=success(source(),p);
    expect(preserved.after.progress.level).toBe(8);expect(preserved.after.progress.experience).toBe(34);
    expect(preserved.after.actor.stats.hp).toBe(12);
    p.hp={mode:"full",overflow:"reject"};
    expect(success(source(),p).after.actor.stats.hp).toBe(25);
  });
  test("shrinking HP uses explicit rejection or clamp, no hidden healing",()=>{
    const p=policy();p.stats.maxHp=bound(-15,1);p.hp={mode:"preserve",overflow:"reject"};
    failure(source(),p,"bounds");
    p.hp={mode:"preserve",overflow:"clamp"};expect(success(source(),p).after.actor.stats.hp).toBe(5);
    p.hp={mode:"preserve-missing",overflow:"reject"};failure(source(),p,"bounds");
    p.hp={mode:"preserve-missing",overflow:"clamp"};expect(success(source(),p).after.actor.stats.hp).toBe(1);
  });
  test("target proficiency controls preservation, re-equip, unequip and reject",()=>{
    const p=policy();p.ranks.sword=bound(-2);
    expect(success(source(),p).after.actor.equippedItemId).toBe("lance");
    p.equipment={...p.equipment,ifInvalid:"unequip"};expect(success(source(),p).after.actor.equippedItemId).toBeUndefined();
    p.equipment={...p.equipment,ifInvalid:"reject"};failure(source(),p,"equipment");
    p.equipment={...p.equipment,ifInvalid:"first-eligible",allowedCategories:["bow"]};
    expect(success(source(),p).after.actor.equippedItemId).toBeUndefined();
  });
  test("source without equipment does not acquire an implicit weapon",()=>{
    const s=source();delete s.actor.equippedItemId;
    expect(success(s).after.actor.equippedItemId).toBeUndefined();
  });
  test("policy supplies all channels and bounds; no missing stat or rank defaults",()=>{
    const p=policy();delete (p.stats as Partial<typeof p.stats>).mov;failure(source(),p,"policy");
    const q=policy();delete (q.ranks as Partial<typeof q.ranks>).bow;failure(source(),q,"policy");
    const s=source();delete s.progress.weaponExperience.bow;failure(s,policy(),"source");
  });
  test("reject cap overflow, negative points, unsafe arithmetic and invalid level limit",()=>{
    const p=policy();p.stats.str=bound(4,0,10,"reject");failure(source(),p,"bounds");
    const q=policy();q.ranks.bow=bound(-3);failure(source(),q,"bounds");
    q.ranks.bow=bound(-3,0,30,"clamp");expect(success(source(),q).after.progress.weaponExperience.bow).toBe(0);
    const r=policy();r.stats.str=bound(Number.MAX_SAFE_INTEGER);failure(source(),r,"bounds");
    const t=policy();t.level={mode:"reset",level:16,experience:0,maxLevel:15,maxExperience:50};failure(source(),t,"bounds");
  });
  test("wrong item, level, class and mismatched route policy fail without partial mutation",()=>{
    failure(source(),policy(),"inventory","missing");failure(source(),policy(),"route","sword");
    const s=source();s.progress.level=7;failure(s,policy(),"route");
    const t=source();t.actor.classId="advanced";t.progress.classHistory.push("advanced");failure(t,policy(),"route");
    const p=policy();p.route={...p.route,toClassId:"unreviewed"};failure(source(),p,"policy");
  });
  test("explicit slot and consumption guard; alternate any-slot policy is independent",()=>{
    const s=source();[s.items[0],s.items[1]]=[s.items[1],s.items[0]];[s.actor.inventory[0],s.actor.inventory[1]]=[s.actor.inventory[1],s.actor.inventory[0]];
    failure(s,policy(),"inventory");
    const p=policy();p.item={slot:"any",consumeUses:1};expect(success(s,p).consumed.afterUses).toBe(1);
    p.item={slot:"any",consumeUses:3};failure(s,p,"inventory");
  });
  test("malformed inventory, foreign item and unknown equip classification fail closed",()=>{
    const s=source();s.items[1].id="foreign";failure(s,policy(),"inventory");
    const t=source();t.actor.inventory.push("sword");failure(t,policy(),"inventory");
    const sparse=source();delete sparse.items[2];failure(sparse,policy(),"source");
    const u=source();u.actor.equippedItemId="token";failure(u,policy(),"equipment");
    const p=policy();p.equipment={...p.equipment,definitions:{material:{kind:"other"}}};failure(source(),p,"equipment");
  });
});
