import { campaignHandoff, CAMPAIGN_HANDOFF_KEY } from "./crossroads";
import { HIGH_ROAD_SAVE_KEY, replayHighRoad } from "./highRoad/tape";
import { HIGH_ROAD_PARTY } from "./highRoad/scenario";
import { hasWolfswoodBriefing, POST_HIGH_ROAD_SAVE_KEY } from "./postHighRoad/checkpoint";
import { WOLFSWOOD_RESCUE_SAVE_KEY, replayWolfswoodRescue } from "./wolfswood/tape";
import type { StorySaveStorage } from "./persistence";
import { isAlive } from "../rules/stats";

export type ContinuousStage="crossroads"|"post-high-road"|"wolfswood-rescue"|"post-wolfswood";

/** Admission follows actual replay, not presence of a route/save flag. */
export function hasCompletedHighRoad(storage:StorySaveStorage):boolean{
  try{
    const handoff=campaignHandoff.load(storage);
    if(handoff.status!=="valid"||handoff.checkpoint.passageIndex!==3)return false;
    const raw=storage.getItem(HIGH_ROAD_SAVE_KEY);
    if(raw===null)return false;
    const {scenario}=replayHighRoad(raw);
    const safe=scenario.escapedIds();
    return scenario.outcome()==="escaped"&&HIGH_ROAD_PARTY.every(id=>safe.includes(id))&&safe.length===HIGH_ROAD_PARTY.length;
  }catch{return false;}
}
export function canEnterWolfswood(storage:StorySaveStorage):boolean{
  return hasWolfswoodBriefing(storage,()=>hasCompletedHighRoad(storage));
}

/** The next cutscene requires the actual committed successful rescue,
 * not a flag, a rout, a named rescuer, or a merely present checkpoint. */
export function hasCompletedWolfswood(storage:StorySaveStorage):boolean{
  if(!canEnterWolfswood(storage))return false;
  try{
    const raw=storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY);
    if(raw===null)return false;
    const {scenario}=replayWolfswoodRescue(raw);
    return scenario.outcome()==="rescued"&&isAlive(scenario.battle.state.units.bran)&&isAlive(scenario.battle.state.units.osha);
  }catch{return false;}
}
/** A mounted post-rescue sequence revalidates the exact earlier saved chain
 * before each commit; a replacement successful replay still requires reopen. */
export function mountedPostWolfswoodAdmission(storage:StorySaveStorage):()=>boolean{
  const keys=[CAMPAIGN_HANDOFF_KEY,HIGH_ROAD_SAVE_KEY,POST_HIGH_ROAD_SAVE_KEY,WOLFSWOOD_RESCUE_SAVE_KEY] as const;
  let baseline:(string|null)[]|undefined;
  try{if(hasCompletedWolfswood(storage))baseline=keys.map(key=>storage.getItem(key));}
  catch{/* fail closed */}
  return ()=>{try{return !!baseline&&hasCompletedWolfswood(storage)&&keys.every((key,i)=>storage.getItem(key)===baseline![i]);}catch{return false;}};
}

/** No auto-start of a fresh encounter. A valid terminal briefing can admit
 * a new battle via its explicit button; only an actual valid existing rescue
 * checkpoint skips back to the board on Continue. Corrupt bytes stay intact. */
export function continuingCampaignStage(storage:StorySaveStorage):ContinuousStage{
  if(!hasCompletedHighRoad(storage))return "crossroads";
  if(hasCompletedWolfswood(storage))return "post-wolfswood";
  if(canEnterWolfswood(storage)){
    try{
      const raw=storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY);
      if(raw!==null){replayWolfswoodRescue(raw);return "wolfswood-rescue";}
    }catch{/* route to the briefing and offer explicit recovery entry */}
  }
  return "post-high-road";
}

/** Prerequisites must remain the exact validated bytes for this mounted
 * encounter. Another tab changing earlier checkpoint data blocks further
 * durable rescue writes until reopening. LocalStorage is not an atomic lock. */
export function guardedWolfswoodStorage(storage:StorySaveStorage):StorySaveStorage{
  const keys=[CAMPAIGN_HANDOFF_KEY,HIGH_ROAD_SAVE_KEY,POST_HIGH_ROAD_SAVE_KEY] as const;
  let baseline:string[]|undefined;
  try{
    const raw=keys.map(key=>storage.getItem(key));
    if(canEnterWolfswood(storage)&&raw.every((value):value is string=>value!==null))baseline=raw;
  }catch{/* Fail closed on the next operation. */}
  function check(key:string){
    if(key!==WOLFSWOOD_RESCUE_SAVE_KEY)throw Error("Unexpected rescue checkpoint key.");
    if(!baseline||!canEnterWolfswood(storage)||keys.some((item,index)=>storage.getItem(item)!==baseline![index]))
      throw Error("The prerequisite campaign checkpoint changed. Reopen the valid briefing before saving.");
  }
  return {getItem:key=>{check(key);return storage.getItem(key)},setItem:(key,value)=>{check(key);storage.setItem(key,value)},removeItem:key=>{check(key);storage.removeItem(key)}};
}
