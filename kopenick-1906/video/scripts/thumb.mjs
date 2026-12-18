import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const composition = await selectComposition({serveUrl, id: process.argv[3] ?? 'Thumb', browserExecutable});
await renderStill({composition, serveUrl, output: process.argv[2], browserExecutable, imageFormat: 'jpeg', jpegQuality: 92});
console.log('ok');
