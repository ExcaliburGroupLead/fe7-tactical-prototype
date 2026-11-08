import { describe, expect, it } from "vitest";
import { applyFe7ConditionStep, type Fe7ConditionUnit } from "../../src/rules/conditions/phaseSteps";
const unit = (): Fe7ConditionUnit => ({ hp: 13, effectiveMaxHp: 18, condition: "poison", remainingTurns: 3 });
describe("explicit FE7 condition stages, without phase integration", () => {
 it("copies input and applies observed countdown and separately supplied damage", () => {
  const before=Object.freeze(unit()); const next=applyFe7ConditionStep(before,{kind:"countdown"});
  expect(next).toEqual({...before,remainingTurns:2});expect(before.remainingTurns).toBe(3);
  expect(applyFe7ConditionStep(next,{kind:"poison-damage",resolvedAmount:1}).hp).toBe(12);
 });
 it("expires duration one and rejects damage on an expired condition", () => {
  const next=applyFe7ConditionStep({...unit(),remainingTurns:1},{kind:"countdown"});
  expect(next).toEqual({...unit(),condition:"none",remainingTurns:0});
  expect(()=>applyFe7ConditionStep(next,{kind:"poison-damage",resolvedAmount:1})).toThrow();
 });
 it("requires effective rather than base max HP for source-derived healing arithmetic", () => {
  expect(applyFe7ConditionStep(unit(),{kind:"terrain-heal",healPercent:10}).hp).toBe(14);
  expect(applyFe7ConditionStep({...unit(),effectiveMaxHp:23},{kind:"terrain-heal",healPercent:10}).hp).toBe(15);
 });
 it("floors fractional healing and caps at the supplied effective maximum", () => {
  expect(applyFe7ConditionStep(unit(),{kind:"terrain-heal",healPercent:1}).hp).toBe(13);
  expect(applyFe7ConditionStep({...unit(),hp:17},{kind:"terrain-heal",healPercent:20}).hp).toBe(18);
  expect(applyFe7ConditionStep({...unit(),hp:18},{kind:"terrain-heal",healPercent:100}).hp).toBe(18);
 });
 it("keeps heal and cure separate, without asserting a global poison-suppression policy", () => {
  const healed=applyFe7ConditionStep(unit(),{kind:"terrain-heal",healPercent:10});expect(healed.condition).toBe("poison");
  expect(applyFe7ConditionStep(healed,{kind:"terrain-cure",curesStatus:true})).toEqual({...healed,condition:"none",remainingTurns:0});
  expect(applyFe7ConditionStep(unit(),{kind:"terrain-cure",curesStatus:false})).toEqual(unit());
 });
 it.each([1,2,3])("accepts explicit source-range poison amount %i without drawing RNG", resolvedAmount => {
  expect(applyFe7ConditionStep(unit(),{kind:"poison-damage",resolvedAmount}).hp).toBe(13-resolvedAmount);
 });
 it.each([1,2,3])("rejects lethal amount %i instead of imposing an HP floor", resolvedAmount => {
  expect(()=>applyFe7ConditionStep({...unit(),hp:resolvedAmount},{kind:"poison-damage",resolvedAmount})).toThrow(/Lethal/);
 });
 it("rejects malformed state and unsupported conditions", () => {
  for(const bad of [{hp:0},{hp:19},{effectiveMaxHp:0},{remainingTurns:0},{remainingTurns:16},{condition:"sleep"},{condition:"none",remainingTurns:1}])
   expect(()=>applyFe7ConditionStep({...unit(),...bad} as Fe7ConditionUnit,{kind:"countdown"})).toThrow();
 });
 it("rejects invalid supplied effects", () => {
  for(const healPercent of [-1,101,1.5,NaN]) expect(()=>applyFe7ConditionStep(unit(),{kind:"terrain-heal",healPercent})).toThrow();
  for(const resolvedAmount of [0,4,1.5,NaN]) expect(()=>applyFe7ConditionStep(unit(),{kind:"poison-damage",resolvedAmount})).toThrow();
 });
 it("supports explicit no-condition countdown without inventing a duration", () => {
  const plain={...unit(),condition:"none" as const,remainingTurns:0}; expect(applyFe7ConditionStep(plain,{kind:"countdown"})).toEqual(plain);
 });
});
