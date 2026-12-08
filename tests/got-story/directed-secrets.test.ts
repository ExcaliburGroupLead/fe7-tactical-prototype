import { expect, it } from "vitest";
import { SecretsModel } from "../../src/got-secrets/model";
import { CLIMB_INDEX, DIRECTED_PASSAGES, EXCHANGES, PASSAGES, STORY } from "../../src/got-secrets/story";
import { createStoryCheckpoint, loadStorySave, saveStoryGame, STORY_SAVE_KEYS, validateStoryCheckpoint } from "../../src/got-story/persistence";

it("plays all original narration and speech in order, with the exchanges as three directed beats",()=>{
  const model = new SecretsModel(true);
  model.start();
  const lines=[];
  for(let i=0;i<model.total;i++){
    expect(model.state.stage).not.toBe("climb");
    expect(model.index).toBe(i);
    lines.push(model.line);
    expect(model.advance()).toBe(true);
  }
  expect(model.state.stage).toBe("ending");
  expect(model.state.journal).toEqual(lines);
  const archivedLines=PASSAGES.flatMap(({stage,lineIndex},index)=>[
    STORY[stage].lines[lineIndex], ...(index===CLIMB_INDEX?EXCHANGES:[])
  ]);
  expect(lines).toEqual(archivedLines);
  expect(lines).toEqual(DIRECTED_PASSAGES.map(p=>p.line));
});

it("preserves the historical gate, ending index and restore behavior",()=>{
  const old = new SecretsModel();
  old.restore(CLIMB_INDEX);
  expect(old.state.stage).toBe("climb");
  expect(old.advance()).toBe(false);
  old.completeClimb();
  expect(old.advance()).toBe(true);
  expect(old.state.journal.filter(line=>line.kind==="speech" && ["Cersei","Jaime"].includes(line.speaker))).toEqual(EXCHANGES);
  expect(old.total).toBe(PASSAGES.length);
});

it("cannot cross-read checkpoint formats or overwrite archived slots",()=>{
  const old = createStoryCheckpoint("secrets",CLIMB_INDEX);
  const directed = createStoryCheckpoint("secrets-directed",CLIMB_INDEX);
  expect(()=>validateStoryCheckpoint("secrets-directed",old)).toThrow();
  expect(()=>validateStoryCheckpoint("secrets",directed)).toThrow();
  const legacyKey=STORY_SAVE_KEYS.secrets, canonicalKey="got-story:secrets-canonical:save:v1";
  const map=new Map([[legacyKey,JSON.stringify(old)],[canonicalKey,"preserved tactical envelope"]]);
  const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
  expect(loadStorySave(storage,"secrets-directed")).toEqual({status:"missing"});
  expect(saveStoryGame(storage,"secrets-directed",DIRECTED_PASSAGES.length)).toEqual({ok:true});
  expect(loadStorySave(storage,"secrets-directed")).toMatchObject({status:"valid",checkpoint:{passageIndex:DIRECTED_PASSAGES.length}});
  expect(map.get(legacyKey)).toBe(JSON.stringify(old));
  expect(map.get(canonicalKey)).toBe("preserved tactical envelope");
});
