// YouTube thumbnails, rendered at 1920x1080 and scaled to 1280x720; Shorts cover at 1080x1920.
import React from 'react';
import {AbsoluteFill, staticFile, delayRender, continueRender} from 'remotion';
import {Paper, Grain, Vignette, Grade} from './lib/fx';
import {Puppet, LOOKS} from './lib/puppet';
import {rnd} from './lib/ink';
import {L} from './timing';
import {Hook, Hall} from './scenes/Kop';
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


// Four long-form options. Title carries "The Craziest Heist in German History"; the thumbnail stays to 1-2 words.
const Stamp: React.FC<{x: number; y: number; size: number; text: string; rot?: number}> = ({x, y, size, text, rot = -12}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg)`, border: `${size * 0.09}px solid ${RED}`, borderRadius: size * 0.12, padding: `0 ${size * 0.18}px`,
    fontFamily: 'Anton', fontSize: size, lineHeight: 1.12, color: RED, letterSpacing: 4, textTransform: 'uppercase', boxShadow: `0 0 0 ${size * 0.03}px ${CREAM}`, background: 'rgba(246,236,210,0.55)', opacity: 0.95}}>{text}</div>
);
const Glow: React.FC<{children: React.ReactNode; w?: number; h?: number}> = ({children, w = 1920, h = 1080}) => (
  <svg width={w} height={h} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 14px rgba(255,236,190,0.95)) drop-shadow(12px 14px 0 rgba(23,17,13,0.85))'}}>{children}</svg>
);
// 1: big captain, money bag, "FAKE CAPTAIN"
export const ThumbA: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg grade="#f3e2bd"><Hall T={L[21] + 1.5} /></Bg>
    <div style={{position: 'absolute', inset: 0, background: 'rgba(237,224,196,0.35)'}} />
    <Glow><Puppet id="t1c" x={1380} y={1660} s={5.2} flip L={LOOKS.captain} P={{ra: 35, re: 60, mouth: 3, hd: -4}} />
      <g transform="translate(1000 1000) scale(2.4)"><path d="M -34 0 L -40 -40 L -14 -64 L -20 -78 L 20 -78 L 14 -64 L 40 -40 L 34 0 Z" fill="#b89c6a" stroke="#17110D" strokeWidth={3} /><text x={0} y={-22} textAnchor="middle" fontFamily="Anton" fontSize={30} fill="#17110D">M</text></g></Glow>
    <Big x={60} y={60} size={260} rot={-3} color={YEL}>FAKE</Big>
    <Big x={70} y={360} size={260} rot={-3}>CAPTAIN</Big>
    <Circle cx={1400} cy={170} rx={250} ry={150} />
  </AbsoluteFill>
);
// 2: rubber stamp "FAKE" across the captain, soldiers saluting him
export const ThumbB: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg grade="#f3e2bd"><Hall T={L[21] + 1.5} /></Bg>
    <div style={{position: 'absolute', inset: 0, background: 'rgba(237,224,196,0.4)'}} />
    <Glow>
      {[0, 1].map((k) => <Puppet key={k} id={'t2s' + k} x={240 + k * 300} y={1250} s={2.6} L={k ? LOOKS.guardS : LOOKS.guard} P={{la: 160, le: 115, hd: -3}} />)}
      <Puppet id="t2c" x={1250} y={1700} s={5.0} flip L={LOOKS.captain} P={{ra: 80, re: 0, mouth: 3, hd: -4}} />
    </Glow>
    <Stamp x={1180} y={640} size={230} text="FAKE" />
    <Big x={60} y={50} size={150} rot={-3}>THEY <span style={{color: YEL}}>SALUTED</span></Big>
  </AbsoluteFill>
);
// 3: before / after: the shoemaker and the captain, "SAME MAN"
export const ThumbC: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg grade="#f3e2bd"><div /></Bg>
    <div style={{position: 'absolute', left: 955, top: 0, width: 10, height: 1080, background: INK}} />
    <Glow>
      <Puppet id="t3v" x={470} y={1480} s={4.0} L={LOOKS.voigt} P={{hd: 10, ra: 10, la: 10}} />
      <Puppet id="t3c" x={1450} y={1480} s={4.0} flip L={LOOKS.captain} P={{ra: 15, re: 30, mouth: 3, hd: -4}} />
    </Glow>
    <Arrow a={[700, 260]} c={[960, 140]} b={[1220, 300]} />
    <Big x={560} y={760} size={200} rot={-3} color={YEL}>SAME MAN</Big>
  </AbsoluteFill>
);
// 4: one man, a whole army saluting: "HE FOOLED THEM ALL"
export const ThumbD: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg grade="#f3e2bd"><div /></Bg>
    <Glow>
      <line x1={0} y1={1000} x2={1920} y2={1000} stroke={INK} strokeWidth={5} />
      {[...Array(9)].map((_, k) => <Puppet key={k} id={'t4s' + k} x={110 + k * 105} y={1000} s={1.5} flip L={k % 2 ? LOOKS.guard : LOOKS.guardS} P={{la: 160, le: 115, hd: -3}} />)}
      <Puppet id="t4c" x={1500} y={1400} s={4.4} flip L={LOOKS.captain} P={{ra: 35, re: 60, mouth: 3, hd: -6}} />
    </Glow>
    <Big x={60} y={50} size={210} rot={-3}>FOOLED</Big>
    <Big x={70} y={290} size={210} rot={-3} color={YEL}>AN ARMY</Big>
  </AbsoluteFill>
);
// Shorts cover: text and action inside the middle 1080x1350
export const ThumbShort: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Bg grade="#f3e2bd"><Hook T={6.2} /></Bg>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 900, background: 'linear-gradient(180deg, rgba(237,224,196,0.92) 60%, rgba(237,224,196,0) 100%)'}} />
    <Glow w={1080} h={1920}><Puppet id="tsc" x={780} y={2050} s={4.0} flip L={LOOKS.captain} P={{ra: 70, re: 10, mouth: 4, hd: -4}} /></Glow>
    <Big x={70} y={330} size={250} rot={-3} color={YEL}>FAKE</Big>
    <Big x={80} y={580} size={250} rot={-3}>CAPTAIN</Big>
  </AbsoluteFill>
);
