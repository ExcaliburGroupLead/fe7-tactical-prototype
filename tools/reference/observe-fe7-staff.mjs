import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {startSession} from './session.mjs';
import {ROM_SHA1, MGBA_COMMIT} from './take-report.mjs';
import {LAYOUT_COMMIT, LAYOUT_BLOB, readProgressionSlot} from './progression-report.mjs';
import {REWARD_CODE_BLOB, ITEM_TABLE, ITEM_STRIDE, readBattleRewardMetadata} from './progression-reward-metadata.mjs';
import {STAFF_CASES, staffEffectObserved, serializeStaffReport} from './staff-report.mjs';
const directory = '.local-reference/fe7-us';
const baseline = await readFile(`${directory}/states/observed-baseline.state`);
const ref = await startSession({rom:process.argv[2], directory, log:`staff-${Date.now()}.jsonl`});
const word = async a => Buffer.from(await ref.read(a, 4)).readUInt32LE();
const addressOf = async id => { const a = await word(0x08b92eb0 + id * 4); assert(a >= 0x02000000 && a + 0x48 <= 0x02040000); return a; };
const unit = async id => {
  const b = Buffer.from(await ref.read(await addressOf(id), 0x48)), u = await readProgressionSlot(id, b, ref.read); assert(!u.vacant);
  return {id, characterId:u.characterId, classId:u.classId, x:b[0x10], y:b[0x11], level:u.level, experience:u.experience,
    hp:u.stats.hp, maxHp:u.stats.maxHp, ended:u.ended, canto:!!(b.readUInt32LE(0xc) & 64), promoted:u.attributes.promoted,
    weaponExperienceSlots:u.weaponExperienceSlots, inventory:u.inventory};
};
const snapshot = () => Promise.all([3,4].map(unit));
const action = async () => { const b = await ref.read(0x0203a85c, 0x13); return {actor:b[0xc], target:b[0xd], slot:b[0x12]}; };
const reward = async () => {
  const r = await readBattleRewardMetadata(0x0203a3f0, ref.read), play = await ref.read(0x0202bbf8, 32), bm = await word(0x08029658);
  assert.equal(bm, await word(0x08029b64)); assert(bm >= 0x02000000 && bm + 5 <= 0x02040000); assert.equal(r.unitId, 3);
  return {countedAttempts:r.countedAttempts, categoryIndex:r.categoryIndex, postUseItem:r.postUseItem, classBase:r.classBaseWeaponExperienceSlots,
    currentRanks:r.weaponExperienceSlots, usableWeaponLevel:r.usableWeaponLevel, weaponOrStaff:r.weaponOrStaff, excludedWeapon:r.wexpExcludedWeapon,
    playDisabled:!!(play[0x14] & 0x80), bmDisabled:!!((await ref.read(bm+4,1))[0] & 0x40),
    specialBattle:!!(Buffer.from(await ref.read(0x0203a3d8,2)).readUInt16LE() & 0x20), miss:!!((await ref.read(0x0203a4f0,1))[0] & 2)};
};
let recording = [];
const press = async (key, settle=40) => { recording.push({key,settle}); await ref.press(key,settle,3); };
const cursor = async (x,y) => {
  await ref.frames(30); const b = Buffer.from(await ref.read(0x0202bbcc,4));
  for (const [d,pos,neg] of [[x-b.readInt16LE(0),'RIGHT','LEFT'],[y-b.readInt16LE(2),'DOWN','UP']]) for(let i=0;i<Math.abs(d);i++) await press(d>0?pos:neg,20);
  const a = Buffer.from(await ref.read(0x0202bbcc,4)); assert.deepEqual([a.readInt16LE(0),a.readInt16LE(2)],[x,y]);
};
const report = {schemaVersion:1,kind:'fe7-ordinary-staff-exploratory',status:'complete',capturedAt:new Date().toISOString(),
  sourceCommit:/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA??'')?process.env.GITHUB_SHA:null,romSha1:ROM_SHA1,
  emulator:{version:ref.ready.version,sourceCommit:MGBA_COMMIT},provenance:{baselineSha256:createHash('sha256').update(baseline).digest('hex'),layoutCommit:LAYOUT_COMMIT,layoutBlob:LAYOUT_BLOB,codeBlob:REWARD_CODE_BLOB},staff:null,cases:[]};
try {
  for (const id of STAFF_CASES) {
    const c = {id,status:'observed',failureStage:null,setupChanges:[],before:null,commandInputs:[],beforeCommand:null,attempts:[],selectedMenuDowns:null,after:null,replayAfter:null,action:null,replayAction:null,rewards:null,replayRewards:null};
    report.cases.push(c); let stage='baseline';
    try {
      await ref.load('observed-baseline'); assert.equal(await addressOf(3),0x0202bde0);
      const play=await ref.read(0x0202bbf8,32); assert.deepEqual([play[14],play[15],play[16],play[20]&64,play[27]],[12,0,1,0,2]);
      stage='table'; const item=Buffer.from(await ref.read(ITEM_TABLE+0x4a*ITEM_STRIDE,ITEM_STRIDE));
      const staff={itemId:0x4a,kind:item[7],staffAttribute:!!(item.readUInt32LE(8)&4),maxUses:item[0x14],range:item[0x19],costPerUse:item.readUInt16LE(0x1a),requiredRank:item[0x1c],experiencePerCount:item[0x20]};
      assert(staff.staffAttribute && staff.kind<8 && staff.maxUses>1 && staff.range===0x11); report.staff=staff;
      stage='setup'; const initial=await snapshot(); assert.deepEqual(initial.map(u=>[u.x,u.y]),[[15,9],[16,9]]); assert(initial.every(u=>!u.ended&&!u.canto&&!u.promoted));
      for (const ally of [1,2]) { const u=await unit(ally); assert.equal(u.hp,u.maxHp); }
      const actorBytes=await ref.read(await addressOf(3),0x48); assert(![2,3,4].includes(actorBytes[0x30]&15));
      const change=async(unitId,field,offset,value,size=1)=>{const address=await addressOf(unitId),b=Buffer.from(await ref.read(address+offset,size));const before=size===2?b.readUInt16LE():b[0];
        for(let i=0;i<size;i++)await ref.write8(address+offset+i,(value>>>(i*8))&255);c.setupChanges.push({unitId,field,before,after:value});};
      await change(3,'staffRank',0x28+staff.kind,Math.max(initial[0].weaponExperienceSlots[staff.kind],staff.requiredRank));
      await change(3,'inventory0',0x1e,0x4a|((id==='last-use'?1:staff.maxUses)<<8),2);
      await change(4,'hp',0x13,initial[1].maxHp-1); if(id==='experience-disabled')await change(3,'experience',9,255);
      c.before=await snapshot(); recording=c.commandInputs;
      stage='command'; await cursor(15,9); await press('A',25); await press('A',60); c.beforeCommand=await snapshot(); assert.deepEqual(c.before,c.beforeCommand);
      await ref.save('staff-command');
      stage='candidates';
      for(let downs=0;downs<8;downs++){
        await ref.load('staff-command');const attempt={menuDowns:downs,inputs:[],after:null,action:null,effectObserved:false}; recording=attempt.inputs;
        for(let i=0;i<downs;i++)await press('DOWN');
        for(let confirm=0;confirm<3;confirm++){
          await press('A',1800);attempt.after=await snapshot();attempt.action=await action();
          if(staffEffectObserved(c.beforeCommand,attempt.after,attempt.action))break;
        }
        attempt.effectObserved=staffEffectObserved(c.beforeCommand,attempt.after,attempt.action);c.attempts.push(attempt);
        if(!attempt.effectObserved)continue;
        c.selectedMenuDowns=downs;c.after=attempt.after;c.action=attempt.action;stage='reward-read';c.rewards=await reward();
        await ref.frames(240);assert.deepEqual(await snapshot(),c.after);assert.deepEqual(await reward(),c.rewards);assert.deepEqual(await action(),c.action);
        stage='replay';await ref.load('staff-command');recording=[];for(const input of attempt.inputs)await press(input.key,input.settle);
        c.replayAfter=await snapshot();c.replayAction=await action();c.replayRewards=await reward();
        await ref.frames(240);assert.deepEqual(await snapshot(),c.replayAfter);assert.deepEqual(await reward(),c.replayRewards);
        break;
      }
      stage='proof';assert.notEqual(c.selectedMenuDowns,null);serializeStaffReport({...report,status:'partial'});
      console.log(`OBSERVED staff ${id}: exact normal-input effect and replay`);
    }catch{c.status='probe-error';c.failureStage=stage;report.status='partial';console.error(`Staff ${id} failed at ${stage}; no new staff policy acceptance claimed.`);}
  }
}finally{try{await writeFile(`${directory}/staff-observations.json`,serializeStaffReport(report));}finally{await ref.close();}}
if(report.status!=='complete')process.exitCode=1;
