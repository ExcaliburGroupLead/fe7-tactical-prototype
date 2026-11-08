import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { startSession, keys } from './session.mjs';
import { ROM_SHA1, MGBA_COMMIT } from './take-report.mjs';
import { CONDITION_DIAGNOSTIC_PINS, decodeConditionUnit } from './conditions-report.mjs';
import {BOUNDARY_CASES,serializeBoundaryReport,validateBoundaryReport,nextConditionRng} from './conditions-boundaries-report.mjs';
import { selectConditionEquipment } from './conditions-equipment.mjs';
const directory = '.local-reference/fe7-us';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const baseline = await readFile(`${directory}/states/observed-baseline.state`);
const historicalBytes = await readFile('docs/reference/fe7-us-observations.json'), historical = JSON.parse(historicalBytes);
assert.equal(historical.reference.romSha1, ROM_SHA1); assert(historical.checks.length === 23 && historical.checks.every(check => check.passed));
const ref = await startSession({ rom: process.argv[2], directory, log: `conditions-boundaries-${Date.now()}.jsonl` });
const word = async address => Buffer.from(await ref.read(address, 4)).readUInt32LE();
const ram = address => { assert(address >= 0x02000000 && address < 0x02040000); return address; };
const unitAddress = ram(await word(0x08b92eb0 + 4));
// GetTerrainHealAmount/DoesTerrainHealStatus table addresses verified in the
// pinned assembly. Only derived selected values, never table bytes, are exported.
const heal = Buffer.from(await ref.read(0x08be47c4, 65));
const cures = Buffer.from(await ref.read(0x08be4805, 65));
const terrainInfo = id => { assert(id >= 0 && id <= 64); const healPercent = heal.readInt8(id); assert(healPercent >= 0 && healPercent <= 100); return {id, healPercent, curesStatus: cures.readInt8(id) !== 0}; };
const cellAddress = async (x, y) => ram(await word(ram(await word(0x0202e3e0)) + y * 4)) + x;
const itemCache = new Map(), attributeCache = new Map();
const rom = address => { assert(address >= 0x08000000 && address < 0x0a000000); return address; };
const attributes = async pointer => {
  if(!attributeCache.has(pointer)) attributeCache.set(pointer,await word(rom(pointer)+0x28));
  return attributeCache.get(pointer);
};
const itemInfo = async id => {
  if(!itemCache.has(id)) {
    if(id === 0) itemCache.set(id,{id:0,attributes:0,type:0,requiredRank:0,hpBonus:0});
    else {
      const data = Buffer.from(await ref.read(0x08be222c + id * 0x24,0x24));
      const bonusPointer = data.readUInt32LE(12);
      const hpBonus = bonusPointer ? Buffer.from(await ref.read(rom(bonusPointer),1)).readInt8(0) : 0;
      itemCache.set(id,{id,attributes:data.readUInt32LE(8),type:data[7],requiredRank:data[0x1c],hpBonus});
    }
  }
  return itemCache.get(id);
};
const snapshot = async () => {
  const bytes = Buffer.from(await ref.read(unitAddress, 0x34));
  const unit = decodeConditionUnit(bytes); assert.equal(unit.id, 1);
  const unitAttributes = ((await attributes(bytes.readUInt32LE(0))) | (await attributes(bytes.readUInt32LE(4)))) >>> 0;
  const items = await Promise.all(Array.from({length:5},(_,slot)=>itemInfo(bytes.readUInt16LE(0x1e + slot*2) & 255)));
  const equipment = selectConditionEquipment(items,unitAttributes,Array.from(bytes.subarray(0x28,0x30)),unit.status,unit.maxHp);
  const rngBytes = Buffer.from(await ref.read(0x03000000,6));
  const rng = [0,2,4].map(offset=>rngBytes.readUInt16LE(offset));
  const play = Buffer.from(await ref.read(0x0202bbf8, 0x1c));
  const terrainId = (await ref.read(await cellAddress(unit.x, unit.y), 1))[0];
  return {chapter: play[14], phase: play[15], turn: play.readUInt16LE(16), locked: (await ref.read(0x0202bbb9, 1))[0], unit, terrain: terrainInfo(terrainId), equipment, rng};
};
let frame = 0, stage = 'setup', timeline = null;
const sample = async (force = false) => {
  const state = await snapshot();
  if (timeline && (force || !timeline.length || JSON.stringify(state) !== JSON.stringify(timeline.at(-1).state))) {
    assert(timeline.length < 160); timeline.push({frame, stage, state});
  }
  return state;
};
const frames = async count => { await ref.frames(count); frame += count; return sample(); };
const press = async (key, settle = 20) => { await ref.frames(3, keys[key]); frame += 3; await sample(); if (settle) await frames(settle); };
const cursor = async (x, y) => {
  const bytes = Buffer.from(await ref.read(0x0202bbcc, 4));
  for (const [distance, positive, negative] of [[x - bytes.readInt16LE(0), 'RIGHT', 'LEFT'], [y - bytes.readInt16LE(2), 'DOWN', 'UP']])
    for (let n = 0; n < Math.abs(distance); n++) await press(distance > 0 ? positive : negative);
  const after = Buffer.from(await ref.read(0x0202bbcc, 4)); assert.deepEqual([after.readInt16LE(0), after.readInt16LE(2)], [x, y]);
};
const report={schemaVersion:2,kind:'fe7-poison-boundaries',status:'complete',capturedAt:new Date().toISOString(),sourceCommit:/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA??'')?process.env.GITHUB_SHA:null,reference:historical.reference,emulator:{version:ref.ready.version,sourceCommit:MGBA_COMMIT},provenance:{baselineSha256:hash(baseline),historicalManifestSha256:hash(historicalBytes),layout:CONDITION_DIAGNOSTIC_PINS},cases:[]};
try {
 for(const spec of BOUNDARY_CASES){
  const entry={id:spec.id,status:'observed',setup:null,seed:null,replaySeed:null,timeline:[],replayTimeline:[],termination:'timeout',replayTermination:'timeout',failureStage:null,continuationInputs:[],replayContinuationInputs:[],postSeedInputs:[],replayPostSeedInputs:[]};report.cases.push(entry);
  let failureStage='setup';
  try {
   const run=async(replay)=>{
    failureStage='setup';timeline=null;await ref.load('observed-baseline');frame=0;stage='setup';
    const before=await snapshot();assert.deepEqual([before.chapter,before.phase,before.turn],[12,0,1]);
    await ref.write8(unitAddress+0x13,spec.hp);await ref.write8(unitAddress+0x30,0x31);await ref.write8(await cellAddress(before.unit.x,before.unit.y),1);
    const setup={hpBefore:before.unit.hp,hpAfter:spec.hp,statusBefore:before.unit.status,durationBefore:before.unit.duration,statusAfter:1,durationAfter:3,terrainBefore:before.terrain.id,terrainAfter:1};if(entry.setup===null)entry.setup=setup;else assert.deepEqual(entry.setup,setup);
    timeline=replay?entry.replayTimeline:entry.timeline;const inputs=replay?entry.replayContinuationInputs:entry.continuationInputs;const postSeedInputs=replay?entry.replayPostSeedInputs:entry.postSeedInputs;await sample(true);
    stage='idle';for(let n=0;n<60;n++)await frames(4);await sample(true);
    failureStage='input';stage='input';await cursor(0,0);await press('A',40);for(let n=0;n<4;n++)await press('DOWN');await press('A',0);
    failureStage='settle';stage='settle';let seeded=false,locked=0,stable=0,deadStable=0,deathWaitFrames=0,termination='timeout';
    for(let n=0;n<1500;n++){
     const state=await frames(4);
     if(!seeded&&state.phase===0&&state.turn===2&&state.locked===0){
      failureStage='seed';assert.equal(state.unit.hp,spec.hp);assert.equal(state.unit.status,1);assert.equal(state.unit.duration,3);stage='seed';await sample(true);
      const seed={frame,before:state.rng,after:[...spec.seed]};const bytes=Buffer.alloc(6);spec.seed.forEach((word,i)=>bytes.writeUInt16LE(word,i*2));for(let i=0;i<6;i++)await ref.write8(0x03000000+i,bytes[i]);
      if(replay)entry.replaySeed=seed;else entry.seed=seed;seeded=true;await sample(true);stage='settle';failureStage='settle';continue;
     }
     if(!seeded&&state.phase===0&&state.turn===2&&state.locked>0)locked+=4;else locked=0;
     if(!seeded&&locked>=240&&inputs.length<13){const key=inputs.length===12?'START':'A';inputs.push({frame,key});await sample(true);await press(key,0);locked=0;}
     // One separate normal-input hypothesis for the unresolved precommit wait.
     // Never infer death from the predicted amount or from an unchanged HP value.
     if(seeded&&spec.hp<=spec.damage&&state.phase===0&&state.turn===2&&state.locked>0&&state.unit.hp===spec.hp&&!state.unit.dead&&state.unit.status===1&&state.unit.duration===2&&JSON.stringify(state.rng)===JSON.stringify(nextConditionRng(spec.seed)))deathWaitFrames+=4;else deathWaitFrames=0;
     if(deathWaitFrames>=240&&postSeedInputs.length===0){postSeedInputs.push({frame,key:'START'});await sample(true);await press('START',0);}
     const resolved=seeded&&state.unit.duration===2&&state.unit.hp!==spec.hp;
     if(resolved&&state.unit.hp===0&&state.unit.dead)deadStable+=4;else deadStable=0;
     if(resolved&&state.phase===0&&state.turn===2&&state.locked===0&&!state.unit.dead)stable+=4;else stable=0;
     if(deadStable>=124){termination='dead';break;}if(stable>=124){termination='unlocked';break;}
    }
    await sample(true);timeline=null;return termination;
   };
   entry.termination=await run(false);entry.replayTermination=await run(true);failureStage='replay';assert.deepEqual(entry.timeline,entry.replayTimeline);assert.deepEqual(entry.seed,entry.replaySeed);
   failureStage='proof';validateBoundaryReport({...report,status:'partial'});console.log(`OBSERVED poison boundary ${spec.id}: bounded replay and terminal proof`);
  }catch{timeline=null;entry.status='probe-error';entry.failureStage=failureStage;report.status='partial';console.error(`Poison boundary ${spec.id} incomplete at ${failureStage}; no new rule accepted.`);}
 }
}finally{try{await writeFile(`${directory}/conditions-boundaries.json`,serializeBoundaryReport(report));}finally{await ref.close();}}
if(report.status!=='complete')process.exitCode=1;
