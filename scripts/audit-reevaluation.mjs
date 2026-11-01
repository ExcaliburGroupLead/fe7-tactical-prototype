import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

// Independent audit probes. A failure reports a known gap, not an FE7 emulator observation.
const root = fileURLToPath(new URL("../", import.meta.url));
const server = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom" });
const results = [];

try {
  const { createReferenceScenario } = await server.ssrLoadModule("/src/content/referenceScenario.ts");
  const { performAction } = await server.ssrLoadModule("/src/rules/actions.ts");
  const { evaluateObjective } = await server.ssrLoadModule("/src/rules/objectives.ts");
  const { forecastCombat, resolveCombat } = await server.ssrLoadModule("/src/rules/combat.ts");
  const { makeFixedRandom, twoRnSuccessRate } = await server.ssrLoadModule("/src/rules/random.ts");
  const { reachableTiles } = await server.ssrLoadModule("/src/rules/movement.ts");
  const { canRescue } = await server.ssrLoadModule("/src/rules/stats.ts");
  const fresh = () => structuredClone(createReferenceScenario());
  const probe = (id, expected, run) => {
    try {
      const observed = run();
      let passed = true;
      try { assert.deepEqual(observed, expected); } catch { passed = false; }
      results.push({ id, expected, observed, passed });
    } catch (error) {
      results.push({ id, expected, error: String(error), passed: false });
    }
  };
  const accepts = (state, action) => {
    try { performAction(state, action); return true; } catch { return false; }
  };

  probe("AUD-01-carried-lord-survives", null, () => {
    const state = fresh();
    performAction(state, { type: "rescue", unitId: "cavalier", targetId: "lord" });
    return evaluateObjective(state).defeat ?? null;
  });

  probe("AUD-02-movement-budget", false, () => {
    const state = fresh();
    state.units.bandit.position = { x: 2, y: 3 };
    performAction(state, { type: "move", unitId: "knight", to: { x: 4, y: 1 } });
    // The first path uses three of MOV 5; this second destination needs three more.
    return reachableTiles(state, "knight").has("7,1") &&
      accepts(state, { type: "move", unitId: "knight", to: { x: 7, y: 1 } });
  });

  probe("AUD-03-acted-unit-cannot-attack", false, () => {
    const state = fresh();
    state.units.knight.hasActed = true;
    return accepts(state, { type: "attack", attackerId: "knight", defenderId: "bandit", randomNumbers: [0] });
  });

  probe("AUD-04-attack-speed-floor", 0, () => {
    const state = fresh();
    state.units.knight.stats.spd = 1;
    state.units.knight.stats.con = 1;
    state.units.knight.equippedItemId = "knight-steel-sword";
    return forecastCombat(state, "knight", "bandit").attacker.attackSpeed;
  });

  probe("AUD-05-displayed-hit-cap", 100, () => {
    const state = fresh();
    state.units.knight.stats.str = 10;
    state.units.knight.stats.skl = 10;
    state.units.knight.equippedItemId = "knight-armorslayer";
    return forecastCombat(state, "knight", "armor").attacker.hit;
  });

  probe("AUD-06-last-use-stops-followup", 1, () => {
    const state = fresh();
    state.units.knight.inventory = ["knight-iron-sword"];
    state.itemInstances["knight-iron-sword"].uses = 1;
    state.units.knight.stats.spd = 20;
    state.units.bandit.equippedItemId = undefined;
    state.units.bandit.stats.def = 99;
    return resolveCombat(state, "knight", "bandit", makeFixedRandom([0])).rounds
      .filter((strike) => strike.actorId === "knight").length;
  });

  probe("AUD-07-out-of-range-followup", 0, () => {
    const state = fresh();
    state.units.knight.position = { x: 7, y: 6 };
    state.units.knight.stats.spd = 20;
    return resolveCombat(state, "knight", "bandit", makeFixedRandom([0])).rounds.length;
  });

  probe("AUD-08-physical-miss-durability", 46, () => {
    const state = fresh();
    state.units.knight.stats.spd = 9;
    state.units.knight.stats.skl = 0;
    resolveCombat(state, "knight", "bandit", makeFixedRandom([99]));
    return state.itemInstances["knight-iron-sword"].uses;
  });

  probe("AUD-09-equipment-stays-owned-after-trade", true, () => {
    const state = fresh();
    performAction(state, { type: "trade", unitId: "knight", targetId: "cleric", unitSlot: 0, targetSlot: 0 });
    const unit = state.units.knight;
    return !unit.equippedItemId || unit.inventory.includes(unit.equippedItemId);
  });

  probe("AUD-10-drop-cannot-teleport-into-wall", false, () => {
    const state = fresh();
    performAction(state, { type: "rescue", unitId: "cavalier", targetId: "lord" });
    state.units.cavalier.hasActed = false;
    return accepts(state, { type: "drop", unitId: "cavalier", to: { x: 4, y: 2 } });
  });

  probe("AUD-11-sleep-prevents-command", false, () => {
    const state = fresh();
    state.units.knight.statuses = [{ type: "sleep", turns: 2 }];
    return accepts(state, { type: "attack", attackerId: "knight", defenderId: "bandit", randomNumbers: [0] });
  });

  probe("AUD-12-distinct-starting-positions", [], () => {
    const positions = new Map();
    for (const unit of Object.values(fresh().units)) {
      const key = `${unit.position.x},${unit.position.y}`;
      positions.set(key, [...(positions.get(key) ?? []), unit.id]);
    }
    return [...positions].filter(([, ids]) => ids.length > 1);
  });

  probe("AUD-13-phase-ownership", false, () => {
    const state = fresh();
    state.phase = "enemy";
    return accepts(state, { type: "attack", attackerId: "knight", defenderId: "bandit", randomNumbers: [0] });
  });

  probe("AUD-14-independent-uniform-two-rn", 8230, () => {
    let hits = 0;
    for (let a = 0; a < 100; a += 1) {
      for (let b = 0; b < 100; b += 1) {
        if (twoRnSuccessRate(70, makeFixedRandom([a, b]))) hits += 1;
      }
    }
    return hits;
  });

  probe("AUD-15-rescue-aid-equality", true, () => {
    const state = fresh();
    state.units.lord.stats.con = 15;
    return canRescue(state, "cavalier", "lord");
  });

  const paths = [
    "src/content/referenceScenario.ts", "src/rules/actions.ts", "src/rules/combat.ts",
    "src/rules/movement.ts", "src/rules/stats.ts", "src/rules/objectives.ts", "src/rules/random.ts"
  ];
  const sourceHashes = {};
  for (const path of paths) {
    sourceHashes[path] = createHash("sha256").update(await readFile(new URL(`../${path}`, import.meta.url))).digest("hex");
  }
  const failed = results.filter((result) => !result.passed).length;
  console.log(JSON.stringify({
    evidenceKind: "local-prototype-probes",
    referenceGameExecuted: false,
    scope: "Selected fidelity and invariant checks; not exhaustive FE7 verification",
    passed: results.length - failed, failed, sourceHashes, results
  }, null, 2));
  process.exitCode = failed ? 1 : 0;
} finally {
  await server.close();
}
