import { build } from "vite";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
await build({ root, configFile: resolve(root, "vite.config.ts"), base: "./", build: {
  outDir: resolve(root, "dist/got-pov"), emptyOutDir: true, assetsInlineLimit: 0,
  rolldownOptions: { input: { game: resolve(root, "got-pov.html"), prologue: resolve(root, "the-others-return.html") } }
} });
