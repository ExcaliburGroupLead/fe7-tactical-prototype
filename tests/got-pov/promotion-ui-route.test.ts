import { describe, expect, it } from "vitest";
import { BattleController } from "../../src/battleController";
import { createPromotionTrialsContext, createPromotionTrialsState } from "../../src/content/promotionTrials";
import { originalCommands } from "../../src/got-pov/originalViewModel";
import { committedPromotionMessages, promotionDetails } from "../../src/got-pov/promotionPresentation";
import { serializeRuntimeProgressionBattle } from "../../src/rules/progression/runtime";

function command(control: BattleController, id: string) {
  const selected = originalCommands(control).find(entry => entry.id === id);
  expect(selected, `${id} visible in ${control.mode}`).toBeDefined(); expect(selected!.disabled).not.toBe(true);
  return selected!;
}
function setup(full = false) {
  const context = createPromotionTrialsContext(full ? "full" : "wounded");
  const control = new BattleController(() => createPromotionTrialsState(full ? "full" : "wounded"), context);
  control.clickTile({x:1,y:1}); control.clickTile({x:1,y:1}); command(control, "inventory").invoke();
  return { control, context };
}

describe("shared controller promotion UI route", () => {
  for (const full of [false, true]) it(`previews, cancels and commits one real ${full ? "full" : "wounded"} result`, () => {
    const {control, context} = setup(full), before = JSON.stringify(control.state);
    command(control, "item-seal").invoke(); expect(control.mode).toBe("promotion-confirm");
    const preview = control.promotionPreview()!;
    expect(preview.after.actor.stats.hp).toBe(full ? 23 : 18); expect(preview.after.actor.stats.maxHp).toBe(25);
    expect(promotionDetails(control.state, preview)).toContainEqual(["HP", `${full ? 23 : 18}/23 → ${full ? 23 : 18}/25`]);
    expect(promotionDetails(control.state, preview)).toContainEqual(["SWORD WEXP", "D (31) → D (61)"]);
    preview.after.actor.stats.hp = 1; preview.request.expectedOperationSequence = 123;
    expect(control.promotionPreview()!.after.actor.stats.hp).toBe(full ? 23 : 18);
    expect(JSON.stringify(control.state)).toBe(before);
    const serialized = serializeRuntimeProgressionBattle(control.state, context);
    expect(serialized).not.toContain("promotion-confirm"); expect(JSON.stringify(control.state)).toBe(before);
    command(control, "back").invoke(); expect(control.mode).toBe("items"); expect(JSON.stringify(control.state)).toBe(before);
    command(control, "item-seal").invoke(); const confirm = command(control, "confirm-promotion");
    const result = confirm.invoke(); expect(result && !Array.isArray(result)).toBeTruthy();
    expect(control.mode).toBe("idle"); expect(control.state.activation).toBeUndefined();
    expect(control.state.units.candidate.hasActed).toBe(true); expect(control.state.units.candidate.inventory).toEqual(["sword","axe"]);
    expect(control.state.itemInstances.seal.uses).toBe(0); expect(control.state.progression!.operationSequence).toBe(1);
    expect(control.state.progression!.units.candidate.classHistory).toEqual(["trial-rider","trial-veteran"]);
    expect(control.state.rngState).toBe(JSON.parse(before).rngState);
    const committed = JSON.stringify(control.state);
    expect(() => confirm.invoke()).toThrow("No promotion to confirm"); control.cancel();
    expect(JSON.stringify(control.state)).toBe(committed);
    if (result && !Array.isArray(result)) {
      expect(committedPromotionMessages(control.state, [result])[0]).toContain(`HP ${full ? 23 : 18}/25`);
      expect(committedPromotionMessages(control.state, [result])[0]).toContain("Action ended, no Canto");
      result.promotionEvents![0].after.actor.stats.hp = 1;
      expect(JSON.stringify(control.state)).toBe(committed);
    }
  });
  it("rejects stale sequence and never silently refreshes a pending request", () => {
    const {control} = setup(); command(control, "item-seal").invoke();
    control.state.progression!.operationSequence++;
    const stale = JSON.stringify(control.state);
    expect(control.promotionPreview()).toBeUndefined();
    expect(originalCommands(control).find(entry => entry.id === "confirm-promotion")?.disabled).toBe(true);
    expect(() => control.confirmPromotion()).toThrow(); expect(JSON.stringify(control.state)).toBe(stale);
    control.cancel(); expect(control.mode).toBe("items");
    command(control, "item-seal").invoke(); command(control, "confirm-promotion").invoke();
    expect(control.state.progression!.operationSequence).toBe(2);
  });
  it("invalidates pending intent on restart and cannot begin outside Items", () => {
    const {control} = setup(); command(control, "item-seal").invoke(); control.restart();
    expect(control.mode).toBe("idle"); expect(control.promotionPreview()).toBeUndefined();
    expect(() => control.confirmPromotion()).toThrow(); expect(() => control.beginPromotion("seal")).toThrow();
    expect(control.state.itemInstances.seal.uses).toBe(1);
  });
});
