import { describe, expect, it } from "vitest";
import { TIMELINE } from "../../src/got-prologue/model";
import {
  applyTutorialAction,
  canLeaveTutorial,
  createTutorialState,
  initialTutorialProgress,
  lessonForPassage,
  rewindTutorialProgress,
  validateTutorialProgress,
  type TutorialAction,
  type TutorialProgress,
  type TutorialState
} from "../../src/got-prologue/tutorial";

const afterApproach: TutorialProgress = { approach: 2, clash: 0, endTurn: 0, escape: 0 };
const afterClash: TutorialProgress = { ...afterApproach, clash: 1 };
const afterEndTurn: TutorialProgress = { ...afterClash, endTurn: 1 };
const complete: TutorialProgress = { ...afterEndTurn, escape: 1 };

function perform(state: TutorialState, passage: number, actions: TutorialAction[]): TutorialState {
  for (const action of actions) state = applyTutorialAction(state, passage, action);
  return state;
}

function expectAtomicRejection(state: TutorialState, passage: number, action: TutorialAction, message?: RegExp): void {
  const before = structuredClone(state);
  expect(() => applyTutorialAction(state, passage, action)).toThrow(message);
  expect(state).toEqual(before);
}

describe("prologue tutorial actions", () => {
  it("anchors four lessons to the authored narrative passages and routes", () => {
    const gates = [[5, "approach", "approach:0"], [16, "clash", "duel:0"], [17, "endTurn", "duel:1"], [27, "escape", "escape:1"]] as const;
    for (const [index, id, beat] of gates) {
      expect(`${TIMELINE[index].stage}:${TIMELINE[index].lineIndex}`).toBe(beat);
      expect(lessonForPassage(index)?.id).toBe(id);
    }
    expect(lessonForPassage(4)).toBeNull();
    expect(lessonForPassage(28)).toBeNull();
    for (const index of [5, 27]) {
      const lesson = lessonForPassage(index)!;
      expect(lesson.route[0]).toEqual(lesson.origin);
      expect(lesson.route.at(-1)).toEqual(lesson.target);
      expect(lesson.movementCost).toBe(5);
      expect(lesson.route.slice(1).reduce((cost, target, step) => cost +
        (Math.abs(target[0] - lesson.route[step][0]) + Math.abs(target[1] - lesson.route[step][1])) / 32, 0)).toBe(5);
    }
    expect(lessonForPassage(5)?.origin).toEqual([368, 432]);
    expect(lessonForPassage(5)?.target).toEqual([368, 272]);
    expect(lessonForPassage(27)?.origin).toEqual([304, 432]);
    expect(lessonForPassage(27)?.target).toEqual([208, 496]);
  });

  it("allows immediate Wait or optional Back practice after selecting and moving Will", () => {
    const origin = structuredClone(lessonForPassage(5)!.origin);
    const initial = createTutorialState();
    const selected = applyTutorialAction(initial, 5, { type: "select", actor: "will" });
    const preview = applyTutorialAction(selected, 5, { type: "preview-move", target: [368, 272] });
    expect(preview.progress).toEqual(initialTutorialProgress());
    expect(preview.preview).toEqual({ type: "move", target: [368, 272] });
    expect(canLeaveTutorial(5, preview.progress)).toBe(false);
    expect(applyTutorialAction(preview, 5, { type: "wait" })).toEqual(createTutorialState(afterApproach));
    const canceled = applyTutorialAction(preview, 5, { type: "back" });
    expect(canceled.progress).toEqual({ approach: 1, clash: 0, endTurn: 0, escape: 0 });
    expect(canceled.preview).toBeNull();
    expect(canceled.selectedActor).toBe("will");
    expect(lessonForPassage(5)!.origin).toEqual(origin);
    expectAtomicRejection(canceled, 5, { type: "wait" }, /Preview/);
    const committed = perform(canceled, 5, [{ type: "preview-move", target: [368, 272] }, { type: "wait" }]);
    expect(committed).toEqual(createTutorialState(afterApproach));
    expect(canLeaveTutorial(5, committed.progress)).toBe(true);
    expect(initial).toEqual(createTutorialState());
    expect(preview.progress.approach).toBe(0);
  });

  it("rejects wrong actors, destinations and confirmations before a preview atomically", () => {
    const state = createTutorialState();
    expectAtomicRejection(state, 5, { type: "select", actor: "gared" });
    expectAtomicRejection(state, 5, { type: "preview-move", target: [368, 272] }, /Select/);
    const selected = applyTutorialAction(state, 5, { type: "select", actor: "will" });
    for (const target of [[368, 304], [208, 496], [368], ["368", 272], null])
      expectAtomicRejection(selected, 5, { type: "preview-move", target } as unknown as TutorialAction, /destination/);
    expectAtomicRejection(selected, 5, { type: "confirm-attack" });
    expectAtomicRejection(selected, 5, { type: "escape" });
  });

  it("does not count deselection as practicing Back on a movement preview", () => {
    let state = createTutorialState();
    expect(applyTutorialAction(state, 5, { type: "back" })).toBe(state);
    state = perform(state, 5, [{ type: "select", actor: "will" }, { type: "back" }]);
    expect(state).toEqual(createTutorialState());
    state = perform(state, 5, [{ type: "select", actor: "will" }, { type: "preview-move", target: [368, 272] }, { type: "select", actor: "will" }]);
    expect(state.progress.approach).toBe(0);
    expect(state.preview).toBeNull();
  });

  it("opens the Other forecast only for selected Waymar, and Back cancels without spending his action", () => {
    const initial = createTutorialState(afterApproach);
    expectAtomicRejection(initial, 16, { type: "target", target: "other" });
    expectAtomicRejection(initial, 16, { type: "confirm-attack" }, /forecast/);
    let state = applyTutorialAction(initial, 16, { type: "select", actor: "waymar" });
    expectAtomicRejection(state, 16, { type: "target", target: "gared" } as unknown as TutorialAction);
    expectAtomicRejection(state, 16, { type: "preview-move", target: [450, 240] }, /movement/);
    state = applyTutorialAction(state, 16, { type: "target", target: "other" });
    expect(state.preview).toEqual({ type: "attack", target: "other" });
    expect(state.progress).toEqual(afterApproach);
    const canceled = applyTutorialAction(state, 16, { type: "back" });
    expect(canceled.preview).toBeNull();
    expect(canceled.progress.clash).toBe(0);
    expectAtomicRejection(canceled, 16, { type: "confirm-attack" }, /forecast/);
    state = perform(canceled, 16, [{ type: "target", target: "other" }, { type: "confirm-attack" }]);
    expect(state).toEqual(createTutorialState(afterClash));
    expect(canLeaveTutorial(16, state.progress)).toBe(true);
    expect(initial).toEqual(createTutorialState(afterApproach));
  });

  it("requires the spent attack before ending the player phase and permits no new activation there", () => {
    expectAtomicRejection(createTutorialState(afterApproach), 17, { type: "confirm-end-turn" }, /earlier/);
    const ready = createTutorialState(afterClash);
    expect(canLeaveTutorial(17, ready.progress)).toBe(false);
    expectAtomicRejection(ready, 17, { type: "select", actor: "waymar" });
    expectAtomicRejection(ready, 17, { type: "target", target: "other" });
    const ended = applyTutorialAction(ready, 17, { type: "confirm-end-turn" });
    expect(ended).toEqual(createTutorialState(afterEndTurn));
    expect(canLeaveTutorial(17, ended.progress)).toBe(true);
    expect(() => validateTutorialProgress(ended.progress, 18)).not.toThrow();
    expectAtomicRejection(ready, 16, { type: "confirm-end-turn" });
  });

  it("commits Gared's movement and Escape objective atomically after preview", () => {
    const initial = createTutorialState(afterEndTurn);
    expectAtomicRejection(initial, 27, { type: "escape" }, /Preview/);
    let state = perform(initial, 27, [{ type: "select", actor: "gared" }, { type: "preview-move", target: [208, 496] }]);
    expect(state.progress.escape).toBe(0);
    expect(canLeaveTutorial(27, state.progress)).toBe(false);
    state = applyTutorialAction(state, 27, { type: "back" });
    expect(state.progress).toEqual(afterEndTurn);
    expect(state.preview).toBeNull();
    expectAtomicRejection(state, 27, { type: "escape" });
    state = perform(state, 27, [{ type: "preview-move", target: [208, 496] }, { type: "escape" }]);
    expect(state).toEqual(createTutorialState(complete));
    expect(canLeaveTutorial(27, state.progress)).toBe(true);
    expect(canLeaveTutorial(28, state.progress)).toBe(true);
    expect(initial.progress.escape).toBe(0);
  });

  it.each([
    [5, afterApproach, "wait"], [16, afterClash, "confirm-attack"], [17, afterEndTurn, "confirm-end-turn"], [27, complete, "escape"]
  ] as const)("makes repeat committed commands idempotent at passage %i without allowing rollback or another action", (index, progress, type) => {
    const state = createTutorialState(progress);
    expect(applyTutorialAction(state, index, { type })).toBe(state);
    expect(applyTutorialAction(state, index, { type: "back" })).toBe(state);
    expectAtomicRejection(state, index, { type: "select", actor: lessonForPassage(index)!.actor }, /already committed/);
  });

  it("rejects tutorial actions outside a lesson and rejects unknown commands", () => {
    expectAtomicRejection(createTutorialState(), 0, { type: "select", actor: "will" }, /no player tutorial/);
    expectAtomicRejection(createTutorialState(), 5, { type: "debug-complete" } as unknown as TutorialAction, /not supported/);
  });

  it("allows nonlesson narrative passages only after the previous lesson has been completed", () => {
    for (let index = -1; index <= TIMELINE.length; index++) {
      if (lessonForPassage(index)) continue;
      const progress = index < 5 ? initialTutorialProgress() : index < 16 ? afterApproach : index < 17 ? afterClash : index < 27 ? afterEndTurn : complete;
      expect(canLeaveTutorial(index, progress)).toBe(true);
    }
    expect(() => canLeaveTutorial(6, initialTutorialProgress())).toThrow(/earlier/);
    expect(() => canLeaveTutorial(18, afterClash)).toThrow(/earlier/);
    expect(() => canLeaveTutorial(28, afterEndTurn)).toThrow(/earlier/);
  });
});

describe("tutorial checkpoint reconstruction", () => {
  it.each([
    [-1, initialTutorialProgress()], [5, initialTutorialProgress()], [6, afterApproach], [16, afterApproach],
    [17, afterClash], [18, afterEndTurn], [27, afterEndTurn], [28, complete]
  ] as const)("prunes the reached and future lessons on Previous to passage %i", (index, expected) => {
    const before = structuredClone(complete);
    const progress = rewindTutorialProgress(complete, index);
    expect(progress).toEqual(expected);
    expect(complete).toEqual(before);
    expect(() => validateTutorialProgress(progress, index)).not.toThrow();
    expect(createTutorialState(progress).preview).toBeNull();
  });

  it("clears movement Back practice when its passage is revisited", () => {
    const progress = rewindTutorialProgress({ approach: 1, clash: 0, endTurn: 0, escape: 0 }, 5);
    expect(progress).toEqual(initialTutorialProgress());
  });

  it("serializes durable practice and commitments while dropping selection and previews on restore", () => {
    const preview = perform(createTutorialState(), 5, [
      { type: "select", actor: "will" }, { type: "preview-move", target: [368, 272] }, { type: "back" },
      { type: "preview-move", target: [368, 272] }
    ]);
    const json = JSON.stringify(preview.progress);
    expect(json).not.toMatch(/selectedActor|preview|target|will/);
    const parsed: unknown = JSON.parse(json);
    validateTutorialProgress(parsed, 5);
    const restored = createTutorialState(parsed);
    expect(restored).toEqual({ progress: { approach: 1, clash: 0, endTurn: 0, escape: 0 }, selectedActor: null, preview: null });
    expectAtomicRejection(restored, 5, { type: "wait" }, /Preview/);
    restored.progress.approach = 0;
    expect(preview.progress.approach).toBe(1);
    expect(parsed.approach).toBe(1);
  });

  it.each([
    null, [], true, "complete", {}, { ...initialTutorialProgress(), preview: null },
    { ...initialTutorialProgress(), approach: "2" }, { ...initialTutorialProgress(), approach: [0] },
    { ...initialTutorialProgress(), approach: -1 }, { ...initialTutorialProgress(), approach: 0.5 },
    { ...initialTutorialProgress(), approach: 3 }, { ...initialTutorialProgress(), clash: 2 },
    { ...initialTutorialProgress(), endTurn: 1 }, { ...initialTutorialProgress(), escape: 1 },
    { ...initialTutorialProgress(), approach: 1, clash: 1 }
  ])("rejects unsupported or unreachable durable progress %j", progress => {
    expect(() => validateTutorialProgress(progress, 5)).toThrow();
  });

  it("rejects future completion, missing earlier lessons, unsupported indexes and forward rewind requests", () => {
    expect(() => validateTutorialProgress(afterApproach, 4)).toThrow(/future/);
    expect(() => validateTutorialProgress(afterClash, 5)).toThrow(/future/);
    expect(() => validateTutorialProgress(afterApproach, 17)).toThrow(/earlier/);
    expect(() => validateTutorialProgress(initialTutorialProgress(), TIMELINE.length + 1)).toThrow(/passage index/);
    expect(() => rewindTutorialProgress(initialTutorialProgress(), 6)).toThrow(/earlier/);
  });
});
