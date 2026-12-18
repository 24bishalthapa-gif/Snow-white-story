// usage: node scripts/still.mjs <CompId> <outPrefix> <frames comma list> [scale]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const [id, out, frames, scale = '0.5'] = process.argv.slice(2);
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const composition = await selectComposition({serveUrl, id, browserExecutable});
for (const f of frames.split(',').map(Number)) {
  const t0 = Date.now();
  await renderStill({composition, serveUrl, frame: f, output: `${out}${String(f).padStart(5, '0')}.png`, scale: Number(scale), browserExecutable});
  console.log('frame', f, Date.now() - t0, 'ms');
}
