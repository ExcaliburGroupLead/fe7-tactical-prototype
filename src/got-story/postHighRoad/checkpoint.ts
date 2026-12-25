import type { StorySaveStorage } from "../persistence";
import { orderedCheckpoint } from "../orderedCheckpoint";
import { createCheckpointGuard } from "../checkpointGuard";
import { POST_HIGH_ROAD_BRIEFING_INDEX } from "./story";

export const POST_HIGH_ROAD_SAVE_KEY = "got-story:post-high-road:v1";
export const POST_HIGH_ROAD_CONTENT = "eyrie-capital-wolfswood";
export const POST_HIGH_ROAD_REVIEW_KEY = "got-review:post-high-road:v1";
export const postHighRoadCheckpoint = orderedCheckpoint(POST_HIGH_ROAD_SAVE_KEY,POST_HIGH_ROAD_CONTENT,0,POST_HIGH_ROAD_BRIEFING_INDEX);
export type HighRoadAdmission = () => boolean;

export function isHighRoadAdmitted(hasCompletedHighRoad: HighRoadAdmission): boolean {
  try { return hasCompletedHighRoad() === true; } catch { return false; }
}
export function readPostHighRoadStage(storage: StorySaveStorage) {
  return postHighRoadCheckpoint.load(storage);
}
export function hasWolfswoodBriefing(storage: StorySaveStorage, hasCompletedHighRoad: HighRoadAdmission): boolean {
  if (!isHighRoadAdmitted(hasCompletedHighRoad)) return false;
  const stage=readPostHighRoadStage(storage);
  return stage.status==="valid" && stage.checkpoint.passageIndex===POST_HIGH_ROAD_BRIEFING_INDEX;
}
const denied = "High Road must have a validated successful escape before continuing.";
export function advancePostHighRoad(storage: StorySaveStorage, shown: number | undefined, hasCompletedHighRoad: HighRoadAdmission) {
  if (!isHighRoadAdmitted(hasCompletedHighRoad)) return {ok:false as const,message:denied};
  const guard=createCheckpointGuard(storage,POST_HIGH_ROAD_SAVE_KEY);
  const read=guard.load(postHighRoadCheckpoint.load);
  if (read.status==="invalid" || read.status==="unavailable") return {ok:false as const,message:read.message};
  const index=read.status==="valid" ? read.checkpoint.passageIndex : undefined;
  // Old tabs resynchronize but their click cannot advance a new passage.
  if (shown!==index) return index===undefined ? {ok:false as const,message:"The saved passage is missing. Reopen the story from High Road."} : {ok:true as const,index,advanced:false};
  if (index===POST_HIGH_ROAD_BRIEFING_INDEX) return {ok:true as const,index,advanced:false};
  const target=index===undefined?0:index+1;
  // Caller must use validated replay, not a mutable route flag or existing key.
  const result=guard.write(store=>isHighRoadAdmitted(hasCompletedHighRoad)?postHighRoadCheckpoint.save(store,target):{ok:false as const,message:denied});
  return result.ok?{ok:true as const,index:target,advanced:true}:{ok:false as const,message:result.message??"Checkpoint could not be verified."};
}

/** The source-only review may never mint the real campaign admission. */
export function postHighRoadReviewStorage(storage: StorySaveStorage): StorySaveStorage {
  const key=(requested:string)=>{
    if(requested!==POST_HIGH_ROAD_SAVE_KEY) throw new Error("Review cannot access another save slot.");
    return POST_HIGH_ROAD_REVIEW_KEY;
  };
  return { getItem:requested=>storage.getItem(key(requested)),setItem:(requested,value)=>storage.setItem(key(requested),value),
    removeItem:()=>{throw new Error("Review does not delete a save.");} };
}
