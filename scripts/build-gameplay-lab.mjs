import { build } from "vite";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
await build({
  root,
  configFile: resolve(root, "vite.config.ts"),
  base: "./",
  build: {
    outDir: resolve(root, "dist/gameplay-lab"),
    emptyOutDir: false,
    rolldownOptions: { input: resolve(root, "mechanics-lab.html") }
  }
});
