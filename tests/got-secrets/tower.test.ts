import { describe, expect, it } from "vitest";
import { TowerController, type TowerInput } from "../../src/got-secrets/tower";
const idle: TowerInput = { left:false, right:false, jump:false, climb:false, listen:false };
function tick(game:TowerController,seconds:number,input:Partial<TowerInput>={}) { for(let n=0;n<Math.round(seconds*60);n++)game.step({...idle,...input},1/60); }
function atWindow(game:TowerController) { game.state.x=450;game.state.y=310;game.state.grounded=true;game.state.checkpoint=5; }
describe("Winterfell tower controls",()=>{
 it("jumps from a ledge and lands, without repeated jumping from a held button",()=>{
  const game=new TowerController();tick(game,.2,{jump:true});expect(game.state.y).toBeLessThan(1040);
  tick(game,1.3,{jump:true});expect(game.state.y).toBe(1080);expect(game.state.grounded).toBe(true);
  tick(game,.1);tick(game,.2,{jump:true});expect(game.state.y).toBeLessThan(1040);
 });
 it("moves horizontally but clamps the world bounds",()=>{
  const game=new TowerController();tick(game,.5,{right:true});expect(game.state.x).toBeGreaterThan(250);
  tick(game,12,{left:true});expect(game.state.x).toBeGreaterThanOrEqual(32);
 });
 it("climbs nearby grips to a balcony and records the safe checkpoint",()=>{
  const game=new TowerController();tick(game,2.1,{climb:true});expect(game.state.y).toBe(920);expect(game.state.checkpoint).toBe(1);expect(game.state.grounded).toBe(true);
 });
 it("cannot climb empty air away from the handholds",()=>{
  const game=new TowerController();game.state.x=570;tick(game,1,{climb:true});expect(game.state.y).toBe(1080);expect(game.state.checkpoint).toBe(0);
 });
 it("reaches the window through the actual jump-and-grip route without teleportation",()=>{
  const game=new TowerController();tick(game,1.6,{climb:true});
  tick(game,.55,{right:true});tick(game,.4,{right:true,jump:true});tick(game,1.2,{climb:true});
  expect(game.state.checkpoint).toBe(2);
  tick(game,.2,{left:true});tick(game,1.7,{climb:true});expect(game.state.checkpoint).toBe(3);
  tick(game,.4,{right:true,jump:true});tick(game,1.2,{climb:true});expect(game.state.checkpoint).toBe(4);
  tick(game,.34,{right:true});tick(game,1.8,{climb:true});expect(game.state.checkpoint).toBe(5);
  expect(game.atWindow).toBe(true);expect(game.state.falls).toBe(0);
 });
 it("resets a fall to the most recent balcony without losing earlier progress",()=>{
  const game=new TowerController();tick(game,2.1,{climb:true});game.state.x=680;game.state.grounded=false;tick(game,1);
  expect(game.state.checkpoint).toBe(1);expect(game.state.y).toBe(920);expect(game.state.falls).toBe(1);expect(game.state.grounded).toBe(true);
 });
 it("requires the upper window before listening can collect a fragment",()=>{
  const game=new TowerController();tick(game,8,{listen:true});expect(game.state.fragments).toBe(0);
  atWindow(game);tick(game,2.8,{listen:true});expect(game.state.fragments).toBe(1);
 });
 it("warns before danger and retries only the current exchange if the player keeps listening",()=>{
  const game=new TowerController();atWindow(game);tick(game,2.8,{listen:true});expect(game.state.fragments).toBe(1);
  tick(game,2,{listen:true});expect(game.state.fragments).toBe(1);expect(game.state.retries).toBeGreaterThan(0);expect(game.state.listenProgress).toBe(0);
 });
 it("can finish three exchanges by listening in quiet intervals and resting during footsteps",()=>{
  const game=new TowerController();atWindow(game);
  for(let n=0;n<60*35&&!game.state.completed;n++)game.step({...idle,listen:game.cue==="quiet"&&game.state.recovery===0},1/60);
  expect(game.state.fragments).toBe(3);expect(game.state.completed).toBe(true);expect(game.state.retries).toBe(0);
 });
 it("freezes physics and listening while paused, then resets all attempt state",()=>{
  const game=new TowerController();atWindow(game);tick(game,1,{listen:true});game.setPaused(true);const before=structuredClone(game.state);tick(game,3,{right:true,listen:true});expect(game.state).toEqual(before);
  game.reset();expect(game.state.x).toBe(190);expect(game.state.y).toBe(1080);expect(game.state.fragments).toBe(0);expect(game.state.paused).toBe(false);
 });
});
