import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import {browserExecutable, chromeMode} from './browser.mjs';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const composition = await selectComposition({serveUrl, id: process.argv[3] ?? 'Thumb', browserExecutable, chromeMode});
await renderStill({composition, serveUrl, output: process.argv[2], browserExecutable, chromeMode, imageFormat: 'jpeg', jpegQuality: 92});
console.log('ok');
