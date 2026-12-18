// Local copies of IM Fell English (a 17th-century printing type) for the labels.
import {staticFile, delayRender, continueRender} from 'remotion';
export const FELL = 'Fell', FELL_SC = 'FellSC';
const h = delayRender('label fonts');
Promise.all([
  new FontFace(FELL, `url(${staticFile('fonts/fell.woff2')})`, {style: 'normal'}).load(),
  new FontFace(FELL, `url(${staticFile('fonts/fell-italic.woff2')})`, {style: 'italic'}).load(),
  new FontFace(FELL_SC, `url(${staticFile('fonts/fell-sc.woff2')})`).load(),
]).then((fs) => { fs.forEach((f) => (document as any).fonts.add(f)); continueRender(h); }).catch((e) => { console.error(e); continueRender(h); });
