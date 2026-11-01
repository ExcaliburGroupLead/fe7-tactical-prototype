import { describe, expect, test } from "vitest";
import { evidenceLedger } from "../../src/content/evidenceLedger";

describe("evidence ledger", () => {
  test("tracks unresolved rules without inventing status timing", () => {
    expect(evidenceLedger).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rule: "exact-rng-sequence",
          status: "unresolved",
          decision: "Use deterministic seeded 2RN probabilities for v1."
        }),
        expect.objectContaining({
          rule: "poison-and-terrain-order",
          status: "unresolved",
          test_scenario: expect.any(String)
        })
      ])
    );
  });

  test("records runtime-confirmed rescue and the remaining Canto coverage limits", () => {
    expect(evidenceLedger).toEqual(expect.arrayContaining([
      expect.objectContaining({ rule: "rescue-aid-equality", status: "confirmed" }),
      expect.objectContaining({ rule: "mounted-rescue-canto", status: "confirmed", deviation: expect.any(String) })
    ]));
  });
});
