import { describe, expect, it } from "vitest";
import { SecretsModel } from "../../src/got-secrets/model";
import { CLIMB_INDEX, EXCHANGES } from "../../src/got-secrets/story";
function reach(model: SecretsModel, stage: string) {
  let guard = 80;
  while (model.state.stage !== stage && guard-- > 0) { if(model.state.stage === "climb") model.completeClimb(); model.advance(); }
  expect(guard).toBeGreaterThan(0);
}
describe("Winterfell Secrets progression", () => {
  it("requires completing the playable climb before the secret and fixed push", () => {
    const model = new SecretsModel(); model.start(); reach(model,"climb");
    expect(model.advance()).toBe(false); expect(model.state.stage).toBe("climb");
    model.completeClimb(); expect(model.advance()).toBe(true); expect(model.state.stage).toBe("secret");
  });
  it("has no backward passage API and restores only earned passage milestones", () => {
    const model = new SecretsModel(); model.start(); reach(model,"push");
    expect(model.state.heard).toBe(3); expect("previous" in model).toBe(false);
    const restored = new SecretsModel(); restored.restore(CLIMB_INDEX);
    expect(restored.state.climbComplete).toBe(false); expect(restored.state.heard).toBe(0);
    expect(restored.state.journal.some(line => EXCHANGES.some(exchange => exchange.text === line.text))).toBe(false);
    restored.restore(CLIMB_INDEX+1);
    expect(restored.state.climbComplete).toBe(true);
    expect(restored.state.journal.filter(line => line.kind === "action")).toEqual([
      {kind:"action",speaker:"Bran",text:"Reached the upper window and heard all three exchanges."}
    ]);
    for (const exchange of EXCHANGES) expect(restored.state.journal).toContainEqual(exchange);
  });
  it("ends with Bran alive and injured, and restart clears progress", () => {
    const model = new SecretsModel(); model.start(); reach(model,"ending");
    expect(model.state.bran).toBe("survived"); expect(model.line).toBeNull(); expect(model.advance()).toBe(false);
    model.restart(); expect(model.state.stage).toBe("title"); expect(model.state.heard).toBe(0); expect(model.state.journal).toEqual([]);
  });
  it("pauses story progression without altering journal history", () => {
    const model = new SecretsModel(); model.start(); model.advance(); const prior = structuredClone(model.state);
    model.setPaused(true); expect(model.advance()).toBe(false); model.setPaused(false); expect(model.state).toEqual(prior);
    model.advance(); expect(model.state.journal.slice(0,prior.journal.length)).toEqual(prior.journal);
  });
});
