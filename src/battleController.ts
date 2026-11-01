import type { GameState, Position } from "./rules/types";
import { actionError, performAction, type GameAction } from "./rules/actions";
import { forecastCombat } from "./rules/combat";
import { evaluateObjective } from "./rules/objectives";
import { advancePhase, availableUnits, runAiUnit } from "./rules/phases";
import { canControl, canUseItem, distance, getItemDefinition, isEnemy, isOnMap, unitAt } from "./rules/stats";

export type InteractionMode = "idle" | "move" | "command" | "weapons" | "target" | "forecast" | "items" | "staff" | "canto" | "canto-command";

export class BattleController {
  state: GameState;
  mode: InteractionMode = "idle";
  selectedId?: string;
  inspectedId?: string;
  weaponId?: string;
  targetId?: string;

  constructor(private factory: () => GameState) { this.state = factory(); }

  get finished(): boolean { return Object.keys(evaluateObjective(this.state)).length > 0; }

  clickTile(position: Position): void {
    const unit = unitAt(this.state, position);
    if (this.finished || this.state.phase !== "player") return;
    if (this.mode === "idle") {
      this.inspectedId = unit?.id;
      if (unit?.faction === "player" && canControl(unit)) {
        this.selectedId = unit.id;
        this.mode = "move";
      }
    } else if ((this.mode === "move" || this.mode === "canto") && this.selectedId) {
      performAction(this.state, { type: "move", unitId: this.selectedId, to: position });
      this.mode = this.state.activation?.canto ? "canto-command" : "command";
    } else if (this.mode === "target" && unit && this.targets().includes(unit.id)) {
      this.targetId = unit.id;
      this.mode = "forecast";
    } else if (this.mode === "staff" && unit && this.targets().includes(unit.id)) {
      this.execute({ type: "staff", unitId: this.selectedId!, targetId: unit.id, itemInstanceId: this.weaponId! });
    }
  }

  chooseWeapon(id: string): void {
    if (!["command", "weapons", "items"].includes(this.mode) || !this.selectedId) throw new Error("No active command menu");
    if (!canUseItem(this.state, this.selectedId, id)) throw new Error("Item cannot be used");
    const definition = getItemDefinition(this.state, id);
    if (definition.itemType === "item") throw new Error("Select a weapon or staff");
    this.weaponId = id;
    this.mode = definition.itemType === "staff" ? "staff" : "target";
  }

  previewState(): GameState {
    const draft = structuredClone(this.state);
    if (this.selectedId && this.weaponId && getItemDefinition(draft, this.weaponId).itemType === "weapon") {
      performAction(draft, { type: "equip", unitId: this.selectedId, itemInstanceId: this.weaponId });
    }
    return draft;
  }

  targets(): string[] {
    if (!this.selectedId || !this.weaponId) return [];
    const state = this.previewState();
    const actor = state.units[this.selectedId];
    const definition = getItemDefinition(state, this.weaponId);
    return Object.values(state.units).filter((unit) => {
      if (!isOnMap(unit) || unit.hidden) return false;
      if (definition.itemType === "staff") return !actionError(state, { type: "staff", unitId: actor.id, targetId: unit.id, itemInstanceId: this.weaponId! });
      return definition.itemType === "weapon" && isEnemy(actor, unit) && definition.range.includes(distance(actor.position, unit.position)) &&
        !actionError(state, { type: "attack", attackerId: actor.id, defenderId: unit.id });
    }).map((unit) => unit.id);
  }

  forecast() {
    return this.mode === "forecast" && this.selectedId && this.targetId
      ? forecastCombat(this.previewState(), this.selectedId, this.targetId) : undefined;
  }

  confirmCombat(): void {
    if (this.mode !== "forecast" || !this.targetId || !this.selectedId || !this.weaponId) throw new Error("No forecast to confirm");
    const draft = this.previewState();
    performAction(draft, { type: "attack", attackerId: this.selectedId, defenderId: this.targetId });
    this.state = draft;
    this.finishAction();
  }

  execute(action: GameAction): void {
    performAction(this.state, action);
    if (this.state.activation?.canto) {
      this.selectedId = this.state.activation.unitId;
      this.weaponId = this.targetId = undefined;
      this.mode = "canto";
    } else if (action.type !== "equip" && action.type !== "trade") this.finishAction();
  }

  cancel(): void {
    if (this.state.phase !== "player" || this.finished) return;
    if (this.mode === "forecast") { this.mode = "target"; this.targetId = undefined; }
    else if (["target", "staff", "weapons", "items"].includes(this.mode)) { this.mode = "command"; this.weaponId = undefined; }
    else if (this.mode === "canto-command" && this.selectedId) {
      performAction(this.state, { type: "cancel", unitId: this.selectedId });
      this.mode = "canto";
    }
    else if (this.mode === "command" && this.selectedId) {
      if (this.state.activation?.committed) this.execute({ type: "finish-command", unitId: this.selectedId });
      else {
        performAction(this.state, { type: "cancel", unitId: this.selectedId });
        this.mode = "move";
      }
    } else if (this.mode === "move") this.clearSelection();
  }

  endPhase(): void {
    if (this.mode !== "idle" || this.state.phase !== "player") throw new Error("Finish or cancel the active unit first");
    advancePhase(this.state);
    this.clearSelection();
  }

  enemyStep(): void {
    if (this.finished || this.state.phase === "player") return;
    const unit = availableUnits(this.state)[0];
    if (unit) runAiUnit(this.state, unit.id);
    else advancePhase(this.state);
  }

  restart(): void { this.state = this.factory(); this.inspectedId = undefined; this.clearSelection(); }

  private clearSelection(): void {
    this.mode = "idle";
    this.selectedId = this.weaponId = this.targetId = undefined;
  }

  private finishAction(): void {
    this.clearSelection();
    if (!this.finished && this.state.phase === "player" && !availableUnits(this.state).length) advancePhase(this.state);
  }
}
