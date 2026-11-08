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
  // Keep the same trusted profile for every later controller publication,
  // including fresh/restarted play. It is detached again by the controller.
  const controller = new BattleController(factory, undefined, template);
  controller.state = restored;
  const activation = restored.activation;
  if (activation?.committed) {
    controller.selectedId = activation.unitId;
    controller.mode = activation.canto ? "canto" : "command";
  }
  return controller;
}
