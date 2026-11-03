import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
// @ts-expect-error The release tooling is plain portable JavaScript.
import { assertBuildReceipt, collectReleaseBuild, fileReceipt } from "../scripts/release-package-utils.mjs";
// @ts-expect-error The release tooling is plain portable JavaScript.
import { packageGotRelease } from "../scripts/package-got-release.mjs";

const temporary: string[] = [];
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "got-release-package-")); temporary.push(root);
  await mkdir(join(root, "assets"));
  await writeFile(join(root, "got-game.html"), "<h1>Release</h1>");
  await writeFile(join(root, "the-others-return.html"), "<h1>Prologue</h1>");
  await writeFile(join(root, "assets/game-12345678.js"), "export const game = true;\n");
  return root;
}
afterEach(async () => { await Promise.all(temporary.splice(0).map(path => rm(path, { recursive: true, force: true }))); });

describe("private release packaging boundary", () => {
  it("collects only the two entries and flat hashed production files", async () => {
    const files = await collectReleaseBuild(await fixture());
    expect([...files.keys()].sort()).toEqual(["assets/game-12345678.js", "got-game.html", "the-others-return.html"]);
    const receipt = fileReceipt(files);
    expect(receipt["assets/game-12345678.js"].bytes).toBe(26);
    expect(receipt["got-game.html"].sha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it("rejects private/raw/nested/legacy output instead of copying it", async () => {
    for (const name of ["reference-roms", "src", "got-pov.html", "raw-pack.zip", "assets/unhashed.png", "assets/input-12345678.gba", "assets/app-12345678.js.map"]) {
      const root = await fixture();
      if (["reference-roms", "src"].includes(name)) await mkdir(join(root, name));
      else await writeFile(join(root, name), "not a runtime input");
      await expect(collectReleaseBuild(root), name).rejects.toThrow(/Unexpected|Forbidden/);
    }
    const root = await fixture(); await mkdir(join(root, "assets/masters"));
    await expect(collectReleaseBuild(root)).rejects.toThrow(/Unexpected/);
  });

  it("rejects symlinked or missing entries and disguised PNG data", async () => {
    const root = await fixture();
    await writeFile(join(root, "assets/image-12345678.png"), "non-image bytes");
    await expect(collectReleaseBuild(root)).rejects.toThrow(/PNG/);
    await rm(join(root, "assets/image-12345678.png"));
    await symlink(join(root, "got-game.html"), join(root, "assets/linked-12345678.js"));
    await expect(collectReleaseBuild(root)).rejects.toThrow(/Unexpected/);
    await rm(join(root, "assets/linked-12345678.js"));
    await rm(join(root, "got-game.html"));
    await expect(collectReleaseBuild(root)).rejects.toThrow(/missing/);
  });

  it("requires identical source and build receipts, including file lists", () => {
    const source = { "src/got-pov/main.ts": "a".repeat(64) };
    const production = { "got-game.html": { sha256: "b".repeat(64), bytes: 10 } };
    const receipt = { version: 1, sourceHashes: structuredClone(source), productionFiles: structuredClone(production) };
    expect(() => assertBuildReceipt(receipt, source, production)).not.toThrow();
    expect(() => assertBuildReceipt(receipt, { ...source, "src/got-pov/new.ts": "c".repeat(64) }, production)).toThrow(/list changed/);
    expect(() => assertBuildReceipt(receipt, { "src/got-pov/main.ts": "c".repeat(64) }, production)).toThrow(/source changed/);
    expect(() => assertBuildReceipt(receipt, source, { "got-game.html": { ...production["got-game.html"], bytes: 11 } })).toThrow(/output changed/);
    expect(() => assertBuildReceipt({ ...receipt, version: 2 }, source, production)).toThrow(/Unsupported/);
  });

  it("preserves an existing package output folder before reading build inputs", async () => {
    const root = await fixture();
    await expect(packageGotRelease(root)).rejects.toThrow(/existing artifacts are preserved/);
  });
});
