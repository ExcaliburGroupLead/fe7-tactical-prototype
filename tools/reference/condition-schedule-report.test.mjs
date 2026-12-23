import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,symlink,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {CASES,ERRORS,HOOKS,SOURCE_MODEL,REPORT_LIMIT,REPORT_INPUT,REPORT_OUTPUT,expectedSetup,expectedQueues,validateFact,validateFactStream,validateRun,validateConditionScheduleReport,serializeConditionScheduleReport,parseConditionScheduleReport,inspectConditionScheduleReport,validateReportPaths,expectedCheckpointCoverage,compareSyntheticCheckpoints} from './condition-schedule-report.mjs';
const copy=v=>structuredClone(v);
const plain={id:1,healPercent:0,curesStatus:false}, healing={id:10,healPercent:10,curesStatus:true};
const seed=[32,0,21846],states=[[43693,32,0],[1365,43693,32]];
function baseline(){return [18,30,22,20].map((maxHp,i)=>({slot:i+1,character:i+1,class:i+1,item:1,x:i,y:0,maxHp,hpBonus:0,hp:maxHp,status:0,duration:0,terrain:copy(plain),ended:true,moved:true,dead:false,hidden:false,present:true,deployed:true,rescue:0,barrier:0,torch:0}));}
function makeRun(id) {
  const before=baseline(),setup={before,...expectedSetup(id,before,healing),healing:copy(healing)};
  const r={status:'complete',failure:null,setup,inputs:{cursor:{x:0,y:0},route:['A','DOWN','DOWN','DOWN','DOWN','A'].map((key,frame)=>({key,frame,frames:1})),continuations:[],postBuild:null,waits:[{frame:6,frames:1},{frame:7,frames:id==='required-lethal-later-target'?123:121}]},seed:null,coverage:{startFrame:0,endFrame:130,continuous:true,dropped:0,fastForwarded:false,unknownBlockers:0},facts:[],terminal:null,equivalence:{originalEqualsUntraced:true,originalEqualsTraced:true,untracedEqualsTraced:true,savedataCompared:true,rtcCompared:true,checkpointCount:1000},checkpoints:[],counters:{frames:130,instructions:1000,events:10,lifetimes:1,invocations:0}};
  // Property order is irrelevant to schema, but normalized fixture/setup order
  // is retained when cloning to make independent replay visibly identical.
  let frame=0,invocation=0;const state=copy(setup.after);
  const emit=(kind,payload)=>{const f={sequence:r.facts.length+1,frame,kind,...payload};r.facts.push(f);return f;};
  const call=(hook,body=()=>{},process=1)=>{const n=++invocation;emit('invoke',{hook,invocation:n,process,edge:'enter'});body(n);emit('invoke',{hook,invocation:n,process,edge:'return'});};
  const change=(n,field,after)=>{const before=state[n-1][field];state[n-1][field]=after;return emit('unit-change',{slot:n,field,before,after});};
  emit('process-origin',{token:1,origin:'initial-census',parent:{kind:'root-tree',tree:0}});
  emit('process-change',{token:1,change:'lock',before:0,after:0});emit('process-change',{token:1,change:'sleep',before:0,after:0});
  for(const [faction,present,eligible]of [[0,4,4],[128,5,5],[64,0,0]])emit('census',{faction,present,eligible});
  frame=6;call('phase-finalize',()=>{call('refresh',()=>{for(const u of state){change(u.slot,'ended',false);change(u.slot,'moved',false);}});call('phase-transition',()=>emit('phase-change',{beforeFaction:0,afterFaction:128,beforeTurn:1,afterTurn:1}));});call('phase-dispatch');
  for(const [a,b,t]of [[128,64,1],[64,0,2]]){call('phase-transition',()=>emit('phase-change',{beforeFaction:a,afterFaction:b,beforeTurn:1,afterTurn:t}));call('phase-dispatch');}
  frame=7;
  const poisonCase=['mixed-order','early-lethal-later-survivor','required-lethal-later-target'].includes(id);
  if(poisonCase)r.seed={frame,afterSequence:r.facts.length,before:[1,2,3],after:copy(seed),faction:0,turn:2,locked:false,unitsBefore:copy(state),unitsAfter:copy(state)};
  const queues=expectedQueues(setup.after);
  const build=owner=>emit('queue-built',{owner,generation:1,entries:copy(queues[owner])});
  const cursor=(owner,index)=>emit('queue-cursor',{owner,generation:1,process:1,index});
  const consume=owner=>{
    cursor(owner,0);
    queues[owner].forEach((e,n)=>{
      const hook=owner==='expiry'?'expiry-clear':owner==='terrain'?'terrain-commit':'poison-commit';
      call(hook,()=>{
        if(e.kind==='heal')change(e.slot,'hp',Math.min(state[e.slot-1].maxHp,state[e.slot-1].hp+e.amount));
        else if(e.kind==='expiry'||e.kind==='cure'){change(e.slot,'status',0);if(state[e.slot-1].duration)change(e.slot,'duration',0);}
        else {
          change(e.slot,'hp',Math.max(0,state[e.slot-1].hp-e.amount));
          if(state[e.slot-1].hp===0) {
            const early=id==='early-lethal-later-survivor';
            if(early){emit('process-change',{token:1,change:'lock',before:0,after:1});call('spawn-linked',()=>emit('process-origin',{token:2,origin:'witnessed',parent:{kind:'process',token:1}}));r.counters.lifetimes=2;}
            call('kill-unit',()=>change(e.slot,'dead',true));
            call('death-event',()=>{emit('loss-record',{slot:e.slot,selection:early?'none':'flag65'});if(!early){call('set-loss-flag',()=>emit('loss-flag',{before:false,after:true}));call('request-event',()=>emit('loss-request',{event:'required-loss',slot:e.slot}));}});
            if(early){call('teardown',()=>{emit('process-change',{token:2,change:'ended'});emit('process-change',{token:1,change:'lock',before:1,after:0});},2);emit('process-change',{token:1,change:'resumed',hook:'poison-commit'});}
          }
        }
      });cursor(owner,n+1);
    });
  };
  if(id!=='control-phase-cycle') {
    call('countdown',()=>{for(const u of state)if(u.status===1)change(u.slot,'duration',Math.max(0,u.duration-1));if(queues.expiry.length)build('expiry');});
    if(queues.expiry.length)consume('expiry');
    if(queues.terrain.length){call('terrain-build',()=>build('terrain'));consume('terrain');}
    if(queues.poison.length){call('poison-build',()=>{queues.poison.forEach((_,n)=>call('next-rn',inv=>emit('poison-rng',{invocation:inv,ordinal:n+1,before:n?copy(states[0]):copy(seed),after:copy(states[n]),returned:states[n][0]})));build('poison');});consume('poison');}
  }
  const rng=poisonCase?copy(states[1]):[1,2,3];let control=null;
  if(id!=='required-lethal-later-target') {
    frame=129;const selected=state.find(u=>!u.dead);const s=change(selected.slot,'hidden',true);frame=130;const c=change(selected.slot,'hidden',false);
    control={slot:selected.slot,selectSequence:s.sequence,cancelSequence:c.sequence,selectKey:'A',cancelKey:'B',selectFrame:128,selectFrames:1,cancelFrame:129,cancelFrames:1,rngBefore:copy(rng),rngAfter:copy(rng)};
  }
  r.terminal={kind:id==='required-lethal-later-target'?'required-loss':'living',frame:130,stableFrom:8,units:copy(state),rng,faction:0,turn:2,locked:id==='required-lethal-later-target',queueActive:false,control};
  r.counters.invocations=invocation;const bytes=()=>({core:new Uint8Array([1,2]),savedata:new Uint8Array([3]),rtc:new Uint8Array([4])});Object.assign(r,compareSyntheticCheckpoints(expectedCheckpointCoverage(r).map(checkpoint=>({checkpoint,original:bytes(),untraced:bytes(),traced:bytes()})),expectedCheckpointCoverage(r)));return r;
}
function fixture(){return {schemaVersion:1,kind:'fe7-condition-schedule',evidence:'synthetic-only',sourceModel:copy(SOURCE_MODEL),status:'complete',cases:CASES.map(id=>{const run=makeRun(id);return {id,runs:[run,copy(run)]};})};}
function partial(){const r=fixture();r.status='partial';for(const c of r.cases)for(const run of c.runs){run.status='partial';run.failure='terminal-incomplete';run.terminal=null;run.equivalence=null;run.checkpoints=[];}return r;}
const reject=(mutate,code)=>{const r=fixture();mutate(r);assert.throws(()=>validateConditionScheduleReport(r),e=>!code||e.code===code);};
const eachRun=(r,fn)=>r.cases.forEach(c=>c.runs.forEach(run=>fn(run,c.id)));
const resequence=f=>f.forEach((v,n)=>v.sequence=n+1);

test('five independently reconstructed synthetic cases and two exact replays fit compact cap',()=>{
  const r=fixture();assert.equal(validateConditionScheduleReport(r),r);const out=serializeConditionScheduleReport(r);assert(out.endsWith('\n')&&!out.endsWith('\n\n'));assert(Buffer.byteLength(out)<=REPORT_LIMIT);assert.deepEqual(parseConditionScheduleReport(out),r);assert.equal(inspectConditionScheduleReport(out).exitCode,0);
  assert.equal(r.cases[2].runs[0].facts.find(f=>f.kind==='queue-built'&&f.owner==='terrain').entries.map(e=>`${e.slot}:${e.kind}`).join(','),'1:heal,1:cure,2:heal,2:cure,3:cure');
});
test('source-pinned faction transition values and seed projections match preceding facts',()=>{
  const r=fixture();const run=r.cases[1].runs[0];
  assert.deepEqual(run.facts.filter(f=>f.kind==='phase-change').map(f=>[f.beforeFaction,f.afterFaction]),[[0,128],[128,64],[64,0]]);
  assert.equal(run.seed.unitsBefore[0].ended,false);assert.equal(run.setup.after[0].ended,true);
  reject(v=>v.cases[1].runs[0].seed.unitsBefore[0].ended=true,'seed-window');
  reject(v=>v.cases[0].runs[0].facts.find(f=>f.kind==='phase-change').afterFaction=64);
});

test('finite partial and absent cases remain nonzero; missing required cases cannot be complete',()=>{
  const r=partial();assert.equal(inspectConditionScheduleReport(serializeConditionScheduleReport(r)).exitCode,1);r.cases=[];validateConditionScheduleReport(r);r.status='complete';assert.throws(()=>validateConditionScheduleReport(r));
  reject(r=>r.cases.pop(),'terminal-incomplete');reject(r=>r.cases[0].runs.pop());reject(r=>r.cases[0].runs[0].failure='deadline');
});
test('complete requires original-arm comparison, savedata, RTC and nonempty sufficient checkpoints',()=>{
  for(const [field,code]of [['originalEqualsUntraced','equivalence-mismatch'],['originalEqualsTraced','equivalence-mismatch'],['untracedEqualsTraced','equivalence-mismatch'],['savedataCompared','savedata-mismatch'],['rtcCompared','rtc-mismatch']])reject(r=>r.cases[0].runs[0].equivalence[field]=false,code);
  for(const checkpointCount of [0,1,24])reject(r=>r.cases[0].runs[0].equivalence.checkpointCount=checkpointCount,'equivalence-mismatch');
  reject(r=>r.cases[0].runs[0].equivalence=null,'equivalence-mismatch');reject(r=>delete r.cases[0].runs[0].equivalence.rtcCompared);
});
test('exact unions reject raw fields, pointers, unknown hooks, error text, NaN and sparse arrays',()=>{
  for(const get of [r=>r,r=>r.sourceModel,r=>r.cases[0],r=>r.cases[0].runs[0],r=>r.cases[0].runs[0].setup,r=>r.cases[0].runs[0].setup.before[0],r=>r.cases[0].runs[0].facts[0],r=>r.cases[0].runs[0].facts[0].parent,r=>r.cases[0].runs[0].inputs,r=>r.cases[0].runs[0].terminal,r=>r.cases[0].runs[0].coverage,r=>r.cases[0].runs[0].equivalence])reject(r=>get(r).rawBytes=[0,1]);
  reject(r=>r.cases[0].runs[0].facts.find(f=>f.kind==='invoke').hook='08018268');reject(r=>r.cases[0].runs[0].facts[0].token=0x02000000);reject(r=>r.cases[0].runs[0].coverage.endFrame=NaN);reject(r=>{delete r.cases[0].runs[0].facts[0];});
  const r=partial();r.cases[0].runs[0].failure='/private/raw/state';assert.throws(()=>validateConditionScheduleReport(r));
  assert.deepEqual(inspectConditionScheduleReport('raw source or stack trace'),{status:'partial',error:'schema-invalid',exitCode:1});
  assert.equal(ERRORS.length,new Set(ERRORS).size);assert.equal(HOOKS.length,34);
});
test('setup is independently reconstructed including no-op assignments and unchanged anchors',()=>{
  for(const mutate of [r=>r.setup.after[0].class++,r=>r.setup.assignments.pop(),r=>r.setup.assignments[0].written=!r.setup.assignments[0].written,r=>r.setup.after[3].hp++,r=>r.setup.before[0].hpBonus=1,r=>r.setup.before[0].rescue=1,r=>r.setup.before[0].x=r.setup.before[1].x])reject(v=>mutate(v.cases[1].runs[0]));
  reject(r=>r.cases[0].runs[0].setup.assignments.push({slot:1,field:'phase',before:0,after:64,written:true}),'schema-invalid');
});
test('seed and input substitutions, moved window, extra draws and wrong allocation fail closed',()=>{
  for(const mutate of [r=>r.seed.after[0]++,r=>r.seed.unitsAfter[0].hp--,r=>r.seed.locked=true,r=>r.seed.afterSequence=r.facts.length,r=>r.seed.frame=100,r=>r.inputs.route[0].key='START',r=>r.facts.find(f=>f.kind==='poison-rng').returned++,r=>r.facts.find(f=>f.kind==='poison-rng').ordinal=2,r=>r.facts.find(f=>f.kind==='queue-built'&&f.owner==='poison').entries.reverse()])reject(v=>mutate(v.cases[1].runs[0]));
  reject(r=>r.cases[0].runs[0].seed=copy(r.cases[1].runs[0].seed),'seed-window');
  reject(r=>r.cases[1].runs[0].inputs.continuations=[{key:'START',frames:1,afterSequence:0,before:{frame:240,faction:0,turn:2,lockedFrames:240}}]);
  reject(r=>r.cases[3].runs[0].inputs.postBuild={key:'START',frames:1,before:{frame:240,faction:0,turn:2,lockedFrames:239},afterSequence:1,slot:2,hp:1,duration:2,dead:false,rng:copy(states[1])});
});
test('omitted or reordered facts and incomplete invocation/queue cannot be positive evidence',()=>{
  for(const predicate of [f=>f.kind==='invoke'&&f.hook==='countdown'&&f.edge==='return',f=>f.kind==='unit-change'&&f.field==='duration',f=>f.kind==='unit-change'&&f.field==='status',f=>f.kind==='queue-cursor'&&f.owner==='poison'&&f.index===2,f=>f.kind==='invoke'&&f.hook==='poison-build'&&f.edge==='return']) {
    reject(r=>{const run=r.cases[1].runs[0];run.facts.splice(run.facts.findIndex(predicate),1);resequence(run.facts);});
  }
  reject(r=>{const a=r.cases[1].runs[0].facts;const i=a.findIndex(f=>f.kind==='poison-rng');[a[i],a[i+1]]=[a[i+1],a[i]];resequence(a);});
  reject(r=>r.cases[1].runs[0].facts.find(f=>f.kind==='invoke'&&f.hook==='poison-build'&&f.edge==='return').edge='abnormal-exit');
  reject(r=>r.cases[1].runs[0].coverage.dropped=1,'terminal-incomplete');reject(r=>r.cases[1].runs[0].coverage.fastForwarded=true,'terminal-incomplete');
});
test('loss co-occurrence or class/name never proves required-loss or queue termination',()=>{
  reject(r=>r.cases[4].runs[0].facts.find(f=>f.kind==='loss-record').selection='other','terminal-incomplete');
  reject(r=>r.cases[4].runs[0].facts.find(f=>f.kind==='loss-request').slot=null,'terminal-incomplete');
  reject(r=>{const run=r.cases[4].runs[0],f=run.facts.find(f=>f.kind==='queue-cursor'&&f.owner==='poison'&&f.index===2);Object.assign(f,{kind:'process-change',token:1,change:'ended'});for(const k of ['owner','generation','process','index'])delete f[k];},'terminal-incomplete');
  reject(r=>r.cases[3].runs[0].facts.find(f=>f.kind==='process-change'&&f.change==='resumed').hook='refresh','unknown-blocker');
  reject(r=>r.cases[3].runs[0].terminal.stableFrom=11,'terminal-incomplete');
  reject(r=>r.cases[0].runs[0].terminal.control.selectKey='NONE');
});
test('same-frame fact order is real order and shared physical queue invalidates every previous owner',()=>{
  const facts=[];const add=(kind,p)=>facts.push({sequence:facts.length+1,frame:0,kind,...p});
  add('process-origin',{token:1,origin:'initial-census',parent:{kind:'root-tree',tree:0}});
  add('invoke',{hook:'countdown',invocation:1,process:1,edge:'enter'});add('queue-built',{owner:'expiry',generation:1,entries:[]});add('invoke',{hook:'countdown',invocation:1,process:1,edge:'return'});
  add('queue-cursor',{owner:'expiry',generation:1,process:1,index:0});
  add('invoke',{hook:'terrain-build',invocation:2,process:1,edge:'enter'});add('queue-built',{owner:'terrain',generation:1,entries:[]});add('invoke',{hook:'terrain-build',invocation:2,process:1,edge:'return'});
  validateFactStream(facts,{complete:true});add('queue-cursor',{owner:'expiry',generation:1,process:1,index:0});assert.throws(()=>validateFactStream(facts),e=>e.code==='queue-mismatch');
  facts.at(-1).owner='terrain';validateFactStream(facts);facts.at(-1).generation=2;assert.throws(()=>validateFactStream(facts));
});
test('replay, positive terminal control, stable interval and missing completion are not labels',()=>{
  reject(r=>r.cases[0].runs[1].inputs.route[0].frames=2,'replay-mismatch');reject(r=>r.cases[0].runs[0].terminal=null,'terminal-incomplete');
  reject(r=>r.cases[0].runs[0].terminal.units[0].hp--,'terminal-incomplete');reject(r=>r.cases[0].runs[0].terminal.control.rngAfter[0]++,'rng-mismatch');
  reject(r=>r.cases[0].runs[0].terminal.queueActive=true,'terminal-incomplete');reject(r=>r.cases[0].runs[0].terminal.control.selectSequence=1,'terminal-incomplete');
});
test('every finite fact variant validates only its exact keys and domains',()=>{
  const extras=[{kind:'invoke',hook:'proc-call',invocation:1,process:null,edge:'tail-transfer',targetHook:'proc-repeat'}, {kind:'invoke',hook:'proc-call',invocation:1,process:null,edge:'abnormal-exit'}, {kind:'process-origin',token:1,origin:'unresolved',parent:{kind:'unresolved'}},{kind:'process-change',token:1,change:'sleep',before:-32768,after:32767}];
  for(const raw of extras){const f={sequence:1,frame:0,...raw};validateFact(f);assert.throws(()=>validateFact({...f,pc:10}));}
  assert.throws(()=>validateFact({sequence:1,frame:0,kind:'unit-change',slot:1,field:'flags',before:1,after:0}));
});
test('independent byte cap includes newline and prevents oversized input/raw fallback',()=>{
  const r=partial();let last=copy(r),exceeded=false;
  outer:for(const c of r.cases)for(const run of c.runs)for(let n=run.facts.length;n<256;n++) {
    run.facts.push({sequence:n+1,frame:130,kind:'census',faction:128,present:0,eligible:0});
    if(Buffer.byteLength(JSON.stringify(r))+1>REPORT_LIMIT){exceeded=true;break outer;}last=copy(r);
  }
  assert(exceeded);const out=serializeConditionScheduleReport(last);assert(Buffer.byteLength(out)>REPORT_LIMIT*.98);
  const exact=copy(last);let gap=REPORT_LIMIT-Buffer.byteLength(out);
  outer:for(const c of exact.cases)for(const run of c.runs)for(const [key,max]of [['instructions',500000000],['events',10000000]])while(run.counters[key]*10<=max&&gap>0){run.counters[key]*=10;gap--;}
  assert.equal(gap,0);const atCap=serializeConditionScheduleReport(exact);assert.equal(Buffer.byteLength(atCap),REPORT_LIMIT);assert.equal(inspectConditionScheduleReport(atCap+'\n').error,'byte-budget');
  assert.throws(()=>serializeConditionScheduleReport(r),e=>e.code==='byte-budget');
  assert.equal(inspectConditionScheduleReport(' '.repeat(REPORT_LIMIT+1)).error,'byte-budget');assert.equal(inspectConditionScheduleReport(out+'\n').error,'schema-invalid');
  assert.equal(inspectConditionScheduleReport(Buffer.from([0xff,0xfe])).error,'schema-invalid');assert.equal(inspectConditionScheduleReport(out.replace('"schemaVersion":1','"schemaVersion":1,"schemaVersion":1')).error,'schema-invalid');
});
test('bounds reject frame, instruction, event, fact, process and invocation overflow',()=>{
  for(const [key,value]of [['frames',10001],['instructions',500000001],['events',10000001],['lifetimes',65],['invocations',257]])reject(r=>r.cases[0].runs[0].counters[key]=value);
  const r=partial();const run=r.cases[0].runs[0];while(run.facts.length<257)run.facts.push({sequence:run.facts.length+1,frame:130,kind:'census',faction:128,present:0,eligible:0});assert.throws(()=>validateConditionScheduleReport(r));
});
test('path preflight permits only exact paths and ordinary files without creating output',async()=>{
  const root=await mkdtemp(join(tmpdir(),'condition-model-'));
  try {const input=resolve(root,REPORT_INPUT),output=resolve(root,REPORT_OUTPUT);await mkdir(resolve(input,'..'),{recursive:true});await mkdir(resolve(output,'..'));await writeFile(input,serializeConditionScheduleReport(fixture()));assert.equal(await validateReportPaths(root,input,output),true);await assert.rejects(()=>readFile(output));
    for(const [i,o]of [[input,output+'.raw'],[input+'/../condition-schedule-observations.json',output],[join(root,'input.json'),output]])await assert.rejects(validateReportPaths(root,i,o),e=>e.code==='path-invalid');
    await writeFile(join(root,'condition-schedule-report','raw.state'),'synthetic');await assert.rejects(validateReportPaths(root,input,output));
  } finally {await rm(root,{recursive:true,force:true});}
});
test('path preflight rejects file/component symlinks, directories, oversize and existing output',async()=>{
  for(const mode of ['input-symlink','parent-symlink','output-symlink','input-directory','oversize','output-exists']) {
    const root=await mkdtemp(join(tmpdir(),'condition-path-'));
    try {const input=resolve(root,REPORT_INPUT),output=resolve(root,REPORT_OUTPUT);await mkdir(resolve(input,'..'),{recursive:true});await mkdir(resolve(output,'..'));
      if(mode==='input-symlink'){await writeFile(join(root,'fake'),'{}');await symlink(join(root,'fake'),input);}else if(mode==='input-directory')await mkdir(input);else await writeFile(input,mode==='oversize'?' '.repeat(REPORT_LIMIT+1):'{}');
      if(mode==='parent-symlink'){await rm(join(root,'.local-reference'),{recursive:true});await mkdir(join(root,'elsewhere'));await symlink(join(root,'elsewhere'),join(root,'.local-reference'));}
      if(mode==='output-symlink'){await rm(resolve(output,'..'),{recursive:true});await mkdir(join(root,'elsewhere'));await symlink(join(root,'elsewhere'),resolve(output,'..'));}
      if(mode==='output-exists')await writeFile(output,'{}');
      await assert.rejects(validateReportPaths(root,input,output),e=>e.code===(mode==='oversize'?'byte-budget':'path-invalid'));
    } finally {await rm(root,{recursive:true,force:true});}
  }
});

test('origin graph rejects fake births, cycles, reversed lifetimes and late census labels',()=>{
  reject(r=>r.cases[3].runs[0].facts.find(f=>f.kind==='process-origin'&&f.token===2).origin='initial-census','origin-unresolved');
  reject(r=>r.cases[3].runs[0].facts.find(f=>f.kind==='process-origin'&&f.token===2).parent.token=2,'origin-unresolved');
  reject(r=>r.cases[3].runs[0].counters.lifetimes=1);
  const facts=[{sequence:1,frame:0,kind:'process-origin',token:1,origin:'initial-census',parent:{kind:'process',token:2}},{sequence:2,frame:0,kind:'process-origin',token:2,origin:'initial-census',parent:{kind:'root-tree',tree:0}}];
  validateFactStream(facts,{complete:true});facts[1].parent={kind:'process',token:1};assert.throws(()=>validateFactStream(facts),e=>e.code==='origin-unresolved');
});

test('frozen command stream retains holds and accounts for every idle frame',()=>{
  reject(r=>r.cases[0].runs[0].inputs.waits.pop(),'replay-mismatch');
  reject(r=>r.cases[0].runs[0].inputs.route[1].frame++,'replay-mismatch');
  reject(r=>r.cases[0].runs[0].terminal.control.selectFrames=2);
  reject(r=>r.cases[0].runs[0].equivalence.checkpointCount=100,'equivalence-mismatch');
});

test('review regression: post-build sequence has unconditional finite type and bounds',()=>{
  for(const value of [{raw:'/private/state'},'/private/state','12',null,-1,1000,NaN,Infinity])for(const status of ['complete','partial']){
    const r=status==='complete'?fixture():partial(),run=r.cases[3].runs[0];
    run.inputs.postBuild={key:'START',frames:1,before:{frame:250,faction:0,turn:2,lockedFrames:240},afterSequence:value,slot:2,hp:1,duration:2,dead:false,rng:copy(states[1])};
    assert.throws(()=>validateConditionScheduleReport(r));
  }
});
test('review regression: stable endpoint labels cannot move phase, queue or blockers into the interval',()=>{
  reject(r=>{const run=r.cases[0].runs[0];for(const f of run.facts)if(f.frame===6&&!(f.kind==='invoke'&&['phase-finalize','refresh'].includes(f.hook))&&f.kind!=='unit-change')f.frame=127;run.facts.sort((a,b)=>a.frame-b.frame);resequence(run.facts);});
  reject(r=>{const run=r.cases[0].runs[0],f=run.facts.find(f=>f.kind==='process-change'&&f.change==='sleep');f.after=2;},'unknown-blocker');
  reject(r=>r.cases[1].runs[0].terminal.stableFrom=7);
});
test('review regression: commit and early-death locks belong to the actual poison consumer',()=>{
  reject(r=>{for(const f of r.cases[1].runs[0].facts)if(f.kind==='invoke'&&f.hook==='poison-commit')f.process=null;},'queue-mismatch');
  reject(r=>{const run=r.cases[3].runs[0];const unrelated={sequence:2,frame:0,kind:'process-origin',token:2,origin:'initial-census',parent:{kind:'root-tree',tree:1}};for(const f of run.facts){if(f.kind==='process-origin'&&f.token===2)f.token=3;if(f.kind==='process-change'&&f.token===2)f.token=3;if(f.kind==='process-change'&&['lock','resumed'].includes(f.change)&&f.frame===7)f.token=2;if(f.kind==='process-origin'&&f.token===3)f.parent.token=2;}run.facts.splice(1,0,unrelated);resequence(run.facts);run.counters.lifetimes=3;});
});
test('review regression: recursive plain records, arrays and assignment fields reject active properties',()=>{
  for(const mutate of [r=>Object.setPrototypeOf(r.cases,{}),r=>Object.setPrototypeOf(r.cases[0].runs[0].inputs.route,Array.prototype.slice()),r=>Object.defineProperty(r.cases,'0',{get:()=>({}),enumerable:true}),r=>Object.setPrototypeOf(r.cases[1].runs[0].setup.assignments[0],{raw:'hidden'}),r=>r.cases[1].runs[0].setup.assignments[0].raw=undefined,r=>r.cases[1].runs[0].setup.assignments[0].before={toJSON:()=>1}])reject(mutate);
  class RawArray extends Array{};reject(r=>r.cases=new RawArray(...r.cases));
});
test('checkpoint identities reject duplicate, omitted, reordered and relabelled boundaries with unchanged count',()=>{
  reject(r=>r.cases[0].runs[0].checkpoints[1]=copy(r.cases[0].runs[0].checkpoints[0]),'equivalence-mismatch');
  reject(r=>r.cases[0].runs[0].checkpoints.find(c=>c.kind==='command-before').ordinal=54,'equivalence-mismatch');
  reject(r=>r.cases[1].runs[0].checkpoints.find(c=>c.kind==='seed-before').frame++,'equivalence-mismatch');
  reject(r=>{const c=r.cases[0].runs[0].checkpoints;[c[0],c[1]]=[c[1],c[0]];},'equivalence-mismatch');
  reject(r=>r.cases[0].runs[0].checkpoints.pop(),'equivalence-mismatch');
});
test('synthetic comparison derives three-arm equality from supplied core/savedata/RTC and rejects missing lengths',()=>{
  const arm=()=>({core:new Uint8Array([1,2]),savedata:new Uint8Array([3]),rtc:new Uint8Array([4])});
  const record=()=>({checkpoint:{kind:'baseline',frame:0},original:arm(),untraced:arm(),traced:arm()});
  assert.deepEqual(compareSyntheticCheckpoints([record()],[{kind:'baseline',frame:0}]).equivalence,{originalEqualsUntraced:true,originalEqualsTraced:true,untracedEqualsTraced:true,savedataCompared:true,rtcCompared:true,checkpointCount:1});
  for(const field of ['core','savedata','rtc']){const r=record();r.original[field][0]++;const e=compareSyntheticCheckpoints([r],[{kind:'baseline',frame:0}]).equivalence;assert.equal(e.originalEqualsUntraced,false);assert.equal(e.originalEqualsTraced,false);assert.equal(e.untracedEqualsTraced,true);assert(!JSON.stringify(compareSyntheticCheckpoints([r],[{kind:'baseline',frame:0}])).includes('core'));}
  for(const field of ['core','savedata','rtc']){const r=record();r.traced[field]=new Uint8Array([1,2,3]);assert.throws(()=>compareSyntheticCheckpoints([r],[{kind:'baseline',frame:0}]));delete r.traced[field];assert.throws(()=>compareSyntheticCheckpoints([r],[{kind:'baseline',frame:0}]));}
});

test('harmless completed same-process callbacks remain counted inside stable frames',()=>{
  const r=fixture();for(const run of r.cases[0].runs){const n=run.counters.invocations+1;const index=run.facts.length-2;run.facts.splice(index,0,{sequence:0,frame:50,kind:'invoke',hook:'proc-repeat',invocation:n,process:1,edge:'enter'},{sequence:0,frame:50,kind:'invoke',hook:'proc-repeat',invocation:n,process:1,edge:'return'});resequence(run.facts);run.terminal.control.selectSequence+=2;run.terminal.control.cancelSequence+=2;run.counters.invocations++;}validateConditionScheduleReport(r);
  const bad=copy(r);for(const f of bad.cases[0].runs[0].facts)if(f.kind==='invoke'&&f.hook==='proc-repeat')f.process=null;assert.throws(()=>validateConditionScheduleReport(bad));
});
test('comparison helper preserves same-frame causal order instead of sorting permutations',()=>{
  const required=[{kind:'command-after',frame:7,ordinal:1},{kind:'seed-before',frame:7},{kind:'seed-after',frame:7},{kind:'command-before',frame:7,ordinal:2}];
  const arm=()=>({core:new Uint8Array([1]),savedata:new Uint8Array([1]),rtc:new Uint8Array([1])});
  const records=required.map(checkpoint=>({checkpoint,original:arm(),untraced:arm(),traced:arm()}));compareSyntheticCheckpoints(records,required);
  [records[0],records[1]]=[records[1],records[0]];assert.throws(()=>compareSyntheticCheckpoints(records,required),e=>e.code==='equivalence-mismatch');
  const empty=copy(records);empty[0].original.rtc=new Uint8Array();assert.throws(()=>compareSyntheticCheckpoints(empty,required));
});

test('timed pre-input projections cannot invent a sustained lock from an asserted count',()=>{
  const r=fixture(),run=r.cases[3].runs[0];
  const q=run.facts.find(f=>f.kind==='queue-built'&&f.owner==='poison');
  run.inputs.postBuild={key:'START',frames:1,afterSequence:q.sequence,before:{frame:250,faction:0,turn:2,lockedFrames:240},slot:2,hp:1,duration:2,dead:false,rng:copy(states[1])};
  assert.throws(()=>validateConditionScheduleReport(r),e=>e.code==='phase-survival');
});

test('sparse arrays cannot conceal missing cases or facts behind compensating extra keys',()=>{
  for(const get of [r=>r.cases,r=>r.cases[0].runs,r=>r.cases[0].runs[0].facts,r=>r.cases[1].runs[0].setup.assignments,r=>r.cases[0].runs[0].checkpoints])reject(r=>{const a=get(r);delete a[a.length-1];a.extra=true;});
});
test('comparison inputs reject overridden every, typed-array subclasses and active containers',()=>{
  const arm=n=>({core:new Uint8Array([n]),savedata:new Uint8Array([1]),rtc:new Uint8Array([1])});
  const make=()=>({checkpoint:{kind:'baseline',frame:0},original:arm(1),untraced:arm(2),traced:arm(2)}),required=[{kind:'baseline',frame:0}];
  const r=make();r.original.core.every=()=>true;assert.throws(()=>compareSyntheticCheckpoints([r],required));
  class FakeBytes extends Uint8Array {every(){return true;}};const s=make();s.original.core=new FakeBytes([1]);assert.throws(()=>compareSyntheticCheckpoints([s],required));
  const records=[make()];delete records[0];records.extra=make();assert.throws(()=>compareSyntheticCheckpoints(records,required));
});
test('seed labels must match reconstructed unlocked player-turn-two state',()=>{
  reject(r=>{const run=r.cases[1].runs[0];run.seed.afterSequence=run.facts.find(f=>f.kind==='phase-change'&&f.afterFaction===64).sequence;run.seed.frame=6;},'seed-window');
  reject(r=>r.cases[1].runs[0].facts.find(f=>f.kind==='process-change'&&f.change==='lock').after=1,'seed-window');
  reject(r=>r.cases[1].runs[0].facts.find(f=>f.kind==='process-change'&&f.change==='sleep').after=1,'seed-window');
});

test('tail transfer into a builder invalidates shared storage without fabricating another invocation',()=>{
  const facts=[];const add=(kind,p)=>facts.push({sequence:facts.length+1,frame:0,kind,...p});
  add('process-origin',{token:1,origin:'initial-census',parent:{kind:'root-tree',tree:0}});
  add('invoke',{hook:'countdown',invocation:1,process:1,edge:'enter'});add('queue-built',{owner:'expiry',generation:1,entries:[]});add('invoke',{hook:'countdown',invocation:1,process:1,edge:'return'});add('queue-cursor',{owner:'expiry',generation:1,process:1,index:0});
  add('invoke',{hook:'proc-call',invocation:2,process:1,edge:'enter'});add('invoke',{hook:'proc-call',invocation:2,process:1,edge:'tail-transfer',targetHook:'terrain-build'});
  validateFactStream(facts);add('queue-cursor',{owner:'expiry',generation:1,process:1,index:0});assert.throws(()=>validateFactStream(facts),e=>e.code==='queue-mismatch');
});

test('backing buffers reject shadowed resizability and own accessors without invoking them',()=>{
  const required=[{kind:'baseline',frame:0}],arm=()=>({core:new Uint8Array([1]),savedata:new Uint8Array([1]),rtc:new Uint8Array([1])});
  const checkBuffer=buffer=>{const r={checkpoint:required[0],original:arm(),untraced:arm(),traced:arm()};r.original.core=new Uint8Array(buffer);assert.throws(()=>compareSyntheticCheckpoints([r],required),e=>e.code==='schema-invalid');};
  let reads=0;const getter=new ArrayBuffer(1);Object.defineProperty(getter,'resizable',{get(){reads++;return false;}});checkBuffer(getter);assert.equal(reads,0);
  const shadow=new ArrayBuffer(1);Object.defineProperty(shadow,'resizable',{value:false});checkBuffer(shadow);
  const extra=new ArrayBuffer(1);Object.defineProperty(extra,Symbol('private'),{get(){reads++;return false;}});checkBuffer(extra);assert.equal(reads,0);
  if(Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'resizable')?.get){
    checkBuffer(new ArrayBuffer(1,{maxByteLength:2}));
    const resizable=new ArrayBuffer(1,{maxByteLength:2});Object.defineProperty(resizable,'resizable',{value:false});checkBuffer(resizable);
  }
});

const lifetimeFacts = (...payloads) => payloads.map((p, n) => ({ sequence: n + 1, frame: 0, ...p }));
const lifetimeOrigin = (token, parent = { kind: 'root-tree', tree: 0 }) => ({ kind: 'process-origin', token, origin: 'initial-census', parent });
const lifetimeInvoke = (hook, invocation, process, edge) => ({ kind: 'invoke', hook, invocation, process, edge });
const lifetimeEnd = token => ({ kind: 'process-change', token, change: 'ended' });
const lifetimeLock = (token, before, after) => ({ kind: 'process-change', token, change: 'lock', before, after });
function endedReportPrefix(hook = 'terrain-init') {
  return lifetimeFacts(lifetimeOrigin(1), lifetimeInvoke(hook, 1, 1, 'enter'), lifetimeEnd(1));
}
function appendLifetime(facts, ...payloads) { return lifetimeFacts(...facts, ...payloads).map((f, n) => ({ ...f, sequence: n + 1 })); }

test('Package A report: ended invocations remain open in prefixes and close only by matching retained tokens', () => {
  const prefix = endedReportPrefix();
  assert.equal(validateFactStream(prefix).processes.get(1).ended, true);
  assert.deepEqual(validateFactStream(prefix).stack, [1]);
  assert.throws(() => validateFactStream(prefix, { complete: true }), e => e.code === 'invocation-mismatch');
  const facts = appendLifetime(prefix, lifetimeInvoke('terrain-init', 1, 1, 'return'));
  const model = validateFactStream(facts, { complete: true });
  assert.deepEqual(model.stack, []); assert.equal(model.completed.length, 1);
  for (const tail of [lifetimeInvoke('terrain-init', 1, 1, 'return'), lifetimeInvoke('terrain-init', 2, 1, 'return'), lifetimeInvoke('terrain-init', 1, null, 'return')]) {
    const invalid = tail.invocation === 1 && tail.process === 1 ? appendLifetime(facts, tail) : appendLifetime(prefix, tail);
    for (const complete of [false, true]) assert.throws(() => validateFactStream(invalid, { complete }), e => e.code === 'invocation-mismatch');
  }
});

test('Package A report: ended child teardown admits one separately witnessed parent decrement before return', () => {
  const prefix = lifetimeFacts(lifetimeOrigin(1), lifetimeOrigin(2, { kind: 'process', token: 1 }), lifetimeLock(1, 2, 2), lifetimeInvoke('teardown', 1, 2, 'enter'), lifetimeEnd(2));
  const facts = appendLifetime(prefix, lifetimeLock(1, 2, 1), lifetimeInvoke('teardown', 1, 2, 'return'));
  const model = validateFactStream(facts, { complete: true });
  assert.equal(model.processes.get(1).lock, 1);
  for (const invalid of [appendLifetime(prefix, lifetimeLock(1, 2, 0)), appendLifetime(prefix, lifetimeLock(1, 2, 3)), appendLifetime(prefix, lifetimeLock(1, 2, 1), lifetimeLock(1, 1, 0))])
    assert.throws(() => validateFactStream(invalid), e => e.code === 'unknown-blocker');
});

test('Package A report: current ended frames reject entry, tail, null disguises and every semantic fact', () => {
  const forbidden = [
    lifetimeInvoke('proc-call', 2, 1, 'enter'), lifetimeInvoke('proc-call', 2, null, 'enter'),
    { ...lifetimeInvoke('terrain-init', 1, 1, 'tail-transfer'), targetHook: 'proc-call' },
    { kind: 'process-origin', token: 2, origin: 'witnessed', parent: { kind: 'root-tree', tree: 0 } },
    lifetimeEnd(1), { kind: 'process-change', token: 1, change: 'resumed', hook: 'terrain-init' },
    { kind: 'process-change', token: 1, change: 'sleep', before: 0, after: 0 },
    { kind: 'queue-built', owner: 'terrain', generation: 1, entries: [] },
    { kind: 'queue-cursor', owner: 'terrain', generation: 1, process: 1, index: 0 },
    ...Object.entries({ hp: [1, 0], status: [1, 0], duration: [1, 0], dead: [false, true], present: [true, false], ended: [true, false], moved: [true, false], hidden: [false, true] }).map(([field, [before, after]]) => ({ kind: 'unit-change', slot: 1, field, before, after })),
    { kind: 'phase-change', beforeFaction: 0, afterFaction: 128, beforeTurn: 1, afterTurn: 1 },
    { kind: 'poison-rng', invocation: 1, ordinal: 1, before: seed, after: states[0], returned: states[0][0] },
    { kind: 'loss-record', slot: 1, selection: 'flag65' }, { kind: 'loss-flag', before: false, after: true },
    { kind: 'loss-request', event: 'required-loss', slot: 1 }, { kind: 'census', faction: 0, present: 4, eligible: 4 },
  ];
  for (const payload of forbidden) for (const complete of [false, true])
    assert.throws(() => validateFactStream(appendLifetime(endedReportPrefix(), payload), { complete }), e => e.code === 'origin-unresolved');
});

test('Package A report: a live outer hook cannot lend its authorization to the ended current frame', () => {
  for (const [hook, payload] of [
    ['spawn', { kind: 'process-origin', token: 3, origin: 'witnessed', parent: { kind: 'process', token: 1 } }],
    ['terrain-build', { kind: 'queue-built', owner: 'terrain', generation: 1, entries: [] }],
    ['refresh', { kind: 'unit-change', slot: 1, field: 'ended', before: true, after: false }],
    ['phase-transition', { kind: 'phase-change', beforeFaction: 0, afterFaction: 128, beforeTurn: 1, afterTurn: 1 }],
    ['death-event', { kind: 'loss-record', slot: 1, selection: 'flag65' }],
    ['set-loss-flag', { kind: 'loss-flag', before: false, after: true }],
    ['request-event', { kind: 'loss-request', event: 'required-loss', slot: null }],
  ]) {
    const prefix = lifetimeFacts(lifetimeOrigin(1), lifetimeOrigin(2), lifetimeInvoke(hook, 1, 1, 'enter'), lifetimeInvoke('proc-call', 2, 2, 'enter'), lifetimeEnd(2));
    assert.throws(() => validateFactStream(appendLifetime(prefix, payload)), e => e.code === 'origin-unresolved');
  }
});

test('Package A report: ended outer hooks cannot authorize live already-open nested work', () => {
  for (const [hook, payload, code] of [
    ['terrain-build', { kind: 'queue-built', owner: 'terrain', generation: 1, entries: [] }, 'queue-mismatch'],
    ['refresh', { kind: 'unit-change', slot: 1, field: 'ended', before: true, after: false }, 'invocation-mismatch'],
    ['phase-transition', { kind: 'phase-change', beforeFaction: 0, afterFaction: 128, beforeTurn: 1, afterTurn: 1 }, 'invocation-mismatch'],
    ['death-event', { kind: 'loss-record', slot: 1, selection: 'flag65' }, 'invocation-mismatch'],
    ['set-loss-flag', { kind: 'loss-flag', before: false, after: true }, 'invocation-mismatch'],
    ['request-event', { kind: 'loss-request', event: 'required-loss', slot: null }, 'invocation-mismatch'],
    ['poison-build', { kind: 'poison-rng', invocation: 2, ordinal: 1, before: seed, after: states[0], returned: states[0][0] }, 'rng-mismatch'],
  ]) {
    const prefix = lifetimeFacts(lifetimeOrigin(1), lifetimeOrigin(2), lifetimeInvoke(hook, 1, 1, 'enter'), lifetimeInvoke(hook === 'poison-build' ? 'next-rn' : 'proc-call', 2, 2, 'enter'), lifetimeEnd(1));
    validateFactStream(prefix);
    assert.throws(() => validateFactStream(appendLifetime(prefix, payload)), e => e.code === code);
  }
});

test('Package A report: retained child identity rejects missing, wrong, dead and duplicate parent releases', () => {
  const prefix = lifetimeFacts(lifetimeOrigin(1), lifetimeOrigin(2, { kind: 'process', token: 1 }), lifetimeOrigin(3), lifetimeLock(1, 2, 2), lifetimeLock(3, 2, 2), lifetimeInvoke('teardown', 1, 2, 'enter'), lifetimeEnd(2));
  for (const payloads of [[lifetimeLock(3, 2, 1)], [lifetimeLock(1, 1, 0)], [lifetimeLock(1, 2, 2)], [lifetimeLock(1, 2, 1), lifetimeLock(1, 1, 0)]])
    assert.throws(() => validateFactStream(appendLifetime(prefix, ...payloads)), e => e.code === 'unknown-blocker');
  const unknown = prefix.filter(f => !(f.kind === 'process-change' && f.token === 1)); resequence(unknown);
  assert.throws(() => validateFactStream(appendLifetime(unknown, lifetimeLock(1, 2, 1))), e => e.code === 'unknown-blocker');
  const dead = prefix.slice(); dead.splice(5, 0, { frame: 0, ...lifetimeEnd(1) }); resequence(dead);
  assert.throws(() => validateFactStream(appendLifetime(dead, lifetimeLock(1, 2, 1))), e => e.code === 'unknown-blocker');
  const notTeardown = copy(prefix); notTeardown.find(f => f.kind === 'invoke').hook = 'proc-call';
  assert.throws(() => validateFactStream(appendLifetime(notTeardown, lifetimeLock(1, 2, 1))), e => e.code === 'unknown-blocker');
});

test('Package A report: end neither drains a queue nor supplies required-loss termination', () => {
  const facts = lifetimeFacts(lifetimeOrigin(1), lifetimeInvoke('poison-build', 1, 1, 'enter'),
    { kind: 'queue-built', owner: 'poison', generation: 1, entries: [{ slot: 1, kind: 'poison', amount: 1 }] },
    lifetimeInvoke('poison-build', 1, 1, 'return'), { kind: 'queue-cursor', owner: 'poison', generation: 1, process: 1, index: 0 },
    lifetimeInvoke('poison-init', 2, 1, 'enter'), lifetimeEnd(1), lifetimeInvoke('poison-init', 2, 1, 'return'));
  const m = validateFactStream(facts, { complete: true });
  assert.equal(m.activeQueue.drained, false); assert.equal(m.activeQueue.index, 0);
  assert.equal(m.lossRequest, null);
  assert.throws(() => validateFactStream(appendLifetime(facts, { kind: 'queue-cursor', owner: 'poison', generation: 1, process: 1, index: 1 })), e => e.code === 'origin-unresolved');
  // Complete run validation still requires positive drain despite all CPU
  // frames closing and a previously valid required-loss attribution.
  reject(r => { const run = r.cases[4].runs[0]; const n = run.facts.findIndex(f => f.kind === 'queue-cursor' && f.owner === 'poison' && f.index === 2); run.facts[n] = { sequence: n + 1, frame: 7, ...lifetimeEnd(1) }; }, 'terminal-incomplete');
});

test('Package A report: a retained ended token never accepts new work after its last return', () => {
  const closed = appendLifetime(endedReportPrefix(), lifetimeInvoke('terrain-init', 1, 1, 'return'));
  for (const payload of [lifetimeInvoke('terrain-init', 2, 1, 'enter'), lifetimeEnd(1), lifetimeLock(1, 0, 1),
    { kind: 'process-origin', token: 2, origin: 'witnessed', parent: { kind: 'process', token: 1 } }])
    assert.throws(() => validateFactStream(appendLifetime(closed, payload)), e => e.code === 'origin-unresolved');
  const abnormal = appendLifetime(endedReportPrefix(), lifetimeInvoke('terrain-init', 1, 1, 'abnormal-exit'));
  assert.deepEqual(validateFactStream(abnormal, { complete: true }).completed, []);
});

test('Package A report: resumed work needs its own live hook and cleared sleep, not just zero lock', () => {
  const prefix = lifetimeFacts(lifetimeOrigin(1), lifetimeLock(1, 0, 0), lifetimeInvoke('proc-repeat', 1, 1, 'enter'), lifetimeInvoke('proc-call', 2, 1, 'enter'));
  assert.throws(() => validateFactStream(appendLifetime(prefix, { kind: 'process-change', token: 1, change: 'resumed', hook: 'proc-repeat' })), e => e.code === 'unknown-blocker');
  const asleep = appendLifetime(prefix, { kind: 'process-change', token: 1, change: 'sleep', before: 0, after: 1 });
  assert.throws(() => validateFactStream(appendLifetime(asleep, { kind: 'process-change', token: 1, change: 'resumed', hook: 'proc-call' })), e => e.code === 'unknown-blocker');
});

test('Package A report: sixteen ended process records remain charged after all invocations close', () => {
  const origins = Array.from({ length: 16 }, (_, n) => lifetimeOrigin(n + 1));
  const payloads = [...origins];
  for (let token = 1; token <= 16; token++) payloads.push(lifetimeInvoke('teardown', token, token, 'enter'), lifetimeEnd(token), lifetimeInvoke('teardown', token, token, 'return'));
  const facts = lifetimeFacts(...payloads); const m = validateFactStream(facts, { complete: true });
  assert.equal(m.processes.size, 16); assert.equal(m.completed.length, 16); assert([...m.processes.values()].every(p => p.ended));
  const extra = lifetimeFacts(...origins, lifetimeOrigin(17), ...payloads.slice(16));
  assert.throws(() => validateFactStream(extra), e => e.code === 'process-budget');
  assert.throws(() => validateFactStream(appendLifetime(facts, lifetimeInvoke('spawn', 17, null, 'enter'), { kind: 'process-origin', token: 17, origin: 'witnessed', parent: { kind: 'root-tree', tree: 0 } })), e => e.code === 'process-budget');
});

test('Package A report: end with pending unwind cannot cross seed or stable terminal boundaries', () => {
  reject(r => {
    const run = r.cases[1].runs[0]; const at = run.seed.afterSequence;
    run.facts.splice(at, 0, { frame: 7, ...lifetimeInvoke('proc-call', run.counters.invocations + 1, 1, 'enter') }, { frame: 7, ...lifetimeEnd(1) });
    resequence(run.facts); run.seed.afterSequence += 2; run.counters.invocations++;
  });
  reject(r => {
    const run = r.cases[0].runs[0]; const at = run.facts.length - 2, invocation = run.counters.invocations + 1;
    run.facts.splice(at, 0, { frame: 7, ...lifetimeInvoke('proc-repeat', invocation, 1, 'enter') }, { frame: 7, ...lifetimeEnd(1) });
    run.counters.invocations++; resequence(run.facts); run.terminal.control.selectSequence += 2; run.terminal.control.cancelSequence += 2;
  });
});
