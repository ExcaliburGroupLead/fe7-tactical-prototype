import type {StorySaveStorage} from "../persistence";
import {orderedCheckpoint} from "../orderedCheckpoint";
import {createCheckpointGuard} from "../checkpointGuard";
import {POST_WOLFSWOOD_END_INDEX} from "./story";
export const POST_WOLFSWOOD_SAVE_KEY="got-story:post-wolfswood:v1";
export const POST_WOLFSWOOD_CONTENT="osha-tyrion-hearing-duel-departure";
export const POST_WOLFSWOOD_REVIEW_KEY="got-review:post-wolfswood:v1";
export const postWolfswoodCheckpoint=orderedCheckpoint(POST_WOLFSWOOD_SAVE_KEY,POST_WOLFSWOOD_CONTENT,0,POST_WOLFSWOOD_END_INDEX);
/** Integrator must validate prerequisite High Road/briefing and canonical
 * rescue replay outcome: Bran rescued and Osha alive, regardless of rescuer. */
export type WolfswoodAdmission=()=>boolean;
export function isWolfswoodAdmitted(hasCompletedWolfswood:WolfswoodAdmission):boolean{
  try{return hasCompletedWolfswood()===true;}catch{return false;}
}
export function readPostWolfswoodStage(storage:StorySaveStorage){return postWolfswoodCheckpoint.load(storage);}
export function hasPostWolfswoodEnding(storage:StorySaveStorage,hasCompletedWolfswood:WolfswoodAdmission):boolean{
  if(!isWolfswoodAdmitted(hasCompletedWolfswood))return false;
  const loaded=readPostWolfswoodStage(storage);
  return loaded.status==="valid"&&loaded.checkpoint.passageIndex===POST_WOLFSWOOD_END_INDEX;
}
const denied="Wolfswood must have a validated successful rescue before continuing.";
export function advancePostWolfswood(storage:StorySaveStorage,shown:number|undefined,hasCompletedWolfswood:WolfswoodAdmission){
  if(!isWolfswoodAdmitted(hasCompletedWolfswood))return {ok:false as const,message:denied};
  const guard=createCheckpointGuard(storage,POST_WOLFSWOOD_SAVE_KEY);
  const read=guard.load(postWolfswoodCheckpoint.load);
  if(read.status==="invalid"||read.status==="unavailable")return {ok:false as const,message:read.message};
  const index=read.status==="valid"?read.checkpoint.passageIndex:undefined;
  if(shown!==index)return index===undefined?{ok:false as const,message:"The checkpoint is missing. Reopen the story from Wolfswood."}:{ok:true as const,index,advanced:false};
  if(index===POST_WOLFSWOOD_END_INDEX)return {ok:true as const,index,advanced:false};
  const target=index===undefined?0:index+1;
  const result=guard.write(store=>isWolfswoodAdmitted(hasCompletedWolfswood)?postWolfswoodCheckpoint.save(store,target):{ok:false as const,message:denied});
  return result.ok?{ok:true as const,index:target,advanced:true}:{ok:false as const,message:result.message??"Checkpoint could not be verified."};
}
export function postWolfswoodReviewStorage(storage:StorySaveStorage):StorySaveStorage{
  const key=(requested:string)=>{
    if(requested!==POST_WOLFSWOOD_SAVE_KEY)throw new Error("Review cannot access another save slot.");
    return POST_WOLFSWOOD_REVIEW_KEY;
  };
  return {getItem:requested=>storage.getItem(key(requested)),setItem:(requested,value)=>storage.setItem(key(requested),value),
    removeItem:()=>{throw new Error("Review does not delete a save.");}};
}
