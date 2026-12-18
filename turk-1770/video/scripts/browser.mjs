// Finds a Chrome to render with: CHROME env, the cloud session's copy, or an installed browser. undefined = let Remotion fetch its own.
import fs from 'node:fs';
const c = [process.env.CHROME,
  ...(fs.existsSync('/opt/pw-browsers') ? fs.readdirSync('/opt/pw-browsers').filter((d) => d.startsWith('chromium_headless_shell')).map((d) => `/opt/pw-browsers/${d}/chrome-headless-shell-linux64/chrome-headless-shell`) : []),
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
export const browserExecutable = c.find((p) => p && fs.existsSync(p));
export const chromeMode = browserExecutable && !browserExecutable.includes('headless') ? 'chrome-for-testing' : 'headless-shell';
