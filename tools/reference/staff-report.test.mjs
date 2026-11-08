import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ROM_SHA1,MGBA_COMMIT} from './take-report.mjs';
import {LAYOUT_COMMIT,LAYOUT_BLOB} from './progression-report.mjs';
import {REWARD_CODE_BLOB} from './progression-reward-metadata.mjs';
import {STAFF_CASES,STAFF_REPORT_NAME,staffEffectObserved,validateStaffReport,serializeStaffReport,publishStaffReport} from './staff-report.mjs';
const unit=id=>({id,characterId:id,classId:1,x:id===3?15:16,y:9,level:2,experience:0,hp:17,maxHp:18,ended:false,canto:false,promoted:false,weaponExperienceSlots:[1,1,0,0,1,0,0,0],inventory:[{itemId:74,uses:30},...Array.from({length:4},()=>({itemId:0,uses:0}))]});
const reward=()=>({countedAttempts:1,categoryIndex:4,postUseItem:{itemId:74,uses:29,categoryIndex:4,experiencePerCount:1},classBase:[1,1,0,0,0,0,0,0],currentRanks:[1,1,0,0,1,0,0,0],usableWeaponLevel:1,weaponOrStaff:true,excludedWeapon:false,playDisabled:false,bmDisabled:false,specialBattle:false,miss:false});
function fixture(){return{schemaVersion:1,kind:'fe7-ordinary-staff-exploratory',status:'complete',capturedAt:'2026-11-08T00:00:00.000Z',sourceCommit:null,romSha1:ROM_SHA1,emulator:{version:'0.10.5',sourceCommit:MGBA_COMMIT},provenance:{baselineSha256:'a'.repeat(64),layoutCommit:LAYOUT_COMMIT,layoutBlob:LAYOUT_BLOB,codeBlob:REWARD_CODE_BLOB},staff:{itemId:74,kind:4,staffAttribute:true,maxUses:30,range:17,costPerUse:20,requiredRank:1,experiencePerCount:1},cases:STAFF_CASES.map(id=>{
 const before=[unit(3),unit(4)];before[0].inventory[0].uses=id==='last-use'?1:30;if(id==='experience-disabled')before[0].experience=255;
 const after=structuredClone(before);after[1].hp=18;after[0].canto=true;after[0].inventory[0]=id==='last-use'?{itemId:0,uses:0}:{itemId:74,uses:29};
 const action={actor:3,target:4,slot:0},rewards=reward();if(id==='last-use')rewards.postUseItem={itemId:0,uses:0,categoryIndex:255,experiencePerCount:0};
 return{id,status:'observed',failureStage:null,setupChanges:[],before,commandInputs:[{key:'A',settle:25},{key:'A',settle:60}],beforeCommand:structuredClone(before),attempts:[{menuDowns:0,inputs:[{key:'A',settle:1800}],after:structuredClone(after),action,effectObserved:true}],selectedMenuDowns:0,after,replayAfter:structuredClone(after),action,replayAction:structuredClone(action),rewards,replayRewards:structuredClone(rewards)};
})};}
test('synthetic staff discovery reports preserve exact effect/replay and allow Canto, not guessed ended',()=>{validateStaffReport(fixture());});
test('staff evidence demands actor/target/slot plus real healing and exact depletion',()=>{
 const c=fixture().cases[0];assert(staffEffectObserved(c.before,c.after,c.action));
 for(const change of [a=>a[1].hp--,a=>a[0].inventory[0].uses++,a=>a[0].inventory[0].itemId++]){const after=structuredClone(c.after);change(after);assert(!staffEffectObserved(c.before,after,c.action));}
 for(const key of ['actor','target','slot'])assert(!staffEffectObserved(c.before,c.after,{...c.action,[key]:99}));
});
test('reject raw fields, unknown pins, missing counters, fabricated replay or identity change',()=>{
 for(const change of [r=>r.raw=[],r=>r.provenance.codeBlob='b'.repeat(40),r=>delete r.cases[0].rewards.countedAttempts,r=>r.cases[0].replayAfter[0].experience++,r=>r.cases[0].after[0].classId++,r=>r.cases[0].attempts[0].inputs.push({key:'A',settle:9999}),r=>r.cases[0].rewards.postUseItem.bytes=[1]]){const r=fixture();change(r);assert.throws(()=>validateStaffReport(r));}
});
test('partial discovery fails closed without claiming complete acceptance',()=>{const r=fixture();r.status='partial';r.cases[0].status='probe-error';r.cases[0].failureStage='candidates';r.cases[0].after=null;validateStaffReport(r);r.status='complete';assert.throws(()=>validateStaffReport(r));});
test('compact publisher keeps one128KiB bounded file, rejects symlinks and re-publication',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'staff-report-'));try{const source=join(dir,'source.json'),target=join(dir,'out',STAFF_REPORT_NAME),bytes=serializeStaffReport(fixture());assert(Buffer.byteLength(bytes)<=128*1024);await writeFile(source,bytes);await publishStaffReport(source,target);assert.equal(await readFile(target,'utf8'),bytes);await assert.rejects(publishStaffReport(source,target));await symlink(source,join(dir,'link'));await assert.rejects(publishStaffReport(join(dir,'link'),join(dir,'other',STAFF_REPORT_NAME)));await writeFile(source,' '.repeat(128*1024+1));await assert.rejects(publishStaffReport(source,join(dir,'large',STAFF_REPORT_NAME)));}finally{await rm(dir,{recursive:true,force:true});}
});
test('observer preserves normal input discovery and uses no isolated effect calls or raw artifacts',async()=>{const s=await readFile('tools/reference/observe-fe7-staff.mjs','utf8');assert.doesNotMatch(s,/ref\.call\(/);assert.match(s,/downs<8/);assert.match(s,/confirm<3/);assert.match(s,/ref\.load\('staff-command'\)/);assert.match(s,/serializeStaffReport\(report\)/);assert.doesNotMatch(s,/ref\.capture/);});
