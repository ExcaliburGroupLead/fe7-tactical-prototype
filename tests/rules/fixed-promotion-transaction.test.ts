import {describe,expect,test} from "vitest";
import {createReferenceScenario} from "../../src/content/referenceScenario";
import {prepareFixedPromotionTransaction,commitFixedPromotionTransaction,type FixedPromotionTransactionContext,type FixedPromotionTransactionRequest,type FixedPromotionTransactionState} from "../../src/rules/progression/fixedPromotionTransaction";
import type {FixedPromotionMaterialPolicy} from "../../src/rules/progression/fixedPromotionMaterial";

const bound=(delta=0)=>({delta,min:0,max:100,overflow:"reject" as const});
function fixture(){
  const battle=createReferenceScenario(),actor=battle.units.knight;
  battle.classes.base={id:"base",name:"Fixture base",movementType:"foot",tags:["infantry"],weaponRanks:{sword:"D"}};
  battle.classes.advanced={id:"advanced",name:"Fixture advanced",movementType:"foot",tags:["infantry"],weaponRanks:{sword:"D"}};
  actor.classId="base";actor.inventory=["token","knight-iron-sword"];actor.equippedItemId="knight-iron-sword";
  battle.itemDefinitions.material={id:"material",name:"Fixture material",itemType:"item",effect:"promote",maxUses:1};
  battle.itemInstances.token={id:"token",definitionId:"material",uses:1};
  const progress={knight:{level:8,experience:11,growthProfileId:"fixture",classHistory:["base"],weaponExperience:{sword:5,lance:0,axe:0,bow:0,anima:0,light:0,dark:0,staff:0}}};
  const state:FixedPromotionTransactionState={battle,progress,revision:2};
  const policy:FixedPromotionMaterialPolicy={
    route:{fromClassId:"base",toClassId:"advanced",itemId:"material"},
    stats:{maxHp:bound(3),str:bound(2),mag:bound(),skl:bound(),spd:bound(),lck:bound(),def:bound(),res:bound(),con:bound(),mov:bound()},
    ranks:{sword:bound(2),lance:bound(),axe:bound(),bow:bound(),anima:bound(),light:bound(),dark:bound(),staff:bound()},
    level:{mode:"reset",level:1,experience:0,maxLevel:20,maxExperience:100},
    hp:{mode:"preserve",overflow:"reject"},item:{consumeUses:1,slot:0},
    equipment:{allowedCategories:["sword"],ifInvalid:"reject",definitions:{material:{kind:"other"},ironSword:{kind:"weapon",category:"sword",minimumPoints:1}}}
  };
  const context:FixedPromotionTransactionContext={
    catalog:{minimumLevel:8,classes:[{classId:"base",promotesTo:"advanced"},{classId:"advanced",promotesTo:null}],items:[{itemId:"material",fromClassIds:["base"]}]},
    policy,activation:"fresh-only",finalization:"end-action",
    validateSnapshot(snapshot){
      const unit=snapshot.battle.units.knight,p=snapshot.progress.knight;
      if(!["base","advanced"].includes(unit.classId)||p.classHistory.at(-1)!==unit.classId||snapshot.battle.itemInstances.token.uses<0)
        throw new Error("Synthetic validator mismatch");
    }
  };
  const request:FixedPromotionTransactionRequest={unitId:"knight",itemInstanceId:"token",expectedClassId:"base",expectedRevision:2};
  return {holder:{current:state},context,request};
}
function fail(f:ReturnType<typeof fixture>,reason:string){
  const before=structuredClone(f.holder.current), original=f.holder.current;
  expect(commitFixedPromotionTransaction(f.holder,f.request,f.context)).toMatchObject({ok:false,reason});
  expect(f.holder.current).toBe(original);expect(f.holder.current).toEqual(before);
}
describe("detached whole-state neutral promotion transaction",()=>{
  test("preview validates but never publishes, commit once preserves unrelated state and consumes one item",()=>{
    const {holder,context,request}=fixture(),original=holder.current,before=structuredClone(original);
    const preview=prepareFixedPromotionTransaction(original,request,context);
    expect(preview.ok).toBe(true);expect(holder.current).toBe(original);expect(original).toEqual(before);
    const result=commitFixedPromotionTransaction(holder,request,context);
    expect(result.ok).toBe(true);expect(holder.current).not.toBe(original);expect(original).toEqual(before);
    if(!result.ok)throw new Error(result.detail);
    expect(result.candidate).toEqual(holder.current);
    const after=holder.current;
    expect(after.revision).toBe(3);
    expect(after.battle.units.knight).toMatchObject({classId:"advanced",hasActed:true,inventory:["knight-iron-sword"],stats:{maxHp:before.battle.units.knight.stats.maxHp+3,hp:before.battle.units.knight.stats.hp,str:before.battle.units.knight.stats.str+2}});
    expect(after.battle.itemInstances.token.uses).toBe(0);
    expect(after.progress.knight).toMatchObject({level:1,experience:0,classHistory:["base","advanced"],weaponExperience:{sword:7}});
    expect(after.battle.units.lord).toEqual(before.battle.units.lord);
    expect(after.battle.rngState).toBe(before.battle.rngState);expect(after.battle.log).toEqual(before.battle.log);
    expect(after.battle.map).toEqual(before.battle.map);
    expect(after.battle.objective).toEqual(before.battle.objective);
    const saved=structuredClone(after);
    expect(commitFixedPromotionTransaction(holder,request,context)).toMatchObject({ok:false,reason:"stale"});
    expect(holder.current).toEqual(saved);
    result.candidate.battle.units.knight.stats.hp=0;
    expect(holder.current).toEqual(saved);
  });
  test("candidate validator failure and source validator failure do not publish",()=>{
    const a=fixture();a.context.validateSnapshot=s=>{if(s.revision===3)throw new Error("reject candidate")};
    fail(a,"validation");
    const b=fixture();b.context.validateSnapshot=()=>{throw new Error("reject source")};fail(b,"validation");
  });
  test("caller validator receives detached objects, not a way to edit published candidate",()=>{
    const f=fixture();f.context.validateSnapshot=s=>{s.battle.units.lord.stats.hp=0};
    const hp=f.holder.current.battle.units.lord.stats.hp;
    expect(commitFixedPromotionTransaction(f.holder,f.request,f.context).ok).toBe(true);
    expect(f.holder.current.battle.units.lord.stats.hp).toBe(hp);
  });
  test("prepared result cannot be injected into commit; current request class/revision is checked",()=>{
    const f=fixture();f.request.expectedRevision--;
    fail(f,"stale");
    const g=fixture();g.request.expectedClassId="advanced";fail(g,"stale");
    const h=fixture();h.context.validateSnapshot=()=>{h.holder.current={...h.holder.current}};
    expect(commitFixedPromotionTransaction(h.holder,h.request,h.context)).toMatchObject({ok:false,reason:"stale"});
  });
  test("duplicate ownership, mismatched inventory identity and wrong item reject",()=>{
    const a=fixture();a.holder.current.battle.units.lord.inventory.push("token");fail(a,"ownership");
    const b=fixture();b.holder.current.battle.itemInstances.token.id="foreign";fail(b,"ownership");
    const c=fixture();c.request.itemInstanceId="knight-iron-sword";fail(c,"ownership");
  });
  test("unavailable actor, unsupported phase and finished battle reject",()=>{
    const a=fixture();a.holder.current.battle.units.knight.hasActed=true;fail(a,"actor");
    const b=fixture();b.holder.current.battle.units.knight.statuses=[{type:"poison",turns:1}];fail(b,"actor");
    const c=fixture();c.holder.current.battle.phase="enemy";fail(c,"unsupported-context");
    const d=fixture();d.holder.current.battle.units.lord.stats.hp=0;fail(d,"unsupported-context");
  });
  test("explicit movement and finalization options, committed activation never allowed",()=>{
    const a=fixture(),actor=a.holder.current.battle.units.knight;
    a.holder.current.battle.activation={unitId:"knight",origin:{...actor.position},movementSpent:1,committed:false};
    fail(a,"actor");a.context.activation="allow-uncommitted-movement";
    a.context.finalization="retain-action";
    expect(commitFixedPromotionTransaction(a.holder,a.request,a.context).ok).toBe(true);
    expect(a.holder.current.battle.units.knight.hasActed).toBe(false);
    expect(a.holder.current.battle.activation?.movementSpent).toBe(1);
    const b=fixture();b.context.activation="allow-uncommitted-movement";
    b.holder.current.battle.activation={unitId:"knight",origin:{...b.holder.current.battle.units.knight.position},movementSpent:0,committed:true};
    fail(b,"actor");
  });
  test("material limit rejection and missing target class leave full source untouched",()=>{
    const a=fixture();a.context.policy.stats.str={delta:100,min:0,max:10,overflow:"reject"};fail(a,"material");
    const b=fixture();delete b.holder.current.battle.classes.advanced;fail(b,"material");
  });
});
