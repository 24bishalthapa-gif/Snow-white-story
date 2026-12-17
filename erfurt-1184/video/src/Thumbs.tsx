// YouTube thumbnails (1280x720), three versions for "Test & Compare".
import React from 'react';
import {AbsoluteFill, staticFile, delayRender, continueRender} from 'remotion';
import {Paper, Grain, Vignette, Grade} from './lib/fx';
import {Hall} from './scenes/Hall';
import {Key} from './lib/cam';
import {Puppet, LOOKS} from './lib/puppet';
import {C, rnd} from './lib/ink';

const h = delayRender('thumb fonts');
Promise.all([new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`).load(), new FontFace('Marker', `url(${staticFile('fonts/marker.woff2')})`).load(),
  new FontFace('Frak', `url(${staticFile('fonts/frak.woff2')})`).load()])
  .then((fs) => { fs.forEach((f) => (document as any).fonts.add(f)); continueRender(h); });

const RED = '#E3241B', YEL = '#FFD23F', CREAM = '#F6ECD2', INK = '#17110D';

const Scene: React.FC<{T: number; cam: Key; grade?: string; children?: React.ReactNode}> = ({T, cam, grade = '#d6dcdf', children}) => (
  <div style={{position: 'absolute', width: 1920, height: 1080, transform: 'scale(0.6667)', transformOrigin: '0 0', filter: 'saturate(1.35) contrast(1.12)'}}>
    <Paper />
    <Hall labels={false} shock T={T} keys={[cam]} />
    {children}
    <Grade color={grade} op={0.3} />
    <Grain op={0.8} />
    <Vignette op={0.7} />
  </div>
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
  <svg width={1280} height={720} style={{position: 'absolute', inset: 0}}>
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
    <svg width={1280} height={720} style={{position: 'absolute', inset: 0}}>
      {[d, head].map((p, i) => <path key={'o' + i} d={p} stroke={INK} strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
      {[d, head].map((p, i) => <path key={'i' + i} d={p} stroke={color} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
};

// A: the collapse; the king circled. "60 FELL / HE DIDN'T"
export const ThumbA: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Scene T={100.25} cam={{t: 0, x: 120, y: -330, z: 1.42, r: 3}} />
    <Circle cx={985} cy={232} rx={118} ry={150} />
    <Big x={34} y={22} size={178} rot={-3}><span style={{color: YEL}}>60</span> FELL</Big>
    <Arrow a={[905, 545]} c={[1060, 520]} b={[1010, 395]} />
    <Marker x={610} y={520} size={74} rot={-5}>HE DIDN'T</Marker>
  </AbsoluteFill>
);

// B: the king's face, the pit below. "KILLED BY A TOILET"
export const ThumbB: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Scene T={107.6} cam={{t: 0, x: 140, y: 300, z: 1.15, r: -2}} grade="#cdd9c4" />
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(23,17,13,0) 45%, rgba(23,17,13,0.55) 100%)'}} />
    <svg width={1280} height={720} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 10px rgba(255,236,190,0.9)) drop-shadow(8px 10px 0 rgba(23,17,13,0.85))'}}>
      <Puppet id="tbh" x={1075} y={1300} s={3.9} flip L={LOOKS.henry} P={{mouth: 6, hd: 6, ra: 8, re: 20, la: 6}} />
    </svg>
    <Big x={30} y={18} size={128} rot={-3}>KILLED BY</Big>
    <Big x={44} y={140} size={150} rot={-3} color={YEL}>A TOILET</Big>
    <div style={{position: 'absolute', left: 50, bottom: 34, fontFamily: 'Frak', fontSize: 64, color: RED, WebkitTextStroke: `5px ${INK}`, paintOrder: 'stroke fill', transform: 'rotate(-4deg)'}}>1184</div>
  </AbsoluteFill>
);

// C: the whole cutaway, an arrow into the pit. "60 NOBLES / 1 TOILET"
export const ThumbC: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <Scene T={100.55} cam={{t: 0, x: 140, y: -40, z: 0.86, r: 2}} />
    <Big x={34} y={24} size={140} rot={-3}><span style={{color: YEL}}>60</span> NOBLES</Big>
    <Big x={50} y={168} size={140} rot={-3}>1 <span style={{color: YEL}}>TOILET</span></Big>
    <Arrow a={[470, 330]} c={[560, 470]} b={[575, 585]} />
  </AbsoluteFill>
);

// Shorts cover (1080x1920): the collapse in full cutaway. "TOILET KILLED 60 PEOPLE"
export const ThumbShort: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4', overflow: 'hidden'}}>
    <div style={{position: 'absolute', inset: 0, filter: 'saturate(1.35) contrast(1.12)'}}>
      <Paper />
      <Hall labels={false} shock T={100.55} keys={[{t: 0, x: 0, y: -560, z: 0.88, r: 2}]} />
      <Grade color="#d6dcdf" op={0.3} />
      <Grain op={0.8} />
      <Vignette op={0.7} />
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 1000, background: 'linear-gradient(180deg, rgba(237,224,196,0.92) 62%, rgba(237,224,196,0) 100%)'}} />
    <Big x={70} y={290} size={250} rot={-3}>TOILET</Big>
    <Big x={84} y={520} size={250} rot={-3}><span style={{color: RED}}>KILLED</span></Big>
    <Big x={96} y={750} size={210} rot={-3}><span style={{color: YEL}}>60</span> PEOPLE</Big>
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {(() => { const a = [880, 1010], c = [1000, 1240], b = [770, 1600]; const ang = Math.atan2(b[1] - c[1], b[0] - c[0]), L = 46;
        const head = `M ${b[0] - Math.cos(ang - 0.5) * L} ${b[1] - Math.sin(ang - 0.5) * L} L ${b[0]} ${b[1]} L ${b[0] - Math.cos(ang + 0.5) * L} ${b[1] - Math.sin(ang + 0.5) * L}`;
        const d = `M ${a[0]} ${a[1]} Q ${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
        return <>{[d, head].map((p, i) => <path key={'o' + i} d={p} stroke={INK} strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
          {[d, head].map((p, i) => <path key={'i' + i} d={p} stroke={RED} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}</>; })()}
    </svg>
    <div style={{position: 'absolute', left: 70, bottom: 300, fontFamily: 'Frak', fontSize: 110, color: RED, WebkitTextStroke: `7px ${INK}`, paintOrder: 'stroke fill', transform: 'rotate(-4deg)'}}>1184</div>
  </AbsoluteFill>
);
