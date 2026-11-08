import type { ActionResult, PromotionEvent, PromotionPreview } from "../rules/actions";
import type { GameState } from "../rules/types";
import { PROMOTION_CATEGORY_ORDER } from "../rules/progression/promotionPolicy";
import { fe7WeaponRank } from "../rules/progression/weaponExperience";

/** Detached facts only. Neither previews nor receipts can apply a promotion. */
export function promotionDetails(state: GameState, material: PromotionPreview | PromotionEvent): Array<[string, string]> {
  const { before, after } = material;
  const rank = (value: number) => `${fe7WeaponRank(value) ?? "none"} (${value})`;
  const name = (id?: string) => id ? state.itemDefinitions[state.itemInstances[id].definitionId].name : "Unarmed";
  const inventory = (side: PromotionPreview["before"]) => side.actor.inventory.map((id, index) => {
    const uses = id === side.item.id ? side.item.uses : state.itemInstances[id].uses;
    return `${index + 1}. ${name(id)} (${uses} ${uses === 1 ? "use" : "uses"})`;
  }).join("; ") || "Empty";
  return [
    ["Class", `${state.classes[before.actor.classId].name} → ${state.classes[after.actor.classId].name}`],
    ["HP", `${before.actor.stats.hp}/${before.actor.stats.maxHp} → ${after.actor.stats.hp}/${after.actor.stats.maxHp}`],
    ["Level / EXP", `${before.progress.level} / ${before.progress.experience} → ${after.progress.level} / ${after.progress.experience}`],
    ...(["str", "mag", "skl", "spd", "def", "res", "lck", "con", "mov"] as const).map(key => [key.toUpperCase(), `${before.actor.stats[key]} → ${after.actor.stats[key]}`] as [string, string]),
    ...PROMOTION_CATEGORY_ORDER.map(key => [`${key.toUpperCase()} WEXP`, `${rank(before.progress.weaponExperience[key] ?? 0)} → ${rank(after.progress.weaponExperience[key] ?? 0)}`] as [string, string]),
    ["Inventory before", inventory(before)],
    ["Inventory after", inventory(after)],
    ["Item cost", `${state.itemDefinitions[before.item.definitionId].name}: ${before.item.uses} → ${after.item.uses} uses; removed from inventory`],
    ["Equipped", `${name(before.actor.equippedItemId)} → ${name(after.actor.equippedItemId)}`],
    ["Action", "Ends action · No Canto · Current HP unchanged"]
  ];
}

export function committedPromotionMessages(state: GameState, results: readonly ActionResult[]): string[] {
  return results.flatMap(result => (result.promotionEvents ?? []).map(event =>
    `${event.after.actor.name}: Promotion committed · ${state.classes[event.before.actor.classId].name} → ${state.classes[event.after.actor.classId].name} · HP ${event.after.actor.stats.hp}/${event.after.actor.stats.maxHp} · Level ${event.after.progress.level} / EXP ${event.after.progress.experience} · ${state.itemDefinitions[event.before.item.definitionId].name} consumed · Action ended, no Canto · Operation ${event.operationSequence}`));
}
