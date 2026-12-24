import {describe,expect,it} from "vitest";
import type {StorySaveStorage} from "../../src/got-story/persistence";
import {CAMPAIGN_HANDOFF_KEY,campaignHandoff} from "../../src/got-story/crossroads";
import {HIGH_ROAD_SAVE_KEY,openHighRoad,type Input} from "../../src/got-story/highRoad/tape";
import {POST_HIGH_ROAD_SAVE_KEY,postHighRoadCheckpoint,advancePostHighRoad,hasWolfswoodBriefing} from "../../src/got-story/postHighRoad/checkpoint";
import {POST_HIGH_ROAD_BRIEFING_INDEX} from "../../src/got-story/postHighRoad/story";
import {WOLFSWOOD_RESCUE_SAVE_KEY,openWolfswoodRescue,type WolfswoodInput} from "../../src/got-story/wolfswood/tape";
import {hasCompletedHighRoad,canEnterWolfswood,continuingCampaignStage,guardedWolfswoodStorage,hasCompletedWolfswood,mountedPostWolfswoodAdmission} from "../../src/got-story/continuousCampaign";
import {POST_WOLFSWOOD_SAVE_KEY,advancePostWolfswood,postWolfswoodCheckpoint,hasPostWolfswoodEnding} from "../../src/got-story/postWolfswood/checkpoint";

function fixture(){
 const map=new Map<string,string>();const storage:StorySaveStorage={getItem:key=>map.get(key)??null,setItem:(key,value)=>{map.set(key,value);},removeItem:key=>{map.delete(key);}};
 campaignHandoff.save(storage,3);
 return {storage,map};
}
const escapeRoute:Input[]=[
 {tile:[2,2]},{tile:[5,2]},{command:"wait"},{tile:[1,2]},{tile:[4,2]},{command:"wait"},
 {tile:[1,3]},{tile:[3,3]},{command:"wait"},{tile:[0,3]},{tile:[2,2]},{command:"wait"},
 {tile:[5,2]},{tile:[7,2]},{command:"escape"},{tile:[4,2]},{tile:[7,2]},{command:"escape"},
 {tile:[2,2]},{tile:[7,2]},{command:"escape"},{tile:[3,3]},{tile:[7,2]},{command:"escape"},
];
function complete(storage:StorySaveStorage){
 const session=openHighRoad(storage);for(const input of escapeRoute)session.input(input);
 expect(session.scenario.outcome()).toBe("escaped");return storage.getItem(HIGH_ROAD_SAVE_KEY);
}
function briefing(storage:StorySaveStorage){
 const admitted=()=>hasCompletedHighRoad(storage);
 expect(advancePostHighRoad(storage,undefined,admitted).ok).toBe(true);
 for(let index=0;index<POST_HIGH_ROAD_BRIEFING_INDEX;index++)expect(advancePostHighRoad(storage,index,admitted).ok).toBe(true);
 expect(canEnterWolfswood(storage)).toBe(true);
}
describe("combined continuous campaign admission",()=>{
 it("denies forged story terminal and forged rescue record with missing, invalid, partial or defeated High Road",()=>{
  const f=fixture(),{storage,map}=f;
  postHighRoadCheckpoint.save(storage,POST_HIGH_ROAD_BRIEFING_INDEX);
  map.set(WOLFSWOOD_RESCUE_SAVE_KEY,JSON.stringify({version:1,content:"wolfswood-rescue-v1",inputs:[]}));
  expect(continuingCampaignStage(storage)).toBe("crossroads");expect(canEnterWolfswood(storage)).toBe(false);
  map.set(HIGH_ROAD_SAVE_KEY,"forged");expect(continuingCampaignStage(storage)).toBe("crossroads");
  map.delete(HIGH_ROAD_SAVE_KEY);
  const partial=openHighRoad(storage);for(const input of escapeRoute.slice(0,15))partial.input(input);
  expect(partial.scenario.escapedIds()).toHaveLength(1);expect(hasCompletedHighRoad(storage)).toBe(false);
  map.delete(HIGH_ROAD_SAVE_KEY);
  const defeat=openHighRoad(storage);defeat.input({tile:[1,2]});defeat.input({tile:[4,1]});defeat.input({command:"wait"});
  for(let i=0;i<8&&defeat.scenario.outcome()==="in-progress";i++)defeat.input({command:"end"});
  expect(defeat.scenario.outcome()).toBe("defeat");expect(canEnterWolfswood(storage)).toBe(false);
  expect(()=>guardedWolfswoodStorage(storage).getItem(WOLFSWOOD_RESCUE_SAVE_KEY)).toThrow();
  expect(continuingCampaignStage(storage)).toBe("crossroads");
 });
 it("requires all four escapes then terminal briefing then actual existing validated rescue tape to resume fight",()=>{
  const {storage,map}=fixture(),high=complete(storage);
  expect(hasCompletedHighRoad(storage)).toBe(true);expect(continuingCampaignStage(storage)).toBe("post-high-road");
  advancePostHighRoad(storage,undefined,()=>hasCompletedHighRoad(storage));
  expect(canEnterWolfswood(storage)).toBe(false);expect(()=>guardedWolfswoodStorage(storage).getItem(WOLFSWOOD_RESCUE_SAVE_KEY)).toThrow();
  map.delete(POST_HIGH_ROAD_SAVE_KEY);briefing(storage);
  expect(hasWolfswoodBriefing(storage,()=>hasCompletedHighRoad(storage))).toBe(true);
  expect(continuingCampaignStage(storage)).toBe("post-high-road");
  const rescue=openWolfswoodRescue(guardedWolfswoodStorage(storage));rescue.input({command:"end"});
  expect(continuingCampaignStage(storage)).toBe("wolfswood-rescue");
  expect(storage.getItem(HIGH_ROAD_SAVE_KEY)).toBe(high);
  map.set(WOLFSWOOD_RESCUE_SAVE_KEY,"damaged");expect(continuingCampaignStage(storage)).toBe("post-high-road");
  expect(()=>openWolfswoodRescue(guardedWolfswoodStorage(storage))).toThrow();expect(map.get(WOLFSWOOD_RESCUE_SAVE_KEY)).toBe("damaged");
 });
 it("earlier checkpoint changes after mounting stop later writes and cannot be bypassed via practice or alternate key",()=>{
  const {storage,map}=fixture();complete(storage);briefing(storage);
  const guard=guardedWolfswoodStorage(storage),rescue=openWolfswoodRescue(guard);
  expect(()=>guard.setItem("got-story:castle-black:v1","not allowed")).toThrow();
  expect(rescue.input({command:"end"})?.ok).toBe(true);
  const saved=storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY);
  const post=map.get(POST_HIGH_ROAD_SAVE_KEY)!;
  postHighRoadCheckpoint.save(storage,2);
  expect(rescue.input({command:"end"})?.ok).toBe(false);
  expect(storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(saved);
  expect(continuingCampaignStage(storage)).toBe("post-high-road");
  map.set(POST_HIGH_ROAD_SAVE_KEY,post);
  expect(continuingCampaignStage(storage)).toBe("wolfswood-rescue");
  map.set(CAMPAIGN_HANDOFF_KEY,"damaged");
  expect(hasCompletedHighRoad(storage)).toBe(false);expect(continuingCampaignStage(storage)).toBe("crossroads");
 });
});

function completeWood(storage:StorySaveStorage,id:"robb"|"theon"){
 const w=openWolfswoodRescue(guardedWolfswoodStorage(storage));
 const clear:WolfswoodInput[]=[{tile:[1,2]},{tile:[3,2]},{command:"attack"},{tile:[4,2]},{command:"confirm"},{tile:[1,3]},{tile:[3,3]},{command:"attack"},{tile:[4,2]},{command:"confirm"},{tile:[0,3]},{tile:[4,3]},{command:"attack"},{tile:[4,2]},{command:"confirm"},{command:"end"}];
 for(const action of clear)w.input(action);
 const p=w.scenario.battle.state.units[id].position;w.input({tile:[p.x,p.y]});w.input({tile:[4,2]});w.input({command:"secure"});
 expect(w.scenario.outcome()).toBe("rescued");expect(w.scenario.securedBy()).toBe(id);return w;
}
describe("victory-only post-Wolfswood host continuation",()=>{
 it.each(["robb","theon"] as const)("admits actual committed %s rescue, not a particular rescuer",id=>{
  const f=fixture();complete(f.storage);briefing(f.storage);
  const rescue=completeWood(f.storage,id);
  expect(rescue.isCurrentCheckpoint()).toBe(true);expect(hasCompletedWolfswood(f.storage)).toBe(true);expect(continuingCampaignStage(f.storage)).toBe("post-wolfswood");
  const saved=f.storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY);
  const admission=mountedPostWolfswoodAdmission(f.storage);
  expect(advancePostWolfswood(f.storage,undefined,admission).ok).toBe(true);
  for(let i=0;i<9;i++)expect(advancePostWolfswood(f.storage,i,admission).ok).toBe(true);
  expect(hasPostWolfswoodEnding(f.storage,admission)).toBe(true);
  expect(f.storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(saved);
  expect(continuingCampaignStage(f.storage)).toBe("post-wolfswood");
 });
 it("does not admit forged terminal, incomplete, defeated or malformed rescue",()=>{
  const f=fixture();complete(f.storage);briefing(f.storage);postWolfswoodCheckpoint.save(f.storage,9);
  expect(hasCompletedWolfswood(f.storage)).toBe(false);expect(continuingCampaignStage(f.storage)).toBe("post-high-road");
  const w=openWolfswoodRescue(guardedWolfswoodStorage(f.storage));w.input({command:"end"});
  expect(hasCompletedWolfswood(f.storage)).toBe(false);expect(continuingCampaignStage(f.storage)).toBe("wolfswood-rescue");
  w.input({command:"end"});w.input({command:"end"});expect(w.scenario.outcome()).toBe("defeat");expect(hasCompletedWolfswood(f.storage)).toBe(false);
  expect(hasPostWolfswoodEnding(f.storage,mountedPostWolfswoodAdmission(f.storage))).toBe(false);
  f.map.set(WOLFSWOOD_RESCUE_SAVE_KEY,"bad");expect(hasCompletedWolfswood(f.storage)).toBe(false);
  expect(advancePostWolfswood(f.storage,9,mountedPostWolfswoodAdmission(f.storage)).ok).toBe(false);
  expect(continuingCampaignStage(f.storage)).toBe("post-high-road");
 });
 it("stale rescue victory tab and mounted cinematic fail closed even after alternative valid success replacement",()=>{
  const f=fixture();complete(f.storage);briefing(f.storage);const w=completeWood(f.storage,"robb");
  const admission=mountedPostWolfswoodAdmission(f.storage);
  expect(advancePostWolfswood(f.storage,undefined,admission).ok).toBe(true);
  const story=f.storage.getItem(POST_WOLFSWOOD_SAVE_KEY);
  const other=fixture();complete(other.storage);briefing(other.storage);completeWood(other.storage,"theon");
  f.map.set(WOLFSWOOD_RESCUE_SAVE_KEY,other.storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY)!);
  expect(hasCompletedWolfswood(f.storage)).toBe(true);expect(w.isCurrentCheckpoint()).toBe(false);
  expect(admission()).toBe(false);expect(advancePostWolfswood(f.storage,0,admission).ok).toBe(false);
  expect(f.storage.getItem(POST_WOLFSWOOD_SAVE_KEY)).toBe(story);
  const reopened=mountedPostWolfswoodAdmission(f.storage);expect(reopened()).toBe(true);expect(advancePostWolfswood(f.storage,0,reopened).ok).toBe(true);
  f.map.set(POST_HIGH_ROAD_SAVE_KEY,"broken");expect(hasCompletedWolfswood(f.storage)).toBe(false);expect(reopened()).toBe(false);
 });
});
