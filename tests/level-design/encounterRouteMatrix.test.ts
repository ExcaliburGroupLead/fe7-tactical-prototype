import { describe, expect, it } from "vitest";
import { HIGH_ROAD_EXIT, HIGH_ROAD_PARTY, HighRoadEscape } from "../../dev/level-design/high-road-scenario";
import { openWolfswoodRescue, replayWolfswoodRescue, WOLFSWOOD_REVIEW_SAVE_KEY, type WolfswoodInput } from "../../src/got-story/wolfswood/tape";
import { isAlive } from "../../src/rules/stats";
import { evaluateObjective } from "../../src/rules/objectives";

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length < 2) return [Array.from(items)];
  return items.flatMap((item, index) => permutations(items.filter((_, i) => i !== index)).map(rest => [item, ...rest]));
}

type PartyId = typeof HIGH_ROAD_PARTY[number];
const approach: Record<PartyId, readonly [number, number]> = {
  escort: [5, 2], traveler: [4, 2], bow: [3, 3], axe: [2, 2],
};
function move(s: HighRoadEscape, id: PartyId, to: { x: number; y: number }) {
  s.battle.clickTile(s.battle.state.units[id].position);
  s.battle.clickTile(to);
}
function advanceToPlayer(s: HighRoadEscape) {
  for (let i = 0; i < 16 && s.battle.state.phase !== "player" && s.outcome() === "in-progress"; i++) s.battle.enemyStep();
  expect(s.battle.state.phase).toBe("player");
}
function firstTurn(s: HighRoadEscape, combat: boolean) {
  for (const id of ["escort", "traveler", "bow", "axe"] as const) {
    const [x, y] = approach[id];
    move(s, id, { x, y });
    if (combat && (id === "escort" || id === "bow")) {
      const target = id === "escort" ? "raider-north" : "raider-road";
      const item = s.battle.state.units[id].equippedItemId!;
      const before = JSON.stringify(s.battle.state);
      const uses = s.battle.state.itemInstances[item].uses;
      s.battle.chooseWeapon(item);
      s.battle.clickTile(s.battle.state.units[target].position);
      expect(s.battle.forecast()).toMatchObject({ range: id === "escort" ? 1 : 2, defender: { canCounter: id === "escort" } });
      expect(JSON.stringify(s.battle.state)).toBe(before);
      const result = s.battle.confirmCombat();
      expect(result.kind).toBe("combat");
      expect(s.battle.state.itemInstances[item].uses).toBeLessThan(uses);
    } else {
      s.battle.execute({ type: "wait", unitId: id });
    }
  }
  advanceToPlayer(s);
}
const escapeCases = [false, true].flatMap(combat => permutations(HIGH_ROAD_PARTY).map(order => ({
  route: combat ? "melee+bow" : "Wait-only", order: order.join(" → "), ids: order, combat,
})));

describe("Level route matrix (stock fixtures; no balance changes)", () => {
  it.each(escapeCases)("High Road $route / $order", ({ ids, combat }) => {
    const s = new HighRoadEscape();
    firstTurn(s, combat);
    expect(s.battle.state.turn).toBe(2);
    expect(s.outcome()).toBe("in-progress");
    expect(s.escapedIds()).toEqual([]);
    // Fixed seed and approach: avoiding player-initiated combat keeps both
    // raiders alive; engaging them clears the road but still cannot win by rout.
    const livingEnemies = Object.values(s.battle.state.units).filter(u => u.faction === "enemy" && isAlive(u));
    expect(livingEnemies).toHaveLength(combat ? 0 : 2);
    expect(evaluateObjective(s.battle.state)).toEqual({});
    const departed: PartyId[] = [];
    for (const id of ids) {
      // All four activations occur on turn 2. The last stock Wait can
      // auto-advance the phase before the scenario adapter latches victory.
      expect(s.battle.state.turn).toBe(2);
      expect(isAlive(s.battle.state.units[id])).toBe(true);
      move(s, id, HIGH_ROAD_EXIT);
      expect(s.canEscape()).toBe(true);
      expect(s.escapedIds()).toEqual(departed);
      expect(s.outcome()).toBe("in-progress");
      s.escape();
      departed.push(id);
      expect(s.escapedIds()).toEqual(departed);
      expect(s.battle.state.units[id]).toBeUndefined();
      expect(s.battle.state.requiredUnitIds).toEqual(HIGH_ROAD_PARTY.filter(u => !departed.includes(u)));
      expect(s.outcome()).toBe(departed.length === 4 ? "escaped" : "in-progress");
      if (s.outcome() === "in-progress") advanceToPlayer(s);
    }
    expect(() => s.escape()).toThrow();
    s.reset();
    expect(s.outcome()).toBe("in-progress");
    expect(s.escapedIds()).toEqual([]);
    expect(s.battle.state.requiredUnitIds).toEqual(HIGH_ROAD_PARTY);
  });

  const origins = { robb: [3, 2], theon: [3, 3], summer: [4, 3] } as const;
  const rescueCases = [false, true].flatMap(delay =>
    permutations(["robb", "theon", "summer"] as const).flatMap(ids =>
      (["robb", "theon"] as const).map(rescuer => ({
        route: delay ? "one-turn delay" : "immediate", order: ids.join(" → "), delay, ids, rescuer,
      }))));
  it.each(rescueCases)("Wolfswood $route / $order / $rescuer", ({ delay, ids, rescuer }) => {
    const storageData = new Map([
      ["got-story:high-road-escape:v1", "unrelated High Road"],
      ["got-story:post-high-road:v1", "unrelated story"],
      ["got-story:wolfswood-rescue:v1", "unrelated campaign rescue"],
    ]);
    const storage = { getItem: (k: string) => storageData.get(k) ?? null,
      setItem: (k: string, v: string) => { storageData.set(k, v); }, removeItem: (k: string) => { storageData.delete(k); } };
    const session = openWolfswoodRescue(storage, WOLFSWOOD_REVIEW_SAVE_KEY);
    const s = session.scenario, b = s.battle;
    const bytes = () => storage.getItem(WOLFSWOOD_REVIEW_SAVE_KEY);
    const committed = (input: WolfswoodInput) => {
      expect(session.input(input)?.ok).toBe(true);
      expect(replayWolfswoodRescue(bytes()).scenario.battle.state).toEqual(b.state);
    };
    if (delay) committed({ command: "end" });
    expect(b.state.units.bran.stats.hp).toBe(delay ? 4 : 16);
    const branHp = b.state.units.bran.stats.hp;
    for (const id of ids) {
      expect(s.dangerIds()).toEqual(["wildling-near"]);
      const before = bytes(), from = b.state.units[id].position;
      session.input({ tile: [from.x, from.y] });
      session.input({ tile: [...origins[id]] });
      session.input({ command: "attack" });
      session.input({ tile: [4, 2] });
      expect(b.forecast()).toMatchObject({ range: id === "theon" ? 2 : 1, defender: { canCounter: id !== "theon" } });
      expect(bytes()).toBe(before);
      committed({ command: "confirm" });
      expect(s.outcome()).toBe("in-progress");
    }
    expect(s.dangerIds()).toEqual([]);
    expect(isAlive(b.state.units["wildling-far"])).toBe(true);
    committed({ command: "end" });
    expect(b.state.turn).toBe(delay ? 3 : 2);
    expect(b.state.units.bran.stats.hp).toBe(branHp);
    const from = b.state.units[rescuer].position, before = bytes();
    session.input({ tile: [from.x, from.y] });
    session.input({ tile: [4, 2] });
    expect(s.canSecure()).toBe(true);
    expect(s.outcome()).toBe("in-progress");
    session.input({ command: "back" });
    expect(bytes()).toBe(before);
    session.input({ tile: [4, 2] });
    committed({ command: "secure" });
    expect(s.outcome()).toBe("rescued");
    expect(s.securedBy()).toBe(rescuer);
    expect(isAlive(b.state.units.osha)).toBe(true);
    expect(isAlive(b.state.units["wildling-far"])).toBe(true);
    expect(b.state.log.filter(line => line.includes("secured Bran"))).toHaveLength(1);
    const completed = bytes(), reload = openWolfswoodRescue(storage, WOLFSWOOD_REVIEW_SAVE_KEY);
    expect(reload.scenario.battle.state).toEqual(b.state);
    expect(reload.scenario.securedBy()).toBe(rescuer);
    expect(reload.takePlayback().clips).toEqual([]);
    expect(() => reload.input({ command: "secure" })).toThrow();
    expect(bytes()).toBe(completed);
    expect(storageData.get("got-story:high-road-escape:v1")).toBe("unrelated High Road");
    expect(storageData.get("got-story:post-high-road:v1")).toBe("unrelated story");
    expect(storageData.get("got-story:wolfswood-rescue:v1")).toBe("unrelated campaign rescue");
  });
});
