import type { ObjectiveResult } from "./objectives";
import type { Phase, Position, Unit } from "./types";

export interface PhaseRefreshFact {
  kind: "refresh";
  unitId: string;
  hasActedBefore: boolean;
  hasActedAfter: false;
}

export interface PhaseTerrainHealFact {
  kind: "terrain-heal";
  unitId: string;
  terrainId: string;
  position: Position;
  maxHp: number;
  healPercent: number;
  amount: number;
  hpBefore: number;
  hpAfter: number;
  effectiveHealing: number;
}

export type PhaseEffectFact = PhaseRefreshFact | PhaseTerrainHealFact;

/** Detached observations from one committed prototype phase transition. The
 * recorded order is current engine behavior, not proof of FE7 phase timing.
 * These are not
 * actions, reward inputs, saved state or durable replay/deduplication IDs.
 * Effects include existing no-op assignments in their actual execution order;
 * units contains only records changed by those assignments. */
export interface PhaseReceiptV1 {
  schemaVersion: 1;
  exiting: { phase: Phase; turn: number };
  entering: { phase: Phase; turn: number };
  skippedPhases: Phase[];
  randomSource: "none";
  rngBefore: number;
  rngAfter: number;
  units: Record<string, { before: Unit; after: Unit }>;
  effects: PhaseEffectFact[];
  outcomeBefore: ObjectiveResult;
  outcomeAfter: ObjectiveResult;
  logEntries: string[];
}
