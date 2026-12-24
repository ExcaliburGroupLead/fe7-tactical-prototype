import { describe, expect, it } from "vitest";
import { HIGH_ROAD_SAVE_KEY, openHighRoad, replayHighRoad, type Input } from "../../src/got-story/highRoad/tape";

function setup(){
  const values=new Map<string,string>();let writes=0;
  const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{writes++;values.set(key,value);},removeItem:(key:string)=>{values.delete(key);}};
  const session=openHighRoad(storage);
  const input=(...steps:Input[])=>{for(const step of steps)session.input(step);};
  const checkpoint=()=>values.get(HIGH_ROAD_SAVE_KEY)??null;
  return {session,input,checkpoint,storage,writes:()=>writes};
}
const formatRound=(clip:ReturnType<ReturnType<typeof openHighRoad>["takePlayback"]>["clips"][number])=>
  `${clip.actor.name}: ${clip.hit?`${clip.critical?"critical, ":""}${clip.damage} damage`:"miss"} to ${clip.target.name}.`;

describe("High Road original resolver playback",()=>{
  it("records each melee strike once, in resolver order, and leaves storage/replay unchanged",()=>{
    const f=setup();f.input({tile:[1,2]},{tile:[4,1]},{command:"attack"},{tile:[5,1]});
    expect(f.checkpoint()).toBeNull();expect(f.session.takePlayback().clips).toEqual([]);
    f.input({command:"confirm"});
    const playback=f.session.takePlayback(),saved=f.checkpoint(),state=f.session.scenario.battle.state;
    expect(playback.failed).toBe(false);
    expect(playback.clips.length).toBeGreaterThan(1);
    expect(playback.clips[0]).toMatchObject({actor:{name:"Catelyn"},target:{name:"North raider"},strikeRole:"initial",ranged:false,trialPixel:{actor:"sword"}});
    expect(playback.clips.some(c=>c.strikeRole==="counter")).toBe(true);
    expect(playback.clips.map(formatRound)).toEqual(state.log.filter(line=>/damage|miss/.test(line)));
    for(const clip of playback.clips){expect(clip.hpAfter).toBe(clip.hpBefore-clip.amount);}
    expect(f.session.takePlayback().clips).toEqual([]);
    expect(openHighRoad(f.storage).takePlayback().clips).toEqual([]);
    expect(replayHighRoad(saved).scenario.battle.state).toEqual(state);
    expect(f.checkpoint()).toBe(saved);expect(f.writes()).toBe(1);
  });
  it("captures a real two-tile bow and subsequent enemy phase independently in log order",()=>{
    const f=setup();f.input({tile:[1,3]},{tile:[3,3]},{command:"attack"},{tile:[5,3]},{command:"confirm"});
    const first=f.session.takePlayback();
    expect(first.failed).toBe(false);expect(first.clips[0]).toMatchObject({actor:{name:"Morrec"},target:{name:"Road raider"},trialPixel:{actor:"bow"},ranged:true});
    expect(first.clips.map(formatRound)).toEqual(f.session.feedback().filter(line=>/damage|miss/.test(line)));
    f.input({tile:[2,2]},{tile:[5,2]},{command:"wait"});
    expect(f.session.takePlayback().clips).toEqual([]);
    f.input({command:"end"});
    const second=f.session.takePlayback();
    expect(second.failed).toBe(false);expect(second.clips.length).toBeGreaterThan(0);
    expect(second.clips[0].actor.team).toBe("enemy");
    expect(second.clips.map(formatRound)).toEqual(f.session.feedback().filter(line=>/damage|miss/.test(line)));
    expect(new Set([...first.clips,...second.clips].map(c=>c.id)).size).toBe(first.clips.length+second.clips.length);
    expect(openHighRoad(f.storage).takePlayback().clips).toEqual([]);
    expect(replayHighRoad(f.checkpoint()).scenario.battle.state).toEqual(f.session.scenario.battle.state);
  });
});
