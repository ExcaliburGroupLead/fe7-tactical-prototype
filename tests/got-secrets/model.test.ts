import { describe, expect, it } from "vitest";
import { SecretsModel } from "../../src/got-secrets/model";
function reach(model:SecretsModel,stage:string){let guard=80;while(model.state.stage!==stage&&guard-->0){if(model.state.stage==='climb')model.completeClimb();model.advance();}expect(guard).toBeGreaterThan(0);}
describe("Winterfell Secrets progression",()=>{
 it("requires completing the playable climb before the secret and fixed push",()=>{
  const model=new SecretsModel();model.start();reach(model,'climb');expect(model.advance()).toBe(false);expect(model.state.stage).toBe('climb');model.completeClimb();expect(model.advance()).toBe(true);expect(model.state.stage).toBe('secret');
 });
 it("rewinds out of the climb and reconstructs safe earlier story state",()=>{
  const model=new SecretsModel();model.start();reach(model,'push');expect(model.state.heard).toBe(3);model.previous();expect(model.state.stage).toBe('secret');
  reach(model,'ending');expect(model.state.bran).toBe('survived');while(model.state.stage!=='climb')model.previous();expect(model.state.bran).toBe('safe');expect(model.state.climbComplete).toBe(false);expect(model.state.heard).toBe(0);model.previous();expect(model.state.stage).toBe('tower');
 });
 it("ends with Bran alive and injured, and restart clears progress",()=>{
  const model=new SecretsModel();model.start();reach(model,'ending');expect(model.state.bran).toBe('survived');expect(model.line).toBeNull();expect(model.advance()).toBe(false);model.restart();expect(model.state.stage).toBe('title');expect(model.state.heard).toBe(0);expect(model.state.journal).toEqual([]);
 });
 it("pauses both story directions and keeps backtracking journal canonical",()=>{
  const model=new SecretsModel();model.start();model.advance();const prior=structuredClone(model.state);model.setPaused(true);expect(model.advance()).toBe(false);expect(model.previous()).toBe(false);model.setPaused(false);expect(model.state).toEqual(prior);const n=model.state.journal.length;model.previous();expect(model.state.journal.length).toBe(n-1);model.advance();expect(model.state).toEqual(prior);
 });
});
