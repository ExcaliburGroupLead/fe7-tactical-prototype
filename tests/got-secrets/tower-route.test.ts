import { describe, expect, it } from "vitest";
import { TowerController, type TowerInput } from "../../src/got-secrets/tower";
import { TOWER_CLIMB_ROUTE, towerRouteReached } from "../helpers/towerRoute";

const idle: TowerInput = { left: false, right: false, jump: false, climb: false, listen: false };
function tick(game: TowerController, seconds: number, input: Partial<TowerInput> = {}, frame = 1 / 60) {
  // Match the scene's per-render-frame clamp; slow frames do not advance time
  // by their entire wall-clock duration. No direct assignment to game.state.
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += frame)
    game.step({ ...idle, ...input }, Math.min(frame, seconds - elapsed, .05));
}

function oldRoute(movementScale = 1, beforeClimb = 0) {
  const game = new TowerController();
  tick(game, 1.6, { climb: true });
  tick(game, .55 * movementScale, { right: true });
  tick(game, .4 * movementScale, { right: true, jump: true });
  const afterJump = structuredClone(game.state);
  tick(game, beforeClimb);
  tick(game, 3, { climb: true });
  return { game, afterJump };
}

describe("Secrets real-input climb route", () => {
  it("reproduces the old route's five-pixel margin and failure after a small timing loss", () => {
    const uninterrupted = oldRoute();
    expect(uninterrupted.afterJump.x).toBe(361);
    expect(uninterrupted.game.state.checkpoint).toBe(2);
    const slower = oldRoute(.95);
    expect(slower.afterJump.x).toBeCloseTo(352.45); // Next grip begins catching at x356.
    expect(slower.game.state.checkpoint).toBe(1);
    expect(slower.game.state.falls).toBe(1);
  });

  it("reproduces a fall when separate holds leave the jump without a grip for half a second", () => {
    const { game } = oldRoute(1, .5);
    expect(game.state.checkpoint).toBe(1);
    expect(game.state.falls).toBe(1);
  });

  it.each([12, 20, 30, 60, 144])("earns all five balconies and the window at %i Hz with real input and delayed observations", hz => {
    const game = new TowerController(), frame = 1 / hz;
    const checkpoints: number[] = [];
    for (const step of TOWER_CLIMB_ROUTE) {
      const input = Object.fromEntries(step.controls.map(control => [control, true]));
      let frames = 0;
      while (!towerRouteReached(step.goal, game.state) && frames++ < hz * 15)
        tick(game, frame, input, frame);
      expect(frames, `route step ${JSON.stringify(step)}`).toBeLessThan(hz * 15);
      // UI notifications + automation can lag. The chord remains held until
      // observation, then no controls are held during a slow next interaction.
      tick(game, .2, input, frame);
      tick(game, .5, {}, frame);
      if (step.goal.kind === "balcony") checkpoints.push(game.state.checkpoint);
    }
    expect(checkpoints).toEqual([1, 2, 3, 4, 5]);
    expect(game.state.falls).toBe(0);
    expect(game.atWindow).toBe(true);
    expect(game.state.fragments).toBe(0);
    expect(game.state.completed).toBe(false);
  });
});
