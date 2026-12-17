import { build } from "vite";
import { resolve } from "node:path";
// Independent review build; never enters the campaign release package.
await build({ base:"./", build:{outDir:"dist/got-visual",emptyOutDir:true,
  rolldownOptions:{input:resolve("got-visual.html")}} });
