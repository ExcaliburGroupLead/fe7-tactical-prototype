/** Isolated policies from pinned FE7 US source. These do not enable fog or
 * weather in GameState, resolve targets/collisions, or supply content metadata.
 * Source and execution limits: docs/reference/fe7-fog-weather-policy.md. */

export interface Fe7UnitVisionInput {
  /** Explicit PlayStatus.vision byte, not an inferred chapter default. */
  chapterVision: number;
  /** Explicit PInfo/JInfo attribute words, not names or engine class tags. */
  characterAttributes: number;
  classAttributes: number;
  /** Decoded Unit.torch low nibble, without the barrier high nibble. */
  torchStrength: number;
}

export interface Fe7MovementTableInput {
  /** Raw PlayStatus.weather byte. No mapping to clear/rain/snow is assumed. */
  weatherId: number;
  /** Raw Unit.flags word. This is not the class attribute word. */
  unitFlags: number;
}

export type Fe7MovementTableSelection =
  | { kind: "class"; index: 0 | 1 | 2 }
  | { kind: "ballista" };

const UINT32_MAX = 0xffffffff;
const THIEF_ATTRIBUTE = 1 << 3;
const IN_BALLISTA_FLAG = 1 << 11;

function requireInteger(value: unknown, maximum: number, field: string): void {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > maximum) {
    throw new Error(`Explicit ${field} must be an integer in 0..${maximum}`);
  }
}

/** GetUnitVision (080175BC) arithmetic only. Even chapterVision zero returns
 * this sum: whether fog is active and which units contribute are caller gates,
 * not this routine. No truncation to a byte or inferred radius cap is applied. */
export function calculateFe7UnitVision(input: Fe7UnitVisionInput): number {
  if (!input) throw new Error("Explicit FE7 vision inputs are required");
  requireInteger(input.chapterVision, 255, "chapter vision");
  requireInteger(input.characterAttributes, UINT32_MAX, "character attributes");
  requireInteger(input.classAttributes, UINT32_MAX, "class attributes");
  requireInteger(input.torchStrength, 15, "torch strength");
  const thiefBonus = ((input.characterAttributes | input.classAttributes) & THIEF_ATTRIBUTE) !== 0 ? 5 : 0;
  return input.chapterVision + thiefBonus + input.torchStrength;
}

/** GetUnitMovementCost (080187D4) table selection only. The source returns a
 * table pointer, not a scalar cost. All actual tables and terrain semantics
 * remain required future evidence; no ordinary-table fallback supplies them. */
export function selectFe7MovementTable(input: Fe7MovementTableInput): Fe7MovementTableSelection {
  if (!input) throw new Error("Explicit FE7 movement-table inputs are required");
  requireInteger(input.weatherId, 255, "weather ID");
  requireInteger(input.unitFlags, UINT32_MAX, "unit flags");
  if ((input.unitFlags & IN_BALLISTA_FLAG) !== 0) return { kind: "ballista" };
  if (input.weatherId === 1 || input.weatherId === 2) return { kind: "class", index: 2 };
  if (input.weatherId === 4) return { kind: "class", index: 1 };
  return { kind: "class", index: 0 };
}
