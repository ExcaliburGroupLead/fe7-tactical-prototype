import { createHash } from "node:crypto";
import { lstat, readFile, readdir } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { normalizeRequestPath } from "./demo-launcher.mjs";

export const releaseEntries = Object.freeze(["got-game.html", "the-others-return.html", "wolves-of-winterfell.html", "winterfell-secrets.html", "got-visual.html"]);
const codeDirectories = ["src/got-pov", "src/got-prologue", "src/gameplay-lab", "src/got-visual", "src/got-wolves", "src/got-secrets", "src/got-story", "src/rules"];
// Only the authoritative controller, strict snapshot restoration and owned scenario factories.
const mechanicsModules = ["src/battleController.ts", "src/battleSnapshotController.ts", "src/content/referenceScenario.ts", "src/content/playableScenario.ts", "src/content/companyTrials.ts", "src/content/promotionTrials.ts", "src/content/promotionTrialInputs.ts"];
const sourceFiles = [...releaseEntries, ...mechanicsModules, "vite.config.ts", "package.json", "package-lock.json",
  "scripts/build-got-release.mjs", "scripts/release-package-utils.mjs", "scripts/package-got-release.mjs",
  "scripts/demo-launcher.mjs", "scripts/Start-Demo.command", "scripts/stored-zip.mjs",
  "docs/release/runtime-art-inputs.json", "docs/release/dialogue-portrait-crops.json", "scripts/extract-dialogue-portraits.py", "docs/release/README.txt", "docs/release/CREDITS.txt",
  "docs/release/licenses/Phaser-LICENSE.txt", "docs/release/licenses/EventEmitter3-LICENSE.txt"];
const portraitSourceCommit = "8ec0674e364794ac78a356e208b103043f18a627";
const portraitIds = Object.freeze(["arya", "bran", "catelyn", "cersei", "eddard", "jaime", "jon", "robb", "robert", "sansa"]);
const portraitArtPaths = new Set(portraitIds.map(id => `assets/got-book-one/dialogue-portraits/${id}.png`));
const storySourceCommit = "61166d2e9770228273de8074fe75c28184eb17e0";
// Exact selected runtime paths from the pinned story tree, not directory globs.
const storyArtPaths = new Set([
  "assets/got-book-one/pixel-sprites/simplified-v02/native/catelyn_stark.png",
  "assets/got-book-one/pixel-sprites/simplified-v02/native/cersei_lannister.png",
  "assets/got-book-one/pixel-sprites/simplified-v02/native/eddard_stark.png",
  "assets/got-book-one/pixel-sprites/simplified-v02/native/jaime_lannister.png",
  "assets/got-book-one/pixel-sprites/simplified-v02/native/joffrey_baratheon.png",
  "assets/got-book-one/pixel-sprites/simplified-v02/native/north_soldier_household_spear_retainer.png",
  "assets/got-book-one/pixel-sprites/simplified-v02/native/rickon_stark.png",
  "assets/got-book-one/pixel-sprites/simplified-v02/native/robert_baratheon.png",
  "assets/got-book-one/pixel-sprites/simplified-v02/native/sansa_stark.png",
  "assets/got-book-one/winterfell-secrets/art/crypt.png",
  "assets/got-book-one/winterfell-secrets/art/props/bran_bed.png",
  "assets/got-book-one/winterfell-secrets/art/solar.png",
  "assets/got-book-one/winterfell-secrets/art/tower-exterior.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/action_bran_climb_0.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/action_bran_climb_1.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/action_bran_climb_2.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/action_bran_climb_3.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/action_ned_0.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/action_ned_1.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/action_ned_2.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/arya_home.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/bran_pup.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/jon_ghost.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/theon.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_0.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_1.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_2.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_3.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_jon_0.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_jon_1.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_jon_2.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_jon_3.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_ned_0.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_ned_1.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_ned_2.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_ned_3.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_robb_0.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_robb_1.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_robb_2.png",
  "assets/got-book-one/wolves-of-winterfell/art/cast/walk_robb_3.png",
  "assets/got-book-one/wolves-of-winterfell/art/environments/execution-hill.png",
  "assets/got-book-one/wolves-of-winterfell/art/environments/winterfell-courtyard.png",
  "assets/got-book-one/wolves-of-winterfell/art/environments/wolfswood-road.png",
  "assets/got-book-one/wolves-of-winterfell/art/props/execution_stump.png",
  "assets/got-book-one/wolves-of-winterfell/art/props/gared_bound.png",
  "assets/got-book-one/wolves-of-winterfell/art/props/gared_covered.png",
  "assets/got-book-one/wolves-of-winterfell/art/props/mother_wolf.png",
  "assets/got-book-one/wolves-of-winterfell/art/pups/pup_ghost.png",
  "assets/got-book-one/wolves-of-winterfell/art/pups/pup_grey_wind.png",
  "assets/got-book-one/wolves-of-winterfell/art/pups/pup_lady.png",
  "assets/got-book-one/wolves-of-winterfell/art/pups/pup_nymeria.png",
  "assets/got-book-one/wolves-of-winterfell/art/pups/pup_shaggydog.png",
  "assets/got-book-one/wolves-of-winterfell/art/pups/pup_summer.png"
]);
const originalArtReceiptHash = "40ff5794b6b782ba77a60ba51c0f7dcbc45078a3c088023237ba60cad0ad1952";
const maxFileBytes = 32 * 1024 * 1024;
export const sha256 = data => createHash("sha256").update(data).digest("hex");
export function requireRelease(condition, message) { if (!condition) throw new Error(message); }
const plainObject = value => value !== null && typeof value === "object" && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));

async function regularBytes(path) {
  const info = await lstat(path);
  requireRelease(info.isFile() && !info.isSymbolicLink() && info.size <= maxFileBytes, `Not a regular bounded release input: ${path}`);
  return readFile(path);
}

/** Flat, content-hashed Vite output only; no source directories or raw packs. */
export async function collectReleaseBuild(directory, sourceHashes = {}) {
  const selectedHashes = new Set(Object.entries(sourceHashes).filter(([name]) => name.startsWith("assets/got-book-one/")).map(([, hash]) => hash));
  const root = resolve(directory), info = await lstat(root);
  requireRelease(info.isDirectory() && !info.isSymbolicLink(), "Release build must be a real directory.");
  const files = new Map();
  const add = async (name, path) => {
    requireRelease(normalizeRequestPath(`/${name}`, "got-game.html") === name, `Forbidden release output: ${name}`);
    const data = await regularBytes(path);
    if (name.endsWith(".png")) requireRelease(data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])), "A release PNG has invalid image bytes.");
    const hash = sha256(data);
    if (name.startsWith("assets/") && !/\.(js|css)$/.test(name)) {
      requireRelease(selectedHashes.has(hash), `Unselected release asset: ${name}`);
    }
    files.set(name, { data, sha256: hash, bytes: data.length });
  };
  for (const entry of (await readdir(root, { withFileTypes: true })).sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
    if (releaseEntries.includes(entry.name)) { await add(entry.name, resolve(root, entry.name)); continue; }
    requireRelease(entry.name === "assets" && entry.isDirectory() && !entry.isSymbolicLink(), `Unexpected release output: ${entry.name}`);
    for (const asset of (await readdir(resolve(root, "assets"), { withFileTypes: true })).sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      requireRelease(asset.isFile() && !asset.isSymbolicLink() && /^[A-Za-z0-9_][A-Za-z0-9_.-]*-[A-Za-z0-9_-]{8}\.(?:js|css|png|txt|md)$/.test(asset.name), `Unexpected release asset: ${asset.name}`);
      await add(`assets/${asset.name}`, resolve(root, "assets", asset.name));
    }
  }
  requireRelease(releaseEntries.every(name => files.has(name)), "Release build is missing an integrated game/story/workshop entry.");
  requireRelease(files.size <= 256, "Release build has too many files.");
  return files;
}

export function fileReceipt(files) { return Object.fromEntries([...files].sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).map(([name, file]) => [name, { sha256: file.sha256, bytes: file.bytes }])); }

async function codePaths(root, directory) {
  const info = await lstat(resolve(root, directory));
  requireRelease(info.isDirectory() && !info.isSymbolicLink(), "Source directories must be real release inputs.");
  const out = [];
  for (const entry of await readdir(resolve(root, directory), { withFileTypes: true })) {
    requireRelease(!entry.isSymbolicLink(), "Source symlinks are not release build inputs.");
    const name = `${directory}/${entry.name}`;
    if (entry.isDirectory()) out.push(...await codePaths(root, name));
    else if (/\.(ts|css)$/.test(name)) out.push(name);
  }
  return out;
}

/** Pin the original 55 hashes, 53 story paths and 10 small existing-sheet face crops. */
export function validateRuntimeArtManifest(art) {
  requireRelease(plainObject(art) && art.version === 3 && plainObject(art.files) &&
    art.source_commit === "bcb78602d833d1616acd713418a25e3dda8eab94" &&
    art.story_source_commit === storySourceCommit && art.portrait_source_commit === portraitSourceCommit && Object.keys(art.files).length === 118,
    "Unsupported selected-art manifest.");
  const original = Object.entries(art.files).filter(([name]) => !storyArtPaths.has(name) && !portraitArtPaths.has(name)).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  requireRelease(original.length === 55 && sha256(JSON.stringify(original)) === originalArtReceiptHash &&
    [...storyArtPaths, ...portraitArtPaths].every(name => Object.hasOwn(art.files, name)),
    "Selected-art paths or original art hashes changed. Review the exact allowlist.");
  for (const expected of Object.values(art.files)) {
    requireRelease(typeof expected === "string" && /^[a-f0-9]{64}$/.test(expected), "Invalid selected-art hash.");
  }
  return Object.freeze({ ...art.files });
}

/** Crop recipes are development evidence, never permission to bundle full sheets. */
export function validatePortraitManifest(manifest, art) {
  requireRelease(plainObject(manifest) && manifest.version === 1 && manifest.source_commit === portraitSourceCommit &&
    manifest.method === "pixel-center-nearest-rgb8-stored-png-v1" && Array.isArray(manifest.portraits) && manifest.portraits.length === portraitIds.length,
    "Unsupported portrait crop manifest.");
  const seen = new Set();
  for (const entry of manifest.portraits) {
    requireRelease(plainObject(entry) && portraitIds.includes(entry.id) && !seen.has(entry.id), "Invalid portrait identity.");
    seen.add(entry.id);
    const family = ["cersei", "jaime"].includes(entry.id) ? "lannister-family" : entry.id === "robert" ? "baratheon-family" : "stark-family";
    const version = ["arya", "eddard"].includes(entry.id) ? "02" : "01";
    requireRelease(entry.source_path === `assets/got-book-one/${family}/sheets/${entry.id}-02-details-v${version}.png` &&
      /^[a-f0-9]{40}$/.test(entry.source_git_blob) && /^[a-f0-9]{64}$/.test(entry.source_sha256), "Invalid portrait source provenance.");
    requireRelease(Array.isArray(entry.source_dimensions) && entry.source_dimensions.length === 2 && entry.source_dimensions.every(n => Number.isInteger(n) && n > 0 && n <= 4096), "Invalid portrait source dimensions.");
    const crop = entry.crop_xywh;
    requireRelease(Array.isArray(crop) && crop.length === 4 && crop.every(Number.isInteger) && crop[0] >= 0 && crop[1] >= 0 && crop[2] > 0 && crop[3] > 0 && crop[0] + crop[2] <= entry.source_dimensions[0] && crop[1] + crop[3] <= entry.source_dimensions[1], "Invalid portrait crop rectangle.");
    requireRelease(JSON.stringify(entry.output_dimensions) === "[160,160]" && entry.output_path === `assets/got-book-one/dialogue-portraits/${entry.id}.png` &&
      /^[a-f0-9]{64}$/.test(entry.output_sha256) && entry.output_sha256 === art[entry.output_path], "Portrait output does not match the runtime allowlist.");
  }
}

/** Reject unrecorded imports before Vite can turn a raw/source file into an asset. */
export function assertReleaseModule(id, directory, sourceHashes) {
  if (id.startsWith("\0") || !isAbsolute(id)) return;
  const root = resolve(directory), path = id.split(/[?#]/, 1)[0];
  const name = relative(root, path).split(sep).join("/");
  requireRelease(name !== ".." && !name.startsWith("../") && !isAbsolute(name) &&
    (name.startsWith("node_modules/") || (Object.hasOwn(sourceHashes, name) && !/[?&]raw(?:[=&]|$)/.test(id) &&
      (releaseEntries.includes(name) || mechanicsModules.includes(name) || name.startsWith("assets/got-book-one/") ||
        codeDirectories.some(directory => name.startsWith(`${directory}/`))))),
    `Unrecorded release import: ${name}`);
}

/** Emitted JS must be a compiled chunk, never a raw file copied through ?url. */
export function assertReleaseBundle(bundle, sourceHashes) {
  const selected = new Set(Object.entries(sourceHashes).filter(([name]) => name.startsWith("assets/got-book-one/")).map(([, hash]) => hash));
  for (const output of Object.values(bundle)) {
    if (output.type === "chunk" || releaseEntries.includes(output.fileName) || output.fileName.endsWith(".css")) continue;
    requireRelease(output.type === "asset" && /\.(png|txt|md)$/.test(output.fileName) && selected.has(sha256(output.source)),
      `Unselected emitted release asset: ${output.fileName}`);
  }
}

export async function verifyRuntimeArt(directory, selected) {
  const root = resolve(directory);
  for (const [name, expected] of Object.entries(selected)) {
    const path = resolve(root, name), within = relative(root, path);
    requireRelease(within !== ".." && !within.startsWith(`..${sep}`), "A runtime art input escaped its source root.");
    const data = await regularBytes(path);
    requireRelease(sha256(data) === expected, `Selected runtime art changed: ${name}. Review it before changing the allowlist.`);
  }
}

/** Only recorded owned code and explicitly selected runtime art/notices are read. */
export async function snapshotReleaseInputs(directory) {
  const root = resolve(directory), inputs = new Set(sourceFiles);
  for (const name of codeDirectories) for (const path of await codePaths(root, name)) inputs.add(path);
  const art = validateRuntimeArtManifest(JSON.parse((await regularBytes(resolve(root, "docs/release/runtime-art-inputs.json"))).toString()));
  validatePortraitManifest(JSON.parse((await regularBytes(resolve(root, "docs/release/dialogue-portrait-crops.json"))).toString()), art);
  await verifyRuntimeArt(root, art);
  for (const name of Object.keys(art)) inputs.add(name);
  const snapshot = Object.create(null);
  for (const name of [...inputs].sort()) {
    const path = resolve(root, name), within = relative(root, path);
    requireRelease(within !== ".." && !within.startsWith(`..${sep}`), "A release input escaped its source root.");
    snapshot[name] = sha256(await regularBytes(path));
  }
  return snapshot;
}

/** Refuse stale source or a changed/extra output before creating a package. */
export function assertBuildReceipt(receipt, sourceHashes, productionFiles) {
  requireRelease(plainObject(receipt) && receipt.version === 1 && plainObject(receipt.sourceHashes) && plainObject(receipt.productionFiles), "Unsupported release build receipt.");
  for (const [label, actual, expected] of [["source", sourceHashes, receipt.sourceHashes], ["production output", productionFiles, receipt.productionFiles]]) {
    requireRelease(JSON.stringify(Object.keys(actual).sort()) === JSON.stringify(Object.keys(expected).sort()), `Release ${label} list changed; rebuild before packaging.`);
    for (const name of Object.keys(actual)) {
      const a = actual[name], b = expected[name];
      requireRelease(typeof a === "string" ? a === b : plainObject(b) && a.sha256 === b.sha256 && a.bytes === b.bytes, `Release ${label} changed: ${name}. Rebuild before packaging.`);
    }
  }
}
