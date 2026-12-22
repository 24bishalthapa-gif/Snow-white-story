// usage: node scripts/render.mjs <CompId> <out.mp4|out.png> [from-to|frame] [concurrency]   (SCALE=0.5 for a quick low-res preview)
// WebGL in the cloud's headless Chromium is software-only: gl 'swangle'. On a laptop with a GPU, try gl 'angle' (much faster).
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const [id, out, range, conc = '2'] = process.argv.slice(2);
import fs from 'fs';
// In the cloud: the preinstalled browser and software GL. On a laptop: Remotion's own browser and the graphics card.
const CLOUD = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browserExecutable = process.env.CHROME ?? (fs.existsSync(CLOUD) ? CLOUD : undefined);
const chromiumOptions = {gl: process.env.GL ?? (fs.existsSync(CLOUD) ? 'swangle' : 'angle')};
const envVariables = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('REMOTION_')));
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const composition = await selectComposition({serveUrl, id, browserExecutable, chromiumOptions, envVariables});
if (out.endsWith('.png')) { await renderStill({composition, serveUrl, output: out, frame: Number(range ?? 0), browserExecutable, chromiumOptions, envVariables, scale: Number(process.env.SCALE ?? 1)}); console.log('still'); process.exit(0); }
const frameRange = range && range !== 'all' ? range.split('-').map(Number) : null;
const t0 = Date.now();
await renderMedia({composition, serveUrl, codec: 'h264', crf: Number(process.env.CRF ?? 12), colorSpace: 'bt709', x264Preset: 'medium', outputLocation: out, muted: true, frameRange, browserExecutable, chromiumOptions, envVariables, concurrency: Number(conc), timeoutInMilliseconds: 240000, onProgress: ({renderedFrames, encodedFrames}) => { if (renderedFrames % 30 === 0 && renderedFrames !== encodedFrames) console.log('frames', renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }, scale: Number(process.env.SCALE ?? 1)});
console.log('done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
