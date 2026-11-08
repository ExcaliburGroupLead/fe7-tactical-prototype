import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {BOUNDARY_CASES,BOUNDARY_NAME,nextConditionRng,validateBoundaryReport,serializeBoundaryReport,publishBoundaryReport} from './conditions-boundaries-report.mjs';
const clone=x=>structuredClone(x);
async function fixture(){
 const old=JSON.parse(await readFile(new URL('../../docs/reference/fe7-conditions-enriched-observations.json',import.meta.url),'utf8'));
 const r={schemaVersion:1,kind:'fe7-poison-boundaries',status:'complete',capturedAt:old.capturedAt,sourceCommit:old.sourceCommit,reference:old.reference,emulator:old.emulator,provenance:old.provenance,cases:[]};
 for(const spec of BOUNDARY_CASES){
  const start=clone(old.cases[1].timeline[0].state);start.unit.hp=spec.hp;
  const enemy=clone(start);enemy.phase=128;
  const seeded=clone(start);seeded.turn=2;seeded.rng=clone(spec.seed);
  const end=clone(seeded);end.unit.duration=2;end.unit.hp=Math.max(0,spec.hp-spec.damage);end.unit.dead=spec.hp<=spec.damage;end.rng=nextConditionRng(spec.seed);
  const timeline=[{frame:0,stage:'setup',state:start},{frame:100,stage:'settle',state:enemy},{frame:300,stage:'seed',state:{...clone(seeded),rng:start.rng}},{frame:300,stage:'seed',state:seeded},{frame:400,stage:'settle',state:end},{frame:520,stage:'settle',state:clone(end)}];
  const seed={frame:300,before:start.rng,after:clone(spec.seed)};const term=end.unit.dead?'dead':'unlocked';
  r.cases.push({id:spec.id,status:'observed',setup:{...old.cases[1].setup,hpAfter:spec.hp},seed,replaySeed:clone(seed),timeline,replayTimeline:clone(timeline),termination:term,replayTermination:term,failureStage:null,continuationInputs:[],replayContinuationInputs:[]});
 }return r;
}
test('source recurrence provides distinct deterministic poison amounts without a zero-state seed',()=>{
 assert.deepEqual(BOUNDARY_CASES.map(c=>Math.floor(nextConditionRng(c.seed)[0]*3/65536)+1),[1,2,3,1]);assert(BOUNDARY_CASES.every(c=>c.seed.some(Boolean)));
});
test('synthetic boundary evidence demands exact replay and distinct death/unlocked terminal proofs',async()=>{const r=await fixture();validateBoundaryReport(r);assert.deepEqual(JSON.parse(serializeBoundaryReport(r)),r);});
test('rejects fabricated RNG seeds, wrong damage, missing death flags and unstable terminal states',async()=>{
 for(const mutate of [r=>r.cases[0].seed.after[0]++,r=>r.cases[0].replaySeed.before[0]++,r=>r.cases[3].timeline.at(-1).state.unit.dead=false,r=>r.cases[3].termination='unlocked',r=>r.cases[0].timeline.at(-1).state.unit.hp=4,r=>r.cases[0].timeline[2].state.unit.duration=2,r=>r.cases[0].timeline.at(-1).frame=500,r=>r.cases[0].timeline[0].state.rawBytes=[1]]){const r=await fixture();mutate(r);assert.throws(()=>validateBoundaryReport(r));}
});
test('explicit partial failures remain bounded and never assert complete evidence',async()=>{const r=await fixture();r.status='partial';r.cases[0].status='probe-error';r.cases[0].failureStage='seed';r.cases[0].seed=null;r.cases[0].replaySeed=null;r.cases[0].timeline=[];r.cases[0].replayTimeline=[];validateBoundaryReport(r);r.status='complete';assert.throws(()=>validateBoundaryReport(r));});
test('publisher preserves only exact one-file sanitized JSON and rejects unsafe outputs',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'fe7-boundary-'));try{const input=join(dir,'in.json'),out=join(dir,'out',BOUNDARY_NAME);await writeFile(input,serializeBoundaryReport(await fixture()));await publishBoundaryReport(input,out);await assert.rejects(publishBoundaryReport(input,out));await assert.rejects(publishBoundaryReport(input,join(dir,'wrong.json')));}finally{await rm(dir,{recursive:true,force:true});}
});
test('observer preserves explicit HP/status/terrain setup and isolated six-byte RNG seed, never invokes engine functions',async()=>{const s=await readFile(new URL('./observe-fe7-conditions-boundaries.mjs',import.meta.url),'utf8');assert.equal((s.match(/ref\.write8\(/g)||[]).length,4);assert(!/ref\.(?:call|write16|write32)\(/.test(s));assert(s.includes("state.unit.duration,3"));assert(s.includes('deadStable>=124'));});

test('retained partial runtime evidence proves all three nonlethal amounts but not death or an HP floor',async()=>{
 const r=JSON.parse(await readFile(new URL('../../docs/reference/fe7-poison-boundary-observations.json',import.meta.url),'utf8'));validateBoundaryReport(r);assert.equal(r.status,'partial');
 assert.equal(r.sourceCommit,'10e87694281418e8e59ff40bdb66228e9c030868');
 assert.deepEqual(r.cases.slice(0,3).map(c=>[c.status,c.termination,c.timeline.at(-1).state.unit.hp]),[['observed','unlocked',3],['observed','unlocked',2],['observed','unlocked',1]]);
 const lethal=r.cases[3];assert.equal(lethal.status,'probe-error');assert.equal(lethal.failureStage,'proof');assert.equal(lethal.termination,'timeout');assert.deepEqual(lethal.timeline,lethal.replayTimeline);
 assert.equal(lethal.timeline.at(-1).state.unit.hp,1);assert.equal(lethal.timeline.at(-1).state.unit.dead,false);assert.equal(lethal.timeline.at(-1).state.locked,2);
});

test('v2 allows one explicit post-seed START only for a predicted-lethal locked uncommitted state',async()=>{
 const r=await fixture();r.schemaVersion=2;for(const c of r.cases)Object.assign(c,{postSeedInputs:[],replayPostSeedInputs:[]});
 const c=r.cases[3],waiting=clone(c.timeline[3].state);waiting.locked=2;waiting.unit.duration=2;waiting.rng=nextConditionRng(BOUNDARY_CASES[3].seed);
 c.timeline=c.timeline.slice(0,4).concat([{frame:550,stage:'settle',state:waiting},{frame:600,stage:'settle',state:clone(c.timeline.at(-1).state)},{frame:720,stage:'settle',state:clone(c.timeline.at(-1).state)}]);
 c.replayTimeline=clone(c.timeline);c.postSeedInputs=[{frame:550,key:'START'}];c.replayPostSeedInputs=clone(c.postSeedInputs);validateBoundaryReport(r);
 for(const mutate of [v=>v.cases[3].postSeedInputs.push({frame:551,key:'START'}),v=>v.cases[0].postSeedInputs.push({frame:550,key:'START'}),v=>v.cases[3].postSeedInputs[0].key='A',v=>v.cases[3].replayPostSeedInputs=[]]){const bad=clone(r);mutate(bad);assert.throws(()=>validateBoundaryReport(bad));}
});

test('accepted retained boundary run proves a blue-unit lethal commit without claiming settled Game Over',async()=>{
 const r=JSON.parse(await readFile(new URL('../../docs/reference/fe7-poison-boundary-accepted-observations.json',import.meta.url),'utf8'));validateBoundaryReport(r);assert.equal(r.status,'complete');assert.equal(r.sourceCommit,'d86a3b917ea8282b680bbc129ba9a93687fa7ca4');
 assert.deepEqual(r.cases.map(c=>c.timeline.at(-1).state.unit.hp),[3,2,1,0]);
 const c=r.cases[3];assert.equal(c.termination,'dead');assert.deepEqual(c.postSeedInputs,[{frame:5359,key:'START'}]);
 const firstDead=c.timeline.find(t=>t.state.unit.dead),final=c.timeline.at(-1);assert.equal(firstDead.frame,5434);assert.equal(firstDead.state.unit.hp,0);assert.equal(final.frame-firstDead.frame,120);assert.equal(final.state.locked,1);
 assert.deepEqual(final.state.rng,[1,32,0]);assert.deepEqual(c.timeline,c.replayTimeline);
});
