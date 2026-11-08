import { describe, expect, it } from "vitest";
import acceptedBoundaries from "../../docs/reference/fe7-poison-boundary-accepted-observations.json";
import {
  planFe7PoisonQueue, resolveFe7PoisonHp,
  type Fe7ConditionFaction, type Fe7PoisonHpInput, type Fe7PoisonQueueInput, type Fe7PoisonUnitMetadata,
} from "../../src/rules/conditions/poisonQueue";

const poison = (overrides: Partial<Fe7PoisonUnitMetadata> = {}): Fe7PoisonUnitMetadata =>
  ({ characterPresent: true, flags: 0, statusByte: 0x21, ...overrides });
const slots = (): (Fe7PoisonUnitMetadata | null)[] => Array(63).fill(null);
function input(unit = poison()): Fe7PoisonQueueInput {
  const units = slots(); units[0] = unit;
  return { faction: 0, slots: units, random16: [0] };
}

describe("explicit FE7 poison queue, without phase or RNG integration", () => {
  it.each([0, 0x40, 0x80] as Fe7ConditionFaction[])("uses ascending source slot order for faction %i", faction => {
    const units = slots();
    // Deliberately populate in reverse order. Position, not insertion order, is the source slot.
    units[62] = poison(); units[20] = poison(); units[0] = poison();
    expect(planFe7PoisonQueue({ faction, slots: units, random16: [1, 21847, 43693] })).toEqual({
      entries: [
        { slot: faction + 1, random16: 1, resolvedAmount: 1 },
        { slot: faction + 21, random16: 21847, resolvedAmount: 2 },
        { slot: faction + 63, random16: 43693, resolvedAmount: 3 },
      ], drawCount: 3,
    });
  });

  it("requires no values for null units, absent characters or non-poison status", () => {
    const units = slots(); units[0] = poison({ characterPresent: false });
    for (let status = 0; status < 16; status++)
      if (status !== 1) units[status + 1] = poison({ statusByte: 0x20 | status });
    expect(planFe7PoisonQueue({ faction: 0, slots: units, random16: [] })).toEqual({ entries: [], drawCount: 0 });
  });

  it.each([0x4, 0x8, 0x20, 0x10000, 0x1002c])("excludes source-mask flags %i without allocating a draw", flags => {
    expect(planFe7PoisonQueue({ ...input(poison({ flags })), random16: [] }).drawCount).toBe(0);
  });

  it("does not add filters for any flag bit outside the source exclusion mask", () => {
    for (let bit = 0; bit < 32; bit++) {
      const flags = 2 ** bit;
      if ((flags & 0x1002c) === 0)
        expect(planFe7PoisonQueue(input(poison({ flags }))).drawCount).toBe(1);
    }
  });

  it("filters the low status nibble only, including the pre-expiry-clear duration-zero state", () => {
    for (let duration = 0; duration < 16; duration++) {
      const before = input(poison({ statusByte: (duration << 4) | 1 }));
      expect(planFe7PoisonQueue(before).entries).toHaveLength(1);
      expect(before.slots[0]!.statusByte).toBe((duration << 4) | 1);
    }
  });

  it.each([[0, 1], [21845, 1], [21846, 2], [43690, 2], [43691, 3], [65535, 3]])(
    "scales supplied uint16 %i to amount %i", (random16, resolvedAmount) => {
      expect(planFe7PoisonQueue({ ...input(), random16: [random16] }).entries[0].resolvedAmount).toBe(resolvedAmount);
    },
  );

  it("allocates only eligible targets and all amounts before any HP result, even if the first is lethal", () => {
    const units = slots(); units[0] = poison(); units[1] = poison({ flags: 0x20 });
    units[2] = poison({ statusByte: 0 }); units[3] = poison();
    const queue = planFe7PoisonQueue({ faction: 0, slots: units, random16: [0, 65535] });
    expect(queue).toEqual({ entries: [
      { slot: 1, random16: 0, resolvedAmount: 1 },
      { slot: 4, random16: 65535, resolvedAmount: 3 },
    ], drawCount: 2 });
    expect(resolveFe7PoisonHp({ hp: 1, effectiveMaxHp: 18 }, queue.entries[0].resolvedAmount).deathRequired).toBe(true);
    expect(queue.entries[1].resolvedAmount).toBe(3);
  });

  it("accepts a completely occupied faction and requires all 63 draws", () => {
    const queue = planFe7PoisonQueue({ faction: 0x80, slots: Array.from({ length: 63 }, () => poison()), random16: Array(63).fill(65535) });
    expect(queue.drawCount).toBe(63);
    expect(queue.entries.map(entry => entry.slot)).toEqual(Array.from({ length: 63 }, (_, i) => 0x81 + i));
    expect(queue.entries.every(entry => entry.resolvedAmount === 3)).toBe(true);
  });

  it("does not mutate or alias supplied metadata, draws or previous results", () => {
    const units = slots(); units[0] = Object.freeze(poison()); units[62] = Object.freeze(poison());
    const before = Object.freeze({ faction: 0 as const, slots: Object.freeze(units), random16: Object.freeze([0, 65535]) });
    const snapshot = JSON.stringify(before);
    const first = planFe7PoisonQueue(before), second = planFe7PoisonQueue(before);
    expect(second).toEqual(first);
    first.entries[0].resolvedAmount = 99; first.entries.reverse();
    expect(second.entries[0].resolvedAmount).toBe(1);
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it("rejects absent/invalid faction and incomplete, sparse or oversized slot metadata", () => {
    for (const faction of [undefined, null, "0", 1, 0xc0, NaN])
      expect(() => planFe7PoisonQueue({ ...input(), faction } as Fe7PoisonQueueInput)).toThrow();
    for (const malformed of [undefined, null, [], slots().slice(1), [...slots(), null], new Array(63), {}])
      expect(() => planFe7PoisonQueue({ ...input(), slots: malformed } as Fe7PoisonQueueInput)).toThrow();
  });

  it("rejects malformed slot fields rather than silently guessing or excluding them", () => {
    for (const bad of [undefined, [], {}, { flags: 0, statusByte: 0x21 }, poison({ characterPresent: 1 as unknown as boolean }),
      ...[-1, 1.5, NaN, Infinity, 0x100000000].map(flags => poison({ flags })),
      ...[-1, 1.5, NaN, Infinity, 256].map(statusByte => poison({ statusByte }))]) {
      const units = slots(); units[0] = bad as Fe7PoisonUnitMetadata;
      expect(() => planFe7PoisonQueue({ ...input(), slots: units })).toThrow();
    }
    // Validate even metadata that would otherwise be skipped by eligibility.
    expect(() => planFe7PoisonQueue({ ...input(poison({ characterPresent: false, flags: NaN })), random16: [] })).toThrow();
  });

  it("rejects missing, extra, sparse, noninteger and out-of-range random values", () => {
    for (const random16 of [undefined, null, [], [0, 1], new Array(1), [-1], [65536], [1.5], [NaN], [Infinity], ["0"]])
      expect(() => planFe7PoisonQueue({ ...input(), random16 } as Fe7PoisonQueueInput)).toThrow();
    expect(() => planFe7PoisonQueue({ faction: 0, slots: slots(), random16: [0] })).toThrow();
  });
});

describe("explicit FE7 poison HP result, without death application", () => {
  it("covers every living signed-byte HP and poison amount, clamping at zero rather than one", () => {
    for (let hp = 1; hp <= 127; hp++) for (let amount = 1; amount <= 3; amount++) {
      const before = Object.freeze({ hp, effectiveMaxHp: 127 });
      expect(resolveFe7PoisonHp(before, amount)).toEqual({
        hpBefore: hp, hpAfter: Math.max(0, hp - amount), damageApplied: Math.min(hp, amount), deathRequired: hp <= amount,
      });
      expect(before.hp).toBe(hp);
    }
  });

  it("accepts explicitly supplied effective HP beyond base HP without guessing equipment", () => {
    expect(resolveFe7PoisonHp({ hp: 23, effectiveMaxHp: 23 }, 3)).toEqual({
      hpBefore: 23, hpAfter: 20, damageApplied: 3, deathRequired: false,
    });
  });

  it("rejects dead/malformed HP, unsupported maxima and invalid resolved amounts", () => {
    for (const bad of [undefined, null, {}, [], { hp: 0, effectiveMaxHp: 18 }, { hp: 19, effectiveMaxHp: 18 },
      { hp: 1, effectiveMaxHp: 0 }, { hp: 1, effectiveMaxHp: 128 }, { hp: 1.5, effectiveMaxHp: 18 },
      { hp: NaN, effectiveMaxHp: 18 }, { hp: 1, effectiveMaxHp: Infinity }])
      expect(() => resolveFe7PoisonHp(bad as Fe7PoisonHpInput, 1)).toThrow();
    for (const amount of [0, 4, 1.5, NaN, Infinity])
      expect(() => resolveFe7PoisonHp({ hp: 18, effectiveMaxHp: 18 }, amount)).toThrow();
  });

  it.each(acceptedBoundaries.cases)("matches retained controlled numerical outcome $id, not a new runtime replay", evidence => {
    expect(acceptedBoundaries.status).toBe("complete"); expect(evidence.status).toBe("observed");
    const final = evidence.timeline[evidence.timeline.length - 1].state;
    const queued = planFe7PoisonQueue({ ...input(), random16: [final.rng[0]] });
    const result = resolveFe7PoisonHp({ hp: evidence.setup.hpAfter, effectiveMaxHp: final.equipment.effectiveMaxHp }, queued.entries[0].resolvedAmount);
    expect(result.hpAfter).toBe(final.unit.hp);
    expect(result.deathRequired).toBe(final.unit.dead);
    expect(result.damageApplied).toBe(evidence.setup.hpAfter - final.unit.hp);
    expect(Object.keys(result).sort()).toEqual(["damageApplied", "deathRequired", "hpAfter", "hpBefore"]);
  });
});
