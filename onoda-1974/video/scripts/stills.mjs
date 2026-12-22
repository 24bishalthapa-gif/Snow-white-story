// usage: node scripts/stills.mjs <CompId> <outdir> <frame,frame,...>   (SCALE=0.5 default 0.5) — bundles once, renders many stills
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const [id, outdir, list] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: process.env.GL ?? 'swangle'};
const envVariables = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('REMOTION_')));
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const composition = await selectComposition({serveUrl, id, browserExecutable, chromiumOptions, envVariables});
for (const fr of list.split(',').map(Number)) {
  await renderStill({composition, serveUrl, output: path.join(outdir, `f${String(fr).padStart(5, '0')}.png`), frame: fr, browserExecutable, chromiumOptions, envVariables, scale: Number(process.env.SCALE ?? 0.5)});
  console.log('still', fr);
}
