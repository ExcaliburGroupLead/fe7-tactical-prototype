// Synthetic-only P1 model. No reader, driver, publisher, source bytes or runtime imports.
import { lstat, readdir } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';

export const REPORT_LIMIT = 192 * 1024;
export const REPORT_INPUT = '.local-reference/fe7-us/condition-schedule-observations.json';
export const REPORT_OUTPUT = 'condition-schedule-report/fe7-condition-schedule-observations.json';
export const CASES = Object.freeze(['control-phase-cycle', 'mixed-order', 'terrain-per-unit', 'early-lethal-later-survivor', 'required-lethal-later-target']);
export const HOOKS = Object.freeze(['phase-finalize','refresh','phase-transition','phase-dispatch','countdown','expiry-init','expiry-clear','expiry-advance','terrain-init','terrain-build','terrain-commit','poison-init','poison-build','death-predict','poison-commit','next-rn','condition-hp','kill-unit','death-event','set-loss-flag','loss-check','loss-trigger','request-event','spawn','spawn-linked','spawn-locking','teardown','proc-traverse','proc-dispatch','proc-call','proc-repeat','proc-child-block','proc-wait-existing','proc-sleep']);
export const ERRORS = Object.freeze(['pin-mismatch','fixture-invalid','phase-survival','seed-window','source-anchor','anchor-condition','step-uncertain','invocation-mismatch','origin-unresolved','unknown-blocker','invalid-read','queue-mismatch','rng-mismatch','terminal-incomplete','replay-mismatch','equivalence-mismatch','savedata-mismatch','rtc-mismatch','padding-unsupported','event-budget','instruction-budget','frame-budget','fact-budget','process-budget','invocation-budget','byte-budget','deadline','schema-invalid','path-invalid']);
export const LIMITS = Object.freeze({frames:10000,facts:256,processes:16,lifetimes:64,invocations:256,depth:8,queue:8,generations:8,instructions:500000000,events:10000000});
export const SOURCE_MODEL = Object.freeze({design:'24283957b93c27ee365c03119e426f061d493c38',mgba:'26b7884bc25a5933960f3cdcd98bac1ae14d42e2',fe7:'5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b',originalDriverBlob:'9c08ae6421dbf576212fe9a7ad76a5c0f33b5f69'});
export class WitnessValidationError extends Error { constructor(code) { super(ERRORS.includes(code) ? code : 'schema-invalid'); this.name='WitnessValidationError'; this.code=this.message; } }
function plainData(value, seen=new Set(), depth=0) {
  check(depth<=32);
  if(value===null||typeof value==='boolean'||typeof value==='string')return;
  if(typeof value==='number'){check(Number.isFinite(value));return;}
  check(typeof value==='object'&&!seen.has(value));seen.add(value);
  const list=Array.isArray(value);check(Object.getPrototypeOf(value)===(list?Array.prototype:Object.prototype));
  const keys=Reflect.ownKeys(value);if(list)check(keys.length===value.length+1&&Object.hasOwn(value,'length')&&Array.from({length:value.length},(_,n)=>String(n)).every(k=>Object.hasOwn(value,k)));
  for(const key of keys){check(typeof key==='string');if(list&&key==='length')continue;const d=Object.getOwnPropertyDescriptor(value,key);check(d&&d.enumerable&&Object.hasOwn(d,'value')&&!Object.hasOwn(d,'get')&&!Object.hasOwn(d,'set'));plainData(d.value,seen,depth+1);}
  seen.delete(value);
}
const fail = (code='schema-invalid') => { throw new WitnessValidationError(code); };
const check = (v, code) => { if (!v) fail(code); };
const exact = (v, keys) => { check(v && Object.getPrototypeOf(v) === Object.prototype); check(Reflect.ownKeys(v).length === keys.length && keys.every(k=>Object.hasOwn(v,k))); for(const k of keys) check(Object.getOwnPropertyDescriptor(v,k)?.get === undefined); };
const int = (v, max=255, min=0) => check(Number.isSafeInteger(v) && v>=min && v<=max);
const bool = v => check(typeof v === 'boolean');
const one = (v, values) => check(values.includes(v));
const array = (v,max,fn) => { check(Array.isArray(v)&&Object.getPrototypeOf(v)===Array.prototype&&v.length<=max&&Reflect.ownKeys(v).length===v.length+1);for(let n=0;n<v.length;n++){const d=Object.getOwnPropertyDescriptor(v,String(n));check(d&&d.enumerable&&Object.hasOwn(d,'value'));fn(d.value,n);} };
const eq = (a,b,code='schema-invalid') => check(JSON.stringify(a)===JSON.stringify(b),code);
const rng = v => { array(v,3,n=>int(n,65535)); check(v.length===3); };
const token = v => int(v,64,1);
const slot = v => int(v,4,1);
const faction = v => one(v,[0,64,128]);
const common = ['sequence','frame','kind'];
const fields = {hp:[0,127],status:[0,15],duration:[0,15],ended:null,moved:null,dead:null,hidden:null,present:null};
const owners = ['expiry','terrain','poison'];
const ownerHook = {expiry:'countdown',terrain:'terrain-build',poison:'poison-build'};
export function validateFact(f) {
  plainData(f);
  int(f?.sequence,256,1); int(f?.frame,10000);
  let keys;
  switch(f.kind) {
    case 'invoke':
      keys=['hook','invocation','process','edge']; one(f.hook,HOOKS); int(f.invocation,256,1); if(f.process!==null)token(f.process);
      one(f.edge,['enter','return','tail-transfer','abnormal-exit']);
      if(f.edge==='tail-transfer') { keys.push('targetHook'); one(f.targetHook,HOOKS); } break;
    case 'queue-built':
      keys=['owner','generation','entries']; one(f.owner,owners); int(f.generation,8,1);
      array(f.entries,8,e=> {exact(e,['slot','kind','amount']);slot(e.slot);one(e.kind,f.owner==='terrain'?['heal','cure']:[f.owner]);
        if(e.kind==='expiry')check(e.amount===0);if(e.kind==='cure')check(e.amount===-1);if(e.kind==='heal')int(e.amount,127);if(e.kind==='poison')int(e.amount,3,1);});break;
    case 'queue-cursor': keys=['owner','generation','process','index'];one(f.owner,owners);int(f.generation,8,1);token(f.process);int(f.index,8);break;
    case 'unit-change':
      keys=['slot','field','before','after'];slot(f.slot);one(f.field,Object.keys(fields));
      if(fields[f.field]) {int(f.before,fields[f.field][1]);int(f.after,fields[f.field][1]);} else {bool(f.before);bool(f.after);}break;
    case 'phase-change':keys=['beforeFaction','afterFaction','beforeTurn','afterTurn'];faction(f.beforeFaction);faction(f.afterFaction);int(f.beforeTurn,999,1);int(f.afterTurn,999,1);break;
    case 'poison-rng':keys=['invocation','ordinal','before','after','returned'];int(f.invocation,256,1);int(f.ordinal,8,1);rng(f.before);rng(f.after);int(f.returned,65535);break;
    case 'process-origin':
      keys=['token','origin','parent'];token(f.token);one(f.origin,['initial-census','witnessed','unresolved']);
      one(f.parent?.kind,['root-tree','process','unresolved']);
      if(f.parent.kind==='root-tree'){exact(f.parent,['kind','tree']);int(f.parent.tree,7);}else if(f.parent.kind==='process'){exact(f.parent,['kind','token']);token(f.parent.token);}else exact(f.parent,['kind']);break;
    case 'process-change':
      keys=['token','change'];token(f.token);one(f.change,['ended','lock','sleep','resumed']);
      if(['lock','sleep'].includes(f.change)) {keys.push('before','after');int(f.before,f.change==='lock'?255:32767,f.change==='lock'?0:-32768);int(f.after,f.change==='lock'?255:32767,f.change==='lock'?0:-32768);}
      if(f.change==='resumed'){keys.push('hook');one(f.hook,HOOKS);}break;
    case 'loss-record':keys=['slot','selection'];slot(f.slot);one(f.selection,['none','flag65','other']);break;
    case 'loss-flag':keys=['before','after'];bool(f.before);bool(f.after);break;
    case 'loss-request':keys=['event','slot'];check(f.event==='required-loss');if(f.slot!==null)slot(f.slot);break;
    case 'census':keys=['faction','present','eligible'];faction(f.faction);int(f.present,63);int(f.eligible,63);check(f.eligible<=f.present);break;
    default:fail();
  }
  exact(f,[...common,...keys]); return f;
}

// This is a model of a report boundary, not a ROM/baseline reader. Fixture
// anchors below must be independently supplied by a later reviewed reader.
const unitKeys=['slot','character','class','item','x','y','maxHp','hpBonus','hp','status','duration','terrain','ended','moved','dead','hidden','present','deployed','rescue','barrier','torch'];
function unit(u) {
  exact(u,unitKeys);slot(u.slot);for(const k of ['character','class','item','x','y'])int(u[k]);int(u.maxHp,127,6);check(u.hpBonus===0,'fixture-invalid');int(u.hp,u.maxHp);
  int(u.status,15);int(u.duration,15);exact(u.terrain,['id','healPercent','curesStatus']);int(u.terrain.id,64);int(u.terrain.healPercent,100);bool(u.terrain.curesStatus);
  for(const k of ['ended','moved','dead','hidden','present','deployed'])bool(u[k]);check(u.rescue===0 && u.barrier===0 && u.torch===0,'fixture-invalid');
}
function units(v) {array(v,4,unit);check(v.length===4);v.forEach((u,i)=>check(u.slot===i+1));check(new Set(v.map(u=>`${u.x},${u.y}`)).size===4,'fixture-invalid');}
const clone = v => JSON.parse(JSON.stringify(v));
export function expectedSetup(id,before,healing) {
  one(id,CASES);units(before);exact(healing,['id','healPercent','curesStatus']);int(healing.id,64,2);check(healing.healPercent===10 && healing.curesStatus===true,'fixture-invalid');
  const after=clone(before), assignments=[];
  for(const u of before)check(u.hp>0 && !u.dead && !u.hidden && u.present && u.deployed && u.status===0 && u.duration===0,'fixture-invalid');
  const assign=(slot,field,value)=>{const u=after[slot-1], old=clone(u[field]);assignments.push({slot,field,before:old,after:clone(value),written:JSON.stringify(old)!==JSON.stringify(value)});u[field]=clone(value);};
  const status=(n,d)=>{assign(n,'status',d?1:0);assign(n,'duration',d);};
  const plain={id:1,healPercent:0,curesStatus:false};
  if(id!=='control-phase-cycle')for(const u of before)assign(u.slot,'terrain',plain);
  if(id==='mixed-order') {
    for(const n of [1,2]){check(after[n-1].hp>=4,'fixture-invalid');status(n,3);}status(3,1);status(4,3);assign(4,'hp',after[3].maxHp-5);assign(4,'terrain',healing);
  } else if(id==='terrain-per-unit') {
    for(const n of [1,2,3]){status(n,3);assign(n,'hp',after[n-1].maxHp-(n===3?0:5));assign(n,'terrain',healing);}status(4,0);assign(4,'hp',after[3].maxHp-5);
  } else if(id.includes('lethal')) {
    const a=id==='early-lethal-later-survivor'?2:1;
    status(a,3);assign(a,'hp',1);status(a+1,3);assign(a+1,'hp',4);
  }
  return {after,assignments};
}
function validateSetup(id,s) {
  exact(s,['before','after','healing','assignments']);units(s.before);units(s.after);
  array(s.assignments,32,a=>{exact(a,['slot','field','before','after','written']);slot(a.slot);one(a.field,['hp','status','duration','terrain']);bool(a.written);for(const v of [a.before,a.after]){if(a.field==='terrain'){exact(v,['id','healPercent','curesStatus']);int(v.id,64);int(v.healPercent,100);bool(v.curesStatus);}else int(v,a.field==='hp'?127:15);}});
  const expected=expectedSetup(id,s.before,s.healing);eq(s.after,expected.after,'fixture-invalid');eq(s.assignments,expected.assignments,'fixture-invalid');
}
const seeded = id => ['mixed-order','early-lethal-later-survivor','required-lethal-later-target'].includes(id);
const SEED=[32,0,21846];
const DRAW_STATES=[[43693,32,0],[1365,43693,32]];
function inputProjection(v) {exact(v,['frame','faction','turn','lockedFrames']);int(v.frame,10000);faction(v.faction);int(v.turn,999,1);int(v.lockedFrames,10000);}
function validateInputs(id,r) {
  const i=r.inputs;exact(i,['cursor','route','continuations','postBuild','waits']);eq(i.cursor,{x:0,y:0});
  array(i.route,6,c=>{exact(c,['key','frame','frames']);one(c.key,['A','DOWN']);int(c.frame,10000);int(c.frames,120,1);});eq(i.route.map(c=>c.key),['A','DOWN','DOWN','DOWN','DOWN','A']);
  let last=-240;
  array(i.continuations,13,(c,n)=>{exact(c,['key','frames','afterSequence','before']);int(c.frames,120,1);int(c.afterSequence,r.facts.length);check(c.key===(n===12?'START':'A'),'phase-survival');inputProjection(c.before);check(c.before.faction===0 && c.before.turn===2 && c.before.lockedFrames>=240 && c.before.frame>=last+240,'phase-survival');last=c.before.frame;});
  if(i.postBuild!==null) {
    check(id.includes('lethal'),'fixture-invalid');exact(i.postBuild,['key','frames','before','afterSequence','slot','hp','duration','dead','rng']);int(i.postBuild.afterSequence,r.facts.length);check(i.postBuild.key==='START');int(i.postBuild.frames,120,1);inputProjection(i.postBuild.before);
    check(i.postBuild.before.faction===0 && i.postBuild.before.turn===2 && i.postBuild.before.lockedFrames>=240,'phase-survival');check(i.postBuild.slot===(id==='early-lethal-later-survivor'?2:1) && i.postBuild.hp===1 && i.postBuild.duration===2 && i.postBuild.dead===false,'phase-survival');eq(i.postBuild.rng,DRAW_STATES[1],'rng-mismatch');
  }
  array(i.waits,32,w=>{exact(w,['frame','frames']);int(w.frame,10000);int(w.frames,10000);});
  if(r.seed!==null) {check(seeded(id),'seed-window');exact(r.seed,['frame','afterSequence','before','after','faction','turn','locked','unitsBefore','unitsAfter']);int(r.seed.frame,10000);rng(r.seed.before);eq(r.seed.after,SEED,'rng-mismatch');check(r.seed.faction===0&&r.seed.turn===2&&r.seed.locked===false,'seed-window');units(r.seed.unitsBefore);units(r.seed.unitsAfter);for(let n=0;n<4;n++)for(const field of ['hp','status','duration'])check(r.seed.unitsBefore[n][field]===r.setup.after[n][field],'phase-survival');eq(r.seed.unitsAfter,r.seed.unitsBefore,'seed-window');}
}

export function validateFactStream(facts,{initialUnits=null, complete=false}={}) {
  plainData(facts);if(initialUnits!==null){plainData(initialUnits);units(initialUnits);}
  array(facts,256,validateFact);
  const state=initialUnits===null?null:clone(initialUnits), processes=new Map(), invocations=new Map(), stack=[], completed=[], built=[], committed=[], rngFacts=[], lossRecords=new Map();
  const origins=new Map(), parentReleased=new Set();let lastToken=0;let censusClosed=false;
  for(const f of facts){if(f.kind!=='process-origin')censusClosed=true;else if(f.origin==='initial-census')check(!censusClosed,'origin-unresolved');}
  for(const f of facts.filter(f=>f.kind==='process-origin')){check(f.token>lastToken&&!origins.has(f.token),'origin-unresolved');lastToken=f.token;origins.set(f.token,f);if(f.origin==='initial-census')check(f.frame===0,'origin-unresolved');}
  for(const origin of origins.values()){const seen=new Set();let node=origin;while(node){check(!seen.has(node.token),'origin-unresolved');seen.add(node.token);if(node.parent.kind!=='process')break;node=origins.get(node.parent.token);check(node,'origin-unresolved');}}
  const generations={expiry:0,terrain:0,poison:0};let activeQueue=null, invocationCount=0, lastFrame=0, phase=null, flag=false, lossRequest=null;
  const liveInvocation=a=>a && (a.process===null || !processes.get(a.process)?.ended);
  const currentInvocation=()=>invocations.get(stack.at(-1));
  const hasHook=h=>liveInvocation(currentInvocation()) && stack.some(n=>{const a=invocations.get(n);return a.hook===h && liveInvocation(a);});
  for(let n=0;n<facts.length;n++) {
    const f=facts[n];check(f.sequence===n+1 && f.frame>=lastFrame);lastFrame=f.frame;
    const actor=currentInvocation(), ended=actor?.process===null?null:processes.get(actor?.process);
    if(ended?.ended && !(f.kind==='invoke' && ['return','abnormal-exit'].includes(f.edge))) {
      check(f.kind==='process-change' && f.change==='lock','origin-unresolved');
      const parent=ended.parent.kind==='process'?processes.get(ended.parent.token):null;
      check(actor.hook==='teardown' && parent && !parent.ended && f.token===parent.token && !parentReleased.has(ended.token) &&
        parent.lock!==null && parent.lock===f.before && f.before>0 && f.after===f.before-1,'unknown-blocker');
      parentReleased.add(ended.token);
    }
    if(f.kind==='process-origin') {
      check(!processes.has(f.token) && processes.size<16,'process-budget');
      if(f.parent.kind==='process')check((processes.has(f.parent.token)&&!processes.get(f.parent.token).ended)||(f.origin==='initial-census'&&origins.get(f.parent.token)?.origin==='initial-census'),'origin-unresolved');
      if(f.origin==='witnessed')check(['spawn','spawn-linked','spawn-locking'].some(hasHook),'origin-unresolved');
      if(complete)check(f.origin!=='unresolved'&&f.parent.kind!=='unresolved','origin-unresolved');
      processes.set(f.token,{...f,ended:false,lock:null,sleep:null});
    } else if(f.kind==='invoke') {
      if(f.process!==null)check(processes.has(f.process),'origin-unresolved');
      if(['enter','tail-transfer'].includes(f.edge) && f.process!==null)check(!processes.get(f.process).ended,'origin-unresolved');
      if(f.edge==='enter') {if(Object.values(ownerHook).includes(f.hook))activeQueue=null;check(f.invocation===++invocationCount && stack.length<8,'invocation-mismatch');invocations.set(f.invocation,{...f,enter:f.sequence});stack.push(f.invocation);}
      else {
        const a=invocations.get(f.invocation);check(a && stack.at(-1)===f.invocation && a.hook===f.hook&&a.process===f.process,'invocation-mismatch');
        if(f.edge==='tail-transfer') {if(Object.values(ownerHook).includes(f.targetHook))activeQueue=null;a.hook=f.targetHook;a.tail=true;} else {stack.pop();a.exit=f.edge;a.return=f.sequence;if(f.edge==='return')completed.push({...a});}
      }
    } else if(f.kind==='queue-built') {
      check(hasHook(ownerHook[f.owner]),'queue-mismatch');check(f.generation===generations[f.owner]+1,'queue-mismatch');generations[f.owner]=f.generation;
      // The target-list buffer is shared: no per-owner retained current queue.
      activeQueue={...f,index:null,process:null,changes:[],drained:false};built.push(activeQueue);
    } else if(f.kind==='queue-cursor') {
      check(activeQueue && activeQueue.owner===f.owner&&activeQueue.generation===f.generation,'queue-mismatch');check(processes.has(f.process)&&!processes.get(f.process).ended,'origin-unresolved');
      check(f.index<=activeQueue.entries.length,'queue-mismatch');
      if(activeQueue.index===null)check(f.index===0,'queue-mismatch');else {
        check(f.process===activeQueue.process && f.index>=activeQueue.index && f.index<=activeQueue.index+1,'queue-mismatch');
        if(f.index===activeQueue.index+1) {const entry=activeQueue.entries[activeQueue.index];check(activeQueue.changes.some(c=>c.slot===entry.slot && (entry.kind==='heal'||entry.kind==='poison'?c.field==='hp':c.field==='status'&&c.after===0)),'queue-mismatch');activeQueue.changes=[];}
      }
      activeQueue.index=f.index;activeQueue.process=f.process;activeQueue.drained=f.index===activeQueue.entries.length;
    } else if(f.kind==='unit-change') {
      if(state){check(state[f.slot-1][f.field]===f.before,'fixture-invalid');state[f.slot-1][f.field]=f.after;}
      if(['hp','status'].includes(f.field) && f.before!==f.after) {
        if(f.field==='hp'||f.after===0){check(activeQueue && activeQueue.index!==null && activeQueue.index<activeQueue.entries.length,'queue-mismatch');const e=activeQueue.entries[activeQueue.index];check(e.slot===f.slot,'queue-mismatch');
          const h=e.kind==='expiry'?'expiry-clear':e.kind==='poison'?'poison-commit':'terrain-commit';const consumer=[...stack].reverse().map(n=>invocations.get(n)).find(i=>i.hook===h&&liveInvocation(i));check(consumer&&consumer.process!==null&&consumer.process===activeQueue.process,'queue-mismatch');
          if(f.field==='hp'){check(e.kind==='heal'||e.kind==='poison','queue-mismatch');if(state)check(f.after===(e.kind==='heal'?Math.min(state[f.slot-1].maxHp,f.before+e.amount):Math.max(0,f.before-e.amount)),'queue-mismatch');}
          if(f.field==='status')check(e.kind==='expiry'||e.kind==='cure','queue-mismatch');activeQueue.changes.push(f);committed.push({...f,owner:activeQueue.owner,index:activeQueue.index});}
      }
      if(f.field==='duration')check((hasHook('countdown')&&f.before>0&&f.after===f.before-1)||(f.after===0&&(hasHook('expiry-clear')||hasHook('terrain-commit'))),'invocation-mismatch');
      if(f.field==='dead')check(!f.before&&f.after&&hasHook('kill-unit')&&(!state||state[f.slot-1].hp===0),'invocation-mismatch');
      if(f.field==='present')check(f.before&&!f.after&&hasHook('kill-unit'),'invocation-mismatch');
      if(['ended','moved'].includes(f.field))check(hasHook('refresh'),'invocation-mismatch');
    } else if(f.kind==='poison-rng') {
      check(hasHook('poison-build') && stack.at(-1)===f.invocation && invocations.get(f.invocation)?.hook==='next-rn','rng-mismatch');
      check(f.ordinal===rngFacts.length+1 && f.ordinal<=2,'rng-mismatch');eq(f.before,f.ordinal===1?SEED:DRAW_STATES[0],'rng-mismatch');eq(f.after,DRAW_STATES[f.ordinal-1],'rng-mismatch');check(f.returned===f.after[0],'rng-mismatch');rngFacts.push(f);
    } else if(f.kind==='process-change') {
      const p=processes.get(f.token);check(p&&!p.ended,'origin-unresolved');
      if(f.change==='ended')p.ended=true;
      if(['lock','sleep'].includes(f.change)){if(p[f.change]!==null)check(p[f.change]===f.before,'unknown-blocker');p[f.change]=f.after;}
      if(f.change==='resumed')check(p.lock===0 && (p.sleep===null||p.sleep<=0) && hasHook(f.hook) && actor?.hook===f.hook && actor.process===f.token,'unknown-blocker');
    } else if(f.kind==='phase-change') {
      check(hasHook('phase-transition'),'invocation-mismatch');if(phase)eq([f.beforeFaction,f.beforeTurn],phase);phase=[f.afterFaction,f.afterTurn];
    } else if(f.kind==='loss-record'){check(hasHook('death-event'),'invocation-mismatch');lossRecords.set(f.slot,f.selection);}
    else if(f.kind==='loss-flag'){check(hasHook('set-loss-flag')&&f.before===flag,'invocation-mismatch');flag=f.after;}
    else if(f.kind==='loss-request'){check(hasHook('request-event'),'invocation-mismatch');if(f.slot!==null)check(lossRecords.get(f.slot)==='flag65'&&flag,'terminal-incomplete');lossRequest=f;}
  }
  if(complete)check(stack.length===0,'invocation-mismatch');
  return {state,phase,processes,completed,built,committed,rngFacts,lossRecords,lossRequest,activeQueue,stack,invocationCount};
}

export function expectedQueues(after) {
  const u=clone(after), expiry=[],terrain=[],poison=[];
  for(const a of u)if(a.status===1){a.duration=Math.max(0,a.duration-1);if(a.duration===0){expiry.push({slot:a.slot,kind:'expiry',amount:0});a.status=0;}}
  for(const a of u) {
    if(a.hp<a.maxHp && a.terrain.healPercent>0){const amount=Math.floor(a.maxHp*a.terrain.healPercent/100);check(amount>0,'fixture-invalid');terrain.push({slot:a.slot,kind:'heal',amount});a.hp=Math.min(a.maxHp,a.hp+amount);}
    if(a.status && a.terrain.curesStatus){terrain.push({slot:a.slot,kind:'cure',amount:-1});a.status=0;a.duration=0;}
  }
  for(const a of u)if(a.status===1)poison.push({slot:a.slot,kind:'poison',amount:poison.length===0?3:1});
  return {expiry,terrain,poison};
}
function requireCompleted(model,hook,code='terminal-incomplete') {check(model.completed.some(i=>i.hook===hook && !i.tail),code);}
function validateTimedLockedInput(r,input) {
  const {before,afterSequence}=input;check(afterSequence>0&&before.frame>=before.lockedFrames,'phase-survival');
  const facts=r.facts.slice(0,afterSequence),last=facts.at(-1),next=r.facts[afterSequence];
  check(last.frame<=before.frame&&(!next||next.frame>=before.frame),'phase-survival');
  const since=before.frame-before.lockedFrames;
  const boundaries=[facts.filter(f=>f.frame<=since).length,...facts.map((f,n)=>f.frame>since?n+1:null).filter(n=>n!==null)];
  for(const length of boundaries){const state=validateFactStream(facts.slice(0,length),{initialUnits:r.setup.after});eq(state.phase,[before.faction,before.turn],'phase-survival');check(before.faction===0&&before.turn===2&&[...state.processes.values()].some(p=>!p.ended&&p.lock>0),'phase-survival');}
  return validateFactStream(facts,{initialUnits:r.setup.after});
}
function validateMandatory(id,r,m) {
  const facts=r.facts;
  for(const input of r.inputs.continuations)validateTimedLockedInput(r,input);
  if(r.inputs.postBuild){const model=validateTimedLockedInput(r,r.inputs.postBuild),u=model.state[r.inputs.postBuild.slot-1];check(u.hp===1&&u.status===1&&u.duration===2&&!u.dead,'phase-survival');eq(model.rngFacts.at(-1)?.after,DRAW_STATES[1],'rng-mismatch');}
  const invoked=h=>facts.filter(f=>f.kind==='invoke'&&f.edge==='enter'&&f.hook===h);
  for(const h of ['phase-finalize','refresh','phase-transition','phase-dispatch'])requireCompleted(m,h);
  const phase=facts.filter(f=>f.kind==='phase-change');
  // Pinned source transition order is blue0 -> red128 -> green64 -> blue0.
  // These are executed transition facts, not claims that every faction gets a
  // gameplay opportunity. Runtime surrounding-script scheduling remains open.
  eq(phase.map(f=>[f.beforeFaction,f.afterFaction,f.beforeTurn,f.afterTurn]),[[0,128,1,1],[128,64,1,1],[64,0,1,2]],'terminal-incomplete');
  for(let n=0;n<phase.length;n++){const p=phase[n];const transition=m.completed.find(i=>i.hook==='phase-transition'&&i.enter<p.sequence&&i.return>p.sequence);check(transition,'terminal-incomplete');check(m.completed.some(i=>i.hook==='phase-dispatch'&&i.enter>transition.return&&i.return<(phase[n+1]?.sequence??Infinity)),'terminal-incomplete');}
  const finalize=m.completed.find(i=>i.hook==='phase-finalize'),refresh=m.completed.find(i=>i.hook==='refresh'&&i.enter>finalize.enter&&i.return<finalize.return);
  check(refresh && refresh.return<phase[0].sequence,'terminal-incomplete');
  const green=facts.find(f=>f.kind==='census'&&f.faction===64);check(green&&green.present===0&&green.eligible===0,'fixture-invalid');
  const blue=facts.find(f=>f.kind==='census'&&f.faction===0);check(blue&&blue.present===4&&blue.eligible===4,'fixture-invalid');
  const red=facts.find(f=>f.kind==='census'&&f.faction===128);check(red&&red.present>0,'fixture-invalid');
  const expected=expectedQueues(r.setup.after);let previous=-1;
  for(const owner of owners) {
    const queues=m.built.filter(q=>q.owner===owner);
    if(expected[owner].length)check(queues.length===1,'queue-mismatch');else check(queues.length<=1,'queue-mismatch');
    for(const q of queues) {
      eq(q.entries,expected[owner],'queue-mismatch');check(q.sequence>previous,'queue-mismatch');previous=q.sequence;
      const build=m.completed.find(i=>i.hook===ownerHook[owner]&&i.enter<q.sequence&&i.return>q.sequence);check(build,'terminal-incomplete');
      check(q.drained,'terminal-incomplete'); // Positive termination attribution remains an unimplemented later manifest gate.
      const commits=m.committed.filter(c=>c.owner===owner);
      if(owner!=='expiry'&&commits.length)check(build.return<commits[0].sequence,'queue-mismatch');
    }
  }
  if(id!=='control-phase-cycle') {
    requireCompleted(m,'countdown');
    for(const u of r.setup.after.filter(u=>u.status===1)) {
      const delta=facts.find(f=>f.kind==='unit-change'&&f.slot===u.slot&&f.field==='duration'&&f.before===u.duration&&f.after===u.duration-1);
      check(delta && m.completed.some(i=>i.hook==='countdown'&&i.enter<delta.sequence&&i.return>delta.sequence),'terminal-incomplete');
      if(u.duration===1) {
        const clear=m.committed.find(c=>c.owner==='expiry'&&c.slot===u.slot&&c.field==='status'&&c.after===0);
        check(clear&&clear.sequence>delta.sequence,'terminal-incomplete');requireCompleted(m,'expiry-clear');
      }
    }
  }
  if(seeded(id)) {
    check(r.seed!==null && m.rngFacts.length===2,'rng-mismatch');
    const first=invoked('countdown')[0];check(first&&r.seed.frame<=first.frame,'seed-window');
    check(facts.slice(0,r.seed.afterSequence).every(f=>!(f.kind==='invoke'&&['countdown','terrain-build','poison-build'].includes(f.hook))),'seed-window');
    check(r.seed.afterSequence<first.sequence,'seed-window');
    const poison=m.built.find(q=>q.owner==='poison');check(poison&&m.rngFacts.every(f=>f.sequence<poison.sequence),'rng-mismatch');
    const rnCalls=invoked('next-rn');check(rnCalls.length===2&&m.rngFacts.every(f=>m.completed.some(i=>i.hook==='next-rn'&&i.invocation===f.invocation&&i.enter<f.sequence&&i.return>f.sequence&&i.return<poison.sequence)),'rng-mismatch');
  } else check(r.seed===null&&m.rngFacts.length===0&&invoked('next-rn').length===0,'rng-mismatch');
  if(r.inputs.postBuild) {
    const input=r.inputs.postBuild, before=facts.slice(0,input.afterSequence);
    check(input.afterSequence<=facts.length&&before.some(f=>f.kind==='queue-built'&&f.owner==='poison'),'seed-window');
    check(!before.some(f=>f.kind==='unit-change'&&f.slot===input.slot&&['hp','dead'].includes(f.field)),'phase-survival');
    check(before.at(-1).frame<=input.before.frame,'phase-survival');
  }
  for(const f of facts.filter(f=>f.kind==='unit-change'&&f.field==='hidden'))check([r.terminal?.control?.selectSequence,r.terminal?.control?.cancelSequence].includes(f.sequence)||m.completed.some(i=>i.hook==='kill-unit'&&i.enter<f.sequence&&i.return>f.sequence),'terminal-incomplete');
  const expectedFinal=clone(r.setup.after);
  for(const u of expectedFinal) {
    if(u.status===1){u.duration--;if(u.duration===0)u.status=0;}
    for(const e of expected.terrain.filter(e=>e.slot===u.slot)){if(e.kind==='heal')u.hp=Math.min(u.maxHp,u.hp+e.amount);else{u.status=0;u.duration=0;}}
    for(const e of expected.poison.filter(e=>e.slot===u.slot))u.hp=Math.max(0,u.hp-e.amount);
    for(const field of ['hp','status','duration'])check(m.state[u.slot-1][field]===u[field],'terminal-incomplete');
    check(m.state[u.slot-1].ended===false&&m.state[u.slot-1].moved===false,'terminal-incomplete');
    check(m.state[u.slot-1].dead===(u.hp===0),'terminal-incomplete');
  }
  if(id.includes('lethal')) {
    const deadSlot=id==='early-lethal-later-survivor'?2:1, later=deadSlot+1;
    const death=facts.find(f=>f.kind==='unit-change'&&f.slot===deadSlot&&f.field==='dead'&&!f.before&&f.after);
    const hp=m.committed.find(f=>f.slot===deadSlot&&f.field==='hp'&&f.after===0), laterHp=m.committed.find(f=>f.slot===later&&f.field==='hp'&&f.after===3);
    check(hp&&death&&laterHp&&laterHp.sequence>death.sequence,'terminal-incomplete');requireCompleted(m,'kill-unit');
    if(id==='early-lethal-later-survivor') {
      check(['none','other'].includes(m.lossRecords.get(deadSlot))&&!m.lossRequest,'terminal-incomplete');
      const locks=facts.filter(f=>f.kind==='process-change'&&f.change==='lock');
      const poisonConsumer=m.built.find(q=>q.owner==='poison')?.process;
      const locked=locks.find(f=>f.token===poisonConsumer&&f.after>f.before), released=locks.find(f=>f.token===locked?.token&&f.before>0&&f.after===0&&f.sequence>death.sequence);
      check(locked&&released,'unknown-blocker');
      const child=[...m.processes.values()].find(p=>p.parent.kind==='process'&&p.parent.token===locked.token&&p.origin==='witnessed'&&p.ended);
      check(child&&facts.some(f=>f.kind==='process-change'&&f.change==='ended'&&f.token===child.token&&f.sequence>death.sequence&&f.sequence<released.sequence),'unknown-blocker');
      check(facts.some(f=>f.kind==='process-change'&&f.change==='resumed'&&f.token===locked.token&&f.sequence>released.sequence&&f.sequence<laterHp.sequence),'unknown-blocker');
    } else {
      check(m.lossRecords.get(deadSlot)==='flag65'&&m.lossRequest?.slot===deadSlot,'terminal-incomplete');
      // Drain is proven independently. A coincident loss event and ended process
      // never prove loss-caused termination; that real teardown manifest is open.
      check(m.built.some(q=>q.owner==='poison'&&q.drained),'terminal-incomplete');
    }
  } else check(!m.lossRequest,'terminal-incomplete');
}
function validateTerminal(id,r,m) {
  const t=r.terminal;exact(t,['kind','frame','stableFrom','units','rng','faction','turn','locked','queueActive','control']);one(t.kind,['living','required-loss']);int(t.frame,10000);int(t.stableFrom,10000);units(t.units);rng(t.rng);faction(t.faction);int(t.turn,999,1);bool(t.locked);bool(t.queueActive);
  check(t.frame-t.stableFrom>=120&&t.frame===r.coverage.endFrame&&t.stableFrom>=r.coverage.startFrame,'terminal-incomplete');eq(t.units,m.state,'terminal-incomplete');
  check(!t.queueActive&&t.faction===0&&t.turn===2,'terminal-incomplete');
  if(seeded(id))eq(t.rng,DRAW_STATES[1],'rng-mismatch');
  check([...m.processes.values()].every(p=>p.ended||((p.lock===null||p.lock===0)&&(p.sleep===null||p.sleep===0))),'unknown-blocker');
  const stable=r.facts.filter(f=>f.frame<t.stableFrom);const start=validateFactStream(stable,{initialUnits:r.setup.after,complete:true});
  eq(start.phase,[0,2],'terminal-incomplete');check(!start.activeQueue||start.activeQueue.drained,'terminal-incomplete');
  check([...start.processes.values()].every(p=>p.ended||(p.lock===0&&p.sleep===0)),'unknown-blocker');
  eq(start.state,t.units,'terminal-incomplete');
  // Harmless completed callbacks still count. They cannot hide a queue, phase,
  // state mutation, open invocation or an unresolved blocker in this interval.
  const harmless=['proc-traverse','proc-dispatch','proc-call','proc-repeat'];
  for(const f of r.facts.filter(f=>f.frame>=t.stableFrom)){
    if(f.kind==='census'||f.kind==='unit-change'&&f.field==='hidden')continue;
    if(f.kind==='invoke'){check(harmless.includes(f.hook)&&['enter','return'].includes(f.edge)&&m.completed.some(i=>i.invocation===f.invocation&&!i.tail&&i.process!==null&&start.processes.has(i.process)&&!start.processes.get(i.process).ended&&r.facts[i.enter-1].frame>=t.stableFrom&&r.facts[i.return-1].frame<=t.frame),'terminal-incomplete');continue;}
    if(f.kind==='process-change'&&['lock','sleep'].includes(f.change)&&f.before===0&&f.after===0)continue;
    fail('terminal-incomplete');
  }
  const changes=r.facts.filter(f=>f.kind==='unit-change'&&f.frame>=t.stableFrom);
  if(id==='required-lethal-later-target') {
    check(t.kind==='required-loss'&&t.control===null&&changes.length===0,'terminal-incomplete');
    check(t.units[0].hp===0&&t.units[0].dead&&r.facts.some(f=>f.kind==='unit-change'&&f.slot===1&&f.field==='dead'&&f.after&&f.frame<=t.stableFrom),'terminal-incomplete');
  } else {
    check(t.kind==='living'&&!t.locked,'terminal-incomplete');
    exact(t.control,['slot','selectSequence','cancelSequence','selectKey','cancelKey','selectFrame','selectFrames','cancelFrame','cancelFrames','rngBefore','rngAfter']);slot(t.control.slot);int(t.control.selectSequence,256,1);int(t.control.cancelSequence,256,1);check(t.control.selectKey==='A'&&t.control.cancelKey==='B');for(const k of ['selectFrame','cancelFrame'])int(t.control[k],10000);for(const k of ['selectFrames','cancelFrames'])int(t.control[k],120,1);rng(t.control.rngBefore);rng(t.control.rngAfter);eq(t.control.rngBefore,t.rng,'rng-mismatch');eq(t.control.rngAfter,t.rng,'rng-mismatch');
    const s=r.facts[t.control.selectSequence-1],c=r.facts[t.control.cancelSequence-1];
    check(s&&c&&s.sequence<c.sequence&&t.control.selectFrame>=t.stableFrom+120&&s.frame===t.control.selectFrame+t.control.selectFrames&&c.frame===t.control.cancelFrame+t.control.cancelFrames&&c.frame<=t.frame,'terminal-incomplete');
    check(changes.length===2&&changes[0]===s&&changes[1]===c,'terminal-incomplete');
    for(const f of [s,c])check(f.kind==='unit-change'&&f.slot===t.control.slot&&f.field==='hidden','terminal-incomplete');
    check(!s.before&&s.after&&c.before&&!c.after&&!t.units[t.control.slot-1].dead&&t.units[t.control.slot-1].hp>0,'terminal-incomplete');
  }
}
// A frozen model stream accounts for every requested frame, including no-key
// waits. Grouping is retained; a held command is not split into release edges.
function validateFrozenStream(r) {
  const commands=[...r.inputs.route,...r.inputs.waits,...r.inputs.continuations.map(c=>({frame:c.before.frame,frames:c.frames}))];
  if(r.inputs.postBuild)commands.push({frame:r.inputs.postBuild.before.frame,frames:r.inputs.postBuild.frames});
  const c=r.terminal.control;
  if(c)commands.push({frame:c.selectFrame,frames:c.selectFrames},{frame:c.cancelFrame,frames:c.cancelFrames});
  commands.sort((a,b)=>a.frame-b.frame);let cursor=0;
  for(const command of commands){check(command.frame===cursor,'replay-mismatch');cursor+=command.frames;check(cursor<=10000,'frame-budget');}
  check(cursor===r.counters.frames&&cursor===r.coverage.endFrame,'replay-mismatch');
  if(r.seed)check(commands.some(c=>c.frame===r.seed.frame),'seed-window');
}
const CHECKPOINT_KINDS=['baseline','setup-before','setup-after','frame','command-before','command-after','seed-before','seed-after','terminal-before','terminal-after'];
function checkpoint(c){one(c.kind,CHECKPOINT_KINDS);const command=c.kind.startsWith('command-');exact(c,command?['kind','frame','ordinal']:['kind','frame']);int(c.frame,10000);if(command)int(c.ordinal,54,1);}
export function expectedCheckpointCoverage(r) {
  const result=[{kind:'baseline',frame:0},{kind:'setup-before',frame:0},{kind:'setup-after',frame:0}];
  const commands=[...r.inputs.route,...r.inputs.waits,...r.inputs.continuations.map(c=>({frame:c.before.frame,frames:c.frames}))];
  if(r.inputs.postBuild)commands.push({frame:r.inputs.postBuild.before.frame,frames:r.inputs.postBuild.frames});
  if(r.terminal?.control){const c=r.terminal.control;commands.push({frame:c.selectFrame,frames:c.selectFrames},{frame:c.cancelFrame,frames:c.cancelFrames});}
  commands.sort((a,b)=>a.frame-b.frame);
  let seeded=false;
  for(let n=0;n<commands.length;n++){
    const c=commands[n];
    // A seed is a boundary intervention: after the prior command has released,
    // before the next command presses keys. Same-frame order is not sorted away.
    if(r.seed&&!seeded&&r.seed.frame===c.frame){result.push({kind:'seed-before',frame:c.frame},{kind:'seed-after',frame:c.frame});seeded=true;}
    result.push({kind:'command-before',frame:c.frame,ordinal:n+1});
    for(let frame=c.frame+1;frame<=c.frame+c.frames;frame++){result.push({kind:'frame',frame});if(r.terminal&&frame===r.terminal.stableFrom)result.push({kind:'terminal-before',frame});}
    result.push({kind:'command-after',frame:c.frame+c.frames,ordinal:n+1});
  }
  if(r.terminal)result.push({kind:'terminal-after',frame:r.terminal.frame});
  return result;
}
// Only fake checkpoints are accepted here. No reads or serialization of these
// private synthetic byte fixtures is performed. A later real comparator is a
// separate review gate, including named-state extension presence and isolation.
const typedArrayLength=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype),'length').get;
const typedArrayBuffer=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype),'buffer').get;
const arrayBufferResizable=Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'resizable')?.get;
function inertBytes(bytes){
  check(bytes&&Object.getPrototypeOf(bytes)===Uint8Array.prototype);
  let length,buffer;try{length=typedArrayLength.call(bytes);buffer=typedArrayBuffer.call(bytes);}catch{fail();}
  check(Object.getPrototypeOf(buffer)===ArrayBuffer.prototype&&Reflect.ownKeys(buffer).length===0);
  try{check(arrayBufferResizable===undefined||arrayBufferResizable.call(buffer)===false);}catch{fail();}
  check(length>0&&length<=1024&&Reflect.ownKeys(bytes).length===length);
  for(let n=0;n<length;n++){const d=Object.getOwnPropertyDescriptor(bytes,String(n));check(d&&d.enumerable&&Object.hasOwn(d,'value')&&Number.isInteger(d.value)&&d.value>=0&&d.value<=255);}
  return length;
}
export function compareSyntheticCheckpoints(records, requiredCoverage) {
  plainData(requiredCoverage);array(requiredCoverage,10120,checkpoint);
  array(records,10120,()=>{});check(records.length>0);
  const e={originalEqualsUntraced:true,originalEqualsTraced:true,untracedEqualsTraced:true,savedataCompared:true,rtcCompared:true,checkpointCount:records.length};
  const checkpoints=[];
  for(const record of records){exact(record,['checkpoint','original','untraced','traced']);plainData(record.checkpoint);checkpoint(record.checkpoint);checkpoints.push(clone(record.checkpoint));
    for(const arm of ['original','untraced','traced']){exact(record[arm],['core','savedata','rtc']);for(const part of ['core','savedata','rtc'])inertBytes(record[arm][part]);}
    for(const part of ['core','savedata','rtc'])check(record.original[part].length===record.untraced[part].length&&record.original[part].length===record.traced[part].length,'equivalence-mismatch');
    const equal=(a,b)=>{for(const part of ['core','savedata','rtc']){if(a[part].length!==b[part].length)return false;for(let n=0;n<a[part].length;n++)if(a[part][n]!==b[part][n])return false;}return true;};
    e.originalEqualsUntraced&&=equal(record.original,record.untraced);e.originalEqualsTraced&&=equal(record.original,record.traced);e.untracedEqualsTraced&&=equal(record.untraced,record.traced);
  }
  eq(checkpoints,requiredCoverage,'equivalence-mismatch');return {equivalence:e,checkpoints};
}
function validateEquivalence(r) {
  array(r.checkpoints,10120,checkpoint);check(new Set(r.checkpoints.map(c=>`${c.kind}:${c.frame}:${c.ordinal??0}`)).size===r.checkpoints.length,'equivalence-mismatch');
  const e=r.equivalence;if(e===null){check(r.status!=='complete'&&r.checkpoints.length===0,'equivalence-mismatch');return;}
  exact(e,['originalEqualsUntraced','originalEqualsTraced','untracedEqualsTraced','savedataCompared','rtcCompared','checkpointCount']);
  for(const k of ['originalEqualsUntraced','originalEqualsTraced','untracedEqualsTraced','savedataCompared','rtcCompared'])bool(e[k]);int(e.checkpointCount,10120);
  check(e.checkpointCount===r.checkpoints.length,'equivalence-mismatch');
  if(r.status==='complete') {
    check(e.originalEqualsUntraced&&e.originalEqualsTraced&&e.untracedEqualsTraced,'equivalence-mismatch');check(e.savedataCompared,'savedata-mismatch');check(e.rtcCompared,'rtc-mismatch');
    check(e.checkpointCount>0,'equivalence-mismatch');eq(r.checkpoints,expectedCheckpointCoverage(r),'equivalence-mismatch');
  }
}
export function validateRun(id,r) {
  plainData(r);
  exact(r,['status','failure','setup','inputs','seed','coverage','facts','terminal','equivalence','checkpoints','counters']);one(r.status,['complete','partial']);if(r.status==='complete')check(r.failure===null);else one(r.failure,ERRORS);
  validateSetup(id,r.setup);validateInputs(id,r);
  exact(r.coverage,['startFrame','endFrame','continuous','dropped','fastForwarded','unknownBlockers']);int(r.coverage.startFrame,10000);int(r.coverage.endFrame,10000);check(r.coverage.endFrame>=r.coverage.startFrame);bool(r.coverage.continuous);int(r.coverage.dropped,256);bool(r.coverage.fastForwarded);int(r.coverage.unknownBlockers,16);
  const m=validateFactStream(r.facts,{initialUnits:r.setup.after,complete:r.status==='complete'});
  check(r.facts.every(f=>f.frame>=r.coverage.startFrame&&f.frame<=r.coverage.endFrame));
  exact(r.counters,['frames','instructions','events','lifetimes','invocations']);for(const k of Object.keys(r.counters))int(r.counters[k],LIMITS[k]);check(r.counters.frames>=r.coverage.endFrame&&r.counters.invocations===m.invocationCount&&r.counters.lifetimes>=Math.max(0,...m.processes.keys()));
  if(r.seed) {int(r.seed.afterSequence,r.facts.length);const seedModel=validateFactStream(r.facts.slice(0,r.seed.afterSequence),{initialUnits:r.setup.after});eq(r.seed.unitsBefore,seedModel.state,'seed-window');eq(seedModel.phase,[r.seed.faction,r.seed.turn],'seed-window');check(seedModel.stack.length===0&&(!seedModel.activeQueue||seedModel.activeQueue.drained)&&[...seedModel.processes.values()].every(p=>p.ended||(p.lock===0&&p.sleep===0)),'seed-window');const before=r.facts[r.seed.afterSequence-1],after=r.facts[r.seed.afterSequence];check((!before||before.frame<=r.seed.frame)&&(!after||after.frame>=r.seed.frame),'seed-window');}
  if(r.status==='complete') {
    check(r.coverage.continuous&&!r.coverage.dropped&&!r.coverage.fastForwarded&&!r.coverage.unknownBlockers,'terminal-incomplete');
    check(r.terminal!==null,'terminal-incomplete');validateMandatory(id,r,m);validateTerminal(id,r,m);validateFrozenStream(r);
  } else if(r.terminal!==null)validateTerminal(id,r,m);
  validateEquivalence(r);return r;
}
export function validateConditionScheduleReport(v) {
  plainData(v);
  exact(v,['schemaVersion','kind','evidence','sourceModel','status','cases']);check(v.schemaVersion===1&&v.kind==='fe7-condition-schedule'&&v.evidence==='synthetic-only');exact(v.sourceModel,Object.keys(SOURCE_MODEL));eq(v.sourceModel,SOURCE_MODEL,'pin-mismatch');one(v.status,['complete','partial']);
  array(v.cases,5,c=>{exact(c,['id','runs']);one(c.id,CASES);array(c.runs,2,r=>validateRun(c.id,r));check(c.runs.length===2);if(c.runs.every(r=>r.status==='complete'))eq(c.runs[0],c.runs[1],'replay-mismatch');});
  check(new Set(v.cases.map(c=>c.id)).size===v.cases.length);
  if(v.status==='complete')check(v.cases.length===5&&v.cases.every((c,n)=>c.id===CASES[n]&&c.runs.every(r=>r.status==='complete')),'terminal-incomplete');
  else check(v.cases.length<5||v.cases.some(c=>c.runs.some(r=>r.status==='partial')),'terminal-incomplete');
  check(Buffer.byteLength(JSON.stringify(v))+1<=REPORT_LIMIT,'byte-budget');return v;
}
export function serializeConditionScheduleReport(v) {validateConditionScheduleReport(v);const out=JSON.stringify(v)+'\n';check(Buffer.byteLength(out)<=REPORT_LIMIT,'byte-budget');return out;}
export function parseConditionScheduleReport(input) {
  check(typeof input==='string'||Buffer.isBuffer(input));check(Buffer.byteLength(input)<=REPORT_LIMIT,'byte-budget');
  let text,value;try{text=typeof input==='string'?input:new TextDecoder('utf-8',{fatal:true}).decode(input);value=JSON.parse(text);}catch{fail();}
  validateConditionScheduleReport(value);check(serializeConditionScheduleReport(value)===text);return value;
}
export function inspectConditionScheduleReport(input) {
  try {const report=parseConditionScheduleReport(input);return {status:report.status,error:null,exitCode:report.status==='complete'?0:1};}
  catch(error){return {status:'partial',error:error instanceof WitnessValidationError?error.code:'schema-invalid',exitCode:1};}
}

// Read-only path preflight for synthetic tests. Intentionally no publisher,
// mkdir, readFile, writeFile, CLI, alternate path, artifact or upload code.
export async function validateReportPaths(root,input,output) {
  try {
    check(typeof root==='string'&&resolve(root)===root,'path-invalid');
    check(input===resolve(root,REPORT_INPUT)&&output===resolve(root,REPORT_OUTPUT),'path-invalid');
    const inspect=async path=>{const parts=path.split(sep).filter(Boolean);let current=sep;for(let n=0;n<parts.length;n++){current=resolve(current,parts[n]);const st=await lstat(current);check(!st.isSymbolicLink()&&(n===parts.length-1?true:st.isDirectory()),'path-invalid');}return lstat(path);};
    const source=await inspect(input);check(source.isFile(),'path-invalid');check(source.size<=REPORT_LIMIT,'byte-budget');
    const outputDir=resolve(output,'..');const dir=await inspect(outputDir);check(dir.isDirectory()&&(await readdir(outputDir)).length===0,'path-invalid');
    check(!relative(root,input).startsWith('..')&&!relative(root,output).startsWith('..'),'path-invalid');return true;
  } catch(error) {if(error instanceof WitnessValidationError)throw error;fail('path-invalid');}
}
