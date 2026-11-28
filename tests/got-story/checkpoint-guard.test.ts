import { expect, it } from "vitest";
import { createCheckpointGuard, STALE_CHECKPOINT } from "../../src/got-story/checkpointGuard";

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
  expect(guard.matches()).toBe(true);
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
