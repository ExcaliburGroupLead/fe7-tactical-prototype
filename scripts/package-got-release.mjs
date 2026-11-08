import { chmod, lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { validateDemoManifest, verifyDemoFiles } from "./demo-launcher.mjs";
import { assertBuildReceipt, collectReleaseBuild, fileReceipt, requireRelease, sha256, snapshotReleaseInputs } from "./release-package-utils.mjs";
import { createStoredZip } from "./stored-zip.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

/** Package only the receipt-matched release build; output folders are never overwritten. */
export async function packageGotRelease(outputDirectory) {
  const output = resolve(outputDirectory);
  try { await lstat(output); throw new Error("Choose a new output folder; existing artifacts are preserved."); }
  catch (error) { if (error?.code !== "ENOENT") throw error; }
  const withinBuild = relative(resolve(root, "dist/got-release"), output);
  requireRelease(withinBuild.startsWith(`..${sep}`) || withinBuild === "..", "Choose a package output outside the generated release build.");
  const sourceHashes = await snapshotReleaseInputs(root);
  const production = await collectReleaseBuild(resolve(root, "dist/got-release"), sourceHashes);
  const receiptPath = resolve(root, "dist/got-release-build.json"), receiptInfo = await lstat(receiptPath);
  requireRelease(receiptInfo.isFile() && !receiptInfo.isSymbolicLink() && receiptInfo.size <= 2 * 1024 * 1024, "Invalid release build receipt file.");
  const receipt = JSON.parse(await readFile(receiptPath, "utf8"));
  assertBuildReceipt(receipt, sourceHashes, fileReceipt(production));
  const files = new Map([...production].map(([name, value]) => [name, value.data]));
  for (const name of ["README.txt", "CREDITS.txt", "licenses/Phaser-LICENSE.txt", "licenses/EventEmitter3-LICENSE.txt"]) {
    const path = resolve(root, "docs/release", name), info = await lstat(path);
    requireRelease(info.isFile() && !info.isSymbolicLink() && info.size <= 64 * 1024, `Invalid release template: ${name}`);
    files.set(name, await readFile(path));
  }
  for (const [name, source] of [["play-demo.mjs", "scripts/demo-launcher.mjs"], ["Start-Demo.command", "scripts/Start-Demo.command"]]) {
    const path = resolve(root, source), info = await lstat(path);
    requireRelease(info.isFile() && !info.isSymbolicLink() && info.size <= 128 * 1024, "Invalid release launcher input.");
    files.set(name, await readFile(path));
  }
  // Notices and launcher bytes are receipt inputs too, not mutable packaging extras.
  for (const [name, data] of files) {
    const source = name === "play-demo.mjs" ? "scripts/demo-launcher.mjs" :
      name === "Start-Demo.command" ? "scripts/Start-Demo.command" : `docs/release/${name}`;
    if (!production.has(name)) requireRelease(sha256(data) === sourceHashes[source], `Release package input changed: ${name}. Rebuild before packaging.`);
  }
  assertBuildReceipt(receipt, await snapshotReleaseInputs(root), fileReceipt(production));
  const served = Object.fromEntries([...files].filter(([name]) => !["play-demo.mjs", "Start-Demo.command"].includes(name)).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).map(([name,data]) => [name,sha256(data)]));
  const manifest = validateDemoManifest({ version: 1, entry: "got-game.html", files: served });
  files.set("demo-files.json", Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`));
  await mkdir(dirname(output), { recursive: true });
  await mkdir(output);
  for (const [name, data] of files) {
    const target = resolve(output, name); await mkdir(dirname(target), { recursive: true });
    await writeFile(target, data, { mode: name === "Start-Demo.command" ? 0o755 : 0o644 });
  }
  await chmod(resolve(output, "Start-Demo.command"), 0o755);
  await verifyDemoFiles(output, manifest);
  const packagedFiles = Object.fromEntries([...files].sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).map(([name,data]) => [name,{sha256:sha256(data),bytes:data.length}]));
  const archive = resolve(output, "GoT-V1-Release.zip");
  await writeFile(archive, createStoredZip(files), { flag: "wx", mode: 0o644 });
  const archiveData = await readFile(archive);
  const result = { archive, sha256: sha256(archiveData), bytes: archiveData.length, entry: "got-game.html", productionCount: production.size, servedCount: Object.keys(served).length, packagedCount: files.size };
  await mkdir(resolve(output, "verification"));
  await writeFile(resolve(output, "verification/package-manifest.json"), `${JSON.stringify({ version: 1, ...result, sourceHashes, productionFiles: fileReceipt(production), servedFiles: served, packagedFiles, zipMetadata: "fixed 1980 timestamp, stored bytes, Unix modes", runtime: process.version }, null, 2)}\n`);
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== "--out") {
    console.error("Usage: node scripts/package-got-release.mjs --out /path/to/new-folder"); process.exitCode = 1;
  } else {
    packageGotRelease(args[1]).then(result => console.log(JSON.stringify(result, null, 2)), error => {
      console.error(`Release package could not be created: ${error instanceof Error ? error.message : "Unknown packaging error."}`); process.exitCode = 1;
    });
  }
}
