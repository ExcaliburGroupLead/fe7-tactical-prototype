import { describe, expect, it } from "vitest";
import {
  canUseFe7PromotionItem, FE7_PROMOTION_ITEM_IDS,
  type Fe7PromotionClassLists, type Fe7PromotionEligibilityInput, type Fe7PromotionItemId,
} from "../../src/rules/progression/promotionEligibility";

/** Synthetic class sets test source control flow only. They are NOT decoded
 * FE7 class lists, item-name mappings, or actual runtime promotion evidence. */
function fixture(): Fe7PromotionEligibilityInput {
  const defaultByItem = Object.fromEntries(
    FE7_PROMOTION_ITEM_IDS.map((id, i) => [id, [i + 1]]),
  ) as unknown as Fe7PromotionClassLists["defaultByItem"];
  return { levelByte: 10, classId: 1, itemId: 0x63, scenario: 2,
    classLists: { defaultByItem, item89Scenario3: [42] } };
}

describe("source-derived FE7 promotion item predicate with synthetic class lists", () => {
  it("matches signed-byte level interpretation for all256 raw bytes", () => {
    for (let levelByte = 0; levelByte < 256; levelByte++)
      expect(canUseFe7PromotionItem({ ...fixture(), levelByte })).toBe(levelByte >= 10 && levelByte <= 127);
  });

  it.each([9, 10, 20, 127, 128, 255])("covers the exact level threshold and signed boundary at %i", levelByte => {
    expect(canUseFe7PromotionItem({ ...fixture(), levelByte })).toBe(levelByte > 9 && levelByte < 128);
  });

  it("routes every supported numeric item to its own supplied list", () => {
    FE7_PROMOTION_ITEM_IDS.forEach((itemId, index) => {
      expect(canUseFe7PromotionItem({ ...fixture(), itemId, classId: index + 1 })).toBe(true);
      expect(canUseFe7PromotionItem({ ...fixture(), itemId, classId: 200 })).toBe(false);
      if (index > 0) expect(canUseFe7PromotionItem({ ...fixture(), itemId, classId: 1 })).toBe(false);
    });
  });

  it("selects item0x89's alternative only for scenario3, never unions or falls back", () => {
    for (let scenario = 0; scenario < 256; scenario++) {
      const before = { ...fixture(), scenario, itemId: 0x89 as const };
      expect(canUseFe7PromotionItem({ ...before, classId: 7 })).toBe(scenario !== 3);
      expect(canUseFe7PromotionItem({ ...before, classId: 42 })).toBe(scenario === 3);
      expect(canUseFe7PromotionItem({ ...fixture(), scenario })).toBe(true);
    }
  });

  it("still rejects low/negative signed levels when the scenario3 list matches", () => {
    for (const levelByte of [0, 9, 128, 255])
      expect(canUseFe7PromotionItem({ ...fixture(), itemId: 0x89, scenario: 3, classId: 42, levelByte })).toBe(false);
  });

  it("supports explicit empty lists without substituting another list", () => {
    const before = fixture();
    const classLists = { ...before.classLists, item89Scenario3: [],
      defaultByItem: { ...before.classLists.defaultByItem, [0x63]: [] } };
    expect(canUseFe7PromotionItem({ ...before, classLists })).toBe(false);
    expect(canUseFe7PromotionItem({ ...before, itemId: 0x89, scenario: 3, classId: 7, classLists })).toBe(false);
    expect(canUseFe7PromotionItem({ ...before, itemId: 0x89, scenario: 2, classId: 7, classLists })).toBe(true);
  });

  it("uses the supplied decoded membership, including a 255-class synthetic set", () => {
    const before = fixture();
    const classLists = { ...before.classLists,
      defaultByItem: { ...before.classLists.defaultByItem, [0x63]: Array.from({ length: 255 }, (_, i) => i + 1) } };
    for (let classId = 1; classId < 256; classId++)
      expect(canUseFe7PromotionItem({ ...before, classLists, classId })).toBe(true);
  });

  it("does not mutate frozen input, decoded lists or the supported item registry", () => {
    const before = fixture();
    for (const classes of Object.values(before.classLists.defaultByItem)) Object.freeze(classes);
    Object.freeze(before.classLists.defaultByItem); Object.freeze(before.classLists.item89Scenario3);
    Object.freeze(before.classLists); Object.freeze(before);
    const serialized = JSON.stringify(before);
    for (let i = 0; i < 5; i++) expect(canUseFe7PromotionItem(before)).toBe(true);
    expect(JSON.stringify(before)).toBe(serialized);
    expect(Object.isFrozen(FE7_PROMOTION_ITEM_IDS)).toBe(true);
  });

  it("rejects all unsupported byte item IDs rather than selecting a guessed list", () => {
    for (let itemId = 0; itemId < 256; itemId++)
      if (!(FE7_PROMOTION_ITEM_IDS as readonly number[]).includes(itemId))
        expect(() => canUseFe7PromotionItem({ ...fixture(), itemId: itemId as Fe7PromotionItemId })).toThrow(/Unsupported/);
  });

  it("rejects malformed scalar metadata and omitted inputs", () => {
    for (const bad of [undefined, null, [], {}])
      expect(() => canUseFe7PromotionItem(bad as Fe7PromotionEligibilityInput)).toThrow();
    for (const field of ["levelByte", "classId", "scenario", "itemId"] as const)
      for (const value of [undefined, null, -1, 256, NaN, Infinity, 10.5, "10"])
        expect(() => canUseFe7PromotionItem({ ...fixture(), [field]: value } as Fe7PromotionEligibilityInput)).toThrow();
    expect(() => canUseFe7PromotionItem({ ...fixture(), classId: 0 })).toThrow();
  });

  it("requires both route variants and all nine lists without unknown registry keys", () => {
    const before = fixture();
    for (const classLists of [undefined, null, [], {}, { defaultByItem: before.classLists.defaultByItem },
      { ...before.classLists, unexpected: [] }, { ...before.classLists, defaultByItem: {} },
      { ...before.classLists, defaultByItem: { ...before.classLists.defaultByItem, 255: [1] } }])
      expect(() => canUseFe7PromotionItem({ ...before, classLists } as Fe7PromotionEligibilityInput)).toThrow();
    for (const id of FE7_PROMOTION_ITEM_IDS) {
      const defaultByItem = { ...before.classLists.defaultByItem };
      delete (defaultByItem as Partial<Fe7PromotionClassLists["defaultByItem"]>)[id];
      expect(() => canUseFe7PromotionItem({ ...before, classLists: { ...before.classLists, defaultByItem } })).toThrow();
    }
  });

  it("rejects invalid, sparse, zero-terminated, oversized and duplicate decoded sets", () => {
    const before = fixture();
    for (const classes of [undefined, null, {}, new Array(1), [0], [256], [-1], [1.5], [NaN], ["1"], [1, 1], Array(256).fill(1)]) {
      const classLists = { ...before.classLists, defaultByItem: { ...before.classLists.defaultByItem, [0x63]: classes } };
      expect(() => canUseFe7PromotionItem({ ...before, classLists } as Fe7PromotionEligibilityInput)).toThrow();
      expect(() => canUseFe7PromotionItem({ ...before, classLists: { ...before.classLists, item89Scenario3: classes } } as Fe7PromotionEligibilityInput)).toThrow();
    }
  });

  it("validates missing metadata even when low level would make the predicate false", () => {
    expect(() => canUseFe7PromotionItem({ ...fixture(), levelByte: 9, classLists: undefined } as unknown as Fe7PromotionEligibilityInput)).toThrow();
  });
});
