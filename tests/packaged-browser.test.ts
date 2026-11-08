import { expect, it } from "vitest";
// @ts-expect-error The acceptance runner is a plain Node module.
import { packagedBrowserArgs } from "../scripts/verify-got-package.mjs";

it("uses actual-input packaged release projects and rejects arbitrary suite arguments", () => {
  expect(packagedBrowserArgs("tactics")).toEqual(["test", "--config=playwright.release.config.ts", "--project=chromium-desktop", "--project=chromium-touch"]);
  expect(packagedBrowserArgs("story")).toContain("tests/e2e/integrated-story.spec.ts");
  expect(packagedBrowserArgs("story")).toContain("tests/e2e/got-prologue.spec.ts");
  expect(packagedBrowserArgs("tower")).toEqual(["test", "tests/e2e/canonical-tower.spec.ts"]);
  for (const invalid of ["", "--help", "all", undefined, ["story"]]) expect(() => packagedBrowserArgs(invalid)).toThrow();
});
