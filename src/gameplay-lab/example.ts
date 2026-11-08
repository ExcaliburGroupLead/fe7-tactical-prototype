import type { ProgressionConfig } from "./progression";
import { draftRoster } from "./roster";

// Neutral test data for discussing the separate game's progression design.
// These names, bonuses, XP curve and level policy are not approved balance.
export const exampleProgression: ProgressionConfig = {
  rulesetId: "got-gameplay-progression-prototype-v1",
  levelThresholds: [0, 100, 200, 300, 400, 500, 600, 700, 800, 900],
  abilityIds: draftRoster.map(role => role.trainingTag),
  classDefinitions: [
    { id: "soldier", name: "Foot Soldier", role: "Test frontline role", statModifiers: { power: 0, guard: 1, mobility: 0 }, abilityIds: ["formation-training"] },
    { id: "veteran-soldier", name: "Veteran Foot Soldier", role: "Test promoted frontline role", statModifiers: { power: 1, guard: 2, mobility: 0 }, abilityIds: ["formation-training"] },
    { id: "scout", name: "Scout", role: "Test mobile role", statModifiers: { power: 0, guard: -1, mobility: 1 }, abilityIds: ["fieldcraft"] },
    { id: "ranger", name: "Ranger", role: "Test promoted mobile role", statModifiers: { power: 1, guard: 0, mobility: 1 }, abilityIds: ["fieldcraft"] },
    { id: "pikeman", name: "Pikeman", role: "Test lane-control role", statModifiers: { power: 1, guard: 1, mobility: -1 }, abilityIds: ["polearm-drill"] },
    { id: "veteran-pikeman", name: "Veteran Pikeman", role: "Test promoted lane-control role", statModifiers: { power: 2, guard: 2, mobility: -1 }, abilityIds: ["polearm-drill"] },
    { id: "archer", name: "Archer", role: "Test ranged-pressure role", statModifiers: { precision: 1, guard: -1, mobility: 0 }, abilityIds: ["bow-training"] },
    { id: "marksman", name: "Marksman", role: "Test promoted ranged role", statModifiers: { precision: 3, guard: 0, mobility: 0 }, abilityIds: ["bow-training"] },
    { id: "rider", name: "Rider", role: "Test mounted-repositioning role", statModifiers: { power: 1, guard: 0, mobility: 2 }, abilityIds: ["mounted-training"] },
    { id: "veteran-rider", name: "Veteran Rider", role: "Test promoted mounted role", statModifiers: { power: 2, guard: 1, mobility: 2 }, abilityIds: ["mounted-training"] },
    { id: "field-medic", name: "Field Medic", role: "Test nonmagical support role", statModifiers: { power: -1, care: 1, mobility: 0 }, abilityIds: ["field-care"] },
    { id: "veteran-medic", name: "Veteran Medic", role: "Test promoted support role", statModifiers: { power: -1, care: 3, mobility: 0 }, abilityIds: ["field-care"] }
  ],
  advancements: draftRoster.map(role => ({ fromClassId: role.id, toClassId: role.promotionId, minimumLevel: 5, requiredAbilityIds: [role.trainingTag] }))
};
