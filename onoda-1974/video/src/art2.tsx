// Onoda (1974), second art set: a real map (Natural Earth coastlines, public domain, made by tools/map_gen.mjs),
// flight paths and a plane seen from above, speech and thought bubbles, and the props for the reworked scenes.
import React from 'react';
import {Ink, C, R, E, Ln, Poly, rnd} from './lib/ink';
import {Look} from './lib/puppet';
import {FONT} from './stage/fonts';
import MAPDATA from './mapdata.json';

type Pt2 = [number, number];
type MapD = {W: number; H: number; countries: {name: string; d: string}[]; grat: string; pts: Record<string, Pt2>; labels: {t: string; p: Pt2; s: number; it: boolean}[]};
export const MAP = MAPDATA as unknown as {big: MapD; det: MapD};

// ---------------- people for the new scenes ----------------
export const LOOK2: Record<string, Look> = {
  // a 1944 army officer: peaked cap with the red band, moustache, sabre at the hip (no name on screen)
  officer: {robe: '#7a6f48', robe2: '#5f5638', hat: 'peaked', hatC: '#6a6040', hair: '#1e1712', stache: true, buttons: true, prop: 'sabre'},
  onodaPaper: {robe: '#9a8f6c', robe2: '#7d7356', hat: 'field', hatC: '#8f8563', hair: '#2a221c', prop: 'paper', belt: true},
  onodaYrifle: {robe: '#8a7d55', robe2: '#6f6444', hat: 'field', hatC: '#8a7d55', hair: '#1e1712', buttons: true, prop: 'rifle', young: true},
  soldierA: {robe: '#837852', robe2: '#685e3f', hat: 'field', hatC: '#837852', hair: '#1e1712', prop: 'rifle'},
  soldierB: {robe: '#7c7250', robe2: '#62593d', hat: 'field', hatC: '#7c7250', hair: '#1e1712', prop: 'rifle', young: true},
  clerkJ: {robe: '#3e3d44', robe2: '#2c2b31', hat: 'none', hair: '#15110e', collar: '#f3eee2', prop: 'seal', belt: false, buttons: false},
  akatsuUp: {robe: '#7f7450', robe2: '#655b3d', hat: 'field', hatC: '#7f7450', hair: '#1e1712', prop: 'none', young: true},
  taniguchiPaper: {robe: '#3b3a3e', robe2: '#2a292d', hat: 'none', hair: '#d8d2c4', prop: 'paper', collar: '#f3eee2', belt: false, buttons: true},
};

// a 1944 army school in Japan: a long wooden barracks with a tiled roof, and a parade ground
export const Barracks: React.FC<{w?: number}> = ({w = 2200}) => (
  <g>
    <Ink id="bkw" s={R(-w / 2, -520, w, 520)} fill="#b9a07a" sw={2} hatch={{gap: 22, ang: 0, w: 0.8, c: '#8a7354'}} still />
    <Ink id="bkr" s={Poly([-w / 2 - 40, -500], [w / 2 + 40, -500], [w / 2 - 60, -700], [-w / 2 + 60, -700])} fill="#4a4a50" sw={2.2} hatch={{gap: 12, ang: 90, w: 0.7}} still />
    {[...Array(Math.floor(w / 260))].map((_, i) => {
      const x = -w / 2 + 130 + i * 260;
      return i === 4 ? <Ink key={i} id={'bkd' + i} s={R(x - 70, -330, 140, 330)} fill="#5c432b" sw={1.8} still /> : (
        <g key={i}><Ink id={'bkn' + i} s={R(x - 70, -380, 140, 150)} fill="#dfe4dc" sw={1.8} still />
          <Ink id={'bkm' + i} s={Ln([x, -380], [x, -230])} sw={1.4} still /><Ink id={'bkh' + i} s={Ln([x - 70, -305], [x + 70, -305])} sw={1.4} still /></g>
      );
    })}
    <Ink id="bkb" s={R(-w / 2, -40, w, 40)} fill="#7a6a52" sw={1.4} still />
  </g>
);

// ---------------- the map ----------------
const SEA = '#a7c1bb', SEA_D = '#86a6a0', LAND = '#e8dab0', LAND_J = '#e9cf9c', LAND_P = '#ead8a4', INKM = '#3a2e22';
export const MapArt: React.FC<{k: 'big' | 'det'; cities?: string[]}> = ({k, cities = []}) => {
  const m = MAP[k], big = k === 'big', sw = big ? 1.3 : 2.4;
  const fill = (n: string) => (n === 'Japan' ? LAND_J : n === 'Philippines' ? LAND_P : LAND);
  return (
    <g>
      <rect x={0} y={0} width={m.W} height={m.H} fill={SEA} />
      {[...Array(Math.floor(m.H / 18))].map((_, i) => <line key={i} x1={0} y1={9 + i * 18} x2={m.W} y2={9 + i * 18} stroke="#b9cfc9" strokeWidth={1} opacity={0.5} />)}
      <path d={m.grat} stroke="#eef0e4" strokeWidth={1.2} fill="none" opacity={0.55} />
      {/* the old-map water line round every coast, then the land */}
      {m.countries.map((c) => <path key={'w' + c.name} d={c.d} fill="none" stroke={SEA_D} strokeWidth={big ? 7 : 14} strokeLinejoin="round" opacity={0.6} />)}
      {m.countries.map((c) => <path key={c.name} d={c.d} fill={fill(c.name)} stroke={INKM} strokeWidth={sw} strokeLinejoin="round" />)}
      {m.labels.map((l) => (
        <text key={l.t} x={l.p[0]} y={l.p[1]} fontFamily={l.it ? FONT.fell : FONT.fellSC} fontStyle={l.it ? 'italic' : 'normal'} fontSize={l.s}
          fill={l.it ? '#3f5f62' : '#4a3a28'} textAnchor="middle" letterSpacing={l.it ? '2px' : '5px'}>{l.t}</text>
      ))}
      {cities.map((c) => {
        const p = m.pts[c];
        return (
          <g key={c}>
            <circle cx={p[0]} cy={p[1]} r={big ? 5 : 9} fill={C.madder} stroke={INKM} strokeWidth={1.4} />
            <text x={p[0] + (big ? 10 : 18)} y={p[1] + (big ? 6 : 10)} fontFamily={FONT.fell} fontSize={big ? 17 : 30} fill="#2a2018">{c[0].toUpperCase() + c.slice(1)}</text>
          </g>
        );
      })}
      {/* frame and a small compass */}
      <rect x={6} y={6} width={m.W - 12} height={m.H - 12} fill="none" stroke={INKM} strokeWidth={3} />
      <rect x={14} y={14} width={m.W - 28} height={m.H - 28} fill="none" stroke={INKM} strokeWidth={1} />
      <g transform={`translate(${m.W - 70} ${m.H - 80})`}>
        <circle r={36} fill="#efe4c6" stroke={INKM} strokeWidth={1.4} opacity={0.85} />
        <path d="M 0 -32 L 7 0 L 0 32 L -7 0 Z" fill={INKM} />
        <path d="M -32 0 L 0 6 L 32 0 L 0 -6 Z" fill="#8a7a62" />
        <text x={0} y={-40} fontFamily={FONT.fellSC} fontSize={18} fill={INKM} textAnchor="middle">N</text>
      </g>
    </g>
  );
};

// a point along the curved flight from a to b (a quadratic bend to one side), and its direction
export const flightAt = (a: Pt2, b: Pt2, bend: number, t: number): {p: Pt2; ang: number} => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const c: Pt2 = [mx - dy * bend, my + dx * bend];
  const q = (u: number): Pt2 => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
  const p = q(t), p2 = q(Math.min(1, t + 0.01)), p1 = q(Math.max(0, t - 0.01));
  return {p, ang: Math.atan2(p2[1] - p1[1], p2[0] - p1[0])};
};
// the dashed route drawn so far, on a transparent card the size of the map; a ring marks the goal once reached
export const FlightPath: React.FC<{k: 'big' | 'det'; from: string; to: string; bend: number; p: number; ring?: number; label?: string}> = ({k, from, to, bend, p, ring = 0, label}) => {
  const m = MAP[k], a = m.pts[from], b = m.pts[to];
  const N = 60, dash: React.ReactNode[] = [];
  for (let i = 0; i < N; i += 2) {
    const t0 = i / N, t1 = Math.min((i + 1) / N, p);
    if (t0 >= p) break;
    const A = flightAt(a, b, bend, t0).p, B = flightAt(a, b, bend, t1).p;
    dash.push(<line key={i} x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={C.madder} strokeWidth={4.5} strokeLinecap="round" />);
  }
  return (
    <g>
      {dash}
      {ring > 0 ? <circle cx={b[0]} cy={b[1]} r={8 + 22 * Math.min(ring, 1)} fill="none" stroke={C.madder} strokeWidth={4} /> : null}
      {ring > 0 ? <circle cx={b[0]} cy={b[1]} r={5} fill={C.madder} /> : null}
      {ring > 0 && label ? <text x={b[0] - 36} y={b[1] + 10} fontFamily={FONT.fellSC} fontSize={24} fill="#2a2018" textAnchor="end" letterSpacing="2px">{label}</text> : null}
    </g>
  );
};
// a plane seen from above, nose to +x (the card is turned to the flight direction)
export const PlaneTop: React.FC = () => (
  <g>
    <Ink id="ptw" s={Poly([-6, -6], [10, -6], [-14, -66], [-30, -66])} fill="#8f9692" sw={1.8} still />
    <Ink id="ptw2" s={Poly([-6, 6], [10, 6], [-14, 66], [-30, 66])} fill="#8f9692" sw={1.8} still />
    <Ink id="ptt" s={Poly([-50, -4], [-40, -4], [-56, -24], [-64, -24])} fill="#7d8480" sw={1.4} still />
    <Ink id="ptt2" s={Poly([-50, 4], [-40, 4], [-56, 24], [-64, 24])} fill="#7d8480" sw={1.4} still />
    <Ink id="ptb" s={E(-4, 0, 96, 18)} fill="#a3aaa6" sw={2} still />
    <Ink id="ptc" s={E(26, 0, 16, 9)} fill="#2d3540" sw={1} still />
    <circle cx={44} cy={0} r={4} fill={C.madder} />
  </g>
);

// ---------------- bubbles ----------------
// a speech bubble; `words` are shown one by one (n of them), left to right, line by line
export const SpeechBubble: React.FC<{id: string; w: number; h: number; lines: string[]; n: number; tail?: 'left' | 'right'; size?: number}> = ({id, w, h, lines, n, tail = 'left', size = 54}) => {
  const tx = tail === 'left' ? -w * 0.22 : w * 0.22;
  let k = 0;
  return (
    <g>
      <Ink id={id + 'tl'} s={Poly([tx - 26, h / 2 - 20], [tx + 26, h / 2 - 20], [tx * 1.9, h / 2 + 70])} fill="#fbf6ea" sw={3} still />
      <Ink id={id + 'b'} s={E(0, 0, w, h)} fill="#fbf6ea" sw={3.2} still />
      <Ink id={id + 'tc'} s={Poly([tx - 22, h / 2 - 26], [tx + 22, h / 2 - 26], [tx, h / 2 - 2])} fill="#fbf6ea" sw={0} off={[0, 0]} still />
      {lines.map((ln, li) => {
        const ws = ln.split(' ');
        const y = (li - (lines.length - 1) / 2) * size * 1.15 + size * 0.36;
        const shown = ws.filter(() => k++ < n).join(' ');
        return <text key={li} x={0} y={y} fontFamily={FONT.caption} fontSize={size} fill={C.ink} textAnchor="middle" letterSpacing="1px" opacity={shown ? 1 : 0}>{shown || '.'}</text>;
      })}
    </g>
  );
};
// a thought bubble: a cloud of puffs with little circles trailing down to the thinker; children are drawn inside
export const ThoughtBubble: React.FC<{id: string; w: number; h: number; tail?: 'left' | 'right'; children?: React.ReactNode}> = ({id, w, h, tail = 'left', children}) => {
  const r = rnd(w * 3 + h), puffs: [number, number, number][] = [];
  const n = 14;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; puffs.push([Math.cos(a) * w * 0.44, Math.sin(a) * h * 0.42, Math.min(w, h) * (0.16 + r() * 0.05)]); }
  const s = tail === 'left' ? -1 : 1;
  return (
    <g>
      {[[0.3, 0.62, 20], [0.36, 0.76, 13], [0.4, 0.86, 8]].map(([x, y, rr], i) => <Ink key={i} id={id + 'tt' + i} s={E(s * w * x, h * y, rr * 2, rr * 2)} fill="#fbf6ea" sw={2.6} still />)}
      {puffs.map(([x, y, rr], i) => <Ink key={i} id={id + 'p' + i} s={E(x, y, rr * 2, rr * 2)} fill="#fbf6ea" sw={2.8} still />)}
      <ellipse cx={0} cy={0} rx={w * 0.47} ry={h * 0.44} fill="#fbf6ea" />
      {children}
    </g>
  );
};
// a red pen circle drawn round something, p of the way
export const PenCircle: React.FC<{w: number; h: number; p: number}> = ({w, h, p}) => {
  if (p <= 0) return null;
  const pts: string[] = [];
  const N = 40, end = Math.max(2, Math.round(N * 1.1 * p));
  for (let i = 0; i <= end; i++) { const a = -2.2 + (i / N) * Math.PI * 2; const wob = 1 + Math.sin(i * 1.7) * 0.03; pts.push(`${Math.cos(a) * w / 2 * wob},${Math.sin(a) * h / 2 * wob}`); }
  return <polyline points={pts.join(' ')} fill="none" stroke={C.madder} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />;
};

// ---------------- props for the reworked scenes ----------------
// a fallen log to sit on
export const Log: React.FC = () => (
  <g>
    <Ink id="lgb" s={R(-150, -96, 300, 96)} fill="#7a5a3a" sw={2} hatch={{gap: 12, ang: 0, w: 1}} still />
    <Ink id="lge" s={E(150, -48, 40, 96)} fill="#c9a77a" sw={2} still />
    <Ink id="lgr" s={E(150, -48, 22, 56)} fill="none" sw={1.2} still />
  </g>
);
// a speaker's crate (side view)
export const CrateArt: React.FC = () => (
  <g>
    <Ink id="crb" s={R(-90, -110, 180, 110)} fill="#9a774d" sw={2} still />
    {[-90 + 4, -40, 10, 60].map((x, i) => <Ink key={i} id={'crp' + i} s={Ln([x, -108], [x, -2])} sw={1.2} color="#6e5233" still />)}
    <Ink id="crx" s={Ln([-88, -106], [88, -4])} sw={2} color="#6e5233" still />
  </g>
);
// a 1944 army tent with the flap open, and a camp map board
export const CampTent: React.FC = () => (
  <g>
    <Ink id="ctb" s={Poly([-260, 0], [-200, -260], [200, -260], [260, 0])} fill="#7d7550" sw={2.2} hatch={{gap: 10, ang: 80, w: 0.8}} still />
    <Ink id="ctf" s={Poly([-60, 0], [0, -250], [60, 0])} fill="#2a2418" sw={1.8} still />
    <Ink id="ctr" s={Ln([-200, -260], [200, -260])} sw={3} still />
  </g>
);
// an office in Japan: plaster wall, a paper-screen window, a wall clock and filing cabinets
export const OfficeWall: React.FC<{w?: number}> = ({w = 2000}) => (
  <g>
    <Ink id="owa" s={R(-w / 2, -1000, w, 1000)} fill="#d9ccb0" sw={0} off={[0, 0]} still />
    <Ink id="owb" s={R(-w / 2, -120, w, 120)} fill="#7a5a3a" sw={1.6} still />
    <Ink id="oww" s={R(-560, -820, 420, 420)} fill="#f1e9d4" sw={2.4} still />
    {[1, 2, 3].map((i) => <Ink key={'v' + i} id={'owv' + i} s={Ln([-560 + i * 105, -820], [-560 + i * 105, -400])} sw={2} color="#6e5233" still />)}
    {[1, 2, 3].map((i) => <Ink key={'h' + i} id={'owh' + i} s={Ln([-560, -820 + i * 105], [-140, -820 + i * 105])} sw={2} color="#6e5233" still />)}
    <Ink id="owc" s={E(260, -760, 120, 120)} fill="#f3eee2" sw={2.4} still />
    <Ink id="owc1" s={Ln([260, -760], [260, -800])} sw={3} still />
    <Ink id="owc2" s={Ln([260, -760], [288, -748])} sw={3} still />
    {[480, 640].map((x, i) => (
      <g key={i}>
        <Ink id={'owf' + i} s={R(x - 70, -560, 140, 440)} fill="#6f7a74" sw={2} still />
        {[0, 1, 2, 3].map((j) => <Ink key={j} id={'owd' + i + j} s={R(x - 30, -530 + j * 108, 60, 14)} fill="#c9c1ae" sw={1.2} still />)}
      </g>
    ))}
  </g>
);
// a plain office desk seen from the front
export const OfficeDesk: React.FC = () => (
  <g>
    <Ink id="odt" s={R(-330, -330, 660, 34)} fill="#6e5233" sw={2} still />
    <Ink id="odf" s={R(-310, -296, 620, 296)} fill="#8a6a44" sw={2} hatch={{gap: 16, ang: 0, w: 0.8}} still />
    {[0, 1].map((i) => <Ink key={i} id={'odk' + i} s={R(-200 + i * 300, -250, 100, 14)} fill="#c9a23a" sw={1.2} still />)}
  </g>
);
// the national flag on a small desk stand (says "Japan" without a label)
export const DeskFlag: React.FC = () => (
  <g>
    <Ink id="dfp" s={R(-3, -230, 6, 230)} fill={C.woodD} sw={1.2} still />
    <Ink id="dfb" s={R(-40, -6, 80, 10)} fill={C.woodD} sw={1.2} still />
    <Ink id="dff" s={R(3, -228, 120, 80)} fill="#f6f1e4" sw={1.6} still />
    <circle cx={63} cy={-188} r={22} fill="#b8322a" />
  </g>
);

// a plain dark paper figure for a tally (no face): kind 0 farmer in a salakot, 1 policeman in a cap, 2 bare head
export const Figure: React.FC<{kind?: number; c?: string}> = ({kind = 0, c = '#1d2320'}) => (
  <g fill={c} stroke="#f1e6cc" strokeWidth={5} strokeLinejoin="round">
    <path d="M-34 0 L-30 -150 Q-40 -215 -22 -232 L22 -232 Q40 -215 30 -150 L34 0 L8 0 L4 -120 L-4 -120 L-8 0 Z" />
    <circle cx={0} cy={-262} r={30} />
    {kind === 0 ? <path d="M-62 -270 L0 -312 L62 -270 Z" /> : null}
    {kind === 1 ? <path d="M-34 -280 Q0 -312 34 -280 L42 -272 L-30 -272 Z" /> : null}
  </g>
);
// a muzzle flash star
export const Muzzle: React.FC = () => (
  <g>
    <path d="M0 -70 L18 -20 L80 0 L18 20 L0 70 L-10 20 L-40 0 L-10 -20 Z" fill="#ffd36a" />
    <path d="M0 -34 L9 -10 L44 0 L9 10 L0 34 L-5 10 L-20 0 L-5 -10 Z" fill="#fff6d8" />
  </g>
);
