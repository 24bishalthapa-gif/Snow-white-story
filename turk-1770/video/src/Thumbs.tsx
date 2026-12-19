// YouTube thumbnails for The Turk, rendered at 1920x1080 (scaled to 1280x720); Shorts cover at 1080x1920.
import React from 'react';
import {AbsoluteFill, staticFile, delayRender, continueRender} from 'remotion';
import {Paper, Grain, Vignette, Grade} from './lib/fx';
import {Puppet, LOOKS} from './lib/puppet';
import {rnd} from './lib/ink';
import {Stage, Layer} from './lib/cam';
import {TurkSet, Hall, Glow, CandleStick, MID, sq} from './scenes/turk';
import './lib/fonts';

const h = delayRender('thumb fonts');
Promise.all([new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`).load(), new FontFace('Marker', `url(${staticFile('fonts/marker.woff2')})`).load(),
  new FontFace('Frak', `url(${staticFile('fonts/frak.woff2')})`).load()])
  .then((fs) => { fs.forEach((f) => (document as any).fonts.add(f)); continueRender(h); });
const RED = '#E3241B', YEL = '#FFD23F', CREAM = '#F6ECD2', INK = '#17110D';
const Bg: React.FC<{children: React.ReactNode; grade?: string}> = ({children, grade = '#f0d9ad'}) => (
  <div style={{position: 'absolute', inset: 0, filter: 'saturate(1.4) contrast(1.15)'}}>
    <Paper />{children}<Grade color={grade} op={0.3} /><Grain op={0.8} /><Vignette op={0.7} />
  </div>
);
const Year: React.FC<{x: number; y: number; size: number; text?: string}> = ({x, y, size, text = '1770'}) => (
  <div style={{position: 'absolute', left: x, top: y, fontFamily: 'Frak', fontSize: size, color: RED, WebkitTextStroke: `${size * 0.07}px ${INK}`, paintOrder: 'stroke fill', transform: 'rotate(-4deg)'}}>{text}</div>
);
// chunky poster text: thick ink outline + hard offset shadow
const Big: React.FC<{children: React.ReactNode; x: number; y: number; size: number; rot?: number; color?: string; lh?: number}> = ({children, x, y, size, rot = -3, color = CREAM, lh = 0.92}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg)`, transformOrigin: '0 0', fontFamily: 'Anton', fontSize: size, lineHeight: lh, color,
    WebkitTextStroke: `${size * 0.11}px ${INK}`, paintOrder: 'stroke fill', textShadow: `${size * 0.05}px ${size * 0.06}px 0 ${INK}`, letterSpacing: 1, textTransform: 'uppercase', whiteSpace: 'nowrap'}}>{children}</div>
);
const Marker: React.FC<{children: React.ReactNode; x: number; y: number; size: number; rot?: number; color?: string}> = ({children, x, y, size, rot = -6, color = YEL}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg)`, fontFamily: 'Marker', fontSize: size, color, WebkitTextStroke: `${size * 0.09}px ${INK}`, paintOrder: 'stroke fill',
    textShadow: `3px 4px 0 ${INK}`, whiteSpace: 'nowrap'}}>{children}</div>
);
// a hand-drawn marker loop: not quite closed, slightly wobbly, drawn twice
const loop = (cx: number, cy: number, rx: number, ry: number, seed: number) => {
  const R = rnd(seed); const pts: string[] = [];
  for (let i = 0; i <= 46; i++) { const a = -2.2 + (i / 46) * Math.PI * 2.25; const w = 1 + (R() - 0.5) * 0.05; pts.push(`${(cx + Math.cos(a) * rx * w).toFixed(1)},${(cy + Math.sin(a) * ry * w).toFixed(1)}`); }
  return 'M ' + pts.join(' L ');
};
const Circle: React.FC<{cx: number; cy: number; rx: number; ry: number}> = ({cx, cy, rx, ry}) => (
  <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
    <path d={loop(cx, cy, rx, ry, 3)} stroke={INK} strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={loop(cx, cy, rx, ry, 3)} stroke={RED} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={loop(cx + 4, cy - 3, rx * 1.04, ry * 0.97, 9)} stroke={RED} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.85} />
  </svg>
);
const Arrow: React.FC<{a: [number, number]; c: [number, number]; b: [number, number]; color?: string}> = ({a, c, b, color = RED}) => {
  const ang = Math.atan2(b[1] - c[1], b[0] - c[0]), L = 34;
  const head = `M ${b[0] - Math.cos(ang - 0.5) * L} ${b[1] - Math.sin(ang - 0.5) * L} L ${b[0]} ${b[1]} L ${b[0] - Math.cos(ang + 0.5) * L} ${b[1] - Math.sin(ang + 0.5) * L}`;
  const d = `M ${a[0]} ${a[1]} Q ${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
      {[d, head].map((p, i) => <path key={'o' + i} d={p} stroke={INK} strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
      {[d, head].map((p, i) => <path key={'i' + i} d={p} stroke={color} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
};



const Scene: React.FC<{cam: {x: number; y: number; z: number}; children: React.ReactNode}> = ({cam, children}) => (
  <Stage cam={{...cam, r: 0}}><Layer d={0.6}><Hall id="th" /></Layer><Layer>{children}</Layer></Stage>
);
// A: the sweep, Napoleon aghast. "FAKE ROBOT"
export const ThumbA: React.FC = () => (
  <AbsoluteFill><Bg>
    <Scene cam={{x: -100, y: -200, z: 1.35}}>
      <TurkSet T={1} sweep={0.45} turk={{eyes: -1, glare: 1, sweepArm: 0.55}} />
      <Puppet id="tan" x={-600} y={300} s={2.2} L={LOOKS.napoleon} P={{mouth: 5, hd: -10, ra: 150, re: 40, la: 30, lean: -6}} />
    </Scene>
  </Bg>
    <Big x={1330} y={300} size={180} rot={-4} color={RED}>FAKE</Big>
    <Big x={1290} y={490} size={180} rot={-4}>ROBOT</Big>
  </AbsoluteFill>
);
// B: doors open, light through the clockwork. "WHO'S INSIDE?"
export const ThumbB: React.FC = () => (
  <AbsoluteFill><Bg grade="#f0c98d">
    <Scene cam={{x: 60, y: -110, z: 1.4}}>
      <TurkSet T={1} cab={{dL: 1, dR: 1, dB: 1, glow: 1}} turk={{eyes: 1, glare: 1}} />
    </Scene>
  </Bg>
    <Big x={60} y={60} size={170} rot={-4}>WHO'S</Big>
    <Big x={60} y={240} size={170} rot={-4} color={YEL}>INSIDE?</Big>
    <Circle cx={1080} cy={720} rx={290} ry={170} />
    <Year x={1560} y={60} size={120} />
  </AbsoluteFill>
);
// C: the cutaway, the hidden player by candlelight. "HIDDEN MAN"
export const ThumbC: React.FC = () => (
  <AbsoluteFill><Bg grade="#e9b978">
    <Scene cam={{x: 40, y: -110, z: 1.45}}>
      <TurkSet T={1} cab={{cut: 1, opX: 0.55, opLook: 1}} turk={{eyes: -1}} />
    </Scene>
  </Bg>
    <Big x={60} y={50} size={170} rot={-3} color={RED}>HIDDEN</Big>
    <Big x={60} y={230} size={170} rot={-3}>MAN</Big>
    <Circle cx={880} cy={790} rx={190} ry={190} />
    <Year x={1560} y={60} size={120} />
  </AbsoluteFill>
);
// D: the face, the candle. "CHESS HOAX"
export const ThumbD: React.FC = () => (
  <AbsoluteFill><Bg grade="#f0c98d">
    <Scene cam={{x: -200, y: -290, z: 1.9}}>
      <TurkSet T={1} turk={{eyes: -1, glare: 1}} />
      <g transform="translate(-240 -40)"><Glow x={0} y={-140} r={260} op={0.9} id="tdg" /><CandleStick t={1} s={1.4} id="tdc" /></g>
    </Scene>
  </Bg>
    <Big x={60} y={80} size={200} rot={-3}>CHESS</Big>
    <Big x={60} y={290} size={200} rot={-3} color={YEL}>HOAX</Big>
    <Year x={1600} y={60} size={120} />
  </AbsoluteFill>
);
// Shorts cover: text and action inside the middle 4:5 band (y 285..1635)
export const ThumbShort: React.FC = () => (
  <AbsoluteFill><Bg>
    <Scene cam={{x: -270, y: -60, z: 1.32}}>
      <TurkSet T={1} sweep={0.45} turk={{eyes: -1, glare: 1, sweepArm: 0.55}} />
      <Puppet id="tsn" x={-600} y={300} s={2.2} L={LOOKS.napoleon} P={{mouth: 5, hd: -10, ra: 150, re: 40, la: 30, lean: -6}} />
    </Scene>
  </Bg>
    <Big x={70} y={330} size={170} rot={-4}>NAPOLEON</Big>
    <Big x={110} y={510} size={170} rot={-4} color={RED}>CAUGHT</Big>
  </AbsoluteFill>
);

// Shorts cover v2: two big faces facing off over flying pieces, short text on top (all inside y 285..1635)
const Faceoff: React.FC<{cam: {x: number; y: number; z: number}; nx: number; id: string}> = ({cam, nx, id}) => (
  <Scene cam={cam}>
    <TurkSet T={1} sweep={0.45} turk={{eyes: -1, glare: 1, sweepArm: 0.55}} />
    <Puppet id={id} x={nx} y={300} s={2.2} L={LOOKS.napoleon} P={{mouth: 5, hd: -10, ra: 150, re: 40, la: 30, lean: -6}} />
  </Scene>
);
export const ShortA: React.FC<{cx?: number; cy?: number; z?: number; nx?: number}> = ({cx = -190, cy = -190, z = 1.75, nx = -340}) => (
  <AbsoluteFill><Bg>
    <Faceoff cam={{x: cx, y: cy, z}} nx={nx} id="sa" />
  </Bg>
    <Big x={120} y={250} size={250} rot={-5} color={RED}>CAUGHT!</Big>
    <Year x={760} y={1500} size={110} text="1809" />
  </AbsoluteFill>
);
export const ShortB: React.FC = () => (
  <AbsoluteFill><Bg>
    <Faceoff cam={{x: -190, y: -190, z: 1.75}} nx={-340} id="sb" />
  </Bg>
    <Big x={80} y={290} size={175} rot={-4}>NAPOLEON</Big>
    <Big x={130} y={470} size={175} rot={-4} color={RED}>CHEATED</Big>
  </AbsoluteFill>
);
export const ShortC: React.FC = () => (
  <AbsoluteFill><Bg>
    <Faceoff cam={{x: -190, y: -190, z: 1.75}} nx={-340} id="sc" />
  </Bg>
    <Big x={90} y={300} size={190} rot={-4}>HE TRIED</Big>
    <Big x={90} y={490} size={190} rot={-4} color={YEL}>TO CHEAT</Big>
  </AbsoluteFill>
);
