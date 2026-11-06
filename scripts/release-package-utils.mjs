import { createHash } from "node:crypto";
import { lstat, readFile, readdir } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { normalizeRequestPath } from "./demo-launcher.mjs";

export const releaseEntries = ["got-game.html", "the-others-return.html"];
const codeDirectories = ["src/got-pov", "src/got-prologue", "src/gameplay-lab"];
const sourceFiles = ["got-game.html", "the-others-return.html", "vite.config.ts", "package.json", "package-lock.json", "scripts/build-got-release.mjs", "scripts/release-package-utils.mjs", "docs/release/runtime-art-inputs.json"];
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
export async function collectReleaseBuild(directory) {
  const root = resolve(directory), info = await lstat(root);
  requireRelease(info.isDirectory() && !info.isSymbolicLink(), "Release build must be a real directory.");
  const files = new Map();
  const add = async (name, path) => {
    requireRelease(normalizeRequestPath(`/${name}`, "got-game.html") === name, `Forbidden release output: ${name}`);
    const data = await regularBytes(path);
    if (name.endsWith(".png")) requireRelease(data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])), "A release PNG has invalid image bytes.");
    files.set(name, { data, sha256: sha256(data), bytes: data.length });
  };
  for (const entry of (await readdir(root, { withFileTypes: true })).sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
    if (releaseEntries.includes(entry.name)) { await add(entry.name, resolve(root, entry.name)); continue; }
    requireRelease(entry.name === "assets" && entry.isDirectory() && !entry.isSymbolicLink(), `Unexpected release output: ${entry.name}`);
    for (const asset of (await readdir(resolve(root, "assets"), { withFileTypes: true })).sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      requireRelease(asset.isFile() && !asset.isSymbolicLink() && /^[A-Za-z0-9_][A-Za-z0-9_.-]*-[A-Za-z0-9_-]{8}\.(?:js|css|png|webp|jpg|jpeg|gif|svg|txt|md|woff|woff2|wav|ogg|mp3)$/.test(asset.name), `Unexpected release asset: ${asset.name}`);
      await add(`assets/${asset.name}`, resolve(root, "assets", asset.name));
    }
  }
  requireRelease(releaseEntries.every(name => files.has(name)), "Release build is missing a game/prologue entry.");
  requireRelease(files.size <= 256, "Release build has too many files.");
  return files;
}

export function fileReceipt(files) { return Object.fromEntries([...files].sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).map(([name, file]) => [name, { sha256: file.sha256, bytes: file.bytes }])); }

async function codePaths(root, directory) {
  const out = [];
  for (const entry of await readdir(resolve(root, directory), { withFileTypes: true })) {
    requireRelease(!entry.isSymbolicLink(), "Source symlinks are not release build inputs.");
    const name = `${directory}/${entry.name}`;
    if (entry.isDirectory()) out.push(...await codePaths(root, name));
    else if (/\.(ts|css)$/.test(name)) out.push(name);
  }
  return out;
}

/** Only owned code and the explicitly selected 55 art/notice files are read. */
export async function snapshotReleaseInputs(directory) {
  const root = resolve(directory), inputs = new Set(sourceFiles);
  for (const name of codeDirectories) for (const path of await codePaths(root, name)) inputs.add(path);
  const art = JSON.parse((await regularBytes(resolve(root, "docs/release/runtime-art-inputs.json"))).toString());
  requireRelease(art.version === 1 && plainObject(art.files) && Object.keys(art.files).length === 55, "Unsupported selected-art manifest.");
  for (const [name, expected] of Object.entries(art.files)) {
    requireRelease(typeof name === "string" && !isAbsolute(name) && !name.split("/").some(part => ["..", "masters", "review", "references", "provenance", "prompts", "reference-roms", ".local-reference"].includes(part)) &&
      (name.startsWith("assets/got-book-one/prologue/art/") || name === "assets/got-book-one/pixel-sprites/simplified-v02/native/white_walker.png") && /\.(png|txt|md)$/.test(name), "Forbidden selected-art input.");
    requireRelease(typeof expected === "string" && /^[a-f0-9]{64}$/.test(expected), "Invalid selected-art hash.");
    const data = await regularBytes(resolve(root, name));
    requireRelease(sha256(data) === expected, `Selected runtime art changed: ${name}. Review it before changing the allowlist.`);
    inputs.add(name);
  }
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
