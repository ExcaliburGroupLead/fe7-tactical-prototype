import type { GameState, Stats, WeaponCategory } from "../types";

export type ProgressionStat = Exclude<keyof Stats, "hp">;
export type WeaponExperienceCategory = WeaponCategory | "staff";
export type ProgressionPolicyKind = "experience" | "weaponExperience" | "growth" | "promotion" | "random";
export interface PolicyReference { id: string; version: number }

/** Explicit bounds, not growth/reward formulas or an FE7 data table. */
export interface ClassProgressionBounds {
  maxLevel: number;
  maxExperience: number;
  statCaps: Record<ProgressionStat, number>;
  weaponExperienceCaps: Partial<Record<WeaponExperienceCategory, number>>;
}

/** Trusted authored input, never loaded as policy code from a saved session.
 * Referencing a policy does not install or execute it. No defaults are supplied. */
export interface ProgressionProfileV1 {
  schemaVersion: 1;
  id: string;
  version: number;
  contentId: string;
  contentVersion: number;
  policies: Record<ProgressionPolicyKind, PolicyReference>;
  classes: Record<string, ClassProgressionBounds>;
  growthProfileIds: string[];
  promotionPaths: { fromClassId: string; toClassId: string }[];
  units: Record<string, { initialClassId: string; growthProfileId: string }>;
}

export interface UnitProgressV1 {
  level: number;
  experience: number;
  weaponExperience: Partial<Record<WeaponExperienceCategory, number>>;
  growthProfileId: string;
  /** Ordered class IDs including the initial and current class, no reset policy. */
  classHistory: string[];
}

export interface ProgressionSessionV1 {
  schemaVersion: 1;
  kind: "shared-progression-session";
  profile: Pick<ProgressionProfileV1, "id" | "version" | "contentId" | "contentVersion">;
  battle: GameState;
  units: Record<string, UnitProgressV1>;
}
