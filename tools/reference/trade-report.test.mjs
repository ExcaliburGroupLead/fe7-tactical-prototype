import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, mkdir, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROM_SHA1, MGBA_COMMIT, MAX_REPORT_BYTES, REPORT_NAME, validateTradeReport, serializeTradeReport, publishTradeReport } from "./trade-report.mjs";
const units = () => [1,2,3,4].map(id => ({ id, x: 1, y: 2, hp: 20, maxHp: 20, con: 8, mov: 5, ended: false, carrying: false, carried: false, hidden: false, canto: false, rescue: 0, inventory: Array.from({length:5}, () => ({itemId: 0, uses: 0})) }));
const fixture = () => ({ schemaVersion:1, kind:"fe7-trade-exploratory", status:"complete", capturedAt:"2026-11-08T00:00:00.000Z", sourceCommit:"a".repeat(40), reference:{game:"FE7",region:"US",route:"Eliwood",difficulty:"Normal",romSha1:ROM_SHA1}, emulator:{version:"0.10.5",sourceCommit:MGBA_COMMIT}, provenance:{baselineSha256:"b".repeat(64), historicalManifestSha256:"c".repeat(64)}, cases:["mounted-remaining","foot-receiver","mounted-exhausted"].map(id => ({id, receiverId:3,donorId:2,passengerId:1,setupChanges:[],before:units(),afterTake:units(),takeMenuDowns:0,trials:["default","down-once"].flatMap(partnerCandidate => [true,false].map(cancel => {
 const open=["DOWN","DOWN","A",...(partnerCandidate==="down-once"?["DOWN"]:[]),"A"];
 const inputs=["ANCHOR",...open,"DOWN","A",...(cancel?["B","B"]:["DOWN","A","B",...open,"DOWN","A","DOWN","A","B"]),"B"];
 return {partnerCandidate,cancel,steps:inputs.map((input,index)=>({index,input,units:units()}))};
}))})) });
test("bounded compact complete report preserves exact numerical snapshots", () => { const report=fixture(); assert.equal(validateTradeReport(report),report); assert(Buffer.byteLength(serializeTradeReport(report)) < MAX_REPORT_BYTES); });
test("rejects unknown fields, raw data, malformed snapshots and sequence claims", () => {
 for(const mutate of [r=>r.raw="secret",r=>r.cases[0].trials[0].steps[0].units[0].pointer=1,r=>r.cases[0].trials[0].steps[1].input="A",r=>r.cases[0].trials[0].steps[1].units.pop(),r=>r.cases[0].trials[0].steps[1].units[0].hp=-1,r=>r.cases.push(r.cases[0]),r=>r.emulator.sourceCommit="bad",r=>r.cases[0].trials[0].steps[0].units[0].inventory.pop()]) { const report=fixture();mutate(report);assert.throws(()=>validateTradeReport(report)); }
});
test("partial report cannot masquerade as completed observation",()=> {const r=fixture();r.cases=[];r.status="partial";validateTradeReport(r);r.status="complete";assert.throws(()=>validateTradeReport(r));});
test("publication has exact one-file compact boundary and rejects symlinks/oversize",async()=>{
 const root=await mkdtemp(join(tmpdir(),"trade-report-"));try {
 const input=join(root,"input.json"), output=join(root,"out",REPORT_NAME), bytes=serializeTradeReport(fixture());await writeFile(input,bytes);await publishTradeReport(input,output);assert.equal(await readFile(output,"utf8"),bytes);await assert.rejects(publishTradeReport(input,output));
 await symlink(input,join(root,"link.json"));await assert.rejects(publishTradeReport(join(root,"link.json"),join(root,"next",REPORT_NAME)));
 await writeFile(input," ".repeat(MAX_REPORT_BYTES+1));await assert.rejects(publishTradeReport(input,join(root,"large",REPORT_NAME)));
 await writeFile(input,bytes);await mkdir(join(root,"dirty"));await writeFile(join(root,"dirty","raw"),"x");await assert.rejects(publishTradeReport(input,join(root,"dirty",REPORT_NAME)));
 } finally {await rm(root,{recursive:true,force:true});}
});
const v2fixture = () => {
 const r=fixture();r.schemaVersion=2;
 for(const c of r.cases) {
  for(const t of c.trials) if(!t.cancel) t.steps=t.steps.slice(0,t.partnerCandidate==="default"?10:11).concat([{index:t.partnerCandidate==="default"?10:11,input:"B",units:units()}]);
  c.reopenAttempts=c.id==="mounted-remaining"?Array.from({length:8},(_,menuDowns)=>{
   const steps=["ANCHOR",...Array(menuDowns).fill("DOWN"),"A","A","DOWN","A","DOWN","A","B","B"].map((input,index)=>({index,input,units:units()}));
   return {menuDowns,steps,replaySteps:structuredClone(steps)};
  }):[];
 }
 return r;
};
test("v2 separates final Back and bounded exact replay from post-swap anchor",()=>{
 const r=v2fixture();validateTradeReport(r);const bytes=serializeTradeReport(r);assert(!bytes.endsWith("\n"));assert(Buffer.byteLength(bytes)<MAX_REPORT_BYTES);
 for(const mutate of [r=>r.cases[0].reopenAttempts[0].replaySteps[1].units[0].hp--,r=>r.cases[0].reopenAttempts[0].steps[0].units[0].hp--,r=>r.cases[0].reopenAttempts.pop(),r=>r.cases[0].trials[1].steps.push(r.cases[0].trials[1].steps[0])]) {const bad=v2fixture();mutate(bad);assert.throws(()=>validateTradeReport(bad));}
});
