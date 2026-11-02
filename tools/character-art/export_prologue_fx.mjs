import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";

const root=resolve(fileURLToPath(new URL("../..",import.meta.url)));
const selected=[
  {id:"impacts/parry",options:{palette:["#142636","#29465b","#517c93","#8bb1c5","#b8d7e3","#e5f7ff","#ffffff"],seed:11}},
  {id:"melee/sword-slash",options:{}},
  {id:"ice/ice-shatter",options:{}},
];
for(const effect of selected){
  const result=spawnSync(process.execPath,["tools/vendor/pixelfx/tools/render.mjs",effect.id,"--sheet","--no-actor","--fps","24","--bg","none","--opts",JSON.stringify(effect.options),"--out","assets/got-book-one/prologue/art/pixelfx"],{cwd:root,stdio:"inherit"});
  if(result.status!==0)process.exit(result.status??1);
}
writeFileSync(resolve(root,"assets/got-book-one/prologue/references/pixelfx-source.json"),JSON.stringify({
  repository:"https://github.com/patch-gg/pixelfx",gallery:"https://patch-gg.github.io/pixelfx/",commit:"a84159688af3ca37a4be05a0d422b94451b2e24e",version:"0.3.0",license:"MIT",selected,fps:24,
  use:"Exported transparent effect sheets, no stock actors or Patch Pixel font. Ice shatter playback begins after the block bursts, to use only fragments. Parry is recolored to cold steel.",
  source:"tools/vendor/pixelfx",rebuild:"node tools/character-art/export_prologue_fx.mjs"
},null,2)+"\n");
