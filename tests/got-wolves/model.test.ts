import { describe, expect, it } from "vitest";
import { WolvesModel, TIMELINE } from "../../src/got-wolves/model";
function reach(model: WolvesModel, id: string) {
  model.start();
  while (model.beatId !== id && model.advance()) { /* Actual forward progression. */ }
  expect(model.beatId).toBe(id);
}
describe("The Wolves of Winterfell", () => {
  it("completes every passage and all six pairings", () => {
    const model = new WolvesModel(); model.start();
    let count = 0;
    while (model.line) { count++; model.advance(); }
    expect(count).toBe(25); expect(TIMELINE).toHaveLength(25);
    expect(model.state.stage).toBe("ending"); expect(model.state.gared).toBe("dead");
    expect(model.state.pupsFound).toBe(6); expect(Object.keys(model.state.owners)).toHaveLength(6);
    expect(model.state.owners.Jon).toBe("Ghost"); expect(model.state.owners.Bran).toBe("Unnamed (later Summer)");
    expect(model.advance()).toBe(false);
  });
  it("finds five before Ghost with no backward passage API", () => {
    const model = new WolvesModel(); reach(model, "promise:1"); expect(model.state.pupsFound).toBe(5);
    model.advance(); expect(model.state.pupsFound).toBe(6);
    expect("previous" in model).toBe(false); expect("canPrevious" in model).toBe(false);
  });
  it("preserves every prior conversation and action in its journal", () => {
    const model = new WolvesModel(); model.start();
    while (model.line) {
      expect(model.state.journal).toEqual(TIMELINE.slice(0,model.index+1).map(p => p.line));
      const restored = new WolvesModel(); restored.restore(model.index);
      expect(restored.state).toEqual(model.state); model.advance();
    }
    expect(model.state.journal).toHaveLength(TIMELINE.length);
    expect(model.state.journal.some(line => line.text.includes("Ice rises, then falls"))).toBe(true);
  });
  it("pauses advance and clears progress only on explicit restart", () => {
    const model = new WolvesModel(); reach(model,"home:4"); model.setPaused(true);
    const state = structuredClone(model.state); expect(model.advance()).toBe(false); expect(model.state).toEqual(state);
    model.restart(); expect(model.state).toEqual(new WolvesModel().state);
  });
  it("rejects invalid restored passage boundaries", () => {
    const model = new WolvesModel();
    for (const index of [-2, .5, 26, Infinity, NaN]) expect(() => model.restore(index)).toThrow();
  });
});
