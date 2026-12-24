import {describe,it,expect} from "vitest";
import {advancePostHighRoad,hasWolfswoodBriefing,readPostHighRoadStage,POST_HIGH_ROAD_SAVE_KEY,POST_HIGH_ROAD_REVIEW_KEY,POST_HIGH_ROAD_CONTENT,postHighRoadReviewStorage} from "../../src/got-story/postHighRoad/checkpoint";
import {POST_HIGH_ROAD_PASSAGES,POST_HIGH_ROAD_BRIEFING_INDEX,WOLFSWOOD_BRIEFING} from "../../src/got-story/postHighRoad/story";
import type {StorySaveStorage} from "../../src/got-story/persistence";

const admitted=()=>true, denied=()=>false;
function fixture(){
  const map=new Map([["got-story:high-road-escape:v1","high road saved"],["got-story:wolfswood-rescue:v1","future rescue saved"],
    ["got-story:campaign-handoff:v1","crossroads"],["got-story:castle-black:v1","practice"],["got-original:save:v1","trial"]]);
  const writes:string[]=[];
  const storage:StorySaveStorage={getItem:key=>map.get(key)??null,setItem:(key,value)=>{writes.push(key);map.set(key,value);},removeItem:key=>{map.delete(key);}};
  return {map,writes,storage};
}
describe("post-High-Road story and rescue admission",()=>{
  it("keeps the approved chronological POV order and terminal briefing",()=>{
    expect(POST_HIGH_ROAD_PASSAGES.map(p=>p.scene)).toEqual(["eyrie","eyrie","eyrie","capital","capital","capital","capital","capital","wolfswood","wolfswood"]);
    expect(POST_HIGH_ROAD_BRIEFING_INDEX).toBe(10);
    expect(WOLFSWOOD_BRIEFING.objective).toBe("Rescue Bran; Osha must survive.");
    expect(POST_HIGH_ROAD_PASSAGES[2].text).toMatch(/not a verdict/);
  });
  it("fails closed without validated victory, even if a terminal checkpoint exists",()=>{
    const {storage,map,writes}=fixture();
    expect(advancePostHighRoad(storage,undefined,denied).ok).toBe(false);
    expect(advancePostHighRoad(storage,undefined,()=>{throw 0;}).ok).toBe(false);
    map.set(POST_HIGH_ROAD_SAVE_KEY,JSON.stringify({version:1,content:POST_HIGH_ROAD_CONTENT,index:10}));
    expect(hasWolfswoodBriefing(storage,denied)).toBe(false);
    expect(hasWolfswoodBriefing(storage,admitted)).toBe(true);
    expect(advancePostHighRoad(storage,10,denied).ok).toBe(false);
    expect(writes).toEqual([]);
  });
  it("commits each visible passage once and preserves all previous/future battle saves",()=>{
    const {storage,map,writes}=fixture();const before=[...map];
    expect(advancePostHighRoad(storage,undefined,admitted)).toEqual({ok:true,index:0,advanced:true});
    for(let index=0;index<10;index++){
      expect(hasWolfswoodBriefing(storage,admitted)).toBe(false);
      expect(advancePostHighRoad(storage,index,admitted)).toEqual({ok:true,index:index+1,advanced:true});
      const after=map.get(POST_HIGH_ROAD_SAVE_KEY);
      expect(advancePostHighRoad(storage,index,admitted)).toEqual({ok:true,index:index+1,advanced:false});
      expect(map.get(POST_HIGH_ROAD_SAVE_KEY)).toBe(after);
    }
    expect(advancePostHighRoad(storage,10,admitted)).toEqual({ok:true,index:10,advanced:false});
    expect(hasWolfswoodBriefing(storage,admitted)).toBe(true);
    expect(writes).toEqual(Array(11).fill(POST_HIGH_ROAD_SAVE_KEY));
    for(const [key,value] of before)expect(map.get(key)).toBe(value);
  });
  it("retains corrupt or unreadable bytes and does not recreate a deleted stale checkpoint",()=>{
    const {storage,map,writes}=fixture();map.set(POST_HIGH_ROAD_SAVE_KEY,"bad");
    expect(advancePostHighRoad(storage,undefined,admitted).ok).toBe(false);
    expect(map.get(POST_HIGH_ROAD_SAVE_KEY)).toBe("bad");
    const blocked={...storage,getItem:(_key:string):string|null=>{throw new Error("blocked");}};
    expect(advancePostHighRoad(blocked,undefined,admitted).ok).toBe(false);
    map.delete(POST_HIGH_ROAD_SAVE_KEY);
    expect(advancePostHighRoad(storage,3,admitted).ok).toBe(false);
    expect(writes).toEqual([]);
  });
  it("preview writes only the review key, including when real campaign terminal exists",()=>{
    const {storage,map,writes}=fixture();map.set(POST_HIGH_ROAD_SAVE_KEY,JSON.stringify({version:1,content:POST_HIGH_ROAD_CONTENT,index:10}));
    const before=map.get(POST_HIGH_ROAD_SAVE_KEY);const preview=postHighRoadReviewStorage(storage);
    expect(readPostHighRoadStage(preview).status).toBe("missing");
    expect(advancePostHighRoad(preview,undefined,admitted).ok).toBe(true);
    expect(writes).toEqual([POST_HIGH_ROAD_REVIEW_KEY]);
    expect(map.get(POST_HIGH_ROAD_SAVE_KEY)).toBe(before);
    expect(()=>preview.getItem("got-story:wolfswood-rescue:v1")).toThrow();
    expect(()=>preview.removeItem(POST_HIGH_ROAD_SAVE_KEY)).toThrow();
  });
  it("checks High Road again immediately before committing",()=>{
    const {storage,writes}=fixture();let count=0;
    expect(advancePostHighRoad(storage,undefined,()=>++count===1).ok).toBe(false);
    expect(writes).toHaveLength(0);
  });
});
