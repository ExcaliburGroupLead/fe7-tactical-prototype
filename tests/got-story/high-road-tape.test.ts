import {describe,it,expect} from "vitest";
import { HIGH_ROAD_SAVE_KEY, openHighRoad, replayHighRoad } from "../../src/got-story/highRoad/tape";
function store(){
  const entries=new Map([["practice","3"],["trial","protected"]]);
  return {entries,getItem:(k:string)=>entries.get(k)??null,setItem:(k:string,v:string)=>{entries.set(k,v)},removeItem:(k:string)=>{entries.delete(k)}};
}
const tile=(s:ReturnType<typeof openHighRoad>,x:number,y:number)=>s.input({tile:[x,y]});
const move=(s:ReturnType<typeof openHighRoad>,id:string,x:number,y:number,command:"wait"|"escape")=>{
  const p=s.scenario.battle.state.units[id].position;tile(s,p.x,p.y);tile(s,x,y);s.input({command});
};
describe("committed High Road campaign replay",()=>{
  it("saves only committed actions, resumes four departures and leaves other slots unchanged",()=>{
    const storage=store();let s=openHighRoad(storage);
    tile(s,2,2);tile(s,5,2);
    expect(storage.getItem(HIGH_ROAD_SAVE_KEY)).toBeNull();
    s.input({command:"wait"});
    move(s,"traveler",4,2,"wait");move(s,"bow",3,3,"wait");move(s,"axe",2,2,"wait");
    expect(JSON.stringify(openHighRoad(storage).scenario.battle.state)).toBe(JSON.stringify(s.scenario.battle.state));
    s=openHighRoad(storage);move(s,"escort",7,2,"escape");move(s,"traveler",7,2,"escape");
    s=openHighRoad(storage);expect(s.scenario.escapedIds()).toEqual(["escort","traveler"]);
    move(s,"axe",7,2,"escape");expect(s.scenario.outcome()).toBe("in-progress");
    expect(s.scenario.escapedIds()).toEqual(["escort","traveler","axe"]);move(s,"bow",7,2,"escape");
    s=openHighRoad(storage);expect(s.scenario.outcome()).toBe("escaped");
    expect(s.scenario.battle.state.units["raider-north"].stats.hp).toBeGreaterThan(0);
    expect(s.scenario.escapedIds()).toHaveLength(4);
    expect(storage.getItem("practice")).toBe("3");expect(storage.getItem("trial")).toBe("protected");
    expect(()=>s.retry()).toThrow();
  });
  it("refuses a stale writer and damaged or partial save",()=>{
    const storage=store(),old=openHighRoad(storage),fresh=openHighRoad(storage);
    move(fresh,"escort",5,2,"wait");const saved=storage.getItem(HIGH_ROAD_SAVE_KEY);
    const p=old.scenario.battle.state.units.escort.position;tile(old,p.x,p.y);tile(old,5,2);
    expect(old.input({command:"wait"})?.ok).toBe(false);expect(storage.getItem(HIGH_ROAD_SAVE_KEY)).toBe(saved);
    expect(()=>replayHighRoad(JSON.stringify({version:1,content:"high-road-escape-v1",inputs:[{tile:[2,2]}]}))).toThrow();
    expect(()=>replayHighRoad("malformed")).toThrow();
  });
  it("derives fresh enemy-phase feedback and chronological Journal without replay duplication",()=>{
    const storage=store();let s=openHighRoad(storage);
    tile(s,1,3);tile(s,3,3);s.input({command:"attack"});tile(s,5,3);s.input({command:"confirm"});
    const first=s.feedback();
    expect(first.join(" ")).toContain("Morrec:");
    move(s,"escort",5,2,"wait");
    expect(s.feedback()).toEqual([]);
    const before=s.scenario.battle.state.log.slice();
    s.input({command:"end"});
    const after=s.scenario.battle.state.log.slice();
    expect(s.scenario.outcome()).toBe("in-progress");
    expect(s.feedback()).toEqual(after.slice(before.length));
    expect(s.feedback().join(" ")).toMatch(/(?:North|Road) raider:.* to Bronn\./);
    expect(s.feedback().join(" ")).not.toContain("Morrec:");
    expect(after).toEqual([...before,...s.feedback()]);
    const saved=storage.getItem(HIGH_ROAD_SAVE_KEY);
    s=openHighRoad(storage);
    expect(s.feedback()).toEqual(after.slice(before.length));
    expect(s.scenario.battle.state.log).toEqual(after);
    expect(storage.getItem(HIGH_ROAD_SAVE_KEY)).toBe(saved);
    // Opening/reloading the presentation never adds a second event.
    expect(openHighRoad(storage).scenario.battle.state.log).toEqual(after);
  });
  it("a genuine deterministic defeat can be retried without deleting other saves",()=>{
    const storage=store();let s=openHighRoad(storage);
    // Place Catelyn beside the raider and let actual enemy turns resolve.
    move(s,"traveler",4,1,"wait");
    for(let i=0;i<8&&s.scenario.outcome()==="in-progress";i++)s.input({command:"end"});
    expect(s.scenario.outcome()).toBe("defeat");
    expect(s.scenario.battle.state.units.traveler.stats.hp).toBe(0);
    const fatal=s.feedback(),journal=s.scenario.battle.state.log.slice();
    expect(fatal.join(" ")).toMatch(/(?:North|Road) raider:.* to Catelyn\./);
    expect(journal.slice(-fatal.length)).toEqual(fatal);
    s=openHighRoad(storage);expect(s.scenario.outcome()).toBe("defeat");
    expect(s.feedback()).toEqual(fatal);expect(s.scenario.battle.state.log).toEqual(journal);
    expect(s.retry().ok).toBe(true);
    expect(openHighRoad(storage).scenario.outcome()).toBe("in-progress");
    expect(s.feedback()).toEqual([]);expect(openHighRoad(storage).scenario.battle.state.log).toEqual([]);
    expect(storage.getItem("trial")).toBe("protected");
  });
});
