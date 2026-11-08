import { mkdir, readdir, readFile, writeFile, copyFile, unlink } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

// Preparation only: no network, credentials, Site registration or publication.
const source = resolve('dist/got-visual');
const destination = resolve('dist/got-visual-preview');
const files = ['got-visual.html', ...(await readdir(join(source, 'assets'))).map(name => `assets/${name}`)];
if (files.length !== 3 || !files.some(f => /^assets\/got-visual-[\w-]+\.js$/.test(f)) || !files.some(f => /^assets\/got-visual-[\w-]+\.css$/.test(f))) {
  throw new Error('Unexpected visual-build inventory; review assets before preparing a hosted copy.');
}
await mkdir(join(destination, 'assets'), { recursive: true });
// Refuse unexpected output. Replace only prior generated JS/CSS files.
const existing = (await readdir(destination)).filter(f => !['index.html','assets'].includes(f));
const staleAssets = (await readdir(join(destination,'assets'))).filter(f=>!files.includes(`assets/${f}`));
if (existing.length || staleAssets.some(f=>!/^got-visual-[\w-]+\.(js|css)$/.test(f))) throw new Error('Preview directory contains unexpected files; use a fresh directory.');
for (const file of staleAssets) await unlink(join(destination,'assets',file));
const receipt = [];
for (const file of files) {
  const target = file === 'got-visual.html' ? 'index.html' : file;
  if (file === 'got-visual.html') {
    let html = await readFile(join(source, file), 'utf8');
    // Robots metadata is not access control; owner-private hosting is still required.
    html = html.replace('<head>', '<head><meta name="robots" content="noindex,nofollow">');
    await writeFile(join(destination,target), html);
  } else await copyFile(join(source,file),join(destination,target));
  const bytes = await readFile(join(destination,target));
  receipt.push({path:target,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
const report = { sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  published:false, files:receipt, totalBytes:receipt.reduce((n,f)=>n+f.bytes,0),
  excluded:['Git history','ROM/reference inputs','campaign saves','source galleries','provider credentials'],
  note:'Local static preparation only. Selected sprite PNG bytes are embedded in JS; hosting uploads those assets. No authentication is implemented in this folder; enforce owner-private hosting.' };
await writeFile(resolve('dist/got-visual-preview-receipt.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({destination,...report},null,2));
