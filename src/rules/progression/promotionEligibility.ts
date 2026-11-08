/** Source-local FE7 US 08027400 predicate only, not full action eligibility.
 * Class lists below are supplied trusted metadata, never inferred from names.
 * See docs/reference/fe7-promotion-application-contract.md. No live integration. */
export const FE7_PROMOTION_ITEM_IDS = Object.freeze([0x63, 0x64, 0x65, 0x66, 0x67, 0x87, 0x89, 0x8b, 0x96] as const);
export type Fe7PromotionItemId = typeof FE7_PROMOTION_ITEM_IDS[number];

export interface Fe7PromotionClassLists {
  /** Decoded class sets for each source item list; no zero terminator.
   * For item0x89, this is the list used when scenario is not3. */
  readonly defaultByItem: Readonly<Record<Fe7PromotionItemId, readonly number[]>>;
  /** Separately decoded 0x08C97F21 list, selected ONLY for item0x89/scenario3. */
  readonly item89Scenario3: readonly number[];
}

export interface Fe7PromotionEligibilityInput {
  /** Raw unit+8 byte. Values128..255 are negative when read by source ldrsb. */
  readonly levelByte: number;
  readonly classId: number;
  readonly itemId: Fe7PromotionItemId;
  /** Explicit gPlayStatus+0x1b byte. Only equality with3 affects this predicate. */
  readonly scenario: number;
  readonly classLists: Fe7PromotionClassLists;
}

function integer(value: unknown, min: number, max: number): void {
  if (!Number.isInteger(value) || Number(value) < min || Number(value) > max)
    throw new Error("Invalid FE7 promotion eligibility metadata");
}

function plainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    && [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

function classSet(value: unknown): void {
  if (!Array.isArray(value) || value.length > 255)
    throw new Error("Explicit decoded promotion class set required");
  for (let i = 0; i < value.length; i++) integer(value[i], 1, 255);
  if (new Set(value).size !== value.length)
    throw new Error("Decoded promotion class sets must not contain duplicates");
}

/** Validates every supplied list before evaluating signed-level>9 and class
 * membership. The public source provides list addresses, NOT their contents;
 * the caller must establish provenance. Synthetic lists do not prove real FE7
 * class/item eligibility. Does not check HP, inventory uses, action state,
 * faction/status/carry, class links, events or final application. */
export function canUseFe7PromotionItem(input: Fe7PromotionEligibilityInput): boolean {
  if (!plainRecord(input)) throw new Error("Explicit promotion eligibility input required");
  integer(input.levelByte, 0, 255);
  integer(input.classId, 1, 255);
  integer(input.scenario, 0, 255);
  if (!(FE7_PROMOTION_ITEM_IDS as readonly unknown[]).includes(input.itemId))
    throw new Error("Unsupported FE7 promotion item ID");
  const lists = input.classLists;
  if (!plainRecord(lists) || Object.keys(lists).length !== 2
    || !Object.hasOwn(lists, "defaultByItem") || !Object.hasOwn(lists, "item89Scenario3"))
    throw new Error("Complete explicit promotion class-list metadata required");
  const defaults = lists.defaultByItem;
  if (!plainRecord(defaults) || Object.keys(defaults).length !== FE7_PROMOTION_ITEM_IDS.length
    || !FE7_PROMOTION_ITEM_IDS.every(id => Object.hasOwn(defaults, id)))
    throw new Error("Exactly the nine supported promotion item lists are required");
  for (const id of FE7_PROMOTION_ITEM_IDS) classSet(defaults[id]);
  classSet(lists.item89Scenario3);
  const level = input.levelByte < 128 ? input.levelByte : input.levelByte - 256;
  const classes = input.itemId === 0x89 && input.scenario === 3
    ? lists.item89Scenario3 : defaults[input.itemId];
  return level > 9 && classes.includes(input.classId);
}
