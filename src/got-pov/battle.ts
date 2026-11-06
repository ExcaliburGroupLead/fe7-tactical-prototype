import { encounter as firstEncounter, getEncounter, getLoadout, povProgression } from "./catalog";
import type { BattleAction, BattleEvent, BattleEventKind, BattleState, BattleTransition, BattleUnit, CombatModel, Point, StrikeRole } from "./types";

const MAX_EVENT_SEQUENCE = 10_000;
const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const key = (point: Point) => `${point.x},${point.y}`;
const alive = (unit: BattleUnit) => unit.hp > 0;
const steps: Point[] = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];

function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function integer(value: unknown, minimum: number, maximum: number): value is number {
  return Number.isSafeInteger(value) && Number(value) >= minimum && Number(value) <= maximum;
}

function text(value: unknown, maximum = 120): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum;
}

function inBounds(state: BattleState, point: Point): boolean {
  const encounter = getEncounter(state.encounterId);
  return integer(point?.x, 0, encounter.width - 1) && integer(point?.y, 0, encounter.height - 1);
}

function cost(state: BattleState, point: Point): number | undefined {
  if (!inBounds(state, point)) return undefined;
  const encounter = getEncounter(state.encounterId);
  const terrain = encounter.tiles[point.y][point.x];
  return terrain === "wall" ? undefined : terrain === "forest" ? 2 : 1;
}

function occupant(state: BattleState, point: Point, exceptId?: string): BattleUnit | undefined {
  return state.units.find(unit => unit.id !== exceptId && alive(unit) && distance(unit.position, point) === 0);
}

/** Structural/catalog consistency checks; this does not authenticate a saved game. */
export function validateBattle(state: BattleState): void {
  requireRule(state && typeof state === "object", "A battle state is required");
  requireRule(text(state.instanceId), "A battle instance ID is required");
  requireRule(state.combatModel === undefined || state.combatModel === "exchange", "Unknown combat model");
  const encounter = getEncounter(state.encounterId);
  requireRule(integer(state.turn, 1, encounter.maxTurns), "Battle turn is outside the encounter limit");
  requireRule(state.phase === "player" || state.phase === "enemy", "Unknown battle phase");
  requireRule(typeof state.objectiveSecured === "boolean", "Invalid objective state");
  requireRule(state.outcome === undefined || state.outcome === "victory" || state.outcome === "defeat", "Unknown battle outcome");
  requireRule(integer(state.eventSequence, 0, MAX_EVENT_SEQUENCE), "Invalid battle event sequence");
  requireRule(Array.isArray(state.log) && state.log.length <= 100 && state.log.every(entry => text(entry, 400)), "Invalid battle log");
  requireRule(Array.isArray(state.units) && state.units.length > 0 && state.units.length <= 50, "Invalid battle units");
  const ids = new Set<string>();
  const occupied = new Set<string>();
  const classes = new Set(povProgression.classDefinitions.map(entry => entry.id));
  for (const unit of state.units) {
    requireRule(unit && typeof unit === "object", "Invalid battle unit");
    requireRule(text(unit.id) && !ids.has(unit.id), "Battle unit IDs must be unique and nonempty");
    ids.add(unit.id);
    requireRule(text(unit.name) && classes.has(unit.classId), "Unknown battle unit class or name");
    requireRule(unit.team === "player" || unit.team === "enemy", "Unknown unit team");
    requireRule(inBounds(state, unit.position) && cost(state, unit.position) !== undefined, "Unit position is blocked or outside the map");
    requireRule(integer(unit.maxHp, 1, 1000) && integer(unit.hp, 0, unit.maxHp), "Invalid unit HP");
    for (const value of [unit.power, unit.guard, unit.healingPower]) requireRule(integer(value, 0, 200), "Invalid unit combat stat");
    requireRule(integer(unit.movement, 0, encounter.width * encounter.height), "Invalid movement budget");
    requireRule(integer(unit.minRange, 1, encounter.width + encounter.height) && integer(unit.maxRange, unit.minRange, encounter.width + encounter.height), "Invalid weapon range");
    requireRule(integer(unit.healingCharges, 0, 20), "Invalid healing supplies");
    requireRule(typeof unit.moved === "boolean" && typeof unit.acted === "boolean", "Invalid activation flags");
    if (state.combatModel === "exchange") {
      requireRule(integer(unit.attackSpeed, 0, 200) && text(unit.loadoutId), "Exchange combat requires attack speed and a fixed loadout");
      const loadout = getLoadout(unit.loadoutId!);
      requireRule(unit.minRange === loadout.minRange && unit.maxRange === loadout.maxRange, "Weapon range does not match the fixed loadout");
    } else requireRule(unit.attackSpeed === undefined && unit.loadoutId === undefined, "Legacy combat cannot contain release loadouts or speed");
    if (alive(unit)) {
      const position = key(unit.position);
      requireRule(!occupied.has(position), "Living units cannot share a tile");
      occupied.add(position);
    }
  }
  requireRule(state.units.some(unit => unit.team === "player") && state.units.some(unit => unit.team === "enemy"), "Both teams must belong to the encounter");
  const playersAlive = state.units.some(unit => unit.team === "player" && alive(unit));
  const enemiesAlive = state.units.some(unit => unit.team === "enemy" && alive(unit));
  if (state.outcome === "victory") requireRule(playersAlive && !enemiesAlive && state.objectiveSecured, "Victory prerequisites are not satisfied");
  else if (state.outcome === "defeat") requireRule(!playersAlive || state.turn === encounter.maxTurns, "Defeat prerequisites are not satisfied");
  else {
    requireRule(playersAlive, "A defeated battle must record its outcome");
    requireRule(enemiesAlive || !state.objectiveSecured, "A won battle must record its outcome");
  }
}

export function createBattle(instanceId: string, units: BattleUnit[], encounterId = firstEncounter.id, combatModel?: CombatModel): BattleState {
  requireRule(combatModel === undefined || combatModel === "exchange", "Unknown combat model");
  const encounter = getEncounter(encounterId);
  const state: BattleState = {
    instanceId, encounterId: encounter.id, turn: 1, phase: "player", units: structuredClone(units),
    objectiveSecured: false, eventSequence: 0,
    log: ["Secure the signal after defeating the training opposition."],
    ...(combatModel === "exchange" ? { combatModel } : {})
  };
  validateBattle(state);
  return state;
}

interface Route { point: Point; cost: number; path: Point[]; canStop: boolean }

function routes(state: BattleState, unit: BattleUnit, budget: number): Route[] {
  const origin: Route = { point: { ...unit.position }, cost: 0, path: [], canStop: true };
  const queue = [origin];
  const best = new Map<string, Route>([[key(origin.point), origin]]);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost || a.point.y - b.point.y || a.point.x - b.point.x);
    const current = queue.shift()!;
    if (best.get(key(current.point)) !== current) continue;
    for (const step of steps) {
      const point = { x: current.point.x + step.x, y: current.point.y + step.y };
      const terrainCost = cost(state, point);
      if (terrainCost === undefined) continue;
      const at = occupant(state, point, unit.id);
      if (at && at.team !== unit.team) continue;
      const total = current.cost + terrainCost;
      if (total > budget || (best.get(key(point))?.cost ?? Infinity) <= total) continue;
      const next: Route = { point, cost: total, path: [...current.path, point], canStop: !at };
      best.set(key(point), next);
      queue.push(next);
    }
  }
  return [...best.values()].filter(route => route.canStop);
}

function activeUnit(state: BattleState, unitId: string): BattleUnit {
  requireRule(!state.outcome, "The encounter is finished");
  const unit = state.units.find(candidate => candidate.id === unitId);
  requireRule(unit && alive(unit) && unit.team === state.phase && !unit.acted, "This unit cannot act in this phase");
  return unit;
}

export function reachableTiles(state: BattleState, unitId: string): Point[] {
  validateBattle(state);
  const unit = state.units.find(candidate => candidate.id === unitId);
  if (!unit || !alive(unit) || unit.team !== state.phase || unit.moved || unit.acted || state.outcome) return [];
  return routes(state, unit, unit.movement).map(route => ({ ...route.point }));
}

function forecast(state: BattleState, unitId: string, targetId: string) {
  const unit = activeUnit(state, unitId);
  const target = state.units.find(candidate => candidate.id === targetId);
  requireRule(target && alive(target) && target.team !== unit.team, "Choose a living enemy target");
  const range = distance(unit.position, target.position);
  requireRule(range >= unit.minRange && range <= unit.maxRange, "Target is outside weapon range");
  const damage = Math.min(target.hp, Math.max(1, unit.power - target.guard));
  return { damage, targetHpAfter: target.hp - damage };
}

export function attackForecast(state: BattleState, unitId: string, targetId: string): { damage: number; targetHpAfter: number } {
  validateBattle(state);
  return forecast(state, unitId, targetId);
}

export interface ExchangeStrike {
  actorId: string;
  targetId: string;
  role: StrikeRole;
  damage: number;
  targetHpAfter: number;
}
export interface ExchangeForecast {
  strikes: ExchangeStrike[];
  attackerHpAfter: number;
  targetHpAfter: number;
  attackerStrikes: number;
  defenderStrikes: number;
  counterAvailable: boolean;
  attackerSpeed: number;
  defenderSpeed: number;
}

/**
 * Reversible release assumption: deterministic minimum-one damage, one eligible
 * counter, then one follow-up at AS gap four. AS is explicit neutral data,
 * without constitution, equipment weight, rolls or durability. Forecasts never
 * consume actions, HP, event IDs or supplies.
 */
export function exchangeForecast(state: BattleState, unitId: string, targetId: string): ExchangeForecast {
  validateBattle(state);
  const opening = forecast(state, unitId, targetId);
  const unit = state.units.find(candidate => candidate.id === unitId)!;
  const target = state.units.find(candidate => candidate.id === targetId)!;
  const attackerSpeed = unit.attackSpeed ?? 0;
  const defenderSpeed = target.attackSpeed ?? 0;
  let attackerHpAfter = unit.hp, targetHpAfter = target.hp;
  const strikes: ExchangeStrike[] = [];
  const strike = (actor: BattleUnit, victim: BattleUnit, role: StrikeRole) => {
    if (attackerHpAfter <= 0 || targetHpAfter <= 0) return;
    const targetHp = victim.id === unitId ? attackerHpAfter : targetHpAfter;
    const damage = Math.min(targetHp, Math.max(1, actor.power - victim.guard));
    const remaining = targetHp - damage;
    if (victim.id === unitId) attackerHpAfter = remaining;
    else targetHpAfter = remaining;
    strikes.push({ actorId: actor.id, targetId: victim.id, role, damage, targetHpAfter: remaining });
  };
  // The ordinary forecast validates the opening action's complete eligibility.
  strike(unit, target, "initial");
  const range = distance(unit.position, target.position);
  const counterAvailable = state.combatModel === "exchange" && targetHpAfter > 0 && range >= target.minRange && range <= target.maxRange;
  if (counterAvailable) strike(target, unit, "counter");
  if (state.combatModel === "exchange") {
    if (attackerSpeed - defenderSpeed >= 4) strike(unit, target, "followup");
    else if (counterAvailable && defenderSpeed - attackerSpeed >= 4) strike(target, unit, "followup");
  }
  requireRule(strikes[0]?.damage === opening.damage, "Opening forecast does not agree with the exchange");
  return { strikes, attackerHpAfter, targetHpAfter,
    attackerStrikes: strikes.filter(entry => entry.actorId === unitId).length,
    defenderStrikes: strikes.filter(entry => entry.actorId === targetId).length,
    counterAvailable, attackerSpeed, defenderSpeed };
}

function emit(state: BattleState, events: BattleEvent[], kind: BattleEventKind, message: string, detail: Pick<BattleEvent, "actorId" | "targetId" | "amount" | "exchangeId" | "strikeRole"> = {}) {
  requireRule(state.eventSequence < MAX_EVENT_SEQUENCE, "Encounter event limit reached");
  const event: BattleEvent = { id: `${state.instanceId}:${++state.eventSequence}`, kind, text: message, ...detail };
  events.push(event);
  state.log = [...state.log, message].slice(-100);
}

function outcome(state: BattleState, events: BattleEvent[]) {
  if (state.outcome) return;
  if (!state.units.some(unit => unit.team === "player" && alive(unit))) {
    state.outcome = "defeat";
    emit(state, events, "defeat", "The company is unable to continue.");
  } else if (state.objectiveSecured && !state.units.some(unit => unit.team === "enemy" && alive(unit))) {
    state.outcome = "victory";
    emit(state, events, "victory", "The signal is secured and the opposition is defeated.");
  }
}

function enterEnemyPhase(state: BattleState, events: BattleEvent[]) {
  state.phase = "enemy";
  for (const unit of state.units) {
    if (unit.team === "player") unit.acted = true;
    else { unit.acted = false; unit.moved = false; }
  }
  emit(state, events, "phase", "Enemy phase.");
}

function finishActor(state: BattleState, unit: BattleUnit, events: BattleEvent[]) {
  unit.acted = true;
  outcome(state, events);
  if (!state.outcome && state.phase === "player" && !state.units.some(candidate => candidate.team === "player" && alive(candidate) && !candidate.acted)) enterEnemyPhase(state, events);
}

function move(state: BattleState, unit: BattleUnit, point: Point, events: BattleEvent[]) {
  requireRule(!unit.moved, "This unit has already moved");
  const destination = routes(state, unit, unit.movement).find(route => distance(route.point, point) === 0);
  requireRule(destination, "Destination is not reachable");
  unit.position = { ...point };
  unit.moved = true;
  emit(state, events, "move", `${unit.name} moved to ${String.fromCharCode(65 + point.x)}${point.y + 1}.`, { actorId: unit.id });
}

function attack(state: BattleState, unit: BattleUnit, targetId: string, events: BattleEvent[]) {
  if (state.combatModel === "exchange") {
    const result = exchangeForecast(state, unit.id, targetId);
    const exchangeId = `${state.instanceId}:${state.eventSequence + 1}`;
    for (const strike of result.strikes) {
      const actor = state.units.find(candidate => candidate.id === strike.actorId)!;
      const target = state.units.find(candidate => candidate.id === strike.targetId)!;
      target.hp = strike.targetHpAfter;
      const label = strike.role === "counter" ? " countered for" : strike.role === "followup" ? " followed up for" : " dealt";
      const detail = { actorId: actor.id, targetId: target.id, exchangeId, strikeRole: strike.role };
      emit(state, events, "attack", `${actor.name}${label} ${strike.damage} damage to ${target.name}.`, { ...detail, amount: strike.damage });
      if (!alive(target)) emit(state, events, "kill", `${target.name} is down.`, detail);
    }
  } else {
    const result = forecast(state, unit.id, targetId);
    const target = state.units.find(candidate => candidate.id === targetId)!;
    target.hp = result.targetHpAfter;
    emit(state, events, "attack", `${unit.name} dealt ${result.damage} damage to ${target.name}.`, { actorId: unit.id, targetId, amount: result.damage });
    if (!alive(target)) emit(state, events, "kill", `${target.name} is down.`, { actorId: unit.id, targetId });
  }
  // A reaction does not spend the defender's activation, including when a
  // counter/follow-up kills the initiating unit.
  finishActor(state, unit, events);
}

/** Resolve a single committed command. Callers keep movement previews separately. */
export function applyBattleAction(state: BattleState, action: BattleAction): BattleTransition {
  validateBattle(state);
  const draft = structuredClone(state);
  const encounter = getEncounter(state.encounterId);
  const events: BattleEvent[] = [];
  requireRule(!draft.outcome && draft.phase === "player", "Player commands are unavailable");
  if (action.type === "end-player-phase") enterEnemyPhase(draft, events);
  else {
    const unit = activeUnit(draft, action.unitId);
    if (action.type === "move") move(draft, unit, action.to, events);
    else if (action.type === "attack") attack(draft, unit, action.targetId, events);
    else if (action.type === "heal") {
      const target = draft.units.find(candidate => candidate.id === action.targetId);
      requireRule(target && target.id !== unit.id && target.team === unit.team && alive(target) && distance(unit.position, target.position) === 1, "Choose an adjacent living ally");
      requireRule(unit.healingPower > 0 && unit.healingCharges > 0, "No healing supplies are available");
      requireRule(target.hp < target.maxHp, "That ally is already at full health");
      const healed = Math.min(unit.healingPower, target.maxHp - target.hp);
      target.hp += healed;
      unit.healingCharges -= 1;
      emit(draft, events, "heal", `${unit.name} restored ${healed} HP to ${target.name}.`, { actorId: unit.id, targetId: target.id, amount: healed });
      finishActor(draft, unit, events);
    } else if (action.type === "interact") {
      requireRule(!draft.objectiveSecured && distance(unit.position, encounter.objective) <= 1, "Move next to the unsecured signal");
      draft.objectiveSecured = true;
      emit(draft, events, "objective", `${unit.name} secured the signal.`, { actorId: unit.id });
      finishActor(draft, unit, events);
    } else if (action.type === "wait") {
      emit(draft, events, "wait", `${unit.name} waits.`, { actorId: unit.id });
      finishActor(draft, unit, events);
    } else throw new Error("Unknown battle command");
  }
  validateBattle(draft);
  return { state: draft, events };
}

function orderTargets(a: { route: Route; target: BattleUnit }, b: { route: Route; target: BattleUnit }) {
  return a.target.hp - b.target.hp || a.route.cost - b.route.cost || a.target.id.localeCompare(b.target.id) || a.route.point.y - b.route.point.y || a.route.point.x - b.route.point.x;
}

function enemyTurn(state: BattleState, unit: BattleUnit, events: BattleEvent[]) {
  const encounter = getEncounter(state.encounterId);
  const targets = state.units.filter(candidate => candidate.team === "player" && alive(candidate));
  const permitted = unit.id === "foe-leader" ? [{ point: { ...unit.position }, cost: 0, path: [], canStop: true }] : routes(state, unit, unit.movement);
  const attacks = permitted.flatMap(route => targets.filter(target => {
    const range = distance(route.point, target.position);
    return range >= unit.minRange && range <= unit.maxRange;
  }).map(target => ({ route, target }))).sort(orderTargets);
  const chosen = attacks[0];
  if (chosen) {
    if (chosen.route.cost > 0) move(state, unit, chosen.route.point, events);
    attack(state, unit, chosen.target.id, events);
    return;
  }
  if (unit.id !== "foe-leader") {
    const goals = routes(state, unit, encounter.width * encounter.height * 2).flatMap(route => targets.filter(target => {
      const range = distance(route.point, target.position);
      return range >= unit.minRange && range <= unit.maxRange;
    }).map(target => ({ route, target }))).sort((a, b) => a.route.cost - b.route.cost || orderTargets(a, b));
    const goal = goals[0];
    if (goal) {
      let spent = 0;
      let destination: Point | undefined;
      for (const point of goal.route.path) {
        spent += cost(state, point)!;
        if (spent > unit.movement) break;
        if (!occupant(state, point, unit.id)) destination = point;
      }
      if (destination) move(state, unit, destination, events);
    }
  }
  emit(state, events, "wait", `${unit.name} waits.`, { actorId: unit.id });
  finishActor(state, unit, events);
}

/** Resolve the complete deterministic enemy phase as one atomic transition. */
export function resolveEnemyPhase(state: BattleState): BattleTransition {
  validateBattle(state);
  requireRule(!state.outcome && state.phase === "enemy", "No enemy phase to resolve");
  const draft = structuredClone(state);
  const encounter = getEncounter(state.encounterId);
  const events: BattleEvent[] = [];
  for (const unit of [...draft.units].filter(candidate => candidate.team === "enemy" && alive(candidate) && !candidate.acted).sort((a, b) => a.id.localeCompare(b.id))) {
    if (!alive(unit) || unit.acted) continue;
    enemyTurn(draft, unit, events);
    if (draft.outcome) break;
  }
  if (!draft.outcome) {
    if (draft.turn >= encounter.maxTurns) {
      draft.outcome = "defeat";
      emit(draft, events, "defeat", `${encounter.name} exceeded its turn limit.`);
    } else {
      draft.turn += 1;
      draft.phase = "player";
      for (const unit of draft.units) if (unit.team === "player") { unit.moved = false; unit.acted = false; }
      emit(draft, events, "phase", `Turn ${draft.turn}: player phase.`);
    }
  }
  validateBattle(draft);
  return { state: draft, events };
}
