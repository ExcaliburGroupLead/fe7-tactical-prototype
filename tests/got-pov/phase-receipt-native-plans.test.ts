import { expect, it } from "vitest";
import { originalPhaseRoute } from "../helpers/phaseReceiptRoute";
import { saveOriginalCampaign } from "../../src/got-pov/originalCampaign";

for (const kind of ["end","healing"] as const) it(`native ${kind} route is reachable through unmodified original inputs with exact saved phase facts`, () => {
  const route = originalPhaseRoute(kind), values = new Map<string,string>();
  const storage = {getItem:(key:string) => values.get(key) ?? null,setItem:(key:string,value:string) => {values.set(key,value);},removeItem:(key:string) => {values.delete(key);}};
  expect(saveOriginalCampaign(storage,route.returned)).toEqual({ok:true});
  expect(route.returned.battle.phase).toBe("player"); expect(route.returned.battle.turn).toBe(kind === "end" ? 2 : 3);
  expect(route.phaseReceipts).toHaveLength(kind === "end" ? 2 : 4);
  expect(route.returned.screen).toBe("battle");
  expect(route.phaseReceipts.flatMap(receipt => receipt.effects).filter(effect => effect.kind === "terrain-heal" && effect.effectiveHealing > 0))
    .toEqual(kind === "end" ? [] : [expect.objectContaining({kind:"terrain-heal",unitId:"boss",terrainId:"fort",effectiveHealing:5})]);
});
