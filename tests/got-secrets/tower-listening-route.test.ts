import { describe, expect, it } from "vitest";
import { TowerController, type TowerInput } from "../../src/got-secrets/tower";
import { TOWER_CLIMB_ROUTE, towerRouteReached } from "../helpers/towerRoute";

const idle: TowerInput = {left: false, right: false, jump: false, climb: false, listen: false};
function tick(game: TowerController, seconds: number, input: Partial<TowerInput> = {}, hz = 60) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += 1 / hz)
    game.step({...idle, ...input}, Math.min(1 / hz, seconds - elapsed, .05));
}
function until(game: TowerController, condition: () => boolean, input: Partial<TowerInput> = {}, hz = 60) {
  let frames = 0;
  while (!condition() && frames++ < 30 * hz) tick(game, 1 / hz, input, hz);
  expect(condition(), "the route reaches its observed condition through ordinary input").toBe(true);
}
function earnedWindow(hz = 60) {
  const game = new TowerController();
  for (const step of TOWER_CLIMB_ROUTE)
    until(game, () => towerRouteReached(step.goal, game.state), Object.fromEntries(step.controls.map(control => [control, true])), hz);
  expect(game.atWindow).toBe(true);
  expect(game.state.fragments).toBe(0);
  until(game, () => game.cue === "footsteps", {}, hz);
  until(game, () => game.cue === "quiet", {}, hz);
  return game;
}

describe("legacy Secrets listening input timing", () => {
  it("reproduces the stale footsteps assertion completing another exchange before the intended retry", () => {
    const game = earnedWindow();
    until(game, () => game.state.fragments === 1, {listen: true});
    // An assertion can observe the end of footsteps. Preparing/focusing the
    // real control afterward can cross into quiet before input is pressed.
    until(game, () => game.state.phaseTime >= 7.9);
    expect(game.cue).toBe("footsteps");
    tick(game, .2);
    expect(game.cue).toBe("quiet");
    until(game, () => game.state.retries > 0, {listen: true});
    expect(game.state.notice).toContain("Someone turns toward the window");
    expect(game.state.fragments).toBe(2);
  });

  it.each([12, 20, 30, 60, 144])("keeps one continuous hold through the first retry at %i Hz without losing or inventing an exchange", hz => {
    const game = earnedWindow(hz);
    until(game, () => game.state.fragments === 1, {listen: true}, hz);
    tick(game, .2, {listen: true}, hz); // delayed count observation
    until(game, () => game.state.retries > 0, {listen: true}, hz);
    tick(game, .2, {listen: true}, hz); // delayed release after notice observation
    expect(game.state.fragments).toBe(1);
    expect(game.state.retries).toBe(1);
    expect(game.state.completed).toBe(false);
    // Release, then earn each remaining exchange in a fresh quiet interval.
    for (const count of [2, 3]) {
      until(game, () => game.cue === "footsteps", {}, hz);
      until(game, () => game.cue === "quiet" && game.state.recovery === 0, {}, hz);
      until(game, () => game.state.fragments === count, {listen: true}, hz);
    }
    expect(game.state.fragments).toBe(3);
    expect(game.state.completed).toBe(true);
    expect(game.state.retries).toBe(1);
    expect(game.state.falls).toBe(0);
  });
});
