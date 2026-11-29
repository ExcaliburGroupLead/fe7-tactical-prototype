import { expect, it } from "vitest";
import { createCheckpointGuard, STALE_CHECKPOINT, UNREADABLE_CHECKPOINT } from "../../src/got-story/checkpointGuard";

const key = "test-save";
function setup(initial: string | null = "loaded") {
  const values = new Map<string, string>();
  if(initial!==null)values.set(key,initial);
  const storage = {
    getItem: (k:string) => values.get(k) ?? null,
    setItem: (k:string,v:string) => { values.set(k,v); },
    removeItem: (k:string) => { values.delete(k); }
  };
  const guard = createCheckpointGuard(storage,key);
  guard.load(s=>s.getItem(key));
  return {storage,guard,values};
}
const fakeSave=(s:ReturnType<typeof setup>["storage"],value:string)=>{
  try { s.setItem(key,value); return {ok:s.getItem(key)===value}; }
  catch { return {ok:false,message:"write failed"}; }
};
it("blocks a changed, deleted, or newly created save before invoking a writer",()=>{
  for(const [before,after] of [["a","b"],["a",null],[null,"b"]]) {
    const {storage,guard}=setup(before);
    if(after===null)storage.removeItem(key);else storage.setItem(key,after);
    expect(guard.write(()=>{ throw Error("writer was invoked"); })).toEqual({ok:false,message:STALE_CHECKPOINT});
    expect(storage.getItem(key)).toBe(after);
  }
});
it("rechecks at the write boundary even when a validator started with matching bytes",()=>{
  const {guard,storage}=setup();
  expect(guard.write(s=>{ storage.setItem(key,"new"); return fakeSave(s,"stale"); }))
    .toEqual({ok:false,message:STALE_CHECKPOINT});
  expect(storage.getItem(key)).toBe("new");
});
it("tracks verified same-tab writes and deliberate reset of unchanged invalid bytes",()=>{
  const {guard,storage}=setup("{invalid");
  expect(guard.compare()).toBe("match");
  expect(guard.write(s=>fakeSave(s,"reset")).ok).toBe(true);
  expect(guard.write(s=>fakeSave(s,"next")).ok).toBe(true);
  expect(storage.getItem(key)).toBe("next");
});
it("does not authorize a write when the initial read never returned bytes",()=>{
  const {guard,storage}=setup();
  expect(()=>guard.load(()=>{throw Error("denied");})).toThrow();
  expect(guard.write(s=>fakeSave(s,"stale")).ok).toBe(false);
  expect(storage.getItem(key)).toBe("loaded");
});

it("blocks further writes after a detected conflict until an explicit load",()=>{
  const {guard,storage}=setup("first");
  storage.setItem(key,"later"); expect(guard.write(s=>fakeSave(s,"stale")).ok).toBe(false);
  storage.setItem(key,"first"); expect(guard.write(s=>fakeSave(s,"still stale")).ok).toBe(false);
  expect(guard.load(s=>s.getItem(key))).toBe("first");
  expect(guard.write(s=>fakeSave(s,"fresh")).ok).toBe(true);
});

it("blocks an unreadable first comparison without latching a conflict, then retries the same snapshot",()=>{
  const {guard,storage}=setup();
  const read=storage.getItem;
  storage.getItem=()=>{ throw Error("temporarily unavailable"); };
  expect(guard.write(()=>{ throw Error("writer must not run"); })).toEqual({ok:false,message:UNREADABLE_CHECKPOINT});
  storage.getItem=read;
  expect(guard.write(s=>fakeSave(s,"local progress")).ok).toBe(true);
  expect(storage.getItem(key)).toBe("local progress");
});

it("blocks an unreadable boundary comparison and catches a different checkpoint after readability returns",()=>{
  const {guard,storage}=setup();
  const read=storage.getItem;
  expect(guard.write(s=>{
    storage.getItem=()=>{ throw Error("temporarily unavailable at boundary"); };
    return fakeSave(s,"local progress");
  })).toEqual({ok:false,message:UNREADABLE_CHECKPOINT});
  storage.getItem=read;
  expect(storage.getItem(key)).toBe("loaded");
  storage.setItem(key,"new tab");
  expect(guard.write(s=>fakeSave(s,"local progress"))).toEqual({ok:false,message:STALE_CHECKPOINT});
  expect(storage.getItem(key)).toBe("new tab");
});

it("keeps the checkpoint baseline when the normal writer rejects a storage write",()=>{
  const {guard,storage}=setup();
  const write=storage.setItem;
  storage.setItem=()=>{ throw Error("quota"); };
  expect(guard.write(s=>fakeSave(s,"local progress"))).toEqual({ok:false,message:"write failed"});
  storage.setItem=write;
  expect(guard.write(s=>fakeSave(s,"local progress")).ok).toBe(true);
});

it("never trusts a write whose readback threw, even after readability returns",()=>{
  const {guard,storage}=setup();
  const read=storage.getItem, write=storage.setItem;
  storage.setItem=(k,v)=>{ write(k,v); storage.getItem=()=>{ throw Error("readback unavailable"); }; };
  expect(guard.write(s=>fakeSave(s,"unverified"))).toEqual({ok:false,message:UNREADABLE_CHECKPOINT});
  storage.getItem=read; storage.setItem=write;
  expect(guard.write(s=>fakeSave(s,"retry"))).toEqual({ok:false,message:STALE_CHECKPOINT});
  expect(storage.getItem(key)).toBe("unverified");
});

it("classifies different bytes read by persistence before the writer reaches setItem",()=>{
  const {guard,storage}=setup();
  const result=guard.write(s=>{
    storage.setItem(key,"new invalid record");
    try { s.getItem(key); } catch { return {ok:false,message:"rejected"}; }
    return {ok:true};
  });
  expect(result).toEqual({ok:false,message:STALE_CHECKPOINT});
  expect(storage.getItem(key)).toBe("new invalid record");
});

it("can retry an unverified write if the observed baseline is still stored",()=>{
  const {guard,storage}=setup();
  const write=storage.setItem;
  storage.setItem=()=>{};
  expect(guard.write(s=>fakeSave(s,"unverified")).ok).toBe(false);
  expect(guard.compare()).toBe("match");
  storage.setItem=write;
  expect(guard.write(s=>fakeSave(s,"retry")).ok).toBe(true);
});
