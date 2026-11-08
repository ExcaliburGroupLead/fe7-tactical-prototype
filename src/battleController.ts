import type { PromoteRequest } from "./rules/progression/promotionPlanner";
import type { ProgressionContext } from "./rules/progression/runtime";
import type { PhaseReceiptV1 } from "./rules/phaseReceipt";
import type { GameState, Position } from "./rules/types";
import { actionError, performAction, promotionOptions, previewPromotion, type PromotionPreview, type GameAction, type ActionResult } from "./rules/actions";
import { forecastCombat } from "./rules/combat";
import { validateBattleSnapshot } from "./rules/battleSnapshot";
import { evaluateObjective } from "./rules/objectives";
import { advancePhaseDetailed, availableUnits, runAiUnit } from "./rules/phases";
import { isOwnCarriedPassenger, canControl, canUseItem, distance, getItemDefinition, isEnemy, isOnMap, unitAt } from "./rules/stats";

export type InteractionMode = "idle" | "move" | "command" | "weapons" | "target" | "forecast" | "items" | "staff" | "canto" | "canto-command"
  | "trade-target" | "trade-own" | "trade-other" | "trade-confirm" | "rescue-target" | "rescue-confirm" | "drop-target" | "drop-confirm" | "take-target" | "take-confirm" | "give-target" | "give-confirm" | "promotion-confirm";

/** One successful call's detached presentation data. No receipt is retained on
 * the controller or battle, and legacy methods return only the original result. */
export interface ControllerCompletion<T> {
  result: T;
  phaseReceipts: PhaseReceiptV1[];
}

function completion<T>(result: T, phaseReceipts: PhaseReceiptV1[] = []): ControllerCompletion<T> {
  return {result, phaseReceipts};
}

export class BattleController {
  state: GameState;
  mode: InteractionMode = "idle";
  selectedId?: string;
  inspectedId?: string;
  weaponId?: string;
  targetId?: string;
  tradeUnitSlot?: number;
  tradeTargetSlot?: number;
  dropPosition?: Position;
  private promotionRequest?: PromoteRequest;
  private readonly fixedContentTemplate?: GameState;

  /** Fixed-content validation is an explicit trusted-code opt-in. The template
   * comes from authored content, never saved fields or the mutable live state. */
  constructor(private factory: () => GameState, private progressionContext?: ProgressionContext, fixedContentTemplate?: GameState) {
    this.fixedContentTemplate = fixedContentTemplate && structuredClone(fixedContentTemplate);
    this.state = factory();
    this.validateCommit(this.state);
  }

  get finished(): boolean { return Object.keys(evaluateObjective(this.state)).length > 0; }

  clickTile(position: Position): ActionResult | void { return this.clickTileDetailed(position).result; }

  clickTileDetailed(position: Position): ControllerCompletion<ActionResult | void> {
    const unit = unitAt(this.state, position);
    if (this.finished || this.state.phase !== "player") return completion(undefined);
    if (this.mode === "idle") {
      this.inspectedId = unit?.id;
      if (unit?.faction === "player" && canControl(unit)) {
        this.selectedId = unit.id;
        this.mode = "move";
      }
    } else if ((this.mode === "move" || this.mode === "canto") && this.selectedId) {
      this.commitMovementPreview({ type: "move", unitId: this.selectedId, to: position });
      this.mode = this.state.activation?.canto ? "canto-command" : "command";
    } else if (this.mode === "target" && unit && this.targets().includes(unit.id)) {
      this.targetId = unit.id;
      this.mode = "forecast";
    } else if (this.mode === "staff" && unit && this.targets().includes(unit.id)) {
      return this.executeDetailed({ type: "staff", unitId: this.selectedId!, targetId: unit.id, itemInstanceId: this.weaponId! });
    } else if (this.mode === "trade-target" || this.mode === "rescue-target" || this.mode === "take-target" || this.mode === "give-target") {
      const kind = this.mode === "trade-target" ? "trade" : this.mode === "take-target" ? "take" : this.mode === "give-target" ? "give" : "rescue";
      const target = kind === "trade" && unit && unit.id === this.selectedId && unit.rescuedUnitId ? this.state.units[unit.rescuedUnitId] : unit;
      if (!target || !this.alliedTargets(kind).includes(target.id)) throw new Error("Choose an eligible adjacent ally");
      this.targetId = target.id;
      this.mode = kind === "trade" ? "trade-own" : kind === "take" ? "take-confirm" : kind === "give" ? "give-confirm" : "rescue-confirm";
    } else if (this.mode === "drop-target") {
      if (!this.dropTargets().some((target) => distance(target, position) === 0)) throw new Error("Choose a valid adjacent drop tile");
      this.dropPosition = { ...position };
      this.mode = "drop-confirm";
    }
    return completion(undefined);
  }

  beginSupport(kind: "trade" | "rescue" | "drop" | "take" | "give"): void {
    if (this.mode !== "command" || !this.selectedId) throw new Error("No active command menu");
    const choices = kind === "drop" ? this.dropTargets() : this.alliedTargets(kind);
    if (!choices.length) throw new Error(`No eligible ${kind} targets`);
    this.clearSupportSelection();
    this.weaponId = this.targetId = undefined;
    this.mode = kind === "trade" ? "trade-target" : kind === "rescue" ? "rescue-target" : kind === "take" ? "take-target" : kind === "give" ? "give-target" : "drop-target";
  }

  alliedTargets(kind: "trade" | "rescue" | "take" | "give"): string[] {
    if (!this.selectedId) return [];
    const unitId = this.selectedId;
    const actor = this.state.units[unitId];
    if (!actor) return [];
    // One exchange per activation is the observed browser prototype scope.
    // Repeated and multi-partner Trade need their own reference observations.
    if (kind === "trade" && this.state.activation?.committed && this.state.activation.postTakeTrade !== true) return [];
    return Object.values(this.state.units).filter((unit) => {
      const carried = kind === "trade" && this.state.activation?.postTakeTrade === true && isOwnCarriedPassenger(this.state, unitId, unit.id);
      if (!carried && (!isOnMap(unit) || unit.hidden || unit.id === unitId || isEnemy(actor, unit) || unit.faction === "neutral" || distance(actor.position, unit.position) !== 1)) return false;
      if (kind === "rescue" || kind === "take" || kind === "give") return !actionError(this.state, { type: kind, unitId, targetId: unit.id });
      return this.inventorySlots(unitId).some((unitSlot) => this.inventorySlots(unit.id).some((targetSlot) =>
        !actionError(this.state, { type: "trade", unitId, targetId: unit.id, unitSlot, targetSlot })));
    }).map((unit) => unit.id);
  }

  dropTargets(): Position[] {
    if (!this.selectedId) return [];
    const unitId = this.selectedId;
    const unit = this.state.units[unitId];
    if (!unit) return [];
    return [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]
      .map((step) => ({ x: unit.position.x + step.x, y: unit.position.y + step.y }))
      .filter((to) => !actionError(this.state, { type: "drop", unitId, to }));
  }

  inventorySlots(unitId: string): number[] {
    const unit = this.state.units[unitId];
    return unit ? Array.from({ length: Math.min(unit.inventory.length + 1, 5) }, (_, slot) => slot) : [];
  }

  chooseTradeSlot(slot: number): void {
    if (!this.selectedId || !this.targetId || (this.mode !== "trade-own" && this.mode !== "trade-other")) throw new Error("No active Trade inventory");
    if (!this.alliedTargets("trade").includes(this.targetId)) throw new Error("Trade partner is no longer eligible");
    const unitId = this.selectedId;
    const targetId = this.targetId;
    if (this.mode === "trade-own") {
      if (!this.inventorySlots(unitId).includes(slot) || !this.inventorySlots(targetId).some((targetSlot) =>
        !actionError(this.state, { type: "trade", unitId, targetId, unitSlot: slot, targetSlot }))) throw new Error("Choose a valid inventory slot");
      this.tradeUnitSlot = slot;
      this.mode = "trade-other";
    } else {
      if (this.tradeUnitSlot === undefined || !this.inventorySlots(targetId).includes(slot)) throw new Error("Choose a valid inventory slot");
      const error = actionError(this.state, { type: "trade", unitId, targetId, unitSlot: this.tradeUnitSlot, targetSlot: slot });
      if (error) throw new Error(error);
      this.tradeTargetSlot = slot;
      this.mode = "trade-confirm";
    }
  }

  confirmSupport(): ActionResult { return this.confirmSupportDetailed().result; }

  confirmSupportDetailed(): ControllerCompletion<ActionResult> {
    if (!this.selectedId) throw new Error("No active support command");
    const unitId = this.selectedId;
    if (this.mode === "trade-confirm" && this.targetId && this.tradeUnitSlot !== undefined && this.tradeTargetSlot !== undefined) {
      if (!this.alliedTargets("trade").includes(this.targetId)) throw new Error("Trade partner is no longer eligible");
      return this.executeDetailed({ type: "trade", unitId, targetId: this.targetId, unitSlot: this.tradeUnitSlot, targetSlot: this.tradeTargetSlot });
    } else if (this.mode === "rescue-confirm" && this.targetId) {
      if (!this.alliedTargets("rescue").includes(this.targetId)) throw new Error("Rescue target is no longer eligible");
      return this.executeDetailed({ type: "rescue", unitId, targetId: this.targetId });
    } else if (this.mode === "give-confirm" && this.targetId) {
      if (!this.alliedTargets("give").includes(this.targetId)) throw new Error("Give receiver is no longer eligible");
      return this.executeDetailed({ type: "give", unitId, targetId: this.targetId });
    } else if (this.mode === "take-confirm" && this.targetId) {
      if (!this.alliedTargets("take").includes(this.targetId)) throw new Error("Take donor is no longer eligible");
      return this.executeDetailed({ type: "take", unitId, targetId: this.targetId });
    } else if (this.mode === "drop-confirm" && this.dropPosition) {
      return this.executeDetailed({ type: "drop", unitId, to: this.dropPosition });
    } else throw new Error("No support command to confirm");
  }

  /** Only the canonical service decides eligibility and the one fixed target. */
  promotionChoices(): PromotionPreview[] {
    return this.selectedId ? promotionOptions(this.state, this.selectedId, this.progressionContext).filter(choice => {
      try { this.preparePromotionCompletion(choice.request); return true; } catch { return false; }
    }) : [];
  }

  beginPromotion(itemInstanceId: string): void {
    if (this.mode !== "items" || !this.selectedId) throw new Error("No active item menu");
    const choices = this.promotionChoices().filter(choice => choice.request.itemInstanceId === itemInstanceId);
    if (choices.length !== 1) throw new Error("No single eligible promotion for this item");
    this.promotionRequest = structuredClone(choices[0].request);
    this.mode = "promotion-confirm";
  }

  promotionPreview(): PromotionPreview | undefined {
    if (this.mode !== "promotion-confirm" || !this.promotionRequest) return;
    try {
      const preview = previewPromotion(this.state, this.promotionRequest, this.progressionContext);
      this.preparePromotionCompletion(this.promotionRequest);
      return preview;
    }
    catch { return undefined; }
  }

  confirmPromotion(): ActionResult { return this.confirmPromotionDetailed().result; }

  confirmPromotionDetailed(): ControllerCompletion<ActionResult> {
    if (this.mode !== "promotion-confirm" || !this.promotionRequest || this.selectedId !== this.promotionRequest.unitId) throw new Error("No promotion to confirm");
    // Revalidate the guarded intent. Display clones never become live state.
    return this.executeDetailed(structuredClone(this.promotionRequest));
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
      performAction(draft, { type: "equip", unitId: this.selectedId, itemInstanceId: this.weaponId }, this.progressionContext);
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

  confirmCombat(): ActionResult { return this.confirmCombatDetailed().result; }

  confirmCombatDetailed(): ControllerCompletion<ActionResult> {
    if (this.mode !== "forecast" || !this.targetId || !this.selectedId || !this.weaponId) throw new Error("No forecast to confirm");
    const draft = this.previewState();
    const result = performAction(draft, { type: "attack", attackerId: this.selectedId, defenderId: this.targetId }, this.progressionContext);
    // The previewed equip, combat and automatic phase must all succeed before
    // replacing live state or clearing the pending forecast.
    const phaseReceipts = this.advanceAfterAction(draft);
    this.validateCommit(draft);
    this.state = draft;
    this.clearSelection();
    return completion(result, phaseReceipts);
  }

  /** Controller finalization is part of the same detached precommit boundary.
   * A last-unit phase failure must not hide an already-spent item from saving. */
  private preparePromotionCompletion(action: PromoteRequest): ControllerCompletion<ActionResult> & { draft: GameState } {
    const draft = structuredClone(this.state);
    const result = performAction(draft, action, this.progressionContext);
    const phaseReceipts = this.advanceAfterAction(draft);
    this.validateCommit(draft);
    return {draft, result, phaseReceipts};
  }

  execute(action: GameAction): ActionResult { return this.executeDetailed(action).result; }

  executeDetailed(action: GameAction): ControllerCompletion<ActionResult> {
    if (action.type === "promote") {
      const {draft, result, phaseReceipts} = this.preparePromotionCompletion(action);
      this.state = draft;
      this.clearSelection();
      return completion(result, phaseReceipts);
    }
    const draft = structuredClone(this.state);
    const result = performAction(draft, action, this.progressionContext);
    const retainsCommand = action.type === "trade" || action.type === "take" || action.type === "give";
    // Determine completion on the same candidate as the action. Canto and
    // retained support commands are not finished activations. Selection stays
    // untouched if finalization rejects, including committed support Back.
    const phaseReceipts = !draft.activation?.canto && !retainsCommand && action.type !== "equip"
      ? this.advanceAfterAction(draft) : [];
    this.validateCommit(draft);
    // Ordinary execute historically preserves the public state root, unlike
    // confirmCombat/promotion. Canonical actions already replace nested state.
    Object.assign(this.state, draft);
    this.clearSupportSelection();
    if (this.state.activation?.canto) {
      this.selectedId = this.state.activation.unitId;
      this.weaponId = this.targetId = undefined;
      this.mode = "canto";
    } else if (action.type === "trade" || action.type === "take" || action.type === "give") {
      this.selectedId = action.unitId;
      this.weaponId = this.targetId = undefined;
      this.mode = "command";
    } else if (action.type !== "equip") this.clearSelection();
    return completion(result, phaseReceipts);
  }

  cancel(): void { this.cancelDetailed(); }

  cancelDetailed(): ControllerCompletion<void> {
    if (this.state.phase !== "player" || this.finished) return completion(undefined);
    if (this.mode === "promotion-confirm") { this.mode = "items"; this.promotionRequest = undefined; }
    else if (this.mode === "forecast") { this.mode = "target"; this.targetId = undefined; }
    else if (["target", "staff", "weapons", "items"].includes(this.mode)) { this.mode = "command"; this.weaponId = undefined; }
    else if (this.mode === "trade-confirm") { this.mode = "trade-other"; this.tradeTargetSlot = undefined; }
    else if (this.mode === "trade-other") { this.mode = "trade-own"; this.tradeUnitSlot = this.tradeTargetSlot = undefined; }
    else if (this.mode === "trade-own") { this.mode = "trade-target"; this.targetId = undefined; this.clearSupportSelection(); }
    else if (this.mode === "give-confirm") { this.mode = "give-target"; this.targetId = undefined; }
    else if (this.mode === "take-confirm") { this.mode = "take-target"; this.targetId = undefined; }
    else if (this.mode === "rescue-confirm") { this.mode = "rescue-target"; this.targetId = undefined; }
    else if (this.mode === "drop-confirm") { this.mode = "drop-target"; this.dropPosition = undefined; }
    else if (["trade-target", "rescue-target", "drop-target", "take-target", "give-target"].includes(this.mode)) {
      this.mode = "command";
      this.targetId = undefined;
      this.clearSupportSelection();
    }
    else if (this.mode === "canto-command" && this.selectedId) {
      this.commitMovementPreview({ type: "cancel", unitId: this.selectedId });
      this.mode = "canto";
    }
    else if (this.mode === "command" && this.selectedId) {
      if (this.state.activation?.committed) {
        const {phaseReceipts} = this.executeDetailed({ type: "finish-command", unitId: this.selectedId });
        return completion(undefined, phaseReceipts);
      }
      else {
        this.commitMovementPreview({ type: "cancel", unitId: this.selectedId });
        this.mode = "move";
      }
    } else if (this.mode === "move") this.clearSelection();
    return completion(undefined);
  }

  endPhase(): void { this.endPhaseDetailed(); }

  endPhaseDetailed(): ControllerCompletion<void> {
    if (this.mode !== "idle" || this.state.phase !== "player") throw new Error("Finish or cancel the active unit first");
    const draft = structuredClone(this.state);
    const receipt = advancePhaseDetailed(draft, this.progressionContext);
    this.validateCommit(draft);
    Object.assign(this.state, draft);
    this.clearSelection();
    return completion(undefined, [receipt]);
  }

  enemyStep(): ActionResult[] { return this.enemyStepDetailed().result; }

  enemyStepDetailed(): ControllerCompletion<ActionResult[]> {
    if (this.finished || this.state.phase === "player") return completion([]);
    const unit = availableUnits(this.state)[0];
    const draft = structuredClone(this.state);
    const completed = unit ? completion(runAiUnit(draft, unit.id, this.progressionContext))
      : completion<ActionResult[]>([], [advancePhaseDetailed(draft, this.progressionContext)]);
    this.validateCommit(draft);
    Object.assign(this.state, draft);
    return completed;
  }

  restart(): void {
    const draft = this.factory();
    this.validateCommit(draft);
    this.state = draft; this.inspectedId = undefined; this.clearSelection();
  }

  private validateCommit(state: GameState): void {
    if (this.fixedContentTemplate) validateBattleSnapshot(state, this.fixedContentTemplate);
  }

  /** Movement/Back still preserve the state root and their existing UI flow. */
  private commitMovementPreview(action: Extract<GameAction, {type: "move" | "cancel"}>): void {
    const draft = structuredClone(this.state);
    performAction(draft, action, this.progressionContext);
    this.validateCommit(draft);
    Object.assign(this.state, draft);
  }

  private clearSelection(): void {
    this.mode = "idle";
    this.promotionRequest = undefined;
    this.selectedId = this.weaponId = this.targetId = undefined;
    this.clearSupportSelection();
  }

  private clearSupportSelection(): void {
    this.tradeUnitSlot = this.tradeTargetSlot = undefined;
    this.dropPosition = undefined;
  }

  private advanceAfterAction(state: GameState): PhaseReceiptV1[] {
    return !Object.keys(evaluateObjective(state)).length && state.phase === "player" && !availableUnits(state).length
      ? [advancePhaseDetailed(state, this.progressionContext)] : [];
  }
}
