import { describe, expect, it } from "vitest";
import { BattleController } from "../../src/battleController";
import { createWolfswoodRecon } from "../../src/content/storyLevels/wolfswoodRecon";
import { committedBattleSnapshot } from "../../src/rules/battleSnapshot";
import { evaluateObjective } from "../../src/rules/objectives";
import type { Position } from "../../src/rules/types";

const p = (x: number, y: number): Position => ({ x, y });
const routes = {
  road: [p(5,5), p(7,3)],
  forest: [p(1,3), p(2,1), p(4,1), p(6,1), p(7,3)]
};

function moveScout(board: BattleController, to: Position) {
  board.clickTile(board.state.units.scout.position);
  expect(board.mode).toBe("move");
  board.clickTile(to);
  expect(board.mode).toBe("command");
}

function endTurn(board: BattleController) {
  board.execute({ type: "wait", unitId: "scout" });
  // With no other units, confirming Wait automatically advances the turn.
  expect(board.state.phase).toBe("player");
}

describe("Wolfswood Recon on the frozen shared controller", () => {
  for (const [name, route] of Object.entries(routes)) {
    it(`reaches the clearing via ${name} and wins only by committing Inspect`, () => {
      const board = new BattleController(createWolfswoodRecon);
      for (const [index, to] of route.entries()) {
        moveScout(board, to);
        expect(evaluateObjective(board.state)).toEqual({});
        expect(board.state.turn).toBe(index + 1);
        if (index !== route.length - 1) endTurn(board);
      }
      expect(evaluateObjective(committedBattleSnapshot(board.state))).toEqual({});
      expect(board.execute({ type: "seize", unitId: "scout" })).toMatchObject({ kind: "objective", victory: "seize" });
      expect(evaluateObjective(committedBattleSnapshot(board.state))).toEqual({ victory: "seize" });
      const saved = structuredClone(board.state);
      board.clickTile(p(7, 3));
      expect(board.state).toEqual(saved);
      expect(board.finished).toBe(true);
    });
  }

  it("Back restores position, a wall cannot be entered, and a wrong-tile seize cannot finish", () => {
    const board = new BattleController(createWolfswoodRecon);
    moveScout(board, p(2,5));
    board.cancel();
    expect(board.state.units.scout.position).toEqual(p(1,5));
    expect(board.mode).toBe("move");
    expect(() => board.clickTile(p(2,4))).toThrow();
    expect(board.state.units.scout.position).toEqual(p(1,5));
    board.clickTile(p(2,5));
    expect(() => board.execute({ type: "seize", unitId: "scout" })).toThrow();
    expect(evaluateObjective(board.state)).toEqual({});
  });
});
