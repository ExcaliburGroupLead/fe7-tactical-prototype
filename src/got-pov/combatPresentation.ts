import { getFe7Weapon } from "./catalog";
import { validateBattle } from "./battle";
import type { TrialWeapon } from "./trialPixelPoses";
import type { BattleEvent, BattleEventKind, BattleState, BattleUnit, StrikeRole } from "./types";

export interface CombatClip {
  id: string;
  type: "attack" | "heal";
  actor: BattleUnit;
  target: BattleUnit;
  hpBefore: number;
  hpAfter: number;
  amount: number;
  defeated: boolean;
  durationMs: number;
  ranged: boolean;
  /** Existing Company Trials weapon looks, never a mechanical input. */
  trialPixel?: { actor: TrialWeapon; target?: TrialWeapon };
  /** Presentational labels from the committed release exchange, not new actions. */
  exchangeId?: string;
  strikeRole?: StrikeRole;
  hit?: boolean;
  critical?: boolean;
  damage?: number;
}

export type CombatStage = "prepare" | "strike" | "impact" | "recover" | "complete";
export interface CombatFrame {
  stage: CombatStage;
  progress: number;
  displayTargetHp: number;
  actorAction: "ready" | "prepare" | "strike" | "recover";
  targetAction: "ready" | "hurt" | "defeat" | "healed";
  projectileProgress: number | null;
  effectAlpha: number;
}

const eventKinds = new Set<BattleEventKind>(["move", "attack", "heal", "kill", "objective", "wait", "phase", "victory", "defeat"]);
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function requirePresentation(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/**
 * Present the supplied committed transition; never resolve combat or modify a
 * save here. Current commands move each actor at most once, so a move event's
 * endpoint is its committed after-position. Future multi-move commands must
 * supply richer events rather than guessing an intermediate path.
 */
export function buildCombatClips(before: BattleState, after: BattleState, events: readonly BattleEvent[]): CombatClip[] {
  validateBattle(before); validateBattle(after);
  requirePresentation(before.instanceId === after.instanceId && before.encounterId === after.encounterId,
    "Combat presentation requires the same encounter instance.");
  requirePresentation(before.combatModel === after.combatModel, "Combat presentation rules changed during the action.");
  requirePresentation(after.eventSequence - before.eventSequence === events.length,
    "Combat presentation is missing or repeating committed events.");
  requirePresentation(before.units.length === after.units.length, "Combat presentation unit roster changed.");
  const finalUnits = new Map(after.units.map(unit => [unit.id, unit]));
  const units = new Map(before.units.map(unit => [unit.id, structuredClone(unit)]));
  for (const unit of before.units) {
    const final = finalUnits.get(unit.id);
    requirePresentation(final && final.maxHp === unit.maxHp && final.team === unit.team && final.classId === unit.classId &&
      final.attackSpeed === unit.attackSpeed && final.loadoutId === unit.loadoutId,
      "Combat presentation unit identity changed.");
  }
  events.forEach((event, index) => {
    requirePresentation(event && event.id === `${before.instanceId}:${before.eventSequence + index + 1}` && eventKinds.has(event.kind),
      "Combat presentation events are invalid or out of order.");
    const hasExchange = event.exchangeId !== undefined || event.strikeRole !== undefined;
    requirePresentation(!hasExchange || ((before.combatModel === "exchange" || before.combatModel === "fe7") && ["attack", "kill"].includes(event.kind) &&
      typeof event.exchangeId === "string" && ["initial", "counter", "followup"].includes(event.strikeRole!)),
    "Combat presentation exchange metadata is invalid.");
    if ((before.combatModel === "exchange" || before.combatModel === "fe7") && ["attack", "kill"].includes(event.kind)) {
      requirePresentation(hasExchange, "Combat presentation is missing the committed exchange labels.");
    }
    if (before.combatModel === "fe7" && ["attack", "kill"].includes(event.kind)) requirePresentation(Number.isSafeInteger(event.strikeIndex) && event.strikeIndex! >= 0, "Combat presentation is missing FE7 strike order.");
    else requirePresentation(event.hit === undefined && event.critical === undefined && event.damage === undefined && event.baseDamage === undefined && event.strikeIndex === undefined && event.awardAttackXp === undefined, "Legacy presentation cannot contain FE7 facts.");
  });
  const moved = new Set<string>(), handledKills = new Set<number>();
  const exchanges = new Map<string, { initiator: string; defender: string; counter: boolean; followup: boolean; strikes: number; counts: Record<string, number>; followupActor?: string }>();
  let currentExchange: string | undefined;
  const clips: CombatClip[] = [];
  const getUnit = (id: string | undefined): BattleUnit => {
    const unit = id ? units.get(id) : undefined;
    requirePresentation(unit, "Combat presentation references a missing unit.");
    return unit;
  };
  for (const [index, event] of events.entries()) {
    if (event.kind === "move") {
      currentExchange = undefined;
      const actor = getUnit(event.actorId);
      requirePresentation(actor.hp > 0 && !moved.has(actor.id), "Combat presentation cannot reconstruct repeated actor movement.");
      actor.position = { ...finalUnits.get(actor.id)!.position };
      moved.add(actor.id);
      continue;
    }
    if (event.kind === "kill") {
      requirePresentation(handledKills.has(index), "Combat presentation contains an orphaned kill event.");
      continue;
    }
    if (event.kind !== "attack" && event.kind !== "heal") { currentExchange = undefined; continue; }
    const actor = getUnit(event.actorId), target = getUnit(event.targetId);
    requirePresentation(actor.id !== target.id && actor.hp > 0 && target.hp > 0,
      "Combat presentation requires living, distinct participants.");
    requirePresentation(Number.isSafeInteger(event.amount) && (Number(event.amount) > 0 || (before.combatModel === "fe7" && event.kind === "attack" && event.amount === 0)),
      "Combat presentation requires a valid resolved amount.");
    const amount = event.amount!;
    if (before.combatModel === "fe7" && event.kind === "attack") requirePresentation(
      typeof event.hit === "boolean" && typeof event.critical === "boolean" && (!event.critical || event.hit) &&
      Number.isSafeInteger(event.baseDamage) && event.baseDamage! >= 0 && Number.isSafeInteger(event.damage) &&
      event.damage === (event.hit ? event.baseDamage! * (event.critical ? 3 : 1) : 0) && amount === Math.min(target.hp, event.damage!),
      "Combat presentation FE7 hit, critical or damage facts are inconsistent.");
    const hpBefore = target.hp;
    const hpAfter = event.kind === "attack" ? hpBefore - amount : hpBefore + amount;
    requirePresentation(hpAfter >= 0 && hpAfter <= target.maxHp,
      "Combat presentation amount exceeds the resolved HP bounds.");
    requirePresentation(event.kind === "attack" ? actor.team !== target.team : actor.team === target.team,
      "Combat presentation has inconsistent participant teams.");
    if (before.combatModel === "fe7" && event.kind === "attack") {
      if (event.strikeIndex === 0) {
        requirePresentation(event.strikeRole === "initial" && event.exchangeId === event.id && !exchanges.has(event.exchangeId), "FE7 initial strike must open a unique exchange.");
        exchanges.set(event.exchangeId, { initiator: actor.id, defender: target.id, counter: false, followup: false, strikes: 0, counts: {} });
        currentExchange = event.exchangeId;
      }
      const exchange = exchanges.get(event.exchangeId!);
      requirePresentation(exchange && currentExchange === event.exchangeId && event.strikeIndex === exchange.strikes, "FE7 strikes are outside their exchange or out of order.");
      const count = exchange.counts[actor.id] ?? 0;
      const pairSize = getFe7Weapon(actor.fe7!.weaponId).brave ? 2 : 1;
      requirePresentation((actor.id === exchange.initiator && target.id === exchange.defender) || (actor.id === exchange.defender && target.id === exchange.initiator), "FE7 exchange participants are inconsistent.");
      const expectedRole = count >= pairSize ? "followup" : actor.id === exchange.initiator ? "initial" : "counter";
      requirePresentation(event.strikeRole === expectedRole && count < pairSize * 2, "FE7 strike role does not match the committed order.");
      if (event.strikeRole === "initial") requirePresentation(!exchange.counter && !exchange.followup, "FE7 opening pair cannot follow a reaction.");
      if (event.strikeRole === "counter") {
        requirePresentation(!exchange.followup, "FE7 counter cannot follow a follow-up.");
        exchange.counter = true;
      }
      if (event.strikeRole === "followup") {
        requirePresentation(!exchange.followupActor || exchange.followupActor === actor.id, "Only one FE7 participant can follow up.");
        exchange.followup = true; exchange.followupActor = actor.id;
      }
      exchange.strikes++; exchange.counts[actor.id] = count + 1;
    } else if (event.strikeRole === "initial") {
      requirePresentation(event.exchangeId === event.id && !exchanges.has(event.exchangeId),
        "Combat presentation initial strike must open a unique exchange.");
      exchanges.set(event.exchangeId, { initiator: actor.id, defender: target.id, counter: false, followup: false, strikes: 0, counts: {} });
      currentExchange = event.exchangeId;
    } else if (event.strikeRole) {
      const exchange = exchanges.get(event.exchangeId!);
      requirePresentation(exchange && currentExchange === event.exchangeId && !exchange.followup,
        "Combat presentation reaction is outside its committed exchange.");
      if (event.strikeRole === "counter") {
        requirePresentation(!exchange.counter && actor.id === exchange.defender && target.id === exchange.initiator,
          "Combat presentation counter has invalid participants or order.");
        exchange.counter = true;
      } else {
        requirePresentation((actor.id === exchange.initiator && target.id === exchange.defender) ||
          (exchange.counter && actor.id === exchange.defender && target.id === exchange.initiator),
        "Combat presentation follow-up has invalid participants or order.");
        exchange.followup = true;
      }
    } else currentExchange = undefined;
    const defeated = hpAfter === 0;
    if (defeated) {
      const kill = events[index + 1];
      requirePresentation(kill?.kind === "kill" && kill.actorId === actor.id && kill.targetId === target.id,
        "Combat presentation is missing the resolved kill event.");
      requirePresentation(kill.exchangeId === event.exchangeId && kill.strikeRole === event.strikeRole && kill.strikeIndex === event.strikeIndex,
        "Combat presentation kill does not belong to its resolved strike.");
      handledKills.add(index + 1);
    }
    const distance = Math.abs(actor.position.x - target.position.x) + Math.abs(actor.position.y - target.position.y);
    clips.push({
      id: event.id, type: event.kind, actor: structuredClone(actor), target: structuredClone(target),
      hpBefore, hpAfter, amount, defeated, durationMs: event.kind === "attack" ? 900 : 650,
      ranged: event.kind === "attack" && (distance > 1 || actor.minRange > 1 || actor.classId === "archer" || actor.classId === "marksman"),
      ...(event.strikeRole ? { strikeRole: event.strikeRole, exchangeId: event.exchangeId } : {}),
      ...(event.hit !== undefined ? { hit: event.hit, critical: event.critical, damage: event.damage } : {})
    });
    target.hp = hpAfter;
    // Reactions don't spend the defender's activation, even in the visual copy.
    if (!event.strikeRole || event.strikeRole === "initial") actor.acted = true;
    if (event.kind === "heal") actor.healingCharges -= 1;
  }
  for (const unit of units.values()) {
    const final = finalUnits.get(unit.id)!;
    requirePresentation(unit.hp === final.hp && unit.position.x === final.position.x && unit.position.y === final.position.y,
      "Combat presentation events do not match the committed result.");
  }
  return clips;
}

export function combatStrikeLabel(clip: CombatClip): string {
  if (clip.hit === false) return "Miss";
  if (clip.critical) return "Critical hit";
  if (clip.type === "attack" && clip.amount === 0) return "No damage";
  if (clip.strikeRole === "counter") return "Counterattack";
  if (clip.strikeRole === "followup") return "Follow-up";
  if (clip.strikeRole === "initial") return "Opening attack";
  return clip.type === "heal" ? "Care" : "Attack";
}

/** Group labels use committed IDs; no damage or exchange eligibility is inferred. */
export function combatQueueLabel(clips: readonly CombatClip[], index: number): string {
  requirePresentation(Number.isSafeInteger(index) && index >= 0 && index < clips.length,
    "Combat presentation queue position is invalid.");
  const clip = clips[index];
  if (!clip.exchangeId) return `Action ${index + 1} of ${clips.length}`;
  const exchanges = [...new Set(clips.flatMap(entry => entry.exchangeId ? [entry.exchangeId] : []))];
  const strikes = clips.filter(entry => entry.exchangeId === clip.exchangeId);
  return `Exchange ${exchanges.indexOf(clip.exchangeId) + 1} of ${exchanges.length} · Strike ${strikes.findIndex(entry => entry.id === clip.id) + 1} of ${strikes.length}`;
}

export function combatDuration(clip: CombatClip, reducedMotion = false): number {
  requirePresentation((clip.type === "attack" || clip.type === "heal") && Number.isFinite(clip.durationMs) && clip.durationMs > 0,
    "Combat presentation duration is invalid.");
  return reducedMotion ? 180 : clip.durationMs;
}

/** An observational frame; finishing or skipping it never applies damage again. */
export function combatFrame(clip: CombatClip, elapsedMs: number, reducedMotion = false): CombatFrame {
  requirePresentation(Number.isFinite(elapsedMs) || elapsedMs === Infinity, "Combat presentation time is invalid.");
  const duration = combatDuration(clip, reducedMotion), elapsed = Math.max(0, elapsedMs);
  const progress = clamp(elapsed / duration);
  if (progress >= 1) return {
    stage: "complete", progress: 1, displayTargetHp: clip.hpAfter, actorAction: "ready",
    targetAction: clip.defeated ? "defeat" : "ready", projectileProgress: null, effectAlpha: 0
  };
  const targetAction = clip.type === "heal" ? "healed" : clip.hit === false || clip.amount === 0 ? "ready" : clip.defeated ? "defeat" : "hurt";
  if (reducedMotion) return {
    stage: "impact", progress, displayTargetHp: clip.hpAfter, actorAction: "ready",
    targetAction, projectileProgress: null, effectAlpha: targetAction === "ready" ? 0 : 1
  };
  const scale = duration / (clip.type === "attack" ? 900 : 650);
  const prepareEnd = scale * (clip.type === "attack" ? 180 : 120);
  const impactAt = scale * (clip.type === "attack" ? 430 : 280);
  const recoverAt = scale * (clip.type === "attack" ? 620 : 450);
  const stage: CombatStage = elapsed < prepareEnd ? "prepare" : elapsed < impactAt ? "strike" : elapsed < recoverAt ? "impact" : "recover";
  const impacted = elapsed >= impactAt;
  return {
    stage, progress, displayTargetHp: impacted ? clip.hpAfter : clip.hpBefore,
    actorAction: stage === "prepare" ? "prepare" : stage === "recover" ? "recover" : "strike",
    targetAction: impacted ? targetAction : "ready",
    projectileProgress: clip.ranged && elapsed >= prepareEnd && elapsed < recoverAt ? clamp((elapsed - prepareEnd) / (impactAt - prepareEnd)) : null,
    effectAlpha: impacted && targetAction !== "ready" ? 1 - clamp((elapsed - impactAt) / (duration - impactAt)) : 0
  };
}
