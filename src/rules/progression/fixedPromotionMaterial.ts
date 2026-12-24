import { selectFixedPromotionRoute, type FixedPromotionCatalog, type FixedPromotionRoute } from "./fixedPromotionRoute";
import type { ItemInstance, Unit } from "../types";
import type { ProgressionStat, UnitProgressV1, WeaponExperienceCategory } from "./types";

/** Detached material projection only. Phase/status/carry/ownership, save
 * version, operation receipt, and atomic commit belong to a future adapter. */
export interface FixedPromotionMaterials {
  actor: Pick<Unit,"id"|"classId"|"stats"|"inventory"|"equippedItemId">;
  progress: UnitProgressV1;
  /** Ordered list, exactly matching this actor's inventory. No foreign items. */
  items: ItemInstance[];
}
type DeltaLimit = Readonly<{ delta:number; min:number; max:number; overflow:"clamp"|"reject" }>;
type RankPoints = Record<WeaponExperienceCategory,DeltaLimit>;
type EquipmentDefinition =
  | Readonly<{kind:"other"}>
  | Readonly<{kind:"weapon"; category:WeaponExperienceCategory; minimumPoints:number}>;
export interface FixedPromotionMaterialPolicy {
  /** Exact reviewed route identity; not an arbitrary target from an action. */
  route: FixedPromotionRoute;
  stats: Record<ProgressionStat,DeltaLimit>;
  ranks: RankPoints;
  level: Readonly<{mode:"preserve"; maxLevel:number; maxExperience:number} |
    {mode:"reset"; level:number; experience:number; maxLevel:number; maxExperience:number}>;
  hp: Readonly<{mode:"preserve"|"preserve-missing"|"full"; overflow:"clamp"|"reject"}>;
  item: Readonly<{consumeUses:number; slot:"any"|number}>;
  equipment: Readonly<{
    allowedCategories:readonly WeaponExperienceCategory[];
    definitions:Readonly<Record<string,EquipmentDefinition>>;
    ifInvalid:"reject"|"unequip"|"first-eligible";
  }>;
}
export interface FixedPromotionMaterialPlan {
  route:FixedPromotionRoute;
  before:FixedPromotionMaterials;
  after:FixedPromotionMaterials;
  /** Explicit receipt even if an exhausted item is no longer in the projection. */
  consumed: Readonly<{itemInstanceId:string; beforeUses:number; afterUses:number}>;
}
export type FixedPromotionMaterialResult =
  | {ok:true; plan:FixedPromotionMaterialPlan}
  | {ok:false; reason:"source"|"route"|"policy"|"bounds"|"inventory"|"equipment"; detail:string};

type Failure = Extract<FixedPromotionMaterialResult,{ok:false}>["reason"];
class PlanFailure extends Error {
  constructor(readonly reason:Failure,detail:string){super(detail);}
}
function demand(condition:unknown,reason:Failure,detail:string): asserts condition {
  if(!condition)throw new PlanFailure(reason,detail);
}
const statKeys = ["maxHp","str","mag","skl","spd","lck","def","res","con","mov"] as const satisfies readonly ProgressionStat[];
const rankKeys = ["sword","lance","axe","bow","anima","light","dark","staff"] as const satisfies readonly WeaponExperienceCategory[];
const dense = (v:unknown): boolean => Array.isArray(v) && Object.keys(v).length===v.length;
const id=(v:unknown):v is string=>typeof v==="string"&&v.length>0&&v.trim()===v;
const natural=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const positive=(v:unknown):v is number=>natural(v)&&v>0;
const signed=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v);
const shape=(v:unknown,keys:readonly string[]):boolean=>Boolean(v&&typeof v==="object"&&!Array.isArray(v)&&
  Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)));
function limit(rule:DeltaLimit, value:number,label:string):number {
  demand(shape(rule,["delta","min","max","overflow"])&&signed(rule.delta)&&natural(rule.min)&&natural(rule.max)&&rule.min<=rule.max&&
    ["clamp","reject"].includes(rule.overflow),"policy",`Invalid explicit limit: ${label}`);
  const raw=value+rule.delta;
  demand(Number.isSafeInteger(raw),"bounds",`Unsafe result: ${label}`);
  if(rule.overflow==="reject") demand(raw>=rule.min&&raw<=rule.max,"bounds",`Out of range: ${label}`);
  return Math.max(rule.min,Math.min(raw,rule.max));
}
function matches(a:FixedPromotionRoute,b:FixedPromotionRoute):boolean {
  return shape(b,["fromClassId","toClassId","itemId"])&&a.fromClassId===b.fromClassId&&a.toClassId===b.toClassId&&a.itemId===b.itemId;
}
/** No runtime registration and no implicit FE6/GoT rule values. All numeric
 * points, limits, reset/HP/item/equipment modes and catalog membership must
 * come from an explicit trusted caller policy. */
export function planFixedPromotionMaterials(source:FixedPromotionMaterials,itemInstanceId:string,catalog:FixedPromotionCatalog,policy:FixedPromotionMaterialPolicy):FixedPromotionMaterialResult {
  try {
    demand(source&&source.actor&&source.progress&&dense(source.items),"source","Missing material projection");
    const {actor,progress,items}=source;
    demand(id(actor.id)&&id(actor.classId)&&shape(actor.stats,[...statKeys,"hp"]),"source","Invalid actor material");
    demand(statKeys.every(k=>natural(actor.stats[k]))&&positive(actor.stats.maxHp)&&positive(actor.stats.hp)&&actor.stats.hp<=actor.stats.maxHp,
      "source","Invalid source stats or current HP");
    demand(positive(progress.level)&&natural(progress.experience)&&id(progress.growthProfileId)&&shape(progress.weaponExperience,rankKeys)&&
      rankKeys.every(k=>natural(progress.weaponExperience[k])),"source","Complete explicit source levels and rank points required");
    demand(dense(progress.classHistory)&&progress.classHistory.length>0&&progress.classHistory.every(id)&&
      new Set(progress.classHistory).size===progress.classHistory.length&&progress.classHistory.at(-1)===actor.classId,"source","Invalid source class history");
    demand(dense(actor.inventory)&&actor.inventory.every(id)&&new Set(actor.inventory).size===actor.inventory.length&&
      actor.inventory.length===items.length&&items.every((item,i)=>item&&id(item.id)&&id(item.definitionId)&&positive(item.uses)&&item.id===actor.inventory[i]),
      "inventory","Inventory projection must contain each positive-use item in exact order");
    demand(id(itemInstanceId)&&actor.inventory.includes(itemInstanceId),"inventory","Promotion item is not held");
    const consumedIndex=actor.inventory.indexOf(itemInstanceId), consumedItem=items[consumedIndex];
    let route:FixedPromotionRoute|undefined;
    try {route=selectFixedPromotionRoute(catalog,{classId:actor.classId,itemId:consumedItem.definitionId,level:progress.level});}
    catch(error){throw new PlanFailure("route",error instanceof Error?error.message:"Invalid route catalog");}
    demand(route&&!progress.classHistory.includes(route.toClassId),"route","No eligible fixed route");
    demand(policy&&matches(route,policy.route)&&shape(policy.stats,statKeys)&&shape(policy.ranks,rankKeys),"policy","Missing or mismatched explicit route, stat or rank policy");
    demand(policy.item&&positive(policy.item.consumeUses)&&(policy.item.slot==="any"||natural(policy.item.slot)),"policy","Invalid item consumption policy");
    demand((policy.item.slot==="any"||policy.item.slot===consumedIndex)&&consumedItem.uses>=policy.item.consumeUses,"inventory","Promotion item slot or uses do not satisfy policy");
    demand(policy.level&&positive(policy.level.maxLevel)&&natural(policy.level.maxExperience)&&
      (policy.level.mode==="preserve"||policy.level.mode==="reset"&&positive(policy.level.level)&&natural(policy.level.experience)),
      "policy","Invalid level/experience mode or limit");
    demand(policy.hp&&["preserve","preserve-missing","full"].includes(policy.hp.mode)&&["clamp","reject"].includes(policy.hp.overflow),"policy","Invalid explicit HP mode");
    demand(policy.equipment&&dense(policy.equipment.allowedCategories)&&policy.equipment.allowedCategories.every(k=>rankKeys.includes(k))&&
      new Set(policy.equipment.allowedCategories).size===policy.equipment.allowedCategories.length&&policy.equipment.definitions&&
      ["reject","unequip","first-eligible"].includes(policy.equipment.ifInvalid),"policy","Invalid equipment policy");
    const definitions=policy.equipment.definitions;
    for(const item of items){
      demand(Object.hasOwn(definitions,item.definitionId),"equipment","Missing held item classification");
      const d=definitions[item.definitionId];
      demand(d&&(d.kind==="other"&&shape(d,["kind"])||
        d.kind==="weapon"&&shape(d,["kind","category","minimumPoints"])&&rankKeys.includes(d.category)&&natural(d.minimumPoints)),
        "equipment","Malformed held item classification");
    }
    demand(definitions[consumedItem.definitionId].kind==="other","inventory","Promotion material cannot also be classified as an equippable weapon");
    if(actor.equippedItemId!==undefined) {
      const equipped=items.find(item=>item.id===actor.equippedItemId);
      demand(equipped&&definitions[equipped.definitionId].kind==="weapon","equipment","Source equipped item is not a held weapon");
    }

    const before=structuredClone(source), after=structuredClone(source);
    after.actor.classId=route.toClassId;
    for(const key of statKeys)after.actor.stats[key]=limit(policy.stats[key],actor.stats[key],key);
    demand(positive(after.actor.stats.maxHp),"bounds","Target max HP must be positive");
    let hp=policy.hp.mode==="full"?after.actor.stats.maxHp:policy.hp.mode==="preserve-missing"?
      after.actor.stats.maxHp-(actor.stats.maxHp-actor.stats.hp):actor.stats.hp;
    if(policy.hp.overflow==="reject")demand(hp>=1&&hp<=after.actor.stats.maxHp,"bounds","Target current HP outside new bounds");
    hp=Math.max(1,Math.min(hp,after.actor.stats.maxHp));
    after.actor.stats.hp=hp;
    for(const key of rankKeys)after.progress.weaponExperience[key]=limit(policy.ranks[key],progress.weaponExperience[key]!,key);
    if(policy.level.mode==="reset"){after.progress.level=policy.level.level;after.progress.experience=policy.level.experience;}
    demand(after.progress.level<=policy.level.maxLevel&&after.progress.experience<=policy.level.maxExperience,"bounds","Target level or experience outside explicit limits");
    after.progress.classHistory.push(route.toClassId);
    const newUses=consumedItem.uses-policy.item.consumeUses;
    after.items[consumedIndex].uses=newUses;
    if(newUses===0){after.items.splice(consumedIndex,1);after.actor.inventory.splice(consumedIndex,1);}
    const canEquip=(item:ItemInstance):boolean=>{
      const def=definitions[item.definitionId];
      return def.kind==="weapon"&&policy.equipment.allowedCategories.includes(def.category)&&after.progress.weaponExperience[def.category]!>=def.minimumPoints;
    };
    const equipped=after.items.find(item=>item.id===after.actor.equippedItemId);
    if(after.actor.equippedItemId!==undefined&&(!equipped||!canEquip(equipped))){
      demand(policy.equipment.ifInvalid!=="reject","equipment","Existing equipment invalid after promotion");
      after.actor.equippedItemId=policy.equipment.ifInvalid==="first-eligible"?after.items.find(canEquip)?.id:undefined;
    }
    return {ok:true,plan:{route,before,after,consumed:{itemInstanceId,beforeUses:consumedItem.uses,afterUses:newUses}}};
  }catch(error){
    if(error instanceof PlanFailure)return {ok:false,reason:error.reason,detail:error.message};
    throw error;
  }
}
