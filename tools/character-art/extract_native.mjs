#!/usr/bin/env node
// Deterministic format conversion of generated RGBA art. Never redraws or quantizes.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let pngPath;
try { pngPath = require.resolve('pngjs'); }
catch {
  pngPath = require.resolve(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs'));
}
const { PNG } = require(pngPath);
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const invariant = (value, message) => { if (!value) throw Error(message); };
const relative = (base, target) => path.relative(base, target).split(path.sep).join('/');
const readPng = filename => {
  const bytes = fs.readFileSync(filename);
  invariant(bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])), 'PNG signature required');
  invariant(bytes[24] === 8 && bytes[25] === 6 && bytes[28] === 0, 'Only noninterlaced 8-bit RGBA PNG inputs are accepted');
  const image = PNG.sync.read(bytes, { skipRescale: true });
  return { ...image, bytes, sha256: hash(bytes) };
};
const pngBuffer = image => PNG.sync.write(image, { colorType: 6, inputColorType: 6, bitDepth: 8, filterType: 0, deflateLevel: 9 });
const rgbaStats = image => {
  let zero = 0, partial = 0, opaque = 0, min = 255, max = 0;
  const colors = new Set();
  for (let i = 0; i < image.data.length; i += 4) {
    const a = image.data[i + 3]; min = Math.min(min, a); max = Math.max(max, a);
    if (!a) zero++; else {
      if (a === 255) opaque++; else partial++;
      colors.add(`${image.data[i]},${image.data[i+1]},${image.data[i+2]},${a}`);
    }
  }
  return { transparent_pixels: zero, partial_alpha_pixels: partial, opaque_pixels: opaque,
    alpha_min: min, alpha_max: max, binary_alpha: partial === 0, visible_rgba_color_count: colors.size };
};
const bounds = (image, rect) => {
  let x0 = rect[2], y0 = rect[3], x1 = rect[0], y1 = rect[1], count = 0, boundary = 0;
  for (let y = rect[1]; y < rect[3]; y++) for (let x = rect[0]; x < rect[2]; x++) {
    if (image.data[(y * image.width + x) * 4 + 3] === 0) continue;
    count++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
    if (x === rect[0] || x === rect[2]-1 || y === rect[1] || y === rect[3]-1) boundary++;
  }
  return { bbox_xyxy: count ? [x0,y0,x1,y1] : null, visible_pixels: count, nonzero_alpha_on_rect_boundary: boundary };
};

const configFile = path.resolve(process.argv[2] || '');
invariant(process.argv[2], 'Usage: node tools/character-art/extract_native.mjs <config.json>');
const configBytes = fs.readFileSync(configFile);
const config = JSON.parse(configBytes);
invariant(config.schema === 'generated-native-extraction.v1', 'Unsupported extraction config schema');
const base = path.dirname(configFile);
const masterPath = path.resolve(base, config.master);
const outputDir = path.resolve(base, config.output_dir);
const master = readPng(masterPath);
if (config.master_sha256) invariant(master.sha256 === config.master_sha256, 'Source master hash changed');
const [width,height] = config.canvas;
const [anchorX,anchorY] = config.anchor;
const scale = config.scale.numerator / config.scale.denominator;
invariant([width,height].every(v => Number.isInteger(v) && v > 0), 'Invalid canvas');
invariant(Number.isFinite(scale) && scale > 0 && scale <= 1, 'Expected positive reduction scale');
invariant(anchorX >= 0 && anchorX <= width && anchorY >= 0 && anchorY <= height, 'Anchor outside output');
const ids = new Set();
const regionsFor = entry => entry.source_regions || [entry.source_rect];
const overlaps = (a,b) => Math.max(a[0],b[0]) < Math.min(a[2],b[2]) && Math.max(a[1],b[1]) < Math.min(a[3],b[3]);
for (const entry of config.entries) {
  invariant(/^[a-z0-9_]+$/.test(entry.id) && !ids.has(entry.id), 'Unsafe or duplicate sprite ID'); ids.add(entry.id);
  const r = entry.source_rect;
  invariant(r.length === 4 && r.every(Number.isInteger) && r[0] >= 0 && r[1] >= 0 && r[2] <= master.width && r[3] <= master.height && r[0] < r[2] && r[1] < r[3], 'Invalid source rectangle');
  const regions=regionsFor(entry);
  if(entry.source_regions) invariant(typeof entry.region_reason==='string' && entry.region_reason.length>0,'Subregions require an explicit extraction reason');
  for(const box of regions) invariant(box.length===4&&box.every(Number.isInteger)&&box[0]>=r[0]&&box[1]>=r[1]&&box[2]<=r[2]&&box[3]<=r[3]&&box[0]<box[2]&&box[1]<box[3],'Subregion must be inside source rectangle');
  for(let i=0;i<regions.length;i++)for(let j=i+1;j<regions.length;j++)invariant(!overlaps(regions[i],regions[j]),'Subregions must not overlap');
}
for (let i=0;i<config.entries.length;i++) for (let j=i+1;j<config.entries.length;j++) {
  for(const a of regionsFor(config.entries[i]))for(const b of regionsFor(config.entries[j])) invariant(!overlaps(a,b),'Selected source regions must not overlap');
}
const files = new Map();
const add = (name, bytes) => { invariant(!files.has(name), 'Duplicate output filename'); files.set(name, bytes); };
const images = [];
const records = [];
for (const entry of config.entries) {
  const regions=regionsFor(entry), scans=regions.map(r=>bounds(master,r)).filter(s=>s.bbox_xyxy);
  const scan={bbox_xyxy:scans.length?[Math.min(...scans.map(s=>s.bbox_xyxy[0])),Math.min(...scans.map(s=>s.bbox_xyxy[1])),Math.max(...scans.map(s=>s.bbox_xyxy[2])),Math.max(...scans.map(s=>s.bbox_xyxy[3]))]:null,
    visible_pixels:scans.reduce((sum,s)=>sum+s.visible_pixels,0),nonzero_alpha_on_rect_boundary:scans.reduce((sum,s)=>sum+s.nonzero_alpha_on_rect_boundary,0)};
  invariant(scan.bbox_xyxy, `Empty region: ${entry.id}`);
  const box = scan.bbox_xyxy;
  const entryScaleSpec = entry.scale || config.scale;
  const entryScale = entryScaleSpec.numerator / entryScaleSpec.denominator;
  invariant(Number.isFinite(entryScale) && entryScale > 0 && entryScale <= 1, `Invalid scale for ${entry.id}`);
  if (entry.scale) invariant(typeof entry.scale_reason === 'string' && entry.scale_reason.length > 0, 'Per-entry scale requires a documented layout-normalization reason');
  const sourceAnchor = entry.source_anchor || [(box[0]+box[2])/2, box[3]];
  const target = { width,height,data:Buffer.alloc(width*height*4) };
  const sourceSamples = new Set();
  let visibleSamples = 0;
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    // Each output pixel centre selects exactly one unmodified source RGBA tuple.
    const sx = Math.floor(sourceAnchor[0] + (x + 0.5 - anchorX) / entryScale);
    const sy = Math.floor(sourceAnchor[1] + (y + 0.5 - anchorY) / entryScale);
    if (!regions.some(r=>sx>=r[0]&&sx<r[2]&&sy>=r[1]&&sy<r[3])) continue;
    const from=(sy*master.width+sx)*4,to=(y*width+x)*4;
    master.data.copy(target.data,to,from,from+4);
    if (master.data[from+3]) { sourceSamples.add(sy*master.width+sx); visibleSamples++; }
  }
  const nativeBox = bounds(target,[0,0,width,height]);
  invariant(nativeBox.visible_pixels > 0, `Sampling erased ${entry.id}`);
  invariant(nativeBox.nonzero_alpha_on_rect_boundary === 0, `Native sprite touches canvas border: ${entry.id}`);
  const bytes = pngBuffer(target);
  const decoded = PNG.sync.read(bytes);
  invariant(decoded.width === width && decoded.height === height && decoded.data.equals(target.data), 'Native PNG pixel roundtrip failed');
  add(`${entry.id}.png`,bytes);images.push(target);
  records.push({ id:entry.id, file:`${entry.id}.png`, sha256:hash(bytes), decoded_rgba_sha256:hash(target.data),
    source_rect_xyxy:entry.source_rect, source_alpha_bbox_xyxy:box, source_anchor:sourceAnchor,
    source_regions_xyxy:regions, region_reason:entry.region_reason || 'One explicit source rectangle.',
    sampling_scale:{...entryScaleSpec,value:entryScale}, scale_reason:entry.scale_reason || 'Shared master scale preserves source-relative character heights.',
    anchor_method:entry.source_anchor ? 'explicit source anchor' : 'alpha>0 bbox bottom-center; includes all faint alpha pixels inside rectangle',
    source_nonzero_alpha_on_rect_boundary:scan.nonzero_alpha_on_rect_boundary,
    source_visible_pixels:scan.visible_pixels, sampled_visible_source_pixels:sourceSamples.size,
    source_visible_pixels_not_sampled:scan.visible_pixels-sourceSamples.size,
    native_alpha_bbox_xyxy:nativeBox.bbox_xyxy, output_anchor:[anchorX,anchorY],
    output_visible_samples:visibleSamples, alpha:rgbaStats(target), checks:{canvas_64:width===64&&height===64,nonempty:true,border_clear:true,exact_source_rgba_sampling:true,png_roundtrip:true},
    warnings:scan.nonzero_alpha_on_rect_boundary ? ['Source rectangle boundary intersects nonzero alpha; preserve ROI and review possible faint fringe cutoff.'] : [],
    status:'sprite_visual_review_pending' });
}
const columns=config.atlas_columns || 3, rows=Math.ceil(images.length/columns);
const atlas={width:columns*width,height:rows*height,data:Buffer.alloc(columns*width*rows*height*4)};
const atlasFrames={};
for (let i=0;i<images.length;i++) {
  const x=(i%columns)*width,y=Math.floor(i/columns)*height;
  for(let row=0;row<height;row++) images[i].data.copy(atlas.data,((y+row)*atlas.width+x)*4,row*width*4,(row+1)*width*4);
  atlasFrames[records[i].id]={frame:{x,y,w:width,h:height},rotated:false,trimmed:false,
    spriteSourceSize:{x:0,y:0,w:width,h:height},sourceSize:{w:width,h:height},pivot:{x:anchorX/width,y:anchorY/height}};
}
const atlasBytes=pngBuffer(atlas), atlasDecoded=PNG.sync.read(atlasBytes);
for(let i=0;i<images.length;i++) {
  const f=atlasFrames[records[i].id].frame;
  for(let y=0;y<height;y++) invariant(atlasDecoded.data.subarray(((f.y+y)*atlas.width+f.x)*4,((f.y+y)*atlas.width+f.x+width)*4).equals(images[i].data.subarray(y*width*4,(y+1)*width*4)), 'Atlas frame pixel roundtrip failed');
}
const atlasName=`${config.id}-atlas.png`;
add(atlasName,atlasBytes);
add(`${config.id}-atlas.json`,Buffer.from(JSON.stringify({frames:atlasFrames,meta:{app:'deterministic generated-art extraction',version:1,image:atlasName,format:'RGBA8888',size:{w:atlas.width,h:atlas.height},scale:'1'}},null,2)+'\n'));
const zoom=4;
const preview={width:atlas.width*zoom,height:atlas.height*zoom,data:Buffer.alloc(atlas.width*atlas.height*zoom*zoom*4)};
for(let y=0;y<preview.height;y++) for(let x=0;x<preview.width;x++) {
  const from=(Math.floor(y/zoom)*atlas.width+Math.floor(x/zoom))*4;
  atlas.data.copy(preview.data,(y*preview.width+x)*4,from,from+4);
}
add(`${config.id}-preview-4x.png`,pngBuffer(preview));
const report={schema:'generated-native-extraction-report.v1',status:'technical_checks_passed_visual_review_pending',
  scope:'Deterministic crop, nearest-neighbor sampling, transparent padding and unrotated atlas packing only. No redraw, palette conversion, alpha threshold, component cleanup, or invented character pixels.',
  lossy_notice:'Reduction discards source detail. This is not lossless recovery of a native pixel grid; partial alpha values are preserved at selected source pixels.',
  source:{path:relative(outputDir,masterPath),sha256:master.sha256,size:[master.width,master.height],alpha:rgbaStats(master)},
  processing:{runtime:process.version,decoder:pngPath,decoder_version:require(path.join(path.dirname(pngPath),'../package.json')).version,
    script_sha256:hash(fs.readFileSync(fileURLToPath(import.meta.url))),config:relative(outputDir,configFile),config_sha256:hash(configBytes),
    scale:{...config.scale,value:scale},canvas:[width,height],anchor:[anchorX,anchorY],sampling:'floor(source_anchor + (output_pixel_index + 0.5 - output_anchor) / scale)',alpha:'preserve exact RGBA source tuple; transparent padding is [0,0,0,0]'},
  atlas:{file:atlasName,sha256:hash(atlasBytes),size:[atlas.width,atlas.height],frames:images.length,roundtrip:'all decoded frame RGBA arrays exactly equal individual native PNGs'},
  preview:{file:`${config.id}-preview-4x.png`,scale:4,method:'exact integer pixel repetition'},sprites:records};
add(`${config.id}-extraction-report.json`,Buffer.from(JSON.stringify(report,null,2)+'\n'));
fs.mkdirSync(outputDir,{recursive:true});
for(const name of files.keys()) invariant(!fs.existsSync(path.join(outputDir,name)),`Refusing overwrite: ${name}`);
for(const [name,bytes] of files) fs.writeFileSync(path.join(outputDir,name),bytes,{flag:'wx'});
console.log(JSON.stringify({status:report.status,output:outputDir,sprites:records.map(r=>({id:r.id,bbox:r.native_alpha_bbox_xyxy,partial:r.alpha.partial_alpha_pixels,warnings:r.warnings})),atlas:atlasName,preview:report.preview.file,report:`${config.id}-extraction-report.json`},null,2));
