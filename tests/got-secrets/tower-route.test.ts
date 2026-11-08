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

  it("reproduces the packaged touch trace walking off while preparing the next chord", () => {
    function approach() {
      const game = new TowerController();
      tick(game, 1.6, { climb: true });
      tick(game, 83 / 180, { right: true, climb: true });
      expect(game.state.x).toBeCloseTo(273);
      expect(game.state.y).toBe(920);
      return game;
    }
    const old = approach();
    // Trace: x273 at 747998ms, 300ms of bounding-box work, then 70ms
    // touchEnd and 60ms touchStart. Jump arrives beyond the coyote window.
    tick(old, .37, { right: true, climb: true });
    tick(old, .06);
    tick(old, 2, { right: true, jump: true, climb: true });
    expect(old.state.checkpoint).toBe(1);
    expect(old.state.falls).toBeGreaterThan(0);

    const prepared = approach();
    // The same native dispatch latency with targets measured before movement.
    tick(prepared, .07, { right: true, climb: true });
    tick(prepared, .06);
    tick(prepared, 1, { right: true, jump: true, climb: true });
    expect(towerRouteReached({ kind: "grip", number: 2 }, prepared.state)).toBe(true);
    tick(prepared, .06);
    tick(prepared, 2, { climb: true });
    expect(prepared.state.checkpoint).toBe(2);
    expect(prepared.state.falls).toBe(0);
  });

  it("reproduces the desktop trace's delayed first observation and verifies observe-then-stop ordering", () => {
    const old = new TowerController();
    tick(old, 1.6, { climb: true });
    // The pressed-control check plus first locator read returned only after
    // the painted x had reached 320, already beyond balcony 1's support.
    tick(old, 130 / 180, { right: true, climb: true });
    expect(old.state.x).toBeCloseTo(320);
    expect(towerRouteReached({ kind: "x", minimum: 225 }, old.state)).toBe(true);
    tick(old, .17, { right: true, climb: true }); // Recorded key-up round trip.
    tick(old, .10, { climb: true });
    tick(old, .11, { right: true, climb: true }); // Right precedes Jump.
    tick(old, 2, { right: true, jump: true, climb: true });
    expect(old.state.checkpoint).toBe(1);
    expect(old.state.falls).toBeGreaterThan(0);

    const observed = new TowerController();
    tick(observed, 1.6, { climb: true });
    while (!towerRouteReached({ kind: "x", minimum: 225 }, observed.state))
      tick(observed, 1 / 60, { right: true, climb: true });
    tick(observed, .17, { right: true, climb: true });
    tick(observed, 1.2, { climb: true }); // All later observation/preparation is stationary.
    expect(observed.state.grounded).toBe(true);
    tick(observed, .11, { right: true, climb: true });
    tick(observed, 1.1, { right: true, jump: true, climb: true });
    expect(towerRouteReached({ kind: "grip", number: 2 }, observed.state)).toBe(true);
    tick(observed, 2, { climb: true });
    expect(observed.state.checkpoint).toBe(2);
    expect(observed.state.falls).toBe(0);
  });

  it.each([12, 20, 30, 60, 144].flatMap(hz => [0, .2].flatMap(lift => [0, .42].map(delay => ({ hz, lift, delay })))))(
    "earns every balcony/window at $hz Hz with $delay second observation/release and $lift second native gesture gaps", ({ hz, lift, delay }) => {
    const game = new TowerController(), frame = 1 / hz;
    const checkpoints: number[] = [];
    for (const step of TOWER_CLIMB_ROUTE) {
      const input = Object.fromEntries(step.controls.map(control => [control, true]));
      if (step.controls.includes("jump")) tick(game, .11, { right: true, climb: true }, frame);
      let frames = 0;
      while (!towerRouteReached(step.goal, game.state) && frames++ < hz * 15)
        tick(game, frame, input, frame);
      expect(frames, `route step ${JSON.stringify(step)}`).toBeLessThan(hz * 15);
      // UI notifications + automation can lag. The old chord stays held
      // until observation, with no extra bounds queries before its release.
      tick(game, delay, input, frame); // Up to 350ms observation plus 70ms native release.
      // Keyboard retains Climb. Native touch ends/represses the whole chord;
      // its small real lift interval must not turn a grip observation into
      // an invented landing or require writing held/controller state.
      tick(game, lift, {}, frame);
      // The actual helper restores native Climb before disposing the
      // observer/preparing the next chord; this work cannot keep walking.
      tick(game, 1.2, { climb: true }, frame);
      if (step.goal.kind === "balcony") checkpoints.push(game.state.checkpoint);
    }
    expect(checkpoints).toEqual([1, 2, 3, 4, 5]);
    expect(game.state.falls).toBe(0);
    expect(game.atWindow).toBe(true);
    expect(game.state.fragments).toBe(0);
    expect(game.state.completed).toBe(false);
  });

  function earnedWindow() {
    const game = new TowerController();
    for (const step of TOWER_CLIMB_ROUTE) {
      let frames = 0;
      const input = Object.fromEntries(step.controls.map(control => [control, true]));
      while (!towerRouteReached(step.goal, game.state) && frames++ < 900) tick(game, 1 / 60, input);
      expect(frames).toBeLessThan(900);
    }
    expect(game.atWindow).toBe(true);
    return game;
  }

  it("reproduces the desktop trace's final leftward overshoot beyond the actual window", () => {
    const game = earnedWindow();
    tick(game, .6, { left: true });
    expect(game.state.x).toBeCloseTo(392);
    expect(game.state.y).toBe(310);
    expect(game.state.checkpoint).toBe(5);
    expect(game.state.x <= 480).toBe(true); // The old final route goal passes.
    expect(game.atWindow).toBe(false);
  });

  it("rejects the touch trace's retained checkpoint after falling onto the lower balcony", () => {
    const game = earnedWindow();
    tick(game, .4, { right: true }); // Leave the upper balcony's right edge.
    tick(game, .7);
    tick(game, 140 / 180, { left: true });
    expect(game.state.x).toBeCloseTo(432);
    expect(game.state.y).toBe(410);
    expect(game.state.checkpoint).toBe(5);
    expect(game.state.x <= 480).toBe(true); // Both old route goals pass.
    expect(towerRouteReached({ kind: "balcony", number: 5 }, game.state)).toBe(false);
    expect(game.atWindow).toBe(false);
  });
});
