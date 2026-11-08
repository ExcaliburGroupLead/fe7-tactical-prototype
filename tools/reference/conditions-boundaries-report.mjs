import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir,lstat} from 'node:fs/promises';
import {basename,dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validateConditionsReport,validateConditionSnapshot,CONDITIONS_REPORT_LIMIT} from './conditions-report.mjs';
export const BOUNDARY_NAME='fe7-poison-boundaries.json';
export const BOUNDARY_CASES=[{id:'hp-four-damage-one',hp:4,seed:[32,0,0],damage:1},{id:'hp-four-damage-two',hp:4,seed:[32,0,10923],damage:2},{id:'hp-four-damage-three',hp:4,seed:[32,0,21846],damage:3},{id:'hp-one-damage-one',hp:1,seed:[32,0,0],damage:1}];
export const nextConditionRng=([a,b,c])=>[(((b<<11)+(a>>>5))^((c<<1)+(b>>>15)))&65535,a,b];
const exact=(v,keys)=>{assert(v&&typeof v==='object'&&!Array.isArray(v));assert.deepEqual(Object.keys(v).sort(),keys.sort());};
const integer=(v,max=10000)=>assert(Number.isInteger(v)&&v>=0&&v<=max);
const words=v=>{assert(Array.isArray(v)&&v.length===3);v.forEach(x=>integer(x,65535));};
export function validateBoundaryReport(r){
 exact(r,['schemaVersion','kind','status','capturedAt','sourceCommit','reference','emulator','provenance','cases']);assert([1,2].includes(r.schemaVersion));assert.equal(r.kind,'fe7-poison-boundaries');assert(['complete','partial'].includes(r.status));
 // Reuse the pinned metadata and compact-size boundary without admitting any
 // boundary keys into the older normal-phase report schema.
 validateConditionsReport({schemaVersion:4,kind:'fe7-conditions-exploratory',status:'partial',capturedAt:r.capturedAt,sourceCommit:r.sourceCommit,reference:r.reference,emulator:r.emulator,provenance:r.provenance,routeSearch:[],route:null,cases:[]});
 assert(Array.isArray(r.cases)&&r.cases.length<=4);assert.equal(new Set(r.cases.map(c=>c.id)).size,r.cases.length);
 for(const c of r.cases){
  exact(c,['id','status','setup','seed','replaySeed','timeline','replayTimeline','termination','replayTermination','failureStage','continuationInputs','replayContinuationInputs',...(r.schemaVersion>=2?['postSeedInputs','replayPostSeedInputs']:[])]);
  const spec=BOUNDARY_CASES.find(x=>x.id===c.id);assert(spec);assert(['observed','probe-error'].includes(c.status));assert([null,'setup','input','seed','settle','proof','replay'].includes(c.failureStage));
  for(const term of [c.termination,c.replayTermination])assert(['unlocked','dead','timeout'].includes(term));
  if(c.setup!==null){exact(c.setup,['hpBefore','hpAfter','statusBefore','durationBefore','statusAfter','durationAfter','terrainBefore','terrainAfter']);for(const x of Object.values(c.setup))integer(x,255);assert.equal(c.setup.hpAfter,spec.hp);assert.equal(c.setup.statusAfter,1);assert.equal(c.setup.durationAfter,3);assert.equal(c.setup.terrainAfter,1);}
  for(const events of [c.timeline,c.replayTimeline]){assert(Array.isArray(events)&&events.length<=160);let last=-1;for(const e of events){exact(e,['frame','stage','state']);integer(e.frame);assert(e.frame>=last);last=e.frame;assert(['setup','idle','input','settle','seed'].includes(e.stage));validateConditionSnapshot(e.state,4);}}
  for(const [seed,events] of [[c.seed,c.timeline],[c.replaySeed,c.replayTimeline]])if(seed!==null){exact(seed,['frame','before','after']);integer(seed.frame);words(seed.before);words(seed.after);assert.deepEqual(seed.after,spec.seed);assert(events.some(e=>e.frame===seed.frame&&e.stage==='seed'&&e.state.unit.hp===spec.hp&&e.state.unit.status===1&&e.state.unit.duration===3&&JSON.stringify(e.state.rng)===JSON.stringify(seed.before)));assert(events.some(e=>e.frame===seed.frame&&e.stage==='seed'&&e.state.phase===0&&e.state.turn===2&&e.state.locked===0&&e.state.unit.hp===spec.hp&&e.state.unit.status===1&&e.state.unit.duration===3&&JSON.stringify(e.state.rng)===JSON.stringify(seed.after)));}
  for(const [inputs,events] of [[c.continuationInputs,c.timeline],[c.replayContinuationInputs,c.replayTimeline]]){assert(Array.isArray(inputs)&&inputs.length<=13);let last=-240;inputs.forEach((i,n)=>{exact(i,['frame','key']);integer(i.frame);assert(i.frame>=last+240);last=i.frame;assert.equal(i.key,n===12?'START':'A');assert(events.some(e=>e.frame===i.frame&&e.state.phase===0&&e.state.turn===2&&e.state.locked>0));});}
  if(r.schemaVersion>=2){
   for(const [inputs,events,seed] of [[c.postSeedInputs,c.timeline,c.seed],[c.replayPostSeedInputs,c.replayTimeline,c.replaySeed]]){
    assert(Array.isArray(inputs)&&inputs.length<=1);
    for(const input of inputs){exact(input,['frame','key']);integer(input.frame);assert.equal(input.key,'START');assert(spec.hp<=spec.damage&&seed&&input.frame>=seed.frame+240);assert(events.some(e=>e.frame===input.frame&&e.state.phase===0&&e.state.turn===2&&e.state.locked>0&&e.state.unit.hp===spec.hp&&!e.state.unit.dead&&e.state.unit.status===1&&e.state.unit.duration===2&&JSON.stringify(e.state.rng)===JSON.stringify(nextConditionRng(spec.seed))));}
   }
   if(c.status==='observed')assert.deepEqual(c.postSeedInputs,c.replayPostSeedInputs);
  }
  if(c.status==='observed'){
   assert.equal(c.failureStage,null);assert(c.setup&&c.seed&&c.replaySeed);assert.deepEqual(c.seed,c.replaySeed);assert.deepEqual(c.timeline,c.replayTimeline);assert.deepEqual(c.continuationInputs,c.replayContinuationInputs);assert.equal(c.termination,c.replayTermination);assert(c.timeline.some(e=>e.state.phase===128));
   const first=c.timeline[0].state,final=c.timeline.at(-1).state;assert.equal(first.unit.hp,spec.hp);assert.equal(first.unit.status,1);assert.equal(first.unit.duration,3);assert.equal(final.unit.hp,Math.max(0,spec.hp-spec.damage));assert.equal(final.unit.duration,2);assert.equal(final.unit.status,1);assert.equal(final.chapter,12);assert.equal(final.phase,0);assert.equal(final.turn,2);
   const advanced=nextConditionRng(spec.seed);assert.equal(Math.floor(advanced[0]*3/65536)+1,spec.damage);assert(c.timeline.some(e=>e.frame>c.seed.frame&&JSON.stringify(e.state.rng)===JSON.stringify(advanced)));
   const finalEvent=c.timeline.at(-1);
   const settled=[];for(let i=c.timeline.length-1;i>=0;i--){const e=c.timeline[i];if(!(e.frame>c.seed.frame && e.state.phase===0 && e.state.turn===2 && e.state.unit.hp===final.unit.hp && e.state.unit.dead===final.unit.dead && (final.unit.dead || e.state.locked===0)))break;settled.unshift(e);}
   assert(settled.length>=2 && finalEvent.frame-settled[0].frame>=120);
   if(spec.hp<=spec.damage){assert.equal(c.termination,'dead');assert.equal(final.unit.dead,true);}else{assert.equal(c.termination,'unlocked');assert.equal(final.locked,0);assert.equal(final.unit.dead,false);}
  }else assert.notEqual(c.failureStage,null);
 }
 if(r.status==='complete')assert(r.cases.length===4&&r.cases.every(c=>c.status==='observed'));
 assert(Buffer.byteLength(JSON.stringify(r))+1<=CONDITIONS_REPORT_LIMIT);return r;
}
export const serializeBoundaryReport=r=>{validateBoundaryReport(r);return JSON.stringify(r)+'\n';};
export async function publishBoundaryReport(input,output){assert.equal(basename(output),BOUNDARY_NAME);const stat=await lstat(input);assert(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=CONDITIONS_REPORT_LIMIT);const bytes=serializeBoundaryReport(JSON.parse(await readFile(input,'utf8')));await mkdir(dirname(output),{recursive:true});assert(!(await lstat(dirname(output))).isSymbolicLink());assert.deepEqual(await readdir(dirname(output)),[]);await writeFile(output,bytes,{flag:'wx'});assert.deepEqual(await readdir(dirname(output)),[BOUNDARY_NAME]);}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){assert.equal(process.argv.length,4);await publishBoundaryReport(process.argv[2],process.argv[3]);}
