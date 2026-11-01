import type { BattleMap, ClassDefinition, GameState, ItemDefinition, TerrainDefinition, Unit } from "../rules/types";

function stats(
  maxHp: number,
  str: number,
  mag: number,
  skl: number,
  spd: number,
  lck: number,
  def: number,
  res: number,
  con: number,
  mov: number
) {
  return { maxHp, hp: maxHp, str, mag, skl, spd, lck, def, res, con, mov };
}

const terrain: Record<string, TerrainDefinition> = {
  plains: {
    id: "plains",
    name: "Plains",
    avoid: 0,
    defense: 0,
    resistance: 0,
    healPercent: 0,
    costs: { foot: 1, armor: 1, cavalry: 1, flier: 1, bandit: 1, pirate: 1, mage: 1 }
  },
  forest: {
    id: "forest",
    name: "Forest",
    avoid: 20,
    defense: 1,
    resistance: 0,
    healPercent: 0,
    costs: { foot: 2, armor: 2, cavalry: 3, flier: 1, bandit: 2, pirate: 2, mage: 2 }
  },
  mountain: {
    id: "mountain",
    name: "Mountain",
    avoid: 30,
    defense: 1,
    resistance: 0,
    healPercent: 0,
    costs: { foot: 4, flier: 1, bandit: 3, pirate: 3, mage: 4 }
  },
  fort: {
    id: "fort",
    name: "Fort",
    avoid: 20,
    defense: 2,
    resistance: 0,
    healPercent: 20,
    costs: { foot: 2, armor: 2, cavalry: 2, flier: 1, bandit: 2, pirate: 2, mage: 2 }
  },
  wall: {
    id: "wall",
    name: "Wall",
    avoid: 0,
    defense: 0,
    resistance: 0,
    healPercent: 0,
    blocksMovement: true,
    costs: {}
  }
};

const classes: Record<string, ClassDefinition> = {
  lord: { id: "lord", name: "Lord", movementType: "foot", tags: ["infantry"], canSeize: true },
  mercenary: { id: "mercenary", name: "Mercenary", movementType: "foot", tags: ["infantry"] },
  cavalier: { id: "cavalier", name: "Cavalier", movementType: "cavalry", tags: ["mounted"], mounted: true, canto: true, gender: "male" },
  cleric: { id: "cleric", name: "Cleric", movementType: "foot", tags: ["infantry"] },
  archer: { id: "archer", name: "Archer", movementType: "foot", tags: ["infantry"] },
  pegasus: { id: "pegasus", name: "Pegasus Rider", movementType: "flier", tags: ["flier"], mounted: true, gender: "female" },
  bandit: { id: "bandit", name: "Bandit", movementType: "bandit", tags: ["infantry"] },
  armor: { id: "armor", name: "Knight", movementType: "armor", tags: ["armor"] },
  boss: { id: "boss", name: "Boss", movementType: "armor", tags: ["armor"] }
};

const itemDefinitions: Record<string, ItemDefinition> = {
  ironSword: {
    id: "ironSword",
    name: "Iron Sword",
    itemType: "weapon",
    weaponType: "sword",
    damageKind: "physical",
    rank: "E",
    range: [1],
    might: 5,
    hit: 90,
    crit: 0,
    weight: 5,
    maxUses: 46
  },
  steelSword: {
    id: "steelSword",
    name: "Steel Sword",
    itemType: "weapon",
    weaponType: "sword",
    damageKind: "physical",
    rank: "D",
    range: [1],
    might: 8,
    hit: 75,
    crit: 0,
    weight: 10,
    maxUses: 30
  },
  armorslayer: {
    id: "armorslayer",
    name: "Armorslayer",
    itemType: "weapon",
    weaponType: "sword",
    damageKind: "physical",
    rank: "D",
    range: [1],
    might: 8,
    hit: 80,
    crit: 0,
    weight: 11,
    maxUses: 18,
    effectiveAgainst: ["armor"]
  },
  ironAxe: {
    id: "ironAxe",
    name: "Iron Axe",
    itemType: "weapon",
    weaponType: "axe",
    damageKind: "physical",
    rank: "E",
    range: [1],
    might: 8,
    hit: 75,
    crit: 0,
    weight: 10,
    maxUses: 45
  },
  ironBow: {
    id: "ironBow",
    name: "Iron Bow",
    itemType: "weapon",
    weaponType: "bow",
    damageKind: "physical",
    rank: "E",
    range: [2],
    might: 6,
    hit: 85,
    crit: 0,
    weight: 5,
    maxUses: 45,
    effectiveAgainst: ["flier"]
  },
  heal: {
    id: "heal",
    name: "Heal",
    itemType: "staff",
    rank: "E",
    range: [1],
    maxUses: 30,
    effect: "heal",
    power: 10
  },
  vulnerary: {
    id: "vulnerary",
    name: "Vulnerary",
    itemType: "item",
    maxUses: 3,
    effect: "heal",
    power: 10
  }
};

function createMap(): BattleMap {
  const width = 8;
  const height = 7;
  const tiles = Array.from({ length: height }, () => Array.from({ length: width }, () => ({ terrainId: "plains" })));
  tiles[2][1] = { terrainId: "forest" };
  tiles[4][0] = { terrainId: "fort" };
  tiles[4][2] = { terrainId: "mountain" };
  tiles[2][4] = { terrainId: "wall" };
  return { width, height, tiles };
}

function unit(unit: Unit): Unit {
  return { ...unit, stats: { ...unit.stats }, position: { ...unit.position }, inventory: [...unit.inventory], statuses: [...unit.statuses] };
}

export function createReferenceScenario(): GameState {
  const itemInstances = {
    "lord-iron-sword": { id: "lord-iron-sword", definitionId: "ironSword", uses: 46 },
    "knight-iron-sword": { id: "knight-iron-sword", definitionId: "ironSword", uses: 46 },
    "knight-steel-sword": { id: "knight-steel-sword", definitionId: "steelSword", uses: 30 },
    "knight-armorslayer": { id: "knight-armorslayer", definitionId: "armorslayer", uses: 18 },
    "knight-vulnerary": { id: "knight-vulnerary", definitionId: "vulnerary", uses: 3 },
    "archer-iron-bow": { id: "archer-iron-bow", definitionId: "ironBow", uses: 45 },
    "bandit-iron-axe": { id: "bandit-iron-axe", definitionId: "ironAxe", uses: 45 },
    "armor-iron-axe": { id: "armor-iron-axe", definitionId: "ironAxe", uses: 45 },
    "boss-iron-axe": { id: "boss-iron-axe", definitionId: "ironAxe", uses: 45 },
    "cleric-heal": { id: "cleric-heal", definitionId: "heal", uses: 30 }
  };

  const units: Record<string, Unit> = {
    lord: unit({
      id: "lord",
      name: "Rowan",
      faction: "player",
      classId: "lord",
      stats: stats(16, 5, 0, 5, 7, 4, 4, 1, 6, 5),
      position: { x: 0, y: 0 },
      inventory: ["lord-iron-sword"],
      equippedItemId: "lord-iron-sword",
      hasActed: false,
      statuses: []
    }),
    knight: unit({
      id: "knight",
      name: "Mara",
      faction: "player",
      classId: "mercenary",
      stats: stats(24, 8, 0, 8, 12, 0, 7, 2, 8, 5),
      position: { x: 1, y: 1 },
      inventory: ["knight-iron-sword", "knight-steel-sword", "knight-armorslayer", "knight-vulnerary"],
      equippedItemId: "knight-iron-sword",
      hasActed: false,
      statuses: []
    }),
    cavalier: unit({
      id: "cavalier",
      name: "Alder",
      faction: "player",
      classId: "cavalier",
      stats: stats(25, 7, 0, 10, 12, 3, 7, 1, 10, 7),
      position: { x: 1, y: 0 },
      inventory: [],
      hasActed: false,
      statuses: []
    }),
    cleric: unit({
      id: "cleric",
      name: "Vale",
      faction: "player",
      classId: "cleric",
      stats: stats(18, 1, 6, 5, 7, 8, 2, 6, 4, 5),
      position: { x: 0, y: 1 },
      inventory: ["cleric-heal"],
      equippedItemId: "cleric-heal",
      hasActed: false,
      statuses: []
    }),
    archer: unit({
      id: "archer",
      name: "Nia",
      faction: "player",
      classId: "archer",
      stats: stats(20, 6, 0, 7, 8, 3, 4, 1, 6, 5),
      position: { x: 1, y: 3 },
      inventory: ["archer-iron-bow"],
      equippedItemId: "archer-iron-bow",
      hasActed: false,
      statuses: []
    }),
    flier: unit({
      id: "flier",
      name: "Sera",
      faction: "player",
      classId: "pegasus",
      stats: stats(19, 5, 0, 8, 11, 5, 4, 5, 5, 7),
      position: { x: 6, y: 0 },
      inventory: [],
      hasActed: false,
      statuses: []
    }),
    bandit: unit({
      id: "bandit",
      name: "Raider",
      faction: "enemy",
      classId: "bandit",
      stats: stats(22, 8, 0, 5, 9, 0, 3, 0, 10, 5),
      position: { x: 2, y: 1 },
      inventory: ["bandit-iron-axe"],
      equippedItemId: "bandit-iron-axe",
      hasActed: false,
      statuses: [],
      ai: { profile: "attack-in-range" }
    }),
    armor: unit({
      id: "armor",
      name: "Guard",
      faction: "enemy",
      classId: "armor",
      stats: stats(24, 7, 0, 4, 0, 0, 7, 0, 13, 4),
      position: { x: 3, y: 0 },
      inventory: ["armor-iron-axe"],
      equippedItemId: "armor-iron-axe",
      hasActed: false,
      statuses: []
    }),
    boss: unit({
      id: "boss",
      name: "Garron",
      faction: "enemy",
      classId: "boss",
      stats: stats(28, 9, 0, 4, 4, 1, 9, 1, 13, 4),
      position: { x: 6, y: 4 },
      inventory: ["boss-iron-axe"],
      equippedItemId: "boss-iron-axe",
      hasActed: false,
      statuses: [],
      ai: { profile: "stationary" }
    })
  };

  return {
    turn: 1,
    phase: "player",
    map: createMap(),
    terrain: structuredClone(terrain),
    classes: Object.fromEntries(Object.entries(classes).map(([id, definition]) => [id, {
      ...structuredClone(definition),
      weaponRanks: id === "cleric" ? { staff: "C" } : id === "archer" ? { bow: "C" } :
        ["bandit", "armor", "boss"].includes(id) ? { axe: "C" } : { sword: "C", lance: "C" }
    }])),
    itemDefinitions: structuredClone(itemDefinitions),
    itemInstances,
    units,
    objective: { type: "defeat-boss", bossId: "boss" },
    fogOfWar: false,
    weather: "clear",
    requiredUnitIds: ["lord"],
    seizeUnitId: "lord",
    rngState: 7,
    reference: { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal" },
    log: []
  };
}
