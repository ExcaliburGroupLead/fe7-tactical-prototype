#!/usr/bin/env node
// Packs existing native pixels only; no resampling or art changes.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let pkg;try{pkg=require.resolve('pngjs');}catch{pkg=require.resolve(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs'));}
const {PNG}=require(pkg),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const assert=(v,m)=>{if(!v)throw Error(m);},rel=(base,p)=>path.relative(base,p).split(path.sep).join('/');
assert(process.argv[2],'Usage: node pack_native_roster.mjs <roster.json> [--check]');
const rosterPath=path.resolve(process.argv[2]),base=path.dirname(rosterPath),outDir=path.join(base,'native'),rosterBytes=fs.readFileSync(rosterPath),roster=JSON.parse(rosterBytes);
assert(roster.schema==='got-pixel-sprite-roster.v1','Unsupported roster');
assert(new Set(roster.entries.map(e=>e.id)).size===roster.entries.length,'Duplicate roster IDs');
const missing=roster.entries.filter(e=>!fs.existsSync(path.resolve(e.native_path))).map(e=>e.id);
if(process.argv.includes('--check')){console.log(JSON.stringify({expected:roster.entries.length,saved:roster.entries.length-missing.length,missing},null,2));process.exit(0);}
assert(missing.length===0,`Cannot publish complete atlas: ${missing.length} missing: ${missing.join(', ')}`);
const reports=fs.readdirSync(outDir).filter(n=>n.endsWith('-extraction-report.json')).sort().reverse().map(n=>({filename:n,data:JSON.parse(fs.readFileSync(path.join(outDir,n)))}));
const notesPath=path.join(base,'review/native-quality-notes.json');
const notes=fs.existsSync(notesPath)?JSON.parse(fs.readFileSync(notesPath)): {entries:[]};
const cols=12,w=64,h=64,rows=Math.ceil(roster.entries.length/cols);
const atlas={width:cols*w,height:rows*h,data:Buffer.alloc(cols*w*rows*h*4)},frames={},entries=[],nativeImages=[];
const verifiedMasters=new Map();
for(let i=0;i<roster.entries.length;i++){
 const item=roster.entries[i],filename=path.resolve(item.native_path),bytes=fs.readFileSync(filename),sha=hash(bytes),image=PNG.sync.read(bytes);
 assert(image.width===w&&image.height===h,`Wrong dimensions: ${item.id}`);
 assert(bytes[24]===8&&bytes[25]===6,`Expected RGBA8: ${item.id}`);
 let transparent=0,visible=0,partial=0;
 for(let p=3;p<image.data.length;p+=4){const a=image.data[p];if(a===0)transparent++;else {visible++;if(a!==255)partial++;}}
 assert(transparent>0&&visible>0,`Not a nonempty transparent sprite: ${item.id}`);
 let matched;
 for(const report of reports){const sprite=report.data.sprites.find(s=>s.id===item.id&&s.sha256===sha);if(sprite){matched={...report,sprite};break;}}
 assert(matched,`No matching extraction provenance: ${item.id}`);
 const masterPath=path.resolve(outDir,matched.data.source.path);
 if(!verifiedMasters.has(masterPath)){assert(fs.existsSync(masterPath),'Master missing');const m=hash(fs.readFileSync(masterPath));assert(m===matched.data.source.sha256,'Master hash changed');verifiedMasters.set(masterPath,m);}
 const x=(i%cols)*w,y=Math.floor(i/cols)*h;
 for(let row=0;row<h;row++)image.data.copy(atlas.data,((y+row)*atlas.width+x)*4,row*w*4,(row+1)*w*4);
 frames[item.id]={frame:{x,y,w,h},rotated:false,trimmed:false,spriteSourceSize:{x:0,y:0,w,h},sourceSize:{w,h},pivot:{x:.5,y:.9375}};
 const quality=notes.entries.filter(n=>n.ids.includes(item.id)).map(n=>({severity:n.severity,note:n.note}));
 entries.push({id:item.id,name:item.name,group_key:item.group_key,kind:item.kind,native_path:`${item.id}.png`,sha256:sha,decoded_rgba_sha256:hash(image.data),
  frame:frames[item.id].frame,anchor_px:[32,60],alpha:{transparent_pixels:transparent,visible_pixels:visible,partial_alpha_pixels:partial},
  source_master:rel(outDir,masterPath),source_master_sha256:matched.data.source.sha256,extraction_report:matched.filename,
  source_rect_xyxy:matched.sprite.source_rect_xyxy,source_regions_xyxy:matched.sprite.source_regions_xyxy||[matched.sprite.source_rect_xyxy],
  source_anchor:matched.sprite.source_anchor,sampling_scale:matched.sprite.sampling_scale||matched.data.processing.scale,
  scale_reason:matched.sprite.scale_reason||'Shared master scale.',reference_model:item.source_model_path,reference_details:item.source_details_path,
  review_status:'pending_sprite_review',quality_notes:quality});
 nativeImages.push(image);
}
const atlasBytes=PNG.sync.write(atlas,{colorType:6,inputColorType:6,bitDepth:8,filterType:0,deflateLevel:9}),decoded=PNG.sync.read(atlasBytes);
for(let i=0;i<entries.length;i++){const f=entries[i].frame;for(let row=0;row<h;row++)assert(decoded.data.subarray(((f.y+row)*atlas.width+f.x)*4,((f.y+row)*atlas.width+f.x+w)*4).equals(nativeImages[i].data.subarray(row*w*4,(row+1)*w*4)),`Atlas pixel mismatch: ${entries[i].id}`);}
const atlasJson={frames,meta:{app:'local generated-art native atlas packer',version:1,image:'atlas.png',format:'RGBA8888',size:{w:atlas.width,h:atlas.height},scale:'1'}};
const manifest={schema:'got-native-sprite-manifest.v1',status:'all_roster_assets_saved_pending_sprite_review',roster:'../roster.json',roster_sha256:hash(rosterBytes),
 counts:{expected:roster.entries.length,saved:entries.length,unique_ids:frames?Object.keys(frames).length:0,masters:verifiedMasters.size},
 native_format:{width:64,height:64,mode:'RGBA8',anchor_px:[32,60],pose:'static',animation:false},
 atlas:{image:'atlas.png',json:'atlas.json',sha256:hash(atlasBytes),width:atlas.width,height:atlas.height,roundtrip_verified:true},
 processing:'Existing 64x64 RGBA pixels copied into an unrotated atlas. Native sprites were sampled from built-in-generated masters with recorded scales/regions; no redraw or palette quantization.',
 limitations:['Native extraction is lossy nearest-neighbor sampling, not lossless grid recovery.','Partial alpha is preserved; no binary-alpha or palette-lock claim.','Technical validation does not approve identity, anatomy, thin weapon readability, animation, or gameplay integration.'],entries};
for(const name of ['atlas.png','atlas.json','manifest.json'])assert(!fs.existsSync(path.join(outDir,name)),`Refusing overwrite ${name}`);
fs.writeFileSync(path.join(outDir,'atlas.png'),atlasBytes,{flag:'wx'});
fs.writeFileSync(path.join(outDir,'atlas.json'),JSON.stringify(atlasJson,null,2)+'\n',{flag:'wx'});
fs.writeFileSync(path.join(outDir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:manifest.status,count:entries.length,atlas:[atlas.width,atlas.height],roundtrip_pixels:entries.length*w*h,files:['atlas.png','atlas.json','manifest.json']},null,2));
