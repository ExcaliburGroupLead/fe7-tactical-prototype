import type { ProgressionRuntimeState } from "./progression/runtime";
export type Faction = "player" | "enemy" | "npc" | "neutral";
export type Phase = "player" | "enemy" | "npc";
export type MovementType = "foot" | "armor" | "cavalry" | "flier" | "bandit" | "pirate" | "mage";
export type WeaponCategory = "sword" | "lance" | "axe" | "bow" | "anima" | "light" | "dark";
export type DamageKind = "physical" | "magical";
export type WeaponRank = "E" | "D" | "C" | "B" | "A" | "S";

export interface Position {
  x: number;
  y: number;
}

export interface Stats {
  maxHp: number;
  hp: number;
  str: number;
  mag: number;
  skl: number;
  spd: number;
  lck: number;
  def: number;
  res: number;
  con: number;
  mov: number;
}

export interface TerrainDefinition {
  id: string;
  name: string;
  avoid: number;
  defense: number;
  resistance: number;
  healPercent: number;
  blocksMovement?: boolean;
  costs: Partial<Record<MovementType, number>>;
  weatherCosts?: Partial<Record<"rain" | "snow", Partial<Record<MovementType, number>>>>;
}

export interface ClassDefinition {
  id: string;
  name: string;
  movementType: MovementType;
  tags: string[];
  /** Explicit authored combined-attribute component; no class-name inference. */
  supply?: boolean;
  mounted?: boolean;
  canto?: boolean;
  gender?: "male" | "female";
  classCritBonus?: number;
  canSeize?: boolean;
  weaponRanks?: Partial<Record<WeaponCategory | "staff", WeaponRank>>;
}

export interface WeaponDefinition {
  id: string;
  name: string;
  itemType: "weapon";
  weaponType: WeaponCategory;
  damageKind: DamageKind;
  rank: "E" | "D" | "C" | "B" | "A" | "S";
  range: number[];
  might: number;
  hit: number;
  crit: number;
  weight: number;
  maxUses: number;
  effectiveAgainst?: string[];
  brave?: boolean;
  reaver?: boolean;
  unbreakable?: boolean;
  consumeOnMiss?: boolean;
}

export interface StaffDefinition {
  id: string;
  name: string;
  itemType: "staff";
  rank: "E" | "D" | "C" | "B" | "A" | "S";
  range: number[];
  maxUses: number;
  effect: "heal" | "restore" | "status";
  power?: number;
}

export interface ConsumableDefinition {
  id: string;
  name: string;
  itemType: "item";
  maxUses: number;
  effect: "heal" | "cure-poison" | "res-boost";
  power?: number;
}

/** Explicit promotion item; never overloaded healing power. */
export interface PromotionItemDefinition {
  id: string;
  name: string;
  itemType: "item";
  effect: "promote";
  maxUses: 1;
}

export type ItemDefinition = WeaponDefinition | StaffDefinition | ConsumableDefinition | PromotionItemDefinition;

export interface ItemInstance {
  id: string;
  definitionId: string;
  uses: number;
}

export type Status =
  | { type: "poison"; turns: number }
  | { type: "sleep"; turns: number }
  | { type: "silence"; turns: number }
  | { type: "berserk"; turns: number };

export interface AiConfig {
  profile: "stationary" | "attack-in-range" | "aggressive" | "recovery";
}

export interface Unit {
  id: string;
  name: string;
  faction: Faction;
  classId: string;
  stats: Stats;
  position: Position;
  inventory: string[];
  equippedItemId?: string;
  hasActed: boolean;
  rescuedUnitId?: string;
  carriedBy?: string;
  statuses: Status[];
  supply?: boolean;
  ai?: AiConfig;
  hidden?: boolean;
  defeated?: boolean;
}

export interface Tile {
  terrainId: string;
}

export interface BattleMap {
  width: number;
  height: number;
  tiles: Tile[][];
}

export type Objective =
  | { type: "defeat-boss"; bossId: string }
  | { type: "seize"; tile: Position }
  | { type: "rout" }
  | { type: "defend"; turns: number; tile?: Position };

export interface GameState {
  progression?: ProgressionRuntimeState;
  turn: number;
  phase: Phase;
  map: BattleMap;
  terrain: Record<string, TerrainDefinition>;
  classes: Record<string, ClassDefinition>;
  itemDefinitions: Record<string, ItemDefinition>;
  itemInstances: Record<string, ItemInstance>;
  units: Record<string, Unit>;
  objective: Objective;
  fogOfWar?: boolean;
  weather?: "clear" | "rain" | "snow";
  victoryAchieved?: Objective["type"];
  requiredUnitIds: string[];
  seizeUnitId: string;
  rngState: number;
  reference: { game: "FE7"; region: "US"; route: "Eliwood"; difficulty: "Normal" };
  activation?: {
    unitId: string;
    origin: Position;
    movementSpent: number;
    committed: boolean;
    /** Explicit new Take exchange allowance; absent on historical activations. */
    postTakeTrade?: boolean;
    /** New Take/Give partial-action history; absent on historical saves. */
    transferUsed?: true;
    canto?: { origin: Position; movementSpent: number };
  };
  log: string[];
}

export interface EvidenceEntry {
  rule: string;
  status: "confirmed" | "reasonable-inference" | "unresolved" | "intentional-deviation";
  source: string;
  test_scenario: string;
  decision: string;
  deviation: string | null;
}
