import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const map = JSON.parse(readFileSync(new URL('../../content/level-design/wolfswood-recon-v1.json', import.meta.url)));
const { rows, terrain, deployment, objective } = map;
const key = p => `${p.x},${p.y}`;
const tile = p => terrain[rows[p.y]?.[p.x]];
// Geometry checker only. Uses the frozen base's foot costs, ignores combat and
// does not simulate the actual controller. State records movement spent this turn.
const cost = p => ({ plains: 1, forest: 2 })[tile(p)] ?? Infinity;

function turnsVia(waypoint, blocked = new Set(), start = deployment.position) {
  if (!Number.isFinite(cost(start)) || blocked.has(key(start))) return Infinity;
  const frontier = [{ tile: start, turns: 1, left: deployment.movement, visited: !waypoint || key(waypoint) === key(start) }];
  const seen = new Set();
  while (frontier.length > 0) {
    frontier.sort((a,b) => a.turns - b.turns || b.left - a.left);
    const { tile: p, turns, left, visited } = frontier.shift();
    const state = `${key(p)},${left},${visited}`;
    if (seen.has(state)) continue;
    seen.add(state);
    if (key(p) === key(objective.tile)) {
      if (visited) return turns;
      continue; // The alternative must reach its waypoint before first arrival.
    }
    for (const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]) {
      const next = { x: p.x + dx, y: p.y + dy };
      const spent = cost(next);
      if (spent > deployment.movement || blocked.has(key(next))) continue;
      const reset = spent > left;
      frontier.push({ tile: next, turns: turns + Number(reset), left: (reset ? deployment.movement : left) - spent,
        visited: visited || Boolean(waypoint && key(next) === key(waypoint)) });
    }
  }
  return Infinity;
}

test('rectangular map uses only the declared base terrain symbols', () => {
  assert.equal(rows.length, map.rowCount);
  assert.ok(rows.every(row => row.length === map.columns && [...row].every(c => Object.hasOwn(terrain,c))));
  assert.deepEqual(terrain, { '.': 'plains', 'f': 'forest', '#': 'wall' });
});

test('unarmed scouting objective has real open, distinct tiles and no enemy slots', () => {
  assert.equal(objective.type, 'seize');
  assert.equal(objective.actionLabel, 'Inspect clearing');
  assert.notEqual(key(deployment.position), key(objective.tile));
  for (const p of [deployment.position, objective.tile, ...map.routeOptions.map(r => r.waypoint)]) assert.ok(cost(p) < Infinity);
  assert.deepEqual(map.enemySlots, []);
});

test('road and shaded path both reach the clearing at their expected pace', () => {
  for (const r of map.routeOptions) assert.equal(turnsVia(r.waypoint), r.expectedTurns, r.id);
  assert.equal(turnsVia(null), 2);
});

test('north-only and south-only approaches remain independent at the crossing', () => {
  assert.equal(turnsVia(map.routeOptions[0].waypoint, new Set(['6,3'])), 2);
  assert.equal(turnsVia(map.routeOptions[1].waypoint, new Set(['7,4','6,3'])), 5);
  assert.equal(turnsVia(null, new Set(['7,4','6,3','7,2'])), Infinity);
});

test('a wall is rejected as a deployment tile', () => {
  assert.equal(turnsVia(null, new Set(), { x: 0, y: 0 }), Infinity);
});
