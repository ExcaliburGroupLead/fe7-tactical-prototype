import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { performAction, type ActionResult } from "../../src/rules/actions";
import { buildOriginalCombatClips } from "../../src/got-pov/originalCombatPresentation";
import { combatFrame } from "../../src/got-pov/combatPresentation";

function melee() {
  const state = createPlayableScenario();
  state.units.bandit.position = { x: 2, y: 5 };
  return state;
}

describe("canonical resolved-round playback", () => {
  test.each([{ rolls: [0] }, { rolls: [99] }, { rolls: [35, 75, 2] }])("plays actual hit/miss/critical facts without changing state for rolls $rolls", ({ rolls }) => {
    const before = melee(), after = structuredClone(before);
    const result = performAction(after, { type: "attack", attackerId: "lord", defenderId: "bandit", randomNumbers: rolls });
    if (result.kind !== "combat") throw new Error("Expected a real combat result");
    const snapshots = structuredClone({ before, after, result });
    const clips = buildOriginalCombatClips(before, after, [result], "verified-action");
    expect(clips).toHaveLength(result.rounds.length);
    for (const [index, round] of result.rounds.entries()) {
      const clip = clips[index];
      expect(clip).toMatchObject({ hit: round.hit, critical: round.critical, damage: round.damage, hpAfter: round.targetHpAfter });
      expect(clip.actor.id).toBe(round.actorId); expect(clip.target.id).toBe(round.targetId);
      expect(clip.amount).toBe(Math.min(clip.hpBefore, round.damage));
      expect(combatFrame(clip, Infinity).displayTargetHp).toBe(round.targetHpAfter);
      if (!round.hit) expect(combatFrame(clip, 440).targetAction).toBe("ready");
    }
    expect({ before, after, result }).toEqual(snapshots);
  });

  test("real controller confirmation returns the only rounds played", () => {
    const controller = new BattleController(melee);
    controller.clickTile({ x: 1, y: 5 }); controller.clickTile({ x: 1, y: 5 });
    controller.chooseWeapon(controller.state.units.lord.equippedItemId!); controller.clickTile({ x: 2, y: 5 });
    const before = controller.previewState();
    const result = controller.confirmCombat();
    const committed = structuredClone(controller.state);
    const clips = buildOriginalCombatClips(before, controller.state, [result]);
    expect(clips.length).toBeGreaterThan(0);
    for (const clip of clips) { combatFrame(clip, 0); combatFrame(clip, Infinity, true); }
    expect(controller.state).toEqual(committed);
  });

  test("rejects missing/reordered damage facts instead of replaying a guessed exchange", () => {
    const before = melee(), after = structuredClone(before);
    const result = performAction(after, { type: "attack", attackerId: "lord", defenderId: "bandit", randomNumbers: [99] });
    if (result.kind !== "combat") throw new Error("Expected combat");
    const broken = structuredClone(result); broken.rounds[0].targetHpAfter += 1;
    expect(() => buildOriginalCombatClips(before, after, [broken])).toThrow(/missing or repeating/);
    const empty: ActionResult[] = [{ kind: "none" }];
    expect(buildOriginalCombatClips(before, before, empty)).toEqual([]);
  });
});
