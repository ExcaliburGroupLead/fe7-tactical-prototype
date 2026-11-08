import { BattleController } from "./battleController";
import { committedBattleSnapshot, validateBattleSnapshot } from "./rules/battleSnapshot";
import type { GameState } from "./rules/types";

/** Restore only a trusted factory's fixed-content scene. The template/factory
 * belongs to versioned scenario code; never reconstruct it from save fields. */
export function restoreBattleController(snapshot: unknown, factory: () => GameState): BattleController {
  const template = factory();
  validateBattleSnapshot(snapshot, template);
  const restored = committedBattleSnapshot(snapshot);
  validateBattleSnapshot(restored, template);
  const controller = new BattleController(factory);
  controller.state = restored;
  const activation = restored.activation;
  if (activation?.committed) {
    controller.selectedId = activation.unitId;
    controller.mode = activation.canto ? "canto" : "command";
  }
  return controller;
}
