import { build } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { collectReleaseBuild, fileReceipt, requireRelease, snapshotReleaseInputs } from "./release-package-utils.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const before = await snapshotReleaseInputs(root);
const output = resolve(root, "dist/got-release");
await build({ root, configFile: resolve(root, "vite.config.ts"), base: "./", plugins: [{
  name: "release-prologue-context",
  transformIndexHtml(html, context) {
    if (!context.filename.endsWith("the-others-return.html")) return html;
    return { html, tags: [{ tag: "meta", attrs: { name: "got-campaign", content: "release" }, injectTo: "head-prepend" }] };
  }
}], build: {
  outDir: output, emptyOutDir: true, assetsInlineLimit: 0,
  rolldownOptions: { input: { game: resolve(root, "got-game.html"), prologue: resolve(root, "the-others-return.html") } }
} });
const after = await snapshotReleaseInputs(root);
requireRelease(JSON.stringify(before) === JSON.stringify(after), "Release inputs changed while building. Build again after edits finish.");
const files = await collectReleaseBuild(output);
await mkdir(resolve(root, "dist"), { recursive: true });
await writeFile(resolve(root, "dist/got-release-build.json"), `${JSON.stringify({ version: 1, sourceHashes: after, productionFiles: fileReceipt(files) }, null, 2)}\n`);
console.log(`Release build receipt: ${files.size} production files; selected runtime art verified.`);
