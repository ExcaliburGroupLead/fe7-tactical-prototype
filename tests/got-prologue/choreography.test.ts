import { describe, expect, it } from "vitest";
import { beatDuration, stageAt } from "../../src/got-prologue/choreography";

describe("directed prologue staging", () => {
  it("walks Will and Waymar to the camp while Gared remains with the horses", () => {
    const start=stageAt("approach",0,0), mid=stageAt("approach",0,1500), end=stageAt("approach",0,beatDuration("approach",0));
    expect(mid.cast.will.y).toBeLessThan(start.cast.will.y);
    expect(mid.cast.will.y).toBeGreaterThan(end.cast.will.y);
    expect(mid.cast.will.texture).toMatch(/^walk_will_/);
    expect(mid.cast.waymar.texture).toMatch(/^walk_waymar_/);
    expect(end.cast.gared).toEqual(start.cast.gared);
    expect([end.cast.will.x,end.cast.will.y]).toEqual([368,272]);
    expect([end.cast.waymar.x,end.cast.waymar.y]).toEqual([400,242]);
  });
  it("climbs to the same perch used by the encounter, then descends to the sword route", () => {
    const climbing=stageAt("climb",1,1000).cast.will;
    expect(climbing.y).toBeGreaterThan(142);expect(climbing.y).toBeLessThan(240);
    expect(climbing.texture).toMatch(/^action_will_climb_/);
    const top=stageAt("climb",1,2200).cast.will, watch=stageAt("watch",0,0).cast.will;
    expect([top.x,top.y]).toEqual([watch.x,watch.y]);
    const bottom=stageAt("descent",0,2200).cast.will, retrieve=stageAt("descent",1,0).cast.will;
    expect([bottom.x,bottom.y]).toEqual([retrieve.x,retrieve.y]);
  });
  it("reconstructs earlier living poses after viewing death rather than retaining corpse state", () => {
    const earlier=stageAt("duel",0,1200);
    expect(stageAt("killed",0,2200).cast.willCorpse.visible).toBe(true);
    expect(stageAt("killed",0,2200).cast.will.visible).toBe(false);
    expect(stageAt("duel",0,1200)).toEqual(earlier);
    expect(earlier.cast.will.visible).toBe(true);
    expect(earlier.cast.willCorpse.visible).toBe(false);
    expect(earlier.cast.wight.visible).toBe(false);
  });
  it("keeps Waymar's intact sword gone after the shattering strike", () => {
    for (const reduced of [false, true]) {
      for (const elapsed of [550, 1000, 2400, 10000]) {
        expect(stageAt("shatter",0,elapsed,reduced).cast.waymar.texture).toBe("waymar_kneeling");
      }
      expect(stageAt("fallen",0,0,reduced).cast.waymar.texture).toBe("waymar_kneeling");
      expect(stageAt("fallen",0,1000,reduced).cast.waymar.visible).toBe(false);
    }
  });
  it("continues Gared's exit without a position jump between passages", () => {
    const first=stageAt("escape",0,2200), next=stageAt("escape",1,0), end=stageAt("escape",1,3200);
    expect([first.cast.gared.x,first.cast.gared.y]).toEqual([next.cast.gared.x,next.cast.gared.y]);
    expect(end.cast.gared.y).toBeGreaterThan(512);
    expect(end.cast.gared.alpha).toBe(0);
    expect(end.cast.horse.alpha).toBe(0);
  });
  it("reduced motion retains story travel with stable poses", () => {
    const normal=stageAt("approach",0,1200), reduced=stageAt("approach",0,1200,true);
    expect([reduced.cast.will.x,reduced.cast.will.y]).toEqual([normal.cast.will.x,normal.cast.will.y]);
    expect(reduced.cast.will.texture).toBe("will");
    expect(reduced.cast.waymar.texture).toBe("waymar");
  });
});
