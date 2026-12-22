// Writes audio/cues.json for the sound mix (scene cuts, punch-in hits and whip pans of every shot) straight from the
// scene file, so mix.py never guesses frames. Run after any change to scenes or camera keys, then python3 audio/mix.py.
//   node scripts/cues.mjs [src/Onoda.tsx]
// The scene module must export SCENES and a *_FRAMES total. Browser-only font calls are stubbed for Node.
import {build} from 'esbuild';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {pathToFileURL} from 'url';
const src = path.resolve(process.argv[2] ?? 'src/Onoda.tsx');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cues-'));
fs.writeFileSync(path.join(tmp, 'shim.js'), 'globalThis.FontFace = class { load() { return Promise.resolve(this); } };\nglobalThis.document = {fonts: {add() {}}};\n');
fs.writeFileSync(path.join(tmp, 'entry.tsx'), `import * as M from ${JSON.stringify(src)};
const total = Object.entries(M).find(([k]) => k.endsWith('_FRAMES'))?.[1];
const scenes = (M as any).SCENES.map((s: any) => ({a: s.a, b: s.b, shots: s.shots.map((h: any) => ({a: h.a, hits: (h.hits || []).map((x: any) => x.f), whips: h.keys.filter((k: any) => k.ease === 'whip').map((k: any) => k.f)}))}));
export default {frames: total, scenes};
`);
const out = path.join(tmp, 'e.mjs');
await build({entryPoints: [path.join(tmp, 'entry.tsx')], bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', inject: [path.join(tmp, 'shim.js')], loader: {'.png': 'empty'}, outfile: out, logLevel: 'error', nodePaths: [path.resolve('node_modules')]});
const data = (await import(pathToFileURL(out).href)).default;
fs.writeFileSync('audio/cues.json', JSON.stringify(data));
console.log(`audio/cues.json: ${data.scenes.length} scenes, ${data.frames} frames`);
