import { progressionSummary } from "./progressionPresentation";
import { fe7WeaponRank } from "../rules/progression/weaponExperience";
import type { BattleController, ControllerCompletion } from "../battleController";
import { actionError, type ActionResult, type GameAction } from "../rules/actions";
import { availableUnits } from "../rules/phases";
import { calculateAid, canUseItem, getEffectiveStats, getItemDefinition, isOnMap, terrainAt } from "../rules/stats";
import type { GameState, Position, Unit } from "../rules/types";

/** Commands are a presentation of the original controller, never a second
 * reducer. Keep commitments and cancellation in BattleController/performAction. */
export type OriginalCommandResult = ActionResult | ActionResult[] | void;
export interface OriginalViewCommand {
  id: string;
  label: string;
  detail?: string;
  disabled?: boolean;
  itemId?: string;
  unitId?: string;
  invoke(): OriginalCommandResult;
  /** Same command, additive completion envelope; invoking either runs it once. */
  invokeDetailed(): ControllerCompletion<OriginalCommandResult>;
}
export const originalCoordinate = (point: Position) => `${String.fromCharCode(65 + point.x)}${point.y + 1}`;
export const originalModeTitles: Record<BattleController["mode"], string> = {
  idle: "Company", move: "Choose a destination", command: "Actions", weapons: "Choose a weapon",
  target: "Choose an enemy", forecast: "Combat forecast", items: "Inventory", staff: "Choose an ally",
  canto: "Canto · remaining movement", "canto-command": "Canto · Wait",
  "promotion-confirm": "Confirm promotion",
  "trade-target": "Trade partner", "trade-own": "Offer an item", "trade-other": "Receive an item",
  "trade-confirm": "Confirm trade", "rescue-target": "Rescue an ally", "rescue-confirm": "Confirm rescue",
  "drop-target": "Choose a drop tile", "drop-confirm": "Confirm drop",
  "take-target": "Choose a carrier", "take-confirm": "Confirm Take", "give-target": "Choose a receiver", "give-confirm": "Confirm Give"
};

export function originalObjectiveText(state: GameState): string {
  const objective = state.objective;
  const goal = objective.type === "defeat-boss" ? `Defeat ${state.units[objective.bossId]?.name ?? objective.bossId}`
    : objective.type === "rout" ? "Defeat all enemies"
      : objective.type === "seize" ? `${state.units[state.seizeUnitId]?.name ?? state.seizeUnitId}: seize ${originalCoordinate(objective.tile)}`
        : `Defend for ${objective.turns} turns`;
  const required = state.requiredUnitIds.map(id => state.units[id]?.name ?? id);
  return goal + (required.length ? ` · Protect ${required.join(", ")}` : "");
}

export function originalUnitDetails(state: GameState, unit: Unit): Array<[string, string]> {
  const stats = getEffectiveStats(state, unit.id);
  const values: Array<[string, string]> = [
    ["Class", state.classes[unit.classId].name], ["HP", `${stats.hp}/${stats.maxHp}`],
    ...(["str", "mag", "skl", "spd", "lck", "def", "res", "con", "mov"] as const).map(key => [key.toUpperCase(), String(stats[key])] as [string, string]),
    ["AID", String(calculateAid(state, unit.id))]
  ];
  const progress = state.progression?.units[unit.id];
  if (progress) {
    values.unshift(["Progression", progressionSummary(state, unit.id)]);
    for (const [category, amount] of Object.entries(progress.weaponExperience)) if (amount > 0) values.push([`${category.toUpperCase()} rank`, `${fe7WeaponRank(amount)} · ${amount} WEXP`]);
  }
  values.push(["Equipped", unit.equippedItemId ? getItemDefinition(state, unit.equippedItemId).name : "Unarmed"]);
  if (unit.rescuedUnitId) values.push(["Carrying", state.units[unit.rescuedUnitId].name]);
  if (unit.carriedBy) values.push(["Carried by", state.units[unit.carriedBy].name]);
  return values;
}

export function originalCommandNote(control: BattleController): string {
  const { state, mode, selectedId, targetId } = control;
  const unit = selectedId ? state.units[selectedId] : undefined;
  if (!unit) return state.phase === "player" ? "Select a blue unit, then a blue destination." : `${state.phase === "enemy" ? "Enemy" : "NPC"} units are acting.`;
  if (mode === "move" || mode.startsWith("canto")) return `Movement remaining: ${unit.stats.mov - (state.activation?.movementSpent ?? 0)}.${mode.startsWith("canto") ? " Move, then Wait. Back restores only the uncommitted Canto destination." : " Back restores uncommitted movement."}`;
  if (mode === "trade-confirm" && targetId) {
    const other = state.units[targetId];
    const name = (owner: Unit, slot: number) => owner.inventory[slot] ? getItemDefinition(state, owner.inventory[slot]).name : "Empty slot";
    return `${unit.name}: ${name(unit, control.tradeUnitSlot!)} ↔ ${other.name}: ${name(other, control.tradeTargetSlot!)}. Confirm commits this exchange and movement; commands remain available.`;
  }
  if (mode === "rescue-confirm" && targetId) return `Carry ${state.units[targetId].name}? The passenger leaves the map. Skill and Speed are halved while carrying. ${state.classes[unit.classId].canto ? "Remaining movement can be used for Canto." : "This ends the unit's action."}`;
  if (mode === "give-confirm" && targetId) return `Give ${state.units[unit.rescuedUnitId!].name} to ${state.units[targetId].name}? Confirm commits the transfer and movement; commands remain available.`;
  if (mode === "take-confirm" && targetId) return `Take ${state.units[state.units[targetId].rescuedUnitId!].name} from ${state.units[targetId].name}? Confirm commits the transfer and movement; commands remain available.`;
  if (mode === "drop-confirm" && control.dropPosition) return `Drop ${state.units[unit.rescuedUnitId!].name} at ${originalCoordinate(control.dropPosition)}? A passenger of the current faction ends its action.`;
  if (mode === "command" && state.activation?.postTakeTrade === true) return "Take committed. One first Trade is available with an eligible ally or the carried passenger. Back finishes commands without undoing Take.";
  if (mode === "command" && state.activation?.committed) return "Support action committed. Further trades this activation await validation. Back finishes commands without undoing the action.";
  if (unit.rescuedUnitId) return `Carrying ${state.units[unit.rescuedUnitId].name}. Carrier combat remains unavailable pending validation.`;
  return "";
}

export function originalCommands(control: BattleController): OriginalViewCommand[] {
  const { state, mode, selectedId } = control;
  const list: OriginalViewCommand[] = [];
  const unit = selectedId ? state.units[selectedId] : undefined;
  const add = (id: string, label: string, run: () => ControllerCompletion<OriginalCommandResult> | void, options: Omit<OriginalViewCommand, "id" | "label" | "invoke" | "invokeDetailed"> = {}) => {
    const invokeDetailed = () => run() ?? {result: undefined, phaseReceipts: []};
    list.push({id, label, invoke: () => invokeDetailed().result, invokeDetailed, ...options});
  };
  if (mode !== "idle") add("back", "Back", () => control.cancelDetailed(), { disabled: state.phase !== "player" || control.finished });
  if (mode === "idle") {
    for (const ally of Object.values(state.units).filter(candidate => candidate.faction === "player")) add(`select-${ally.id}`, ally.name, () => control.clickTileDetailed(ally.position), {
      unitId: ally.id, disabled: !isOnMap(ally) || state.phase !== "player" || control.finished,
      detail: ally.carriedBy ? `Carried by ${state.units[ally.carriedBy].name}` : !isOnMap(ally) ? "Fallen" : `${ally.stats.hp}/${ally.stats.maxHp} HP${state.progression ? ` · ${progressionSummary(state, ally.id)}` : ""}${ally.hasActed ? " · Done" : ""}`
    });
    return list;
  }
  if (!unit) return list;
  const weapons = unit.inventory.filter(id => canUseItem(state, unit.id, id) && getItemDefinition(state, id).itemType === "weapon");
  const staves = unit.inventory.filter(id => canUseItem(state, unit.id, id) && getItemDefinition(state, id).itemType === "staff");
  const execute = (action: GameAction) => () => control.executeDetailed(action);
  if (mode === "canto-command") add("wait", "Wait", execute({ type: "wait", unitId: unit.id }));
  else if (mode === "command") {
    add("attack", "Attack", () => { control.mode = "weapons"; }, { disabled: !weapons.length || Boolean(unit.rescuedUnitId) });
    for (const id of staves) add(`staff-${id}`, "Heal", () => control.chooseWeapon(id), { itemId: id, detail: `${getItemDefinition(state, id).name} · ${state.itemInstances[id].uses} uses` });
    add("inventory", "Items", () => { control.mode = "items"; }, { disabled: !unit.inventory.length });
    add("trade", "Trade", () => control.beginSupport("trade"), { disabled: !control.alliedTargets("trade").length });
    add("rescue", "Rescue", () => control.beginSupport("rescue"), { disabled: !control.alliedTargets("rescue").length });
    add("give", "Give", () => control.beginSupport("give"), { disabled: !control.alliedTargets("give").length });
    add("take", "Take", () => control.beginSupport("take"), { disabled: !control.alliedTargets("take").length });
    if (unit.rescuedUnitId) add("drop", "Drop", () => control.beginSupport("drop"), { disabled: !control.dropTargets().length });
    const seize: GameAction = { type: "seize", unitId: unit.id };
    if (!actionError(state, seize)) add("seize", "Seize", execute(seize));
    add("wait", "Wait", execute({ type: "wait", unitId: unit.id }));
  } else if (mode === "weapons") {
    for (const id of weapons) add(`weapon-${id}`, getItemDefinition(state, id).name, () => control.chooseWeapon(id), { itemId: id, detail: `${state.itemInstances[id].uses} uses` });
  } else if (mode === "items") {
    for (const id of unit.inventory) {
      const item = getItemDefinition(state, id);
      if (item.itemType === "item" && item.effect === "promote") {
        const eligible = control.promotionChoices().filter(choice => choice.request.itemInstanceId === id);
        add(`item-${id}`, `Use ${item.name}`, () => control.beginPromotion(id), { itemId: id, detail: `${state.itemInstances[id].uses}/${item.maxUses} · Ends action`, disabled: eligible.length !== 1 });
        continue;
      }
      const action: GameAction = item.itemType === "weapon" ? { type: "equip", unitId: unit.id, itemInstanceId: id } : { type: "useItem", unitId: unit.id, itemInstanceId: id };
      add(`item-${id}`, `${item.itemType === "weapon" ? "Equip" : "Use"} ${item.name}`, execute(action), { itemId: id, detail: `${state.itemInstances[id].uses}/${item.maxUses}`, disabled: Boolean(actionError(state, action)) });
    }
  } else if (mode === "promotion-confirm") {
    add("confirm-promotion", "Confirm promotion", () => control.confirmPromotionDetailed(), { disabled: !control.promotionPreview() });
  } else if (mode === "trade-target" || mode === "rescue-target" || mode === "take-target" || mode === "give-target") {
    const kind = mode === "trade-target" ? "trade" : mode === "take-target" ? "take" : mode === "give-target" ? "give" : "rescue";
    for (const id of control.alliedTargets(kind)) add(`${kind}-${id}`, `${kind === "trade" ? "Trade with" : kind === "take" ? "Take from" : kind === "give" ? "Give to" : "Rescue"} ${state.units[id].name}`, () => control.clickTileDetailed(state.units[id].position), { unitId: id });
  } else if (mode === "trade-own" || mode === "trade-other") {
    const owner = mode === "trade-own" ? unit : state.units[control.targetId!];
    for (const slot of control.inventorySlots(owner.id)) {
      const id = owner.inventory[slot];
      const action: GameAction | undefined = mode === "trade-other" ? { type: "trade", unitId: unit.id, targetId: owner.id, unitSlot: control.tradeUnitSlot!, targetSlot: slot } : undefined;
      const eligible = action ? !actionError(state, action) : control.inventorySlots(control.targetId!).some(targetSlot => !actionError(state, { type: "trade", unitId: unit.id, targetId: control.targetId!, unitSlot: slot, targetSlot }));
      add(`trade-slot-${slot}`, `${owner.name}: ${id ? getItemDefinition(state, id).name : "Empty slot"}`, () => control.chooseTradeSlot(slot), { itemId: id, disabled: !eligible, detail: id ? `${state.itemInstances[id].uses} uses` : "Receive an item" });
    }
  } else if (["trade-confirm", "rescue-confirm", "drop-confirm", "take-confirm", "give-confirm"].includes(mode)) {
    const kind = mode.split("-")[0];
    add(`confirm-${kind}`, `Confirm ${kind[0].toUpperCase()}${kind.slice(1)}`, () => control.confirmSupportDetailed());
  } else if (mode === "drop-target") {
    for (const to of control.dropTargets()) add(`drop-${to.x}-${to.y}`, `Drop at ${originalCoordinate(to)}`, () => control.clickTileDetailed(to), { detail: terrainAt(state, to).name });
  } else if (mode === "target" || mode === "staff") {
    for (const id of control.targets()) add(`target-${id}`, state.units[id].name, () => control.clickTileDetailed(state.units[id].position), { unitId: id, detail: `${state.units[id].stats.hp} HP` });
  }
  return list;
}

export function originalReadyCount(state: GameState): number { return availableUnits(state).length; }
