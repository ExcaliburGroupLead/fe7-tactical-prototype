import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
// @ts-expect-error The release tooling is plain portable JavaScript.
import { assertBuildReceipt, assertReleaseBundle, assertReleaseModule, collectReleaseBuild, fileReceipt, releaseEntries, sha256, validateRuntimeArtManifest, validatePortraitManifest, verifyRuntimeArt } from "../scripts/release-package-utils.mjs";
// @ts-expect-error The release tooling is plain portable JavaScript.
import { packageGotRelease } from "../scripts/package-got-release.mjs";

const temporary: string[] = [];
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "got-release-package-")); temporary.push(root);
  await mkdir(join(root, "assets"));
  for (const name of releaseEntries) await writeFile(join(root, name), `<h1>${name}</h1>`);
  await writeFile(join(root, "assets/game-12345678.js"), "export const game = true;\n");
  return root;
}
afterEach(async () => { await Promise.all(temporary.splice(0).map(path => rm(path, { recursive: true, force: true }))); });

describe("private release packaging boundary", () => {
  it("collects only the five integrated entries and flat hashed production files", async () => {
    const files = await collectReleaseBuild(await fixture());
    expect([...files.keys()].sort()).toEqual(["assets/game-12345678.js", ...releaseEntries].sort());
    const receipt = fileReceipt(files);
    expect(receipt["assets/game-12345678.js"].bytes).toBe(26);
    expect(receipt["got-game.html"].sha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it("rejects private/raw/nested/legacy output instead of copying it", async () => {
    for (const name of ["reference-roms", "src", "got-pov.html", "raw-pack.zip", "assets/unhashed.png", "assets/input-12345678.gba", "assets/app-12345678.js.map", "assets/story-12345678.zip", "assets/raw-12345678.ts", "assets/gallery-12345678.html", "assets/master-12345678.svg"]) {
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


  it("requires every story/workshop entry, not just the tactics home", async () => {
    for (const name of ["wolves-of-winterfell.html", "winterfell-secrets.html", "got-visual.html"]) {
      const root = await fixture(); await rm(join(root, name));
      await expect(collectReleaseBuild(root), name).rejects.toThrow(/missing/);
    }
  });

  it("accepts only selected art/notice bytes, even under a valid hashed filename", async () => {
    const root = await fixture();
    const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN8sAAAAASUVORK5CYII=", "base64");
    const selected = { "assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_0.png": sha256(image) };
    await writeFile(join(root, "assets/walk_bran_0-12345678.png"), image);
    await expect(collectReleaseBuild(root, selected)).resolves.toBeInstanceOf(Map);
    await expect(collectReleaseBuild(root, {})).rejects.toThrow(/Unselected/);
    await expect(collectReleaseBuild(root, { "src/private.png": sha256(image) })).rejects.toThrow(/Unselected/);
    await writeFile(join(root, "assets/walk_bran_0-12345678.png"), Buffer.concat([image, Buffer.from("changed")]));
    await expect(collectReleaseBuild(root, selected)).rejects.toThrow(/Unselected/);
    await rm(join(root, "assets/walk_bran_0-12345678.png"));
    await writeFile(join(root, "assets/raw-pack-12345678.txt"), "unselected archive disguised as a notice");
    await expect(collectReleaseBuild(root, selected)).rejects.toThrow(/Unselected/);
  });

  it("pins the original 55 hashes, exact 53 story paths and 10 portrait paths", async () => {
    const art = JSON.parse(await readFile(new URL("../docs/release/runtime-art-inputs.json", import.meta.url), "utf8"));
    const selected = validateRuntimeArtManifest(art);
    expect(Object.keys(selected)).toHaveLength(118);
    expect(Object.isFrozen(selected)).toBe(true);
    expect(() => validateRuntimeArtManifest({ ...art, story_source_commit: "0".repeat(40) })).toThrow(/Unsupported/);
    const original = "assets/got-book-one/pixel-sprites/simplified-v02/native/white_walker.png";
    expect(() => validateRuntimeArtManifest({ ...art, files: { ...art.files, [original]: "0".repeat(64) } })).toThrow(/original art hashes/);
    const path = "assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_0.png";
    for (const wrong of [path.replace("walk_bran_0", "unselected"), path.replace("cast", "masters"), path.replace("cast", "review"), path.replace("walk_bran_0", "cast-atlas"), "reference-roms/raw.zip", "assets/got-book-one/stark-family/sheets/eddard-02-details-v02.png"]) {
      const files = { ...art.files }; delete files[path]; files[wrong] = art.files[path];
      expect(() => validateRuntimeArtManifest({ ...art, files }), wrong).toThrow(/paths/);
    }
    expect(() => validateRuntimeArtManifest({ ...art, files: { ...art.files, [path]: "not-a-hash" } })).toThrow(/hash/);
  });

  it("ties every portrait to matching sheet provenance and bounded crop output", async () => {
    const art = JSON.parse(await readFile(new URL("../docs/release/runtime-art-inputs.json", import.meta.url), "utf8"));
    const crops = JSON.parse(await readFile(new URL("../docs/release/dialogue-portrait-crops.json", import.meta.url), "utf8"));
    expect(() => validatePortraitManifest(crops, art.files)).not.toThrow();
    for (const change of [{ id: "gared" }, { source_path: crops.portraits[1].source_path }, { source_git_blob: "wrong" }, { crop_xywh: [0, 0, 9999, 9999] }, { output_dimensions: [1448, 1086] }, { output_path: crops.portraits[0].source_path }, { output_sha256: "0".repeat(64) }]) {
      const bad = structuredClone(crops); Object.assign(bad.portraits[0], change);
      expect(() => validatePortraitManifest(bad, art.files), JSON.stringify(change)).toThrow(/portrait|Portrait/);
    }
    const bad = structuredClone(crops); bad.portraits[1] = bad.portraits[0];
    expect(() => validatePortraitManifest(bad, art.files)).toThrow(/identity/);
  });

  it("rejects unrecorded/raw code and art imports before bundling", () => {
    const root = "/tmp/release-inputs";
    const sources = { "src/got-story/navigation.ts": "a", "src/got-wolves/main.ts": "b", "wolves-of-winterfell.html": "c", "assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_0.png": "d", "scripts/package-got-release.mjs": "e" };
    for (const name of ["src/got-story/navigation.ts", "src/got-wolves/main.ts", "wolves-of-winterfell.html", "assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_0.png?url", "node_modules/phaser/dist/phaser.js"]) {
      expect(() => assertReleaseModule(`${root}/${name}`, root, sources), name).not.toThrow();
    }
    for (const name of ["src/got-story/unrecorded.ts", "src/got-story/navigation.ts?raw", "scripts/package-got-release.mjs", "assets/got-book-one/wolves-of-winterfell/art/cast/unselected.png?url", "reference-roms/raw.zip", "assets/masters/raw.png", "../outside.ts"]) {
      expect(() => assertReleaseModule(`${root}/${name}`, root, sources), name).toThrow(/Unrecorded/);
    }
  });

  it("allows recorded original mechanics but rejects unrelated reference imports", () => {
    const root = "/tmp/release-core";
    const names = ["src/battleController.ts", "src/battleSnapshotController.ts", "src/rules/actions.ts", "src/rules/movement.ts", "src/content/referenceScenario.ts", "src/content/playableScenario.ts", "src/content/promotionTrials.ts", "src/content/promotionTrialInputs.ts"];
    const sources = Object.fromEntries(names.map(name => [name, "recorded"]));
    for (const name of names) expect(() => assertReleaseModule(`${root}/${name}`, root, sources)).not.toThrow();
    for (const name of ["src/main.ts", "src/content/evidenceLedger.ts", "src/rules/unrecorded.ts", "reference-roms/FE7.gba", "src/battleController.ts?raw", "src/content/promotionTrials.ts?raw", "src/content/promotionTrialInputs.ts?raw", "src/content/unreviewedPractice.ts"]) {
      expect(() => assertReleaseModule(`${root}/${name}`, root, { ...sources, "src/main.ts": "recorded", "src/content/evidenceLedger.ts": "recorded" })).toThrow(/Unrecorded/);
    }
  });

  it("rejects changed/missing runtime image bytes before building", async () => {
    const root = await fixture(), name = "assets/selected.png";
    await writeFile(join(root, name), "selected image fixture");
    const selected = { [name]: sha256("selected image fixture") };
    await expect(verifyRuntimeArt(root, selected)).resolves.toBeUndefined();
    await writeFile(join(root, name), "wrong bytes");
    await expect(verifyRuntimeArt(root, selected)).rejects.toThrow(/runtime art changed/);
    await rm(join(root, name));
    await expect(verifyRuntimeArt(root, selected)).rejects.toThrow();
  });

  it("rejects raw archives and source files masquerading as emitted JS assets", () => {
    const selected = { "assets/got-book-one/prologue/art/pixelfx/LICENSE.txt": sha256("allowed notice") };
    expect(() => assertReleaseBundle({ "assets/notice-12345678.txt": { type: "asset", fileName: "assets/notice-12345678.txt", source: "allowed notice" } }, selected)).not.toThrow();
    for (const fileName of ["assets/raw-12345678.js", "assets/raw-12345678.zip", "assets/review-12345678.png", "assets/raw-12345678.txt"]) {
      expect(() => assertReleaseBundle({ [fileName]: { type: "asset", fileName, source: "unselected raw bytes" } }, selected), fileName).toThrow(/Unselected/);
    }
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
