import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, mkdir, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CONDITION_PINS, CONDITION_CASES, CONDITIONS_REPORT_NAME, CONDITIONS_REPORT_LIMIT, decodeConditionUnit, validateConditionsReport, serializeConditionsReport, publishConditionsReport } from './conditions-report.mjs';
import { ROM_SHA1, MGBA_COMMIT } from './take-report.mjs';
const clone = value => structuredClone(value);
function fixture() {
  const report = { schemaVersion: 1, kind: 'fe7-conditions-exploratory', status: 'complete', capturedAt: '2026-11-08T00:00:00.000Z', sourceCommit: 'a'.repeat(40), reference: {game:'FE7',region:'US',route:'Eliwood',difficulty:'Normal',romSha1:ROM_SHA1}, emulator:{version:'0.10.5',sourceCommit:MGBA_COMMIT}, provenance:{baselineSha256:'b'.repeat(64),historicalManifestSha256:'c'.repeat(64),layout:{...CONDITION_PINS}}, routeSearch:[{menuDowns:4,confirmPresses:2,leftPlayerPhase:true}], route:{menuDowns:4,confirmPresses:2}, cases:[] };
  for (const id of CONDITION_CASES) {
    const healing = id === 'healing-terrain-poison';
    const status = id === 'plain-control' ? 0 : 1, duration = status ? id === 'plain-poison-one' ? 1 : 3 : 0;
    const state = {chapter:12,phase:0,turn:1,locked:0,unit:{id:1,x:14,y:9,hp:13,maxHp:18,status,duration,ended:false,dead:false},terrain:{id:healing?10:1,healPercent:healing?20:0,curesStatus:healing}};
    const end = clone(state); end.turn = 2;
    const timeline = [{frame:0,stage:'setup',state},{frame:1000,stage:'settle',state:end}];
    report.cases.push({id,status:'observed',setup:{hpBefore:18,hpAfter:13,statusBefore:0,durationBefore:0,statusAfter:status,durationAfter:duration,terrainBefore:1,terrainAfter:state.terrain.id},timeline,replayTimeline:clone(timeline),reachedNextPlayerPhase:true,replayReachedNextPlayerPhase:true});
  }
  return report;
}
test('unit decoder isolates pinned status/duration and numerical fields', () => {
  const bytes = Buffer.alloc(0x34); bytes[11]=1; bytes[18]=18; bytes[19]=13; bytes[0x30]=0x31; bytes[12]=6;
  assert.deepEqual(decodeConditionUnit(bytes), {id:1,x:0,y:0,hp:13,maxHp:18,status:1,duration:3,ended:true,dead:true});
  assert.throws(() => decodeConditionUnit(Buffer.alloc(53)));
});
test('strict complete report and deterministic serialization accept synthetic evidence only', () => {
  const report=fixture(); assert.equal(validateConditionsReport(report), report); assert.deepEqual(JSON.parse(serializeConditionsReport(report)),report);
});
test('partial route discovery cannot masquerade as complete evidence', () => {
  const report=fixture(); report.route=null; report.cases=[]; report.routeSearch=[]; assert.throws(()=>validateConditionsReport(report)); report.status='partial'; validateConditionsReport(report);
});
test('unknown raw fields rejected at every nested boundary', () => {
  for (const get of [r=>r,r=>r.reference,r=>r.provenance,r=>r.route,r=>r.cases[0],r=>r.cases[0].setup,r=>r.cases[0].timeline[0],r=>r.cases[0].timeline[0].state,r=>r.cases[0].timeline[0].state.unit,r=>r.cases[0].timeline[0].state.terrain]) {
    const report=fixture(); get(report).rawBytes=[1,2,3]; assert.throws(()=>validateConditionsReport(report));
  }
});
test('pins, phase completion, replay and terrain selection fail closed', () => {
  for (const mutate of [r=>r.provenance.layout.assembly='d'.repeat(40),r=>r.reference.romSha1='d'.repeat(40),r=>r.cases[0].replayTimeline[1].state.unit.hp--,r=>r.cases[0].reachedNextPlayerPhase=false,r=>r.cases[0].timeline[1].state.turn=1,r=>r.cases[3].timeline[0].state.terrain.curesStatus=false,r=>r.routeSearch[0].leftPlayerPhase=false,r=>r.cases.push(clone(r.cases[0]))]) { const r=fixture(); mutate(r); assert.throws(()=>validateConditionsReport(r)); }
});
test('timeline is bounded and accepts partial probe error without fabricated replay', () => {
  const r=fixture(); r.status='partial'; r.cases[0].status='probe-error'; r.cases[0].replayTimeline=[]; r.cases[0].replayReachedNextPlayerPhase=false; validateConditionsReport(r);
  r.cases[0].timeline[0].frame=10001; assert.throws(()=>validateConditionsReport(r));
});
test('publisher exports exactly one validated compact JSON and rejects overwrite', async () => {
  const dir=await mkdtemp(join(tmpdir(),'conditions-'));
  try {const input=join(dir,'input.json'), output=join(dir,'output',CONDITIONS_REPORT_NAME); await writeFile(input,serializeConditionsReport(fixture())); await publishConditionsReport(input,output); assert.deepEqual(JSON.parse(await readFile(output,'utf8')),fixture()); await assert.rejects(publishConditionsReport(input,output));} finally {await rm(dir,{recursive:true,force:true});}
});
test('publisher refuses raw siblings, input symlink and wrong output name', async () => {
  const dir=await mkdtemp(join(tmpdir(),'conditions-'));
  try {const input=join(dir,'input.json'), output=join(dir,'output',CONDITIONS_REPORT_NAME); await writeFile(input,serializeConditionsReport(fixture())); await mkdir(join(dir,'output')); await writeFile(join(dir,'output','raw.state'),'forbidden'); await assert.rejects(publishConditionsReport(input,output)); await symlink(input,join(dir,'link.json')); await assert.rejects(publishConditionsReport(join(dir,'link.json'),join(dir,'clean',CONDITIONS_REPORT_NAME))); await assert.rejects(publishConditionsReport(input,join(dir,'wrong.json')));} finally {await rm(dir,{recursive:true,force:true});}
});
test('observer writes only controlled HP/status/terrain and never injects phase or calls engine functions', async () => {
  const source=await readFile(new URL('./observe-fe7-conditions.mjs',import.meta.url),'utf8');
  assert.equal((source.match(/ref\.write8\(/g)||[]).length,3); assert(!/ref\.(?:call|write16|write32)\(/.test(source));
  assert(source.includes('await ref.load(\'observed-baseline\')')); assert(source.includes('assert.deepEqual(entry.timeline, entry.replayTimeline)'));
});

test('near-limit conditions report uses compact bytes including its final newline', () => {
  const report=fixture(); report.status='partial';
  let lastValid=clone(report), overflow=false;
  outer: for (const entry of report.cases) {
    entry.status='probe-error';
    for (let n=entry.timeline.length; n<160; n++) {
      const item=clone(entry.timeline.at(-1)); item.frame++;
      entry.timeline.push(item); entry.replayTimeline.push(clone(item));
      if (Buffer.byteLength(JSON.stringify(report)) + 1 > CONDITIONS_REPORT_LIMIT) { overflow=true; break outer; }
      lastValid=clone(report);
    }
  }
  assert(overflow); const compact=serializeConditionsReport(lastValid);
  assert.equal(Buffer.byteLength(compact), Buffer.byteLength(JSON.stringify(lastValid))+1);
  assert(Buffer.byteLength(compact)>CONDITIONS_REPORT_LIMIT*.95);
  assert(Buffer.byteLength(compact)<=CONDITIONS_REPORT_LIMIT);
  assert(Buffer.byteLength(JSON.stringify(lastValid,null,2))>CONDITIONS_REPORT_LIMIT);
  assert.throws(()=>serializeConditionsReport(report));
});

test('v2 continuation candidates require locked next-player-phase evidence and exact replay', () => {
  const r=fixture(); r.schemaVersion=2;
  for (const c of r.cases) Object.assign(c,{failureStage:null,continuationInputs:[],replayContinuationInputs:[]});
  const c=r.cases[0], state=clone(c.timeline[1].state); state.locked=1;
  c.timeline.splice(1,0,{frame:500,stage:'settle',state}); c.replayTimeline=clone(c.timeline);
  c.continuationInputs=[{frame:500,key:'A'}]; c.replayContinuationInputs=clone(c.continuationInputs);
  validateConditionsReport(r);
  for (const mutate of [v=>v.cases[0].continuationInputs[0].key='START',v=>v.cases[0].continuationInputs[0].frame=501,v=>v.cases[0].replayContinuationInputs=[],v=>v.cases[0].failureStage='raw exception bytes']) { const bad=clone(r); mutate(bad); assert.throws(()=>validateConditionsReport(bad)); }
  r.status='partial'; c.status='probe-error'; c.failureStage='completion'; c.reachedNextPlayerPhase=false; validateConditionsReport(r);
});

test('v3 permits one START only after twelve recorded A candidates', () => {
 const r=fixture();r.schemaVersion=3;r.status='partial';
 for(const c of r.cases) Object.assign(c,{failureStage:null,continuationInputs:[],replayContinuationInputs:[]});
 const c=r.cases[0];c.status='probe-error';c.failureStage='completion';c.reachedNextPlayerPhase=false;c.replayReachedNextPlayerPhase=false;
 const state=clone(c.timeline[1].state);state.locked=1;c.timeline=c.timeline.slice(0,1);
 for(let i=0;i<13;i++){const frame=500+i*243;c.continuationInputs.push({frame,key:i===12?'START':'A'});c.timeline.push({frame,stage:'settle',state:clone(state)});}
 c.replayTimeline=clone(c.timeline);c.replayContinuationInputs=clone(c.continuationInputs);validateConditionsReport(r);
 const bad=clone(r);bad.cases[0].continuationInputs[0].key='START';assert.throws(()=>validateConditionsReport(bad));
 r.schemaVersion=2;assert.throws(()=>validateConditionsReport(r));
});

test('retained sanitized CI evidence records replayed countdown, expiry and curing terrain transitions', async () => {
 const r=JSON.parse(await readFile(new URL('../../docs/reference/fe7-conditions-observations.json',import.meta.url),'utf8'));
 validateConditionsReport(r);assert.equal(r.status,'complete');assert.equal(r.sourceCommit,'f5f6bbe97b8dc02944b52e20aef5f8c9c01d3de6');
 const outcomes=r.cases.map(c=>{const s=c.timeline.at(-1).state;return [c.id,s.unit.hp,s.unit.status,s.unit.duration,s.locked,s.phase,s.turn];});
 assert.deepEqual(outcomes,[['plain-control',13,0,0,0,0,2],['plain-poison-three',12,1,2,0,0,2],['plain-poison-one',13,0,0,0,0,2],['healing-terrain-poison',14,0,0,0,0,2]]);
 const healing=r.cases[3]; assert.deepEqual(healing.timeline[0].state.terrain,{id:11,healPercent:10,curesStatus:true});
 const countdown=healing.timeline.find(t=>t.state.unit.duration===2), heal=healing.timeline.find(t=>t.state.unit.hp===14), cure=healing.timeline.find(t=>t.state.unit.status===0);
 assert(countdown.frame<heal.frame && heal.frame<cure.frame);
 assert(r.cases.every(c=>c.continuationInputs.at(-1).key==='START'));
});

test('v4 requires item-adjusted effective HP, exact RNG words and diagnostic source pin', async () => {
 const {CONDITION_DIAGNOSTIC_PINS}=await import('./conditions-report.mjs');
 const r=fixture(); r.schemaVersion=4; r.provenance.layout={...CONDITION_DIAGNOSTIC_PINS};
 for(const c of r.cases){Object.assign(c,{failureStage:null,continuationInputs:[],replayContinuationInputs:[]});for(const events of [c.timeline,c.replayTimeline])for(const e of events){e.state.equipment={slot:0,itemId:9,hpBonus:5,effectiveMaxHp:23};e.state.rng=[0,32768,65535];}}
 validateConditionsReport(r);
 for(const mutate of [v=>delete v.cases[0].timeline[0].state.rng,v=>v.cases[0].timeline[0].state.rng.push(0),v=>v.cases[0].timeline[0].state.rng[0]=-1,v=>v.cases[0].timeline[0].state.equipment.effectiveMaxHp=18,v=>v.cases[0].timeline[0].state.equipment.rawPointer=123,v=>v.provenance.layout.rngAssembly='0'.repeat(40)]){const bad=clone(r);mutate(bad);assert.throws(()=>validateConditionsReport(bad));}
});
test('source-pinned equipment resolver chooses first usable weapon and applies its signed HP bonus', async () => {
 const {selectConditionEquipment,conditionWeaponUsable}=await import('./conditions-equipment.mjs');
 const empty={id:0,attributes:0,type:0,requiredRank:0,hpBonus:0};
 const sword={id:1,attributes:1,type:0,requiredRank:1,hpBonus:5};
 { const items=[{...sword,requiredRank:30},sword,empty,empty,empty];assert.deepEqual(selectConditionEquipment(items,0,[10,0,0,0,0,0,0,0],1,18),{slot:1,itemId:1,hpBonus:5,effectiveMaxHp:23}); }
 assert.deepEqual(selectConditionEquipment(Array(5).fill(empty),0,Array(8).fill(0),0,18),{slot:null,itemId:0,hpBonus:0,effectiveMaxHp:18});
 assert(conditionWeaponUsable({...sword,attributes:0x401},0x40000,Array(8).fill(0),1));
 assert(!conditionWeaponUsable({...sword,attributes:0x401},0,Array(8).fill(255),1));
 for(const [i,u] of [[0x800,0x10000],[0x40000,0x10000000],[0x80000,0x20000000],[0x100000,0x40000000],[0x200000,0x80000000],[0x1000,0x20000]]) {assert(!conditionWeaponUsable({...sword,attributes:i|1},0,Array(8).fill(255),1));assert(conditionWeaponUsable({...sword,attributes:i|1},u,Array(8).fill(255),1));}
 assert.throws(()=>conditionWeaponUsable({...sword,attributes:0x10001},0,Array(8).fill(255),1));
 assert.throws(()=>conditionWeaponUsable(sword,0,Array(8).fill(255),3));
});

test('enriched retained evidence resolves effective HP and bounded exact RNG advances', async () => {
 const r=JSON.parse(await readFile(new URL('../../docs/reference/fe7-conditions-enriched-observations.json',import.meta.url),'utf8'));
 validateConditionsReport(r); assert.equal(r.schemaVersion,4); assert.equal(r.status,'complete');
 assert.equal(r.sourceCommit,'228216e0107a4d598ea8758a8c40790df95abe7c');
 // Pinned NextRN 08000BE0: halfword truncation, shift/XOR, then state rotation.
 const next=([a,b,c])=>[(((b<<11)+(a>>>5))^((c<<1)+(b>>>15)))&65535,a,b];
 const start=[63875,14936,49211], advanced=[18362,63875,14936];
 assert.deepEqual(next(start),advanced); assert.equal(Math.floor(advanced[0]*3/65536)+1,1);
 // Unique matches within a bounded diagnostic search, not blanket attribution
 // of arbitrary concurrent engine draws or proof against an unbounded cycle.
 const matches0=[],matches1=[];let cursor=start;
 for(let n=0;n<=4096;n++){if(JSON.stringify(cursor)===JSON.stringify(start))matches0.push(n);if(JSON.stringify(cursor)===JSON.stringify(advanced))matches1.push(n);cursor=next(cursor);}
 assert.deepEqual(matches0,[0]);assert.deepEqual(matches1,[1]);
 for(const c of r.cases){
  assert(c.timeline.every(t=>t.state.unit.maxHp===18));
  assert(c.timeline.every(t=>JSON.stringify(t.state.equipment)===JSON.stringify({slot:0,itemId:9,hpBonus:0,effectiveMaxHp:18})));
  const afterStart=c.timeline.filter(t=>t.frame>=5016);assert.deepEqual(afterStart[0].state.rng,start);
  if(c.id!=='plain-poison-three')assert(afterStart.every(t=>JSON.stringify(t.state.rng)===JSON.stringify(start)));
  else {assert.deepEqual(afterStart.at(-1).state.rng,advanced);assert.equal(afterStart.find(t=>t.state.rng[0]!==start[0]).frame,5119);}
 }
 const healing=r.cases[3];assert.equal(Math.floor(healing.timeline[0].state.equipment.effectiveMaxHp*healing.timeline[0].state.terrain.healPercent/100),1);
 assert.equal(healing.timeline.at(-1).state.unit.hp-healing.timeline[0].state.unit.hp,1);
});
