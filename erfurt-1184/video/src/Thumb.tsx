import React from 'react';
import {AbsoluteFill} from 'remotion';
import {staticFile, continueRender, delayRender} from 'remotion';
import {Paper, Grain, Vignette, Grade} from './lib/fx';
import {Hall} from './scenes/Hall';
const frak = 'Frak', osw = 'OswaldL';
const h = delayRender('fonts');
Promise.all([new FontFace(frak, `url(${staticFile('fonts/frak.woff2')})`).load(), new FontFace(osw, `url(${staticFile('fonts/oswald.woff2')})`, {weight: '200 700'}).load()])
  .then((fs) => { fs.forEach((f) => (document as any).fonts.add(f)); continueRender(h); });
const stroke = (w: number, c: string) => [...Array(16)].map((_, i) => { const a = (i / 16) * Math.PI * 2; return `${(Math.cos(a) * w).toFixed(1)}px ${(Math.sin(a) * w).toFixed(1)}px 0 ${c}`; }).join(',');
export const Thumb: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4'}}>
    <div style={{position: 'absolute', width: 1920, height: 1080, transform: 'scale(0.6667)', transformOrigin: '0 0'}}>
      <Paper />
      <Hall labels={false} T={100.35} keys={[{t: 0, x: -200, y: -300, z: 1.08, r: 3}]} />
      <Grade color="#d3dade" op={0.35} />
      <Grain />
      <Vignette op={0.6} />
    </div>
    <div style={{position: 'absolute', left: 36, top: 18, fontFamily: frak, fontSize: 170, color: '#A3302A', textShadow: stroke(5, '#1E1712') + ', 0 8px 18px rgba(0,0,0,0.45)'}}>1184</div>
    <div style={{position: 'absolute', left: 44, bottom: 30, fontFamily: osw, fontWeight: 700, fontSize: 74, lineHeight: 1.0, color: '#EDE0C4', textShadow: stroke(5, '#1E1712'), letterSpacing: 1}}>THE FLOOR<br />GAVE WAY</div>
  </AbsoluteFill>
);
