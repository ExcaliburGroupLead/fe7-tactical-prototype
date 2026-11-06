#!/usr/bin/env node
// Inspection-only display composite. Source sprite files are never changed.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
let pkg;try{pkg=require.resolve('pngjs');}catch{pkg=require.resolve(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs'));}
const {PNG}=require(pkg);
if(!process.argv[2]||!process.argv[3])throw Error('Usage: node preview_alpha.mjs <source.png> <new-preview.png>');
const source=PNG.sync.read(fs.readFileSync(process.argv[2]));
const scale=4,out={width:source.width*scale,height:source.height*scale,data:Buffer.alloc(source.width*source.height*scale*scale*4)};
for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){
 const sx=Math.floor(x/scale),sy=Math.floor(y/scale),si=(sy*source.width+sx)*4,oi=(y*out.width+x)*4;
 const bg=((Math.floor(sx/8)+Math.floor(sy/8))%2)?216:240,a=source.data[si+3]/255;
 for(let c=0;c<3;c++)out.data[oi+c]=Math.round(source.data[si+c]*a+bg*(1-a));
 out.data[oi+3]=255;
}
fs.writeFileSync(process.argv[3],PNG.sync.write(out,{colorType:6,inputColorType:6,bitDepth:8,filterType:0}),{flag:'wx'});
console.log(JSON.stringify({source:process.argv[2],preview:process.argv[3],scale,alpha_composite:'straight alpha over opaque checker; diagnostic only; assets unchanged'}));
