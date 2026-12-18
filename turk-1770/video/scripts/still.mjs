// usage: node scripts/still.mjs <CompId> <outPrefix> <frames comma list> [scale]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const [id, out, frames, scale = '0.5'] = process.argv.slice(2);
import {browserExecutable, chromeMode} from './browser.mjs';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const composition = await selectComposition({serveUrl, id, browserExecutable, chromeMode});
for (const f of frames.split(',').map(Number)) {
  const t0 = Date.now();
  await renderStill({composition, serveUrl, frame: f, output: `${out}${String(f).padStart(5, '0')}.png`, scale: Number(scale), browserExecutable, chromeMode});
  console.log('frame', f, Date.now() - t0, 'ms');
}
