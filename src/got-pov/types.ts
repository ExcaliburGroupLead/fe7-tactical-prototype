import type { ProgressionState } from "../gameplay-lab/progression";
import type { GrowthMode } from "../gameplay-lab/growth";

export type PlayerId = "guard" | "bow" | "medic";
export interface Point { x: number; y: number }
export type Team = "player" | "enemy";
export type BattlePhase = "player" | "enemy";
export type Outcome = "victory" | "defeat";
/** Release assumption; omitted keeps the accepted single-strike demo. */
export type CombatModel = "exchange" | "fe7";
export type StrikeRole = "initial" | "counter" | "followup";
export interface FixedLoadout {
  id: string;
  name: string;
  might: number;
  minRange: number;
  maxRange: number;
}
/** Neutral GoT inputs to the original FE7 rules, never inferred from UI labels. */
export interface Fe7CombatData {
  skill: number;
  speed: number;
  luck: number;
  constitution: number;
  magic: number;
  resistance: number;
  weaponId: string;
  weaponUses: number;
}
export interface BattleUnit {
  id: string;
  name: string;
  team: Team;
  classId: string;
  position: Point;
  hp: number;
  maxHp: number;
  power: number;
  guard: number;
  movement: number;
  minRange: number;
  maxRange: number;
  healingPower: number;
  healingCharges: number;
  moved: boolean;
  acted: boolean;
  attackSpeed?: number;
  loadoutId?: string;
  fe7?: Fe7CombatData;
}
export type TerrainId = "plain" | "forest" | "wall";
export interface EncounterDefinition {
  id: string;
  name: string;
  briefing: string;
  width: number;
  height: number;
  tiles: TerrainId[][];
  objective: Point;
  maxTurns: number;
}
export type BattleEventKind = "move" | "attack" | "heal" | "kill" | "objective" | "wait" | "phase" | "victory" | "defeat";
export interface BattleEvent {
  id: string;
  kind: BattleEventKind;
  actorId?: string;
  targetId?: string;
  amount?: number;
  text: string;
  exchangeId?: string;
  strikeRole?: StrikeRole;
  /** FE7 resolved facts; amount remains actual HP lost, damage includes overkill. */
  hit?: boolean;
  critical?: boolean;
  damage?: number;
  baseDamage?: number;
  strikeIndex?: number;
  awardAttackXp?: boolean;
}
export interface BattleState {
  instanceId: string;
  encounterId: string;
  turn: number;
  phase: BattlePhase;
  units: BattleUnit[];
  objectiveSecured: boolean;
  outcome?: Outcome;
  eventSequence: number;
  log: string[];
  combatModel?: CombatModel;
  rngState?: number;
}
export type BattleAction =
  | { type: "move"; unitId: string; to: Point }
  | { type: "attack"; unitId: string; targetId: string }
  | { type: "heal"; unitId: string; targetId: string }
  | { type: "interact"; unitId: string }
  | { type: "wait"; unitId: string }
  | { type: "end-player-phase" };
export interface BattleTransition { state: BattleState; events: BattleEvent[] }
export interface PartyMember {
  id: PlayerId;
  name: string;
  rootClassId: string;
  progression: ProgressionState;
  growthSeed: number;
}
export type Party = Record<PlayerId, PartyMember>;
export interface RewardPolicy {
  attack: number;
  kill: number;
  heal: number;
  objective: number;
  victory: number;
  maxPerUnit: number;
  maxCarePerTarget: number;
}
export interface RewardLedger {
  processedEventIds: string[];
  pendingXp: Record<PlayerId, number>;
  careByTarget: Record<string, number>;
  applied: boolean;
  outcome?: Outcome;
}
export interface PovState {
  schemaVersion: 1;
  gameId: "got-pov";
  rulesetId: string;
  contentVersion: string;
  growthMode: GrowthMode;
  screen: "briefing" | "battle" | "results";
  party: Party;
  battle: BattleState;
  rewards: RewardLedger;
  checkpoint: { party: Party; rewards: RewardLedger; rngState?: number };
}
