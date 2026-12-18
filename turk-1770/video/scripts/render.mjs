// usage: node scripts/render.mjs <CompId> <out.mp4> [from-to] [concurrency]
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const [id, out, range, conc = '4'] = process.argv.slice(2);
import {browserExecutable, chromeMode} from './browser.mjs';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const composition = await selectComposition({serveUrl, id, browserExecutable, chromeMode});
const frameRange = range && range !== 'all' ? range.split('-').map(Number) : null;
const t0 = Date.now(); let last = 0;
await renderMedia({composition, serveUrl, codec: 'h264', crf: 17, outputLocation: out, muted: true, frameRange, browserExecutable, chromeMode,
  concurrency: Number(conc), timeoutInMilliseconds: 240000,
  onProgress: ({renderedFrames}) => { if (renderedFrames - last >= 200) { last = renderedFrames; console.log(`frames ${renderedFrames} ${((Date.now() - t0) / 1000).toFixed(0)}s`); } }});
console.log('done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
