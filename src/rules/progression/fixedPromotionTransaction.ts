import type { GameState } from "../types";
import type { UnitProgressV1 } from "./types";
import { canControl } from "../stats";
import { evaluateObjective } from "../objectives";
import type { FixedPromotionCatalog } from "./fixedPromotionRoute";
import {planFixedPromotionMaterials,type FixedPromotionMaterialPlan,type FixedPromotionMaterialPolicy} from "./fixedPromotionMaterial";

/** Ephemeral adapter envelope for an unregistered neutral promotion fixture.
 * This is not a new save schema or alternative Production FE7 session. */
export interface FixedPromotionTransactionState {
  battle:GameState;
  progress:Record<string,UnitProgressV1>;
  revision:number;
}
export interface FixedPromotionTransactionHolder { current:FixedPromotionTransactionState }
export interface FixedPromotionTransactionRequest {
  unitId:string;
  itemInstanceId:string;
  expectedClassId:string;
  expectedRevision:number;
}
export interface FixedPromotionTransactionContext {
  catalog:FixedPromotionCatalog;
  policy:FixedPromotionMaterialPolicy;
  /** Explicit reviewed action behavior; no default is inferred. */
  activation:"fresh-only"|"allow-uncommitted-movement";
  finalization:"end-action"|"retain-action";
  /** Trusted caller whole-state validator; receives detached snapshots. It is
   * mandatory and must throw on an invalid source/candidate. */
  validateSnapshot(snapshot:Readonly<FixedPromotionTransactionState>):void;
}
type Rejection = "stale"|"unsupported-context"|"actor"|"ownership"|"material"|"validation";
export type FixedPromotionTransactionResult = {
  ok:true;
  candidate:FixedPromotionTransactionState;
  material:FixedPromotionMaterialPlan;
} | {ok:false;reason:Rejection;detail:string};
class TransactionFailure extends Error {
  constructor(readonly reason:Rejection,detail:string){super(detail);}
}
function demand(condition:unknown,reason:Rejection,detail:string):asserts condition {
  if(!condition)throw new TransactionFailure(reason,detail);
}
const id=(v:unknown):v is string=>typeof v==="string"&&v.length>0&&v.trim()===v;
const natural=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const dense=(v:unknown):boolean=>Array.isArray(v)&&Object.keys(v).length===v.length;
function validateWhole(state:FixedPromotionTransactionState,context:FixedPromotionTransactionContext):void {
  try{context.validateSnapshot(structuredClone(state));}
  catch(error){throw new TransactionFailure("validation",error instanceof Error?error.message:"Snapshot validator rejected material");}
}

/** Cross-actor inventory ownership and instance identities are checked before
 * and after material planning; spent instances may remain in the global map. */
function validateOwnership(state:GameState):void {
  const owned=new Set<string>();
  for(const [key,unit] of Object.entries(state.units)){
    demand(unit.id===key&&dense(unit.inventory),"ownership","Malformed roster inventory identity");
    for(const itemId of unit.inventory){
      demand(id(itemId)&&!owned.has(itemId)&&Object.hasOwn(state.itemInstances,itemId),"ownership","Duplicate or missing held item");
      owned.add(itemId);
      const item=state.itemInstances[itemId];
      demand(item&&item.id===itemId&&Object.hasOwn(state.itemDefinitions,item.definitionId),"ownership","Unknown or mismatched item identity");
      const definition=state.itemDefinitions[item.definitionId];
      demand(natural(item.uses)&&item.uses>0&&natural(definition.maxUses)&&item.uses<=definition.maxUses,"ownership","Invalid held item durability");
    }
    if(unit.equippedItemId!==undefined)demand(unit.inventory.includes(unit.equippedItemId),"ownership","Equipped item is not held");
  }
}

/** A neutral whole-state preparation boundary, never an existing GameAction.
 * Supports ordinary player actors without carry or statuses in this fixture.
 * No runtime progression profile is rewritten, installed or generalized. */
export function prepareFixedPromotionTransaction(source:FixedPromotionTransactionState,request:FixedPromotionTransactionRequest,context:FixedPromotionTransactionContext):FixedPromotionTransactionResult {
  try{
    demand(source&&natural(source.revision)&&source.revision<Number.MAX_SAFE_INTEGER&&request&&
      Object.keys(request).sort().join(",")==="expectedClassId,expectedRevision,itemInstanceId,unitId"&&
      id(request.unitId)&&id(request.itemInstanceId)&&id(request.expectedClassId)&&request.expectedRevision===source.revision,"stale","Invalid or stale promotion request");
    demand(context&&typeof context.validateSnapshot==="function"&&
      ["fresh-only","allow-uncommitted-movement"].includes(context.activation)&&["end-action","retain-action"].includes(context.finalization),
      "unsupported-context","Explicit action modes and whole-state validator required");
    const battle=source.battle;
    demand(battle&&source.progress&&typeof source.progress==="object"&&battle.progression===undefined&&battle.phase==="player"&&!Object.keys(evaluateObjective(battle)).length&&!battle.fogOfWar&&(battle.weather===undefined||battle.weather==="clear"),
      "unsupported-context","Only unregistered, active clear player fixture battles are supported");
    validateWhole(source,context);
    validateOwnership(battle);
    const actor=battle.units[request.unitId],progress=source.progress[request.unitId];
    demand(actor&&progress&&actor.faction==="player"&&canControl(actor)&&!actor.hidden&&!actor.supply&&
      !actor.rescuedUnitId&&!actor.carriedBy&&Array.isArray(actor.statuses)&&actor.statuses.length===0,
      "actor","Promotion actor is unavailable or outside the supported fixture scope");
    demand(actor.classId===request.expectedClassId,"stale","Promotion actor class changed");
    const activation=battle.activation;
    demand(!activation||activation.unitId===actor.id&&!activation.committed&&!activation.canto&&natural(activation.movementSpent)&&
      (context.activation==="allow-uncommitted-movement"||activation.movementSpent===0&&
        activation.origin.x===actor.position.x&&activation.origin.y===actor.position.y),
      "actor","Promotion activation does not satisfy explicit action policy");
    const item=battle.itemInstances[request.itemInstanceId],definition=item&&battle.itemDefinitions[item.definitionId];
    demand(item&&actor.inventory.includes(item.id)&&definition?.itemType==="item"&&definition.effect==="promote",
      "ownership","Actor must hold an explicitly authored promotion item");
    const result=planFixedPromotionMaterials({actor:{id:actor.id,classId:actor.classId,stats:actor.stats,inventory:actor.inventory,
      ...(actor.equippedItemId===undefined?{}:{equippedItemId:actor.equippedItemId})},progress,
      items:actor.inventory.map(itemId=>battle.itemInstances[itemId])},request.itemInstanceId,context.catalog,context.policy);
    demand(result.ok,"material",result.ok?"":`${result.reason}: ${result.detail}`);
    const material=result.plan,after=material.after;
    demand(Object.hasOwn(battle.classes,after.actor.classId)&&Object.hasOwn(battle.classes,actor.classId),"material","Route class is missing from the authored battle catalog");
    const candidate=structuredClone(source),target=candidate.battle.units[actor.id];
    target.classId=after.actor.classId;target.stats=structuredClone(after.actor.stats);
    target.inventory=[...after.actor.inventory];
    if(after.actor.equippedItemId===undefined)delete target.equippedItemId;
    else target.equippedItemId=after.actor.equippedItemId;
    candidate.progress[actor.id]=structuredClone(after.progress);
    candidate.battle.itemInstances[material.consumed.itemInstanceId].uses=material.consumed.afterUses;
    if(context.finalization==="end-action"){target.hasActed=true;delete candidate.battle.activation;}
    demand(!candidate.battle.activation||candidate.battle.activation.movementSpent<=target.stats.mov,"actor","Retained movement exceeds new movement budget");
    candidate.revision=source.revision+1;
    validateOwnership(candidate.battle);
    validateWhole(candidate,context);
    return {ok:true,candidate,material};
  }catch(error){
    if(error instanceof TransactionFailure)return {ok:false,reason:error.reason,detail:error.message};
    throw error;
  }
}

/** Commit exactly once by replacing the ephemeral holder only after complete
 * prepare/validation. Recompute from current state, not a supplied preview,
 * and reject an intervening holder/revision change before publication. */
export function commitFixedPromotionTransaction(holder:FixedPromotionTransactionHolder,request:FixedPromotionTransactionRequest,context:FixedPromotionTransactionContext):FixedPromotionTransactionResult {
  const source=holder.current;
  const result=prepareFixedPromotionTransaction(source,request,context);
  if(!result.ok)return result;
  if(holder.current!==source||holder.current.revision!==request.expectedRevision)
    return {ok:false,reason:"stale",detail:"Promotion holder changed during validation"};
  holder.current=result.candidate;
  // Caller can inspect or change the receipt without modifying published state.
  return structuredClone(result);
}
