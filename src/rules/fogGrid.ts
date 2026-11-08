import { calculateFe7UnitVision } from "./visibilityWeather";

/** Explicit resolved unit-table entries: list only non-null units with a
 * non-null PInfo. Omitted lookup slots have no unit. No GameState conversion is
 * provided. Source, accepted bounds and execution limits are documented in
 * docs/reference/fe7-fog-weather-policy.md. */
export interface Fe7FogUnit {
  slot: number;
  x: number;
  y: number;
  unitFlags: number;
  characterAttributes: number;
  classAttributes: number;
  torchStrength: number;
}

/** Decoded trap bytes 0..3, in source order. Type zero terminates the active
 * list; type 0x0a uses extra as its radius. Other trap kinds add no fog light. */
export interface Fe7FogTrap {
  x: number;
  y: number;
  type: number;
  extra: number;
}

export interface Fe7FogGridInput {
  /** Bounded helper accepts dimensions 1..128 and on-map active emitters. */
  width: number;
  height: number;
  chapterVision: number;
  units: readonly Fe7FogUnit[];
  /** Requires a type-zero terminator. Maximum 256 decoded records. */
  traps: readonly Fe7FogTrap[];
}

export interface Fe7FogGrid {
  /** Explicit chapter-vision gate, not a claim about targets or AI sight. */
  chapterFogEnabled: boolean;
  /** Final raw source byte cells, indexed [y][x]. Not per-unit hidden flags. */
  cells: number[][];
}

export interface Fe7FogFlagRefreshInput extends Fe7FogGridInput {
  /** Explicit PlayStatus.faction byte. Exactly 0x80 takes the red-phase path. */
  phaseFaction: number;
}

export interface Fe7FogFlagRefresh extends Fe7FogGrid {
  /** New unsigned flag words in ascending lookup-slot order, including unchanged
   * hidden/unscanned entries. Not visibility booleans or explored-tile history. */
  unitFlags: { slot: number; unitFlags: number }[];
}

const HIDDEN_FLAG = 1;
const FOG_SEEN_FLAG = 1 << 8;
const FOG_HIDDEN_FLAG = 1 << 9;
const MAGIC_SEAL_ATTRIBUTE = 1 << 26;

function integer(value: unknown, minimum: number, maximum: number, field: string): void {
  if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`Explicit ${field} must be an integer in ${minimum}..${maximum}`);
  }
}

function scannedSlot(slot: number): boolean {
  return (slot >= 1 && slot <= 0x7f) || (slot >= 0x81 && slot <= 0xc5);
}

function onMap(input: Fe7FogGridInput, x: number, y: number): void {
  if (x < 0 || y < 0 || x >= input.width || y >= input.height) {
    throw new Error("Active fog-map source must be on the bounded map");
  }
}

/** Source-derived final gMapFog byte arithmetic only. It deliberately does not
 * reproduce occupancy, per-unit flag writes or gameplay. All inputs are decoded
 * metadata, not guessed faction/class names or canonical save fields. */
export function buildFe7FogGrid(input: Fe7FogGridInput): Fe7FogGrid {
  const { chapterFogEnabled, cells } = evaluateFogRefresh(input);
  return { chapterFogEnabled, cells };
}

/** Source-derived single RefreshEntityMaps fog/flag pass. Preserves slot order
 * and reads each red/purple unit's cell after its own seal subtraction, before
 * later seals. Does not implement occupancy, mine maps, rendering or gameplay. */
export function refreshFe7FogUnitFlags(input: Fe7FogFlagRefreshInput): Fe7FogFlagRefresh {
  if (!input) throw new Error("Explicit FE7 fog flag-refresh inputs are required");
  integer(input.phaseFaction, 0, 255, "phase faction");
  return evaluateFogRefresh(input, input.phaseFaction);
}

function nextFogFlags(flags: number, chapterFogEnabled: boolean, cell: number, phaseFaction: number): number {
  if (phaseFaction === 0x80) {
    // Zero vision bypasses both fog-flag writes on the red-phase path.
    if (!chapterFogEnabled) return flags;
    return (cell === 0 ? flags | FOG_HIDDEN_FLAG : flags & ~FOG_HIDDEN_FLAG) >>> 0;
  }
  if (chapterFogEnabled && cell === 0) return (flags | FOG_HIDDEN_FLAG) >>> 0;
  // FOG_SEEN marks a hidden-to-visible transition here, not every lit unit.
  if ((flags & FOG_HIDDEN_FLAG) !== 0) return ((flags & ~FOG_HIDDEN_FLAG) | FOG_SEEN_FLAG) >>> 0;
  return flags;
}

function evaluateFogRefresh(input: Fe7FogGridInput, phaseFaction?: number): Fe7FogFlagRefresh {
  if (!input) throw new Error("Explicit FE7 fog-grid inputs are required");
  integer(input.width, 1, 128, "map width");
  integer(input.height, 1, 128, "map height");
  integer(input.chapterVision, 0, 255, "chapter vision");
  if (!Array.isArray(input.units) || input.units.length > 256) throw new Error("Explicit bounded unit entries required");
  if (!Array.isArray(input.traps) || input.traps.length > 256) throw new Error("Explicit bounded trap records required");

  const slots = new Set<number>();
  for (const unit of input.units) {
    if (!unit) throw new Error("Explicit unit entry required");
    integer(unit.slot, 0, 255, "unit lookup slot");
    if (slots.has(unit.slot)) throw new Error("Duplicate unit lookup slot");
    slots.add(unit.slot);
    integer(unit.x, -128, 127, "unit x");
    integer(unit.y, -128, 127, "unit y");
    integer(unit.unitFlags, 0, 0xffffffff, "unit flags");
    // The existing arithmetic helper validates both attribute words and torch.
    calculateFe7UnitVision({ ...unit, chapterVision: input.chapterVision });
    if (scannedSlot(unit.slot) && (unit.unitFlags & HIDDEN_FLAG) === 0) onMap(input, unit.x, unit.y);
  }

  let terminated = false;
  for (const trap of input.traps) {
    if (!trap) throw new Error("Explicit trap record required");
    for (const field of ["x", "y", "type", "extra"] as const) integer(trap[field], 0, 255, `trap ${field}`);
    if (!terminated && trap.type === 0x0a) onMap(input, trap.x, trap.y);
    if (trap.type === 0) terminated = true;
  }
  if (!terminated) throw new Error("Explicit type-zero trap terminator required");

  const chapterFogEnabled = input.chapterVision !== 0;
  const cells = Array.from({ length: input.height }, () => Array<number>(input.width).fill(chapterFogEnabled ? 0 : 1));
  const addDiamond = (x: number, y: number, radius: number, delta: 1 | -1): void => {
    for (let row = Math.max(0, y - radius); row <= Math.min(input.height - 1, y + radius); row++) {
      const extent = radius - Math.abs(row - y);
      for (let column = Math.max(0, x - extent); column <= Math.min(input.width - 1, x + extent); column++) {
        cells[row][column] = (cells[row][column] + delta) & 0xff;
      }
    }
  };

  for (const trap of input.traps) {
    if (trap.type === 0) break;
    if (trap.type === 0x0a) addDiamond(trap.x, trap.y, trap.extra, 1);
  }
  const orderedUnits = [...input.units].sort((left, right) => left.slot - right.slot);
  const unitFlags = orderedUnits.map((unit) => ({ slot: unit.slot, unitFlags: unit.unitFlags }));
  for (let index = 0; index < orderedUnits.length; index++) {
    const unit = orderedUnits[index];
    if (!scannedSlot(unit.slot) || (unit.unitFlags & HIDDEN_FLAG) !== 0) continue;
    if (unit.slot <= 0x7f) {
      if (chapterFogEnabled) addDiamond(unit.x, unit.y, calculateFe7UnitVision({ ...unit, chapterVision: input.chapterVision }), 1);
    } else {
      if (((unit.characterAttributes | unit.classAttributes) & MAGIC_SEAL_ATTRIBUTE) !== 0) {
        // Both phase branches perform this subtraction, even with vision zero.
        addDiamond(unit.x, unit.y, 10, -1);
      }
      if (phaseFaction !== undefined) {
        unitFlags[index].unitFlags = nextFogFlags(unit.unitFlags, chapterFogEnabled, cells[unit.y][unit.x], phaseFaction);
      }
    }
  }
  return { chapterFogEnabled, cells, unitFlags };
}
