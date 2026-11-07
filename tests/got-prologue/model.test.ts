import {describe,expect,it} from "vitest";
import {PrologueModel,TIMELINE} from "../../src/got-prologue/model";
function reach(model:PrologueModel,id:string){model.start();while(model.beatId!==id&&model.advance()){}expect(model.beatId).toBe(id);}
describe("directed prologue narrative",()=>{
  it("reaches every passage and the ending using only Next",()=>{
    const model=new PrologueModel();model.start();const stages:string[]=[];
    while(model.line){stages.push(model.beatId);expect(model.advance()).toBe(true);}
    expect(stages).toEqual(TIMELINE.map(b=>`${b.stage}:${b.lineIndex}`));
    expect(stages).toHaveLength(28);expect(model.state.stage).toBe("ending");
    expect(model.state.fates).toEqual({waymar:"wight",will:"dead",gared:"escaped"});
    expect(model.advance()).toBe(false);
  });
  it("Previous reverses rising and death rather than retaining future fates",()=>{
    const model=new PrologueModel();reach(model,"killed:0");
    expect(model.state.fates.will).toBe("dead");model.previous();
    expect(model.beatId).toBe("risen:1");expect(model.state.fates.will).toBe("alive");
    expect(model.state.fates.waymar).toBe("wight");model.previous();
    expect(model.beatId).toBe("risen:0");expect(model.state.fates.waymar).toBe("dead");
  });
  it("revisiting clues truncates the journal and does not duplicate text",()=>{
    const model=new PrologueModel();reach(model,"search:1");const state=structuredClone(model.state);
    expect(state.clues).toEqual(["fire","shelter"]);model.previous();
    expect(model.state.clues).toEqual(["fire"]);expect(model.state.journal).toHaveLength(state.journal.length-1);
    model.advance();expect(model.state).toEqual(state);
  });
  it("allows Previous from the ending and first passage, with bounded navigation",()=>{
    const model=new PrologueModel();expect(model.previous()).toBe(false);expect(model.advance()).toBe(false);
    model.start();expect(model.previous()).toBe(true);expect(model.state.stage).toBe("title");
    model.start();while(model.advance()){}expect(model.state.stage).toBe("ending");
    model.previous();expect(model.beatId).toBe("escape:1");expect(model.state.fates.gared).toBe("alive");
  });
  it("pause blocks both directions and restart clears all progress",()=>{
    const model=new PrologueModel();reach(model,"duel:0");model.setPaused(true);const before=structuredClone(model.state);
    expect(model.advance()).toBe(false);expect(model.previous()).toBe(false);expect(model.state).toEqual(before);
    model.restart();expect(model.state).toEqual(new PrologueModel().state);
  });
  it("every passage round-trips through Previous and Next without changing reconstructed state",()=>{
    const model=new PrologueModel();model.start();
    while(model.line){const state=structuredClone(model.state);model.previous();if(model.state.stage==="title")model.start();else model.advance();expect(model.state).toEqual(state);model.advance();}
  });
});


describe("speech and narration classification",()=>{
  it("identifies actual dialogue speakers and never assigns a face to prose",()=>{
    const spoken=TIMELINE.filter(beat=>beat.line.kind==="speech");
    expect(new Set(spoken.map(beat=>beat.line.speaker))).toEqual(new Set(["Will","Gared","Waymar Royce"]));
    for(const beat of TIMELINE.filter(beat=>["approach","watch","shatter","fallen","descent","risen","killed"].includes(beat.stage)))
      expect(beat.line.kind).toBe("narration");
  });
  it("separates mixed character speech and descriptive prose without adding passages",()=>{
    expect(TIMELINE).toHaveLength(28);
    const exit=TIMELINE.find(beat=>beat.stage==="escape"&&beat.lineIndex===1)!.line;
    expect(exit).toMatchObject({speaker:"Gared",kind:"speech",text:"South. Keep going south."});
    expect(exit.narration).toContain("Gared hurries");
    const climb=TIMELINE.find(beat=>beat.stage==="climb"&&beat.lineIndex===0)!.line;
    expect(climb.kind).toBe("speech");expect(climb.narration).toContain("Will crosses");
  });
});
