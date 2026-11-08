import { getLevel, grantExperience } from "../gameplay-lab/progression";
import { playerIds, povProgression, rewardPolicy } from "./catalog";
import type { BattleEvent, BattleEventKind, Outcome, Party, PlayerId, RewardLedger, RewardPolicy } from "./types";

// Provisional mission rewards only. Battle actions accrue a pending ledger;
// progression and derived battle stats change only after a completed victory.
const eventKinds = new Set<BattleEventKind>(["move", "attack", "heal", "kill", "objective", "wait", "phase", "victory", "defeat"]);
const policyKeys: Array<keyof RewardPolicy> = ["attack", "kill", "heal", "objective", "victory", "maxPerUnit", "maxCarePerTarget"];

function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function nonempty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isPlayer(id: string | undefined): id is PlayerId {
  return id !== undefined && playerIds.includes(id as PlayerId);
}

function isEnemyTarget(id: string | undefined): boolean {
  return nonempty(id) && !isPlayer(id);
}

function validatePolicy(policy: RewardPolicy): void {
  requireRule(isRecord(policy), "A reward policy is required");
  for (const key of policyKeys) requireRule(Number.isSafeInteger(policy[key]) && policy[key] >= 0, "Reward values and caps must be nonnegative safe integers");
}

function hasPartyKeys(value: unknown): boolean {
  return isRecord(value) && Object.keys(value).length === playerIds.length && Object.keys(value).every(key => isPlayer(key));
}

export function createRewardLedger(): RewardLedger {
  return { processedEventIds: [], pendingXp: { guard: 0, bow: 0, medic: 0 }, careByTarget: {}, applied: false };
}

export function validateRewardLedger(ledger: RewardLedger, policy: RewardPolicy = rewardPolicy): void {
  validatePolicy(policy);
  requireRule(isRecord(ledger), "A reward ledger is required");
  requireRule(Array.isArray(ledger.processedEventIds) && Array.from(ledger.processedEventIds).every(nonempty), "Processed event IDs must be nonempty strings");
  requireRule(new Set(ledger.processedEventIds).size === ledger.processedEventIds.length, "Reward ledger contains duplicate event IDs");
  requireRule(hasPartyKeys(ledger.pendingXp), "Pending XP must contain exactly the known party members");
  for (const id of playerIds) requireRule(Number.isSafeInteger(ledger.pendingXp[id]) && ledger.pendingXp[id] >= 0 && ledger.pendingXp[id] <= policy.maxPerUnit, "Pending XP is outside the mission cap");
  requireRule(isRecord(ledger.careByTarget), "Care totals must be a record");
  for (const [id, amount] of Object.entries(ledger.careByTarget)) requireRule(isPlayer(id) && Number.isSafeInteger(amount) && amount >= 0 && amount <= policy.maxCarePerTarget, "Care total has an unknown target or exceeds its cap");
  requireRule(typeof ledger.applied === "boolean", "Reward application flag must be boolean");
  requireRule(ledger.outcome === undefined || ledger.outcome === "victory" || ledger.outcome === "defeat", "Unknown reward outcome");
  requireRule(ledger.outcome === undefined || ledger.processedEventIds.length > 0, "Reward outcome requires a processed completion event");
  requireRule(!ledger.applied || ledger.outcome === "victory", "Only victory rewards can be applied");
}

function validateEvent(event: BattleEvent): void {
  requireRule(isRecord(event) && nonempty(event.id) && eventKinds.has(event.kind), "Invalid battle reward event");
  requireRule(typeof event.text === "string", "Battle event text must be a string");
  requireRule(event.actorId === undefined || nonempty(event.actorId), "Invalid reward actor ID");
  requireRule(event.targetId === undefined || nonempty(event.targetId), "Invalid reward target ID");
  requireRule(event.amount === undefined || (Number.isSafeInteger(event.amount) && event.amount >= 0), "Effective event amounts must be nonnegative safe integers");
  const fe7 = event.strikeIndex !== undefined;
  if (fe7) requireRule(Number.isSafeInteger(event.strikeIndex) && event.strikeIndex! >= 0 && event.strikeIndex! < 8, "Invalid FE7 strike index");
  if (event.hit !== undefined || event.critical !== undefined || event.damage !== undefined || event.baseDamage !== undefined || event.awardAttackXp !== undefined || (fe7 && event.kind === "attack")) {
    requireRule(fe7 && event.kind === "attack" && typeof event.hit === "boolean" && typeof event.critical === "boolean" && typeof event.awardAttackXp === "boolean" &&
      Number.isSafeInteger(event.baseDamage) && event.baseDamage! >= 0 && Number.isSafeInteger(event.damage) && event.damage! >= 0 &&
      (!event.critical || event.hit) && event.damage === (event.hit ? event.baseDamage! * (event.critical ? 3 : 1) : 0) &&
      Number.isSafeInteger(event.amount) && event.amount! <= event.damage && (!event.awardAttackXp || event.amount! > 0), "Invalid FE7 resolved reward facts");
  }
  const exchange = event.exchangeId !== undefined || event.strikeRole !== undefined;
  if (exchange) {
    requireRule((event.kind === "attack" || event.kind === "kill") && nonempty(event.exchangeId) && ["initial", "counter", "followup"].includes(event.strikeRole ?? ""), "Invalid exchange reward metadata");
    const own = /^(.*):([1-9]\d*)$/.exec(event.id);
    const group = /^(.*):([1-9]\d*)$/.exec(event.exchangeId!);
    requireRule(own && group && own[1] === group[1] && Number.isSafeInteger(Number(own[2])) && Number.isSafeInteger(Number(group[2])) && Number(group[2]) <= Number(own[2]), "Exchange reward belongs to another event namespace");
    if (event.kind === "attack" && event.strikeRole === "initial" && (!fe7 || event.strikeIndex === 0)) requireRule(event.exchangeId === event.id, "Initial attack must open its exchange");
    if (event.kind === "attack" && event.strikeRole === "counter" && !fe7) requireRule(Number(own[2]) === Number(group[2]) + 1, "A counter must immediately follow its opening attack");
  }
}

export function accrueRewards(ledger: RewardLedger, events: BattleEvent[], policy: RewardPolicy = rewardPolicy): RewardLedger {
  validateRewardLedger(ledger, policy);
  requireRule(Array.isArray(events), "Battle reward events must be an array");
  for (const event of events) validateEvent(event);
  const next = structuredClone(ledger);
  const processed = new Set(next.processedEventIds);
  const award = (id: PlayerId, amount: number): number => {
    const granted = Math.min(amount, policy.maxPerUnit - next.pendingXp[id]);
    next.pendingXp[id] += granted;
    return granted;
  };
  for (const event of events) {
    if (processed.has(event.id)) continue;
    requireRule(!next.applied && next.outcome === undefined, "Completed mission reward ledger is closed");
    if (event.exchangeId && event.exchangeId !== event.id) requireRule(processed.has(event.exchangeId), "Exchange reward is missing its opening attack");
    processed.add(event.id);
    next.processedEventIds.push(event.id);
    if (event.kind === "victory" || event.kind === "defeat") {
      next.outcome = event.kind;
      if (event.kind === "victory") for (const id of playerIds) award(id, policy.victory);
    } else if (isPlayer(event.actorId)) {
      // Initial/counter participants receive one participation award. A speed
      // follow-up never multiplies attack XP; actual kills still award once.
      // FE7 marks the first damaging hit so misses/zero damage cannot steal or
      // multiply the participation award on a later successful follow-up.
      if (event.kind === "attack" && (event.awardAttackXp ?? (event.strikeRole !== "followup")) && isEnemyTarget(event.targetId) && (event.amount ?? 0) > 0) award(event.actorId, policy.attack);
      else if (event.kind === "kill" && isEnemyTarget(event.targetId)) award(event.actorId, policy.kill);
      else if (event.kind === "objective") award(event.actorId, policy.objective);
      else if (event.kind === "heal" && isPlayer(event.targetId) && (event.amount ?? 0) > 0) {
        const used = next.careByTarget[event.targetId] ?? 0;
        const granted = award(event.actorId, Math.min(policy.heal, policy.maxCarePerTarget - used));
        if (granted > 0) next.careByTarget[event.targetId] = used + granted;
      }
    }
  }
  return next;
}

function validateParty(party: Party): void {
  requireRule(hasPartyKeys(party), "Party must contain exactly the known player IDs");
  for (const id of playerIds) {
    const member = party[id];
    requireRule(isRecord(member) && member.id === id && nonempty(member.name), "Party member identity is invalid");
    requireRule(Number.isSafeInteger(member.growthSeed) && member.growthSeed >= 0 && member.growthSeed <= 0xffffffff, "Party growth seed must be unsigned 32-bit");
    getLevel(member.progression, povProgression);
    requireRule(nonempty(member.rootClassId) && member.progression.advancementHistory[0] === member.rootClassId, "Party root class does not match its progression history");
  }
}

export function applyMissionRewards(party: Party, ledger: RewardLedger, outcome: Outcome): { party: Party; ledger: RewardLedger } {
  validateParty(party);
  validateRewardLedger(ledger);
  requireRule((outcome === "victory" || outcome === "defeat") && ledger.outcome === outcome, "Reward outcome does not match the completed mission");
  const nextParty = structuredClone(party);
  const nextLedger = structuredClone(ledger);
  if (outcome === "victory" && !ledger.applied) {
    for (const id of playerIds) nextParty[id].progression = grantExperience(party[id].progression, ledger.pendingXp[id], povProgression).state;
    nextLedger.applied = true;
  }
  return { party: nextParty, ledger: nextLedger };
}
