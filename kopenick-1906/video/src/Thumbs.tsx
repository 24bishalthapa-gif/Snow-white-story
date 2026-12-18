// YouTube thumbnails, rendered at 1920x1080 and scaled to 1280x720; Shorts cover at 1080x1920.
import React from 'react';
import {AbsoluteFill, staticFile, delayRender, continueRender} from 'remotion';
import {Paper, Grain, Vignette, Grade} from './lib/fx';
import {Puppet, LOOKS} from './lib/puppet';
import {rnd} from './lib/ink';
import {L} from './timing';
import {Hook, Office, Hall} from './scenes/Kop';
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
const Year: React.FC<{x: number; y: number; size: number}> = ({x, y, size}) => (
  <div style={{position: 'absolute', left: x, top: y, fontFamily: 'Frak', fontSize: size, color: RED, WebkitTextStroke: `${size * 0.07}px ${INK}`, paintOrder: 'stroke fill', transform: 'rotate(-4deg)'}}>1906</div>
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


// A: the arrest in the mayor's office. "HE WASN'T A CAPTAIN"
export const ThumbA: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg><Office T={L[23] + 0.05} /></Bg>
    <Circle cx={500} cy={780} rx={150} ry={250} />
    <Big x={50} y={30} size={190} rot={-3}>HE WASN'T</Big>
    <Big x={70} y={230} size={190} rot={-3} color={YEL}>A CAPTAIN</Big>
    <Year x={60} y={860} size={120} />
  </AbsoluteFill>
);
// B: the captain walks off with the money bag. "FAKE CAPTAIN"
export const ThumbB: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg grade="#f3e2bd"><Hook T={6.2} /></Bg>
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(23,17,13,0) 50%, rgba(23,17,13,0.5) 100%)'}} />
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 12px rgba(255,236,190,0.9)) drop-shadow(10px 12px 0 rgba(23,17,13,0.85))'}}>
      <Puppet id="tbc" x={1520} y={1500} s={4.2} flip L={LOOKS.captain} P={{ra: 70, re: 10, mouth: 4, hd: -4}} />
    </svg>
    <Big x={50} y={40} size={230} rot={-3} color={YEL}>FAKE</Big>
    <Big x={60} y={290} size={230} rot={-3}>CAPTAIN</Big>
    <Year x={70} y={850} size={130} />
  </AbsoluteFill>
);
// C: guards on every door of the town hall. "HE ROBBED A TOWN HALL"
export const ThumbC: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg grade="#f3e2bd"><Hall T={L[21] + 1.5} /></Bg>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 520, background: 'linear-gradient(180deg, rgba(237,224,196,0.9) 55%, rgba(237,224,196,0) 100%)'}} />
    <Big x={50} y={30} size={180} rot={-3}>HE ROBBED</Big>
    <Big x={70} y={220} size={180} rot={-3}>A <span style={{color: YEL}}>TOWN HALL</span></Big>
    <Arrow a={[1500, 420]} c={[1480, 560]} b={[1000, 760]} />
  </AbsoluteFill>
);
// Shorts cover: text and action inside the middle 1080x1350
export const ThumbShort: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg grade="#f3e2bd"><Hook T={6.2} /></Bg>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 900, background: 'linear-gradient(180deg, rgba(237,224,196,0.92) 60%, rgba(237,224,196,0) 100%)'}} />
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 12px rgba(255,236,190,0.9)) drop-shadow(10px 12px 0 rgba(23,17,13,0.85))'}}>
      <Puppet id="tsc" x={780} y={2050} s={4.0} flip L={LOOKS.captain} P={{ra: 70, re: 10, mouth: 4, hd: -4}} />
    </svg>
    <Big x={70} y={330} size={250} rot={-3} color={YEL}>FAKE</Big>
    <Big x={80} y={580} size={250} rot={-3}>CAPTAIN</Big>
    <Year x={90} y={1430} size={140} />
  </AbsoluteFill>
);
