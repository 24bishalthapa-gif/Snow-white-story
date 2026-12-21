// Local fonts (headless Chrome can't fetch Google Fonts). Canvas lettering on cards waits for these.
import {staticFile, delayRender, continueRender} from 'remotion';
export const FONT = {caption: 'Anton', fell: 'Fell', fellSC: 'FellSC', frak: 'Frak'};
let ready = false;
const waiting: (() => void)[] = [];
export const fontsReady = () => ready;
export const onFontsReady = (cb: () => void) => (ready ? cb() : waiting.push(cb));
const h = delayRender('fonts');
Promise.all([
  new FontFace(FONT.caption, `url(${staticFile('fonts/anton.woff2')})`).load(),
  new FontFace(FONT.fell, `url(${staticFile('fonts/fell.woff2')})`).load(),
  new FontFace(FONT.fellSC, `url(${staticFile('fonts/fell-sc.woff2')})`).load(),
  new FontFace(FONT.frak, `url(${staticFile('fonts/frak.woff2')})`).load(),
]).then((fs) => { fs.forEach((f) => (document as any).fonts.add(f)); ready = true; waiting.splice(0).forEach((cb) => cb()); setTimeout(() => continueRender(h), 60); })
  .catch((e) => { console.error(e); ready = true; continueRender(h); });
