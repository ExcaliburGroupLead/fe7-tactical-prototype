/** Isolated, source-derived hidden-map resolution. No GameState adapter or live
 * action, terrain, budget, occupancy, reveal or save behavior is implemented.
 * See docs/reference/fe7-fog-action-contract.md, appendix A, for the source pin
 * and the distinction between normalized synthetic paths and reachable inputs. */
export type Fe7MovementDirection = "left" | "right" | "down" | "up";
export type Fe7HiddenMovementOpcode = 0 | 1 | 2 | 3 | 4 | 10;

export interface Fe7MovementPoint {
  x: number;
  y: number;
}

export interface Fe7HiddenMovementInput {
  /** Bounded normalized map: dimensions 1..128, on-map signed-byte coordinates. */
  width: number;
  height: number;
  origin: Readonly<Fe7MovementPoint>;
  /** 0..256 orthogonal directions, excluding the generated terminator. This
   * helper limit is not a claim about FE7's route-generation buffer or budget. */
  steps: readonly Fe7MovementDirection[];
  /** Committed pre-move gMapHidden bytes, indexed [y][x]. Bit 0 is a hidden unit;
   * bit 1 is a mine. The other bits do not interrupt this routine. */
  hiddenCells: readonly (readonly number[])[];
  characterAttributes: number;
  classAttributes: number;
  /** Prior unsigned action-type byte. A clear path leaves it unchanged. */
  actionType: number;
}

interface Fe7HiddenMovementResolution {
  destination: Fe7MovementPoint;
  /** Entered orthogonal steps, including a mine square but excluding a blocked
   * unit square. The terminator itself never counts as a step. */
  enteredSteps: number;
  /** Normalized script through the resulting terminator write. Empty-path mine
   * interruption is [4, 4]: preserve the current 4, write another after it. */
  script: Fe7HiddenMovementOpcode[];
}

export type Fe7HiddenMovementResult = Fe7HiddenMovementResolution & (
  | { kind: "clear"; actionType: number }
  | { kind: "hidden-unit" | "mine"; actionType: 0x1b }
);

const MINE_BYPASS_ATTRIBUTES = 0x02001808;

function integer(value: unknown, minimum: number, maximum: number, field: string): void {
  if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`Explicit ${field} must be an integer in ${minimum}..${maximum}`);
  }
}

function onMap(input: Fe7HiddenMovementInput, point: Fe7MovementPoint): void {
  if (point.x < 0 || point.y < 0 || point.x >= input.width || point.y >= input.height) {
    throw new Error("Explicit hidden-movement path must remain on the bounded map");
  }
}

/** Resolve only after the caller's separate action/terrain/budget validation,
 * never to filter movement previews. Whole-path validation here is our input
 * boundary, not observed FE7 validation. No identity, grid or reveal is returned.
 * An interruption is data for a future transaction, not an action finalized by
 * this helper. func_0801A044 checks hidden cells even on the final terminator. */
export function resolveFe7HiddenMovement(input: Fe7HiddenMovementInput): Fe7HiddenMovementResult {
  if (!input) throw new Error("Explicit FE7 hidden-movement inputs are required");
  integer(input.width, 1, 128, "map width");
  integer(input.height, 1, 128, "map height");
  if (!input.origin) throw new Error("Explicit movement origin is required");
  integer(input.origin.x, -128, 127, "origin x");
  integer(input.origin.y, -128, 127, "origin y");
  onMap(input, input.origin);
  integer(input.characterAttributes, 0, 0xffffffff, "character attributes");
  integer(input.classAttributes, 0, 0xffffffff, "class attributes");
  integer(input.actionType, 0, 255, "prior action type");
  if (!Array.isArray(input.steps) || input.steps.length > 256) {
    throw new Error("Explicit bounded movement directions are required");
  }
  if (!Array.isArray(input.hiddenCells) || input.hiddenCells.length !== input.height) {
    throw new Error("Explicit hidden-map rows must match the map height");
  }
  for (const row of input.hiddenCells) {
    if (!Array.isArray(row) || row.length !== input.width) {
      throw new Error("Explicit hidden-map rows must match the map width");
    }
    for (const cell of row) integer(cell, 0, 255, "hidden-map byte");
  }

  const positions: Fe7MovementPoint[] = [{ x: input.origin.x, y: input.origin.y }];
  const script: Fe7HiddenMovementOpcode[] = [];
  for (const direction of input.steps) {
    const next = { ...positions[positions.length - 1] };
    switch (direction) {
      case "left": next.x--; script.push(0); break;
      case "right": next.x++; script.push(1); break;
      case "down": next.y++; script.push(2); break;
      case "up": next.y--; script.push(3); break;
      default: throw new Error("Explicit orthogonal movement direction is required");
    }
    onMap(input, next);
    positions.push(next);
  }
  script.push(4);

  const bypassMine = ((input.characterAttributes | input.classAttributes) & MINE_BYPASS_ATTRIBUTES) !== 0;
  for (let index = 0; index < script.length; index++) {
    const enteredSteps = Math.min(index + 1, input.steps.length);
    const next = positions[enteredSteps];
    const hidden = input.hiddenCells[next.y][next.x];
    // The mine check precedes the hidden-unit check, even at the terminator.
    if (!bypassMine && (hidden & 2) !== 0) {
      return { kind: "mine", actionType: 0x1b, destination: { ...next }, enteredSteps,
        script: [...script.slice(0, index + 1), 4] };
    }
    if ((hidden & 1) !== 0) {
      return { kind: "hidden-unit", actionType: 0x1b, destination: { ...positions[index] }, enteredSteps: index,
        script: [...script.slice(0, index), 10, 4] };
    }
  }
  return { kind: "clear", actionType: input.actionType, destination: { ...positions[input.steps.length] },
    enteredSteps: input.steps.length, script };
}
