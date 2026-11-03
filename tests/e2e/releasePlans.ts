// Public legal command plans derived from the fixed release rules. Tests send
// every command through normal UI; no campaign state or outcome is injected.
export type ReleaseMember = "guard" | "bow" | "medic";
export type ReleaseOrder = readonly [ReleaseMember, number, number, "attack" | "heal" | "wait" | "interact", string?];
export interface ReleasePlan { id: string; names: Record<string,string>; orders: readonly ReleaseOrder[] }
export const releasePlans: readonly ReleasePlan[] = [
  { id: "signal-drill", names: {"guard": "Shieldbearer", "bow": "Bowhand", "medic": "Field Medic", "foe-scout": "Training Raider", "foe-bow": "Training Bow", "foe-leader": "Training Captain"}, orders: [
    ["guard", 4, 4, "attack", "foe-scout"],
    ["bow", 2, 4, "attack", "foe-scout"],
    ["medic", 3, 4, "heal", "guard"],
    ["guard", 4, 4, "attack", "foe-bow"],
    ["bow", 4, 3, "attack", "foe-bow"],
    ["medic", 3, 4, "wait"],
    ["guard", 5, 1, "attack", "foe-leader"],
    ["bow", 4, 1, "attack", "foe-leader"],
    ["medic", 5, 2, "heal", "guard"],
    ["guard", 6, 1, "interact"],
  ] },
  { id: "ridge-patrol", names: {"guard": "Shieldbearer", "bow": "Bowhand", "medic": "Field Medic", "foe-scout": "Ridge Raider", "foe-bow": "Ridge Bow", "foe-leader": "Patrol Captain"}, orders: [
    ["guard", 2, 6, "wait"],
    ["bow", 2, 4, "attack", "foe-scout"],
    ["medic", 1, 6, "wait"],
    ["guard", 4, 5, "attack", "foe-bow"],
    ["bow", 2, 3, "attack", "foe-scout"],
    ["medic", 1, 3, "heal", "bow"],
    ["guard", 2, 5, "attack", "foe-scout"],
    ["bow", 3, 0, "wait"],
    ["medic", 2, 0, "heal", "bow"],
    ["guard", 4, 3, "wait"],
    ["bow", 5, 0, "attack", "foe-leader"],
    ["medic", 4, 2, "wait"],
    ["guard", 5, 1, "attack", "foe-leader"],
    ["bow", 5, 0, "attack", "foe-leader"],
    ["medic", 6, 1, "interact"],
  ] },
  { id: "beacon-road", names: {"guard": "Shieldbearer", "bow": "Bowhand", "medic": "Field Medic", "foe-scout": "Road Guard", "foe-bow": "Road Bow", "foe-leader": "Beacon Captain"}, orders: [
    ["guard", 4, 4, "attack", "foe-scout"],
    ["bow", 2, 4, "attack", "foe-scout"],
    ["medic", 3, 4, "heal", "guard"],
    ["guard", 5, 4, "attack", "foe-bow"],
    ["bow", 4, 4, "attack", "foe-bow"],
    ["medic", 5, 3, "heal", "guard"],
    ["guard", 5, 0, "wait"],
    ["bow", 5, 1, "attack", "foe-leader"],
    ["medic", 4, 0, "wait"],
    ["guard", 6, 0, "attack", "foe-leader"],
    ["bow", 5, 0, "attack", "foe-leader"],
    ["medic", 6, 1, "heal", "guard"],
    ["guard", 7, 0, "interact"],
  ] },
];
