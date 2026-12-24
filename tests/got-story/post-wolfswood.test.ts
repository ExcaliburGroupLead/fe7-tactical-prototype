import {describe,it,expect} from "vitest";
import {advancePostWolfswood,hasPostWolfswoodEnding,readPostWolfswoodStage,POST_WOLFSWOOD_SAVE_KEY,POST_WOLFSWOOD_CONTENT,POST_WOLFSWOOD_REVIEW_KEY,postWolfswoodReviewStorage} from "../../src/got-story/postWolfswood/checkpoint";
import {POST_WOLFSWOOD_PASSAGES,POST_WOLFSWOOD_END_INDEX} from "../../src/got-story/postWolfswood/story";
import type {StorySaveStorage} from "../../src/got-story/persistence";
const admission=()=>true;
function fixture(){
  const initial={"got-story:high-road-escape:v1":"all four escaped","got-story:post-high-road:v1":"briefing",
    "got-story:wolfswood-rescue:v1":"committed battle actions and Journal","got-story:castle-black-tutorial:save:v1":"practice",
    "got-prologue:release:v1":"archive","got-story:secrets-directed:save:v1":"directed","got-original:save:v1":"trial"};
  const map=new Map(Object.entries(initial)),writes:string[]=[];
  const storage:StorySaveStorage={getItem:key=>map.get(key)??null,setItem:(key,value)=>{writes.push(key);map.set(key,value);},removeItem:key=>{map.delete(key);}};
  return {storage,map,writes,initial};
}
const completed=(index:number)=>JSON.stringify({version:1,content:POST_WOLFSWOOD_CONTENT,index});
describe("post-Wolfswood approved cinematic",()=>{
  it("keeps the separate hearing, later godswood duel, verdict and Bloody Gate",()=>{
    expect(POST_WOLFSWOOD_PASSAGES.map(p=>p.scene)).toEqual(["wolfswood","wolfswood","winterfell","hall","hall","hall","godswood","godswood","gate"]);
    expect(POST_WOLFSWOOD_END_INDEX).toBe(9);
    expect(POST_WOLFSWOOD_PASSAGES[6].location).toMatch(/later, after Eddard X/);
    expect(POST_WOLFSWOOD_PASSAGES[7].text).toMatch(/does not establish who sent the attacker/);
    expect(POST_WOLFSWOOD_PASSAGES[8].text).toContain("Bloody Gate");
  });
  for(const rescuer of ["robb","theon"] as const)it(`accepts validated ${rescuer} rescue without attributing actions or altering battle saves`,()=>{
    const {storage,map,writes,initial}=fixture();
    // A host replay verifier owns these outcome checks; the story consumes
    // its boolean verdict and never receives or chooses a rescuer.
    const replay={outcome:"rescued",branSafe:true,oshaAlive:true,rescuer};
    const admitted=()=>replay.outcome==="rescued"&&replay.branSafe&&replay.oshaAlive;
    expect(advancePostWolfswood(storage,undefined,admitted)).toEqual({ok:true,index:0,advanced:true});
    for(let i=0;i<POST_WOLFSWOOD_END_INDEX;i++){
      expect(advancePostWolfswood(storage,i,admitted)).toEqual({ok:true,index:i+1,advanced:true});
      const saved=map.get(POST_WOLFSWOOD_SAVE_KEY);
      expect(advancePostWolfswood(storage,i,admitted)).toEqual({ok:true,index:i+1,advanced:false});
      expect(map.get(POST_WOLFSWOOD_SAVE_KEY)).toBe(saved);
    }
    expect(hasPostWolfswoodEnding(storage,admitted)).toBe(true);
    expect(advancePostWolfswood(storage,9,admitted)).toEqual({ok:true,index:9,advanced:false});
    expect(writes).toEqual(Array(10).fill(POST_WOLFSWOOD_SAVE_KEY));
    for(const [key,value] of Object.entries(initial))expect(map.get(key)).toBe(value);
  });
  it("fails closed on partial, defeated, Osha-dead or malformed replay, even with a terminal story save",()=>{
    const {storage,map,writes}=fixture();
    const cases=[{outcome:"in-progress",branSafe:false,oshaAlive:true},{outcome:"defeat",branSafe:false,oshaAlive:false},
      {outcome:"rescued",branSafe:true,oshaAlive:false}];
    const callbacks=cases.map(replay=>()=>replay.outcome==="rescued"&&replay.branSafe&&replay.oshaAlive);
    callbacks.push(()=>{throw Error("Malformed rescue replay");});
    for(const denied of callbacks)expect(advancePostWolfswood(storage,undefined,denied).ok).toBe(false);
    map.set(POST_WOLFSWOOD_SAVE_KEY,completed(9));
    for(const denied of callbacks){
      expect(hasPostWolfswoodEnding(storage,denied)).toBe(false);
      expect(advancePostWolfswood(storage,9,denied).ok).toBe(false);
    }
    expect(writes).toHaveLength(0);
  });
  it("revalidates admission before write and preserves invalid or unreadable story bytes",()=>{
    const {storage,map,writes}=fixture();let checks=0;
    expect(advancePostWolfswood(storage,undefined,()=>++checks===1).ok).toBe(false);
    map.set(POST_WOLFSWOOD_SAVE_KEY,"invalid");
    expect(advancePostWolfswood(storage,undefined,admission).ok).toBe(false);
    expect(map.get(POST_WOLFSWOOD_SAVE_KEY)).toBe("invalid");
    const unreadable={...storage,getItem:(_key:string):string|null=>{throw Error("blocked");}};
    expect(advancePostWolfswood(unreadable,undefined,admission).ok).toBe(false);
    map.delete(POST_WOLFSWOOD_SAVE_KEY);
    expect(advancePostWolfswood(storage,3,admission).ok).toBe(false);
    expect(writes).toHaveLength(0);
  });
  it("review alone cannot manufacture the actual post-Wolfswood checkpoint",()=>{
    const {storage,map,writes}=fixture();map.set(POST_WOLFSWOOD_SAVE_KEY,completed(9));
    const preview=postWolfswoodReviewStorage(storage);
    expect(readPostWolfswoodStage(preview).status).toBe("missing");
    expect(advancePostWolfswood(preview,undefined,admission).ok).toBe(true);
    expect(writes).toEqual([POST_WOLFSWOOD_REVIEW_KEY]);
    expect(map.get(POST_WOLFSWOOD_SAVE_KEY)).toBe(completed(9));
    expect(()=>preview.getItem("got-story:wolfswood-rescue:v1")).toThrow();
    expect(()=>preview.removeItem(POST_WOLFSWOOD_SAVE_KEY)).toThrow();
  });
});
