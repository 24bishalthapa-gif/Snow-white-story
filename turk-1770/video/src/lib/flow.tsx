// Moving water and cutaway kit in the "Vellum & Gall" look (calm lakes with reflections are in water.tsx).
// Flat colour printed off-register + boiling ink lines. Everything moves on twos: pass voice time T.
// All sizes are world units, so it works inside <Layer> with any camera key, 16:9 or vertical.
import React from 'react';
import {Ink, C, Poly, E, R, Ln, Pt, Shape, rnd, clamp, lerp, easeOut, prog} from './ink';

export const WATER = {fresh: '#86A99A', freshD: '#5B7F76', sea: '#55788F', seaD: '#2D4157', mud: '#A38A5E', mudD: '#6F5A3A', foam: '#F4EBD6', spray: '#D3DAD0', deep: '#1B2327'};
export const EARTH = {a: '#8A6A48', b: '#755638', c: '#9C7B55', salt: '#E4DCCB', saltD: '#CBBFA6', void: '#231C17'};
const on2 = (T: number) => Math.floor(T * 15 + 1e-4) / 15;
const pts = (p: Pt[]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
const Stroke: React.FC<{p: Pt[]; w?: number; c?: string; op?: number}> = ({p, w = 2, c = C.ink, op = 1}) =>
  <polyline points={pts(p)} fill="none" stroke={c} strokeWidth={w} opacity={op} strokeLinecap="round" strokeLinejoin="round" />;

// ---------- water with a moving ink surface. y = surface, b = bottom (draw the ground over it) ----------
export const WaterBody: React.FC<{T: number; x0: number; x1: number; y: number; b: number; id: string; col?: string; dark?: string; amp?: number}> = ({T, x0, x1, y, b, id, col = WATER.fresh, dark = WATER.freshD, amp = 5}) => {
  if (b - y < 1) return null;
  const t = on2(T), s = (x: number) => y + Math.sin(x * 0.03 + t * 3) * amp * 0.6 + Math.sin(x * 0.011 - t * 2) * amp * 0.5;
  const top: Pt[] = []; for (let x = x0; x < x1; x += 24) top.push([x, s(x)]); top.push([x1, s(x1)]);
  const r = rnd(id.length * 97 + 5), n = Math.floor(((x1 - x0) * (b - y)) / 9000);
  return (
    <g>
      <polygon points={pts([...top, [x1, b], [x0, b]])} fill={col} transform="translate(3 2)" />
      <polygon points={pts([[x0, lerp(y, b, 0.55)], [x1, lerp(y, b, 0.55)], [x1, b], [x0, b]])} fill={dark} opacity={0.35} />
      {[...Array(Math.min(160, n))].map((_, i) => { // short engraver's ripples, longer near the surface
        const q = r(), x = x0 + r() * (x1 - x0), yy = y + 14 + q * q * (b - y - 18), l = 26 + (1 - q) * 46, dx = Math.sin(t * 1.4 + i) * 7;
        return yy < b - 4 && x + l < x1 ? <path key={i} d={`M ${x + dx} ${yy} q ${l / 4} -5 ${l / 2} 0 t ${l / 2} 0`} fill="none" stroke={C.ink} strokeWidth={1.3} opacity={0.5 - q * 0.3} /> : null;
      })}
      <Stroke p={top} w={3} />
      <Stroke p={top.map(([x, v]) => [x, v + 8] as Pt)} w={1.6} c={WATER.foam} op={0.8} />
    </g>
  );
};

// ---------- foam: little inked puffs, for splashes and landings ----------
export const Foam: React.FC<{T: number; x: number; y: number; w?: number; h?: number; n?: number; op?: number; seed?: number}> = ({T, x, y, w = 80, h = 40, n = 14, op = 1, seed = 1}) => {
  const t = on2(T);
  return <g opacity={op}>{[...Array(n)].map((_, i) => {
    const r = rnd(seed * 911 + i * 37), a = r(), p = (r() + t * 0.9) % 1, rad = h * (0.2 + 0.35 * p);
    return <circle key={i} cx={x + (a - 0.5) * 2 * w * (0.4 + 0.6 * p)} cy={y - p * h * (0.5 + r())} r={rad} fill={WATER.foam} stroke={C.ink} strokeWidth={1.4} opacity={1 - p * 0.85} />;
  })}</g>;
};

// ---------- whirlpool seen from the shore. Put it in a Layer; objects ride it with orbit() ----------
export const Q = 0.42; // ellipse squash; use 0.62 in a vertical frame
export type Orbit = {x: number; y: number; s: number; rot: number; p: number; gone: boolean};
export const orbit = (T: number, o: {t0: number; t1: number; r: number; a: number}, hole = 170, q = Q): Orbit => {
  const t = on2(T), p = prog(t, o.t0, o.t1), r = lerp(o.r, hole * 0.55, Math.pow(p, 1.5)), an = o.a + p * p * 7 + t * 0.22, dip = clamp((p - 0.85) / 0.15);
  return {x: Math.cos(an) * r, y: Math.sin(an) * r * q + dip * 60, s: (0.8 + 0.25 * Math.sin(an)) * (1 - dip * 0.8), rot: Math.sin(an) * 16, p, gone: p >= 1};
};
export const Whirlpool: React.FC<{T: number; R?: number; hole?: number; q?: number; col?: string; dark?: string; arms?: number}> = ({T, R: RM = 1500, hole = 170, q = Q, col = WATER.mud, dark = WATER.mudD, arms = 74}) => {
  const t = on2(T), out: React.ReactNode[] = [];
  for (let k = 0; k < arms; k++) {
    const r = rnd(k * 131 + 7), life = (r() + t * 0.07) % 1, r0 = lerp(RM, hole * 1.02, Math.pow(life, 0.8)), len = 0.5 + r() * 0.9, a0 = r() * 6.283 + t * 0.25 + 900 / (r0 + 260), ink = k % 3 !== 0;
    const p: Pt[] = []; for (let i = 0; i <= 16; i++) { const u = i / 16, rr = Math.max(hole, r0 * (1 - u * 0.16)), a = a0 + u * len; p.push([Math.cos(a) * rr, Math.sin(a) * rr * q]); }
    out.push(<Stroke key={k} p={p} w={(ink ? 1.6 : 4.5) * (0.7 + r0 / RM)} c={ink ? C.ink : WATER.foam} op={Math.min(1, life * 8, (1 - life) * 8) * (ink ? 0.75 : 0.6)} />);
  }
  return (
    <g>
      <ellipse cx={3} cy={2} rx={RM * 1.1} ry={RM * 1.1 * q} fill={col} />
      {[0.62, 0.4, 0.26].map((f, i) => <ellipse key={i} rx={RM * f} ry={RM * f * q} fill={dark} opacity={0.2} />)}
      {out}
      {[...Array(7)].map((_, i) => { const k = i / 6, r = hole * (1.14 - k * 0.72); return <Ink key={i} id={'wh' + i} s={E(0, k * hole * 0.34, r * 2, r * 2 * q)} fill={[dark, '#5A4930', '#493B28', '#382E21', '#2B241C', '#221D18', WATER.deep][i]} off={[0, 0]} sw={i ? 1.5 : 3} />; })}
    </g>
  );
};
// clip for something sinking into the hole (a rig, a ship): keeps its base behind the front rim
export const HoleClip: React.FC<{id: string; hole?: number; q?: number; children: React.ReactNode}> = ({id, hole = 170, q = Q, children}) => (
  <g><defs><clipPath id={id}><path d={`M -3000 -3000 H 3000 V 6 H ${hole} A ${hole} ${hole * q} 0 0 1 ${-hole} 6 H -3000 Z`} /></clipPath></defs><g clipPath={`url(#${id})`}>{children}</g></g>
);

// ---------- waterfall from (x,y) down to `to`; dir 1 falls to the right ----------
export const Waterfall: React.FC<{T: number; x: number; y: number; to: number; w?: number; dir?: 1 | -1; p?: number; col?: string}> = ({T, x, y, to, w = 70, dir = 1, p = 1, col = WATER.sea}) => {
  if (p <= 0) return null;
  const t = on2(T), yb = lerp(y, to, easeOut(p)), X = (q: number, k: number) => x + dir * (q * w * 0.35 + Math.sqrt(k) * (w * 0.35 + q * w * 0.4)), Y = (k: number) => lerp(y, yb, k);
  const side = (q: number): Pt[] => [...Array(11)].map((_, i) => [X(q, i / 10), Y(Math.pow(i / 10, 1.6))]);
  return (
    <g>
      <polygon points={pts([...side(0), ...side(1).reverse()])} fill={col} transform="translate(3 2)" />
      {[...Array(22)].map((_, i) => { const r = rnd(i * 71 + 3), q = r(), k = (r() + t * 1.3) % 1, k2 = Math.min(1, k + 0.16); return <Stroke key={i} p={[[X(q, k), Y(Math.pow(k, 1.6))], [X(q, k2), Y(Math.pow(k2, 1.6))]]} w={i % 3 ? 3.2 : 1.6} c={i % 3 ? WATER.foam : C.ink} op={0.85} />; })}
      <Stroke p={side(0)} w={2.6} /><Stroke p={side(1)} w={2.6} />
      <Foam T={T} x={x + dir * w} y={yb + 6} w={w * 1.1} h={w * 0.55} n={16} op={clamp(p * 2)} seed={x} />
    </g>
  );
};

// ---------- a shaft of water eating its way down through rock. w can grow with time ----------
export const Pour: React.FC<{T: number; x: number; y0: number; y1: number; w: number; col?: string; id: string; dry?: boolean}> = ({T, x, y0, y1, w, col = WATER.mud, id, dry}) => {
  const t = on2(T), e = (k: number, s: number) => x + s * w * (0.5 + 0.8 * Math.pow(1 - k, 6) * clamp(w / 40) + clamp((w - 12) / 30) * (0.14 * Math.sin(k * 17 + s) + 0.08 * Math.sin(k * 39)));
  const n = 18, A: Pt[] = [], B: Pt[] = []; for (let i = 0; i <= n; i++) { const k = i / n, y = lerp(y0, y1, k); A.push([e(k, -1), y]); B.push([e(k, 1), y]); }
  return (
    <g>
      <defs><clipPath id={id + 'pc'}><polygon points={pts([...A, ...[...B].reverse()])} /></clipPath></defs>
      <polygon points={pts([...A, ...[...B].reverse()])} fill={dry ? EARTH.void : col} />
      {dry ? null : <g clipPath={`url(#${id}pc)`}>{[...Array(26)].map((_, i) => { const r = rnd(i * 53 + 11), q = r() - 0.5, k = (r() + t * 1.1) % 1.1 - 0.05, y = lerp(y0, y1, k); return <Stroke key={i} p={[[x + q * w, y], [x + q * w * 0.95, y + 46]]} w={i % 2 ? 1.5 : 3} c={i % 2 ? C.ink : WATER.foam} op={0.75} />; })}</g>}
      <Stroke p={A} w={2.6} /><Stroke p={B} w={2.6} />
    </g>
  );
};

// ---------- spray thrown up out of a shaft or crack; h = height now (animate 0 -> full) ----------
export const Geyser: React.FC<{T: number; x: number; y: number; h: number; w?: number}> = ({T, x, y, h, w = 110}) => {
  if (h < 6) return null;
  const t = on2(T);
  return <g>
    <polygon points={pts([[x - w * 0.1, y], [x - w * 0.34, y - h * 0.72], [x + w * 0.34, y - h * 0.72], [x + w * 0.1, y]])} fill={WATER.spray} opacity={0.95} />
    {[...Array(46)].map((_, i) => { const r = rnd(i * 67 + 19), p = (r() + t * 0.8) % 1, sx = (r() - 0.5) * 2, yy = y - h * Math.pow(p, 0.75) * (0.8 + 0.25 * r()), rad = (7 + p * 22) * clamp(h / 160, 0.35, 1.2); return <circle key={i} cx={x + sx * w * (0.1 + 0.75 * p * p)} cy={yy} r={rad} fill={WATER.foam} stroke={C.ink} strokeWidth={1.5} opacity={1 - p * 0.55} />; })}
    {[...Array(12)].map((_, i) => { const r = rnd(i * 29 + 5), p = (r() + t * 1.5) % 1, q = (r() - 0.5) * w * 0.3; return <Stroke key={i} p={[[x + q * p, y - h * 0.7 * p], [x + q * (p + 0.1), y - h * 0.7 * p - 34]]} w={2} op={0.7} />; })}
  </g>;
};

// ---------- cutaway: ground in section, with strata, rooms and anything below the surface ----------
export type Stratum = {y: number; fill: string; hatch?: {gap?: number; ang?: number; w?: number; c?: string}};
export const Section: React.FC<{id: string; x0: number; x1: number; b: number; top: (x: number) => number; strata: Stratum[]; step?: number; children?: React.ReactNode}> = ({id, x0, x1, b, top, strata, step = 20, children}) => {
  const line: Pt[] = []; for (let x = x0; x <= x1; x += step) line.push([x, top(x)]);
  const cp = id + 'sec';
  return (
    <g>
      <defs><clipPath id={cp}><polygon points={pts([...line, [x1, b], [x0, b]])} /></clipPath></defs>
      <g clipPath={`url(#${cp})`}>
        {strata.map((s, i) => { const y2 = strata[i + 1]?.y ?? b, w: Pt[] = []; for (let x = x0; x <= x1; x += 80) w.push([x, s.y + (i ? Math.sin(x * 0.004 + i * 1.7) * 16 : -600)]);
          return <g key={i}><polygon points={pts([...w, [x1, y2 + 40], [x0, y2 + 40]])} fill={s.fill} />{s.hatch ? <Ink id={id + 'h' + i} s={R(x0, Math.max(s.y - (i ? 0 : 60), -400), x1 - x0, y2 - s.y + (i ? 20 : 80))} sw={0} hatch={{gap: 16, ang: -38, w: 0.8, ...s.hatch}} still op={0.45} /> : null}{i ? <Stroke p={w} w={2} /> : null}</g>; })}
        {children}
      </g>
      <Stroke p={line} w={3.4} /><Stroke p={line.map(([x, y]) => [x + 2, y + 7] as Pt)} w={1.2} op={0.6} />
    </g>
  );
};
// a crater profile: carve the ground by `c` (0..1). Steep sides; left and right reach can differ
export const crater = (base: (x: number) => number, cx: number, left: number, right: number, depth: number, c: number) => (x: number) => {
  const b = base(x); if (c <= 0) return b; const u = x < cx ? (cx - x) / (left * c) : (x - cx) / (right * c);
  return u >= 1 ? b : Math.max(b, depth * Math.sqrt(c) * (1 - Math.pow(u, 14)) + Math.sin(x * 0.05) * 5 * (1 - u));
};
// an underground level: rooms cut in rock with pillars between, lamps, and water rising by fill 0..1
export const Level: React.FC<{T: number; id: string; x: number; y: number; n: number; w?: number; h?: number; gap?: number; lamp?: number; fill?: number; col?: string}> = ({T, id, x, y, n, w = 130, h = 84, gap = 46, lamp = 1, fill = 0, col = WATER.mud}) => {
  const W = n * (w + gap) - gap, low = h * 0.55, d: Pt[] = [[x, y + h], [x, y]];
  for (let i = 0; i < n; i++) { const a = x + i * (w + gap); d.push([a, y], [a + w, y]); if (i < n - 1) d.push([a + w, y + h - low], [a + w + gap, y + h - low]); }
  d.push([x + W, y + h]);
  return (
    <g>
      <defs><clipPath id={id + 'lv'}><polygon points={pts(d)} /></clipPath></defs>
      <polygon points={pts(d)} fill={EARTH.void} />
      <g clipPath={`url(#${id}lv)`}>
        {lamp > 0.02 ? [...Array(n)].map((_, i) => { const a = x + i * (w + gap) + w / 2; return <g key={i} opacity={lamp}><polygon points={pts([[a, y + 8], [a - w * 0.46, y + h], [a + w * 0.46, y + h]])} fill={C.gold} opacity={0.5} /><circle cx={a} cy={y + 10} r={7} fill={C.goldL} stroke={C.ink} strokeWidth={1.4} /></g>; }) : null}
        {fill > 0 ? <WaterBody T={T} x0={x} x1={x + W} y={lerp(y + h, y, fill)} b={y + h} id={id + 'w'} col={col} dark={C.ink} amp={2.4} /> : null}
      </g>
      <Stroke p={[...d, d[0]]} w={2.8} />
    </g>
  );
};

// ---------- flow arrows along a river or canal on a map. Reverse by making `s` run backwards ----------
export const FlowArrows: React.FC<{path: Pt[]; s: number; dir: 1 | -1; n?: number; size?: number; col?: string; op?: number}> = ({path, s, dir, n = 7, size = 22, col, op = 1}) => {
  const L: number[] = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const tot = L[L.length - 1];
  return <g opacity={op}>{[...Array(n)].map((_, i) => {
    const d = ((((i / n) * tot + s) % tot) + tot) % tot; let k = 1; while (k < L.length - 1 && L[k] < d) k++;
    const f = (d - L[k - 1]) / (L[k] - L[k - 1]), a = path[k - 1], b = path[k], ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + (dir < 0 ? 180 : 0), edge = clamp(Math.min(d, tot - d) / 30);
    return <g key={i} opacity={edge} transform={`translate(${lerp(a[0], b[0], f)} ${lerp(a[1], b[1], f)}) rotate(${ang})`}>
      <path d={`M ${-size * 0.5} ${-size * 0.8} L ${size * 0.5} 0 L ${-size * 0.5} ${size * 0.8}`} fill="none" stroke={C.ink} strokeWidth={size * 0.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M ${-size * 0.5} ${-size * 0.8} L ${size * 0.5} 0 L ${-size * 0.5} ${size * 0.8}`} fill="none" stroke={col ?? (dir < 0 ? C.madder : WATER.foam)} strokeWidth={size * 0.26} strokeLinecap="round" strokeLinejoin="round" /></g>;
  })}</g>;
};
export const smooth = (p: Pt[], n = 12): Pt[] => { const o: Pt[] = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([q(0), q(1)]); } } o.push(p[p.length - 1]); return o; };

// ---------- an ink measuring bar that draws itself (a depth or height the voice is saying) ----------
export const Measure: React.FC<{x: number; y0: number; y1: number; p: number; text: string; size?: number; side?: 1 | -1}> = ({x, y0, y1, p, text, size = 44, side = 1}) => {
  if (p <= 0) return null; const y = lerp(y0, y1, easeOut(p));
  return <g><Stroke p={[[x - 14, y0], [x + 14, y0]]} w={4} c={C.madder} /><Stroke p={[[x, y0], [x, y]]} w={4} c={C.madder} /><Stroke p={[[x - 14, y], [x + 14, y]]} w={4} c={C.madder} />
    <text x={x + side * 26} y={(y0 + y1) / 2 + size * 0.3} textAnchor={side > 0 ? 'start' : 'end'} fontFamily="Fell" fontSize={size} fill={C.ink} stroke={C.vellum} strokeWidth={size * 0.2} paintOrder="stroke" strokeLinejoin="round" opacity={clamp(p * 2 - 0.6)}>{text}</text></g>;
};
// ---------- two amounts to the same scale, inked in. parts are [value, colour] ----------
export const InkBar: React.FC<{id: string; x: number; y: number; per: number; parts: [number, string][]; p: number; h?: number; text?: string}> = ({id, x, y, per, parts, p, h = 90, text}) => {
  const tot = parts.reduce((a, q) => a + q[0], 0), W = tot * per * easeOut(p); let a = 0;
  if (p <= 0) return null;
  return <g><defs><clipPath id={id + 'bc'}><rect x={x - 6} y={y - 8} width={W + 12} height={h + 16} /></clipPath></defs>
    <g clipPath={`url(#${id}bc)`}>{parts.map(([v, c], i) => { const s: Shape = R(x + a * per, y, v * per, h); a += v; return <Ink key={i} id={id + i} s={s} fill={c} sw={2.8} hatch={{gap: 11, ang: 60, w: 0.7}} />; })}</g>
    {text ? <text x={x + W + 24} y={y + h * 0.66} fontFamily="Fell" fontSize={h * 0.6} fill={C.ink} opacity={clamp(p * 3 - 2)}>{text}</text> : null}</g>;
};
// ---------- a head count: n small figures, the first `done` inked in, the rest faint ----------
export const HeadCount: React.FC<{n: number; done: number; cols?: number; gap?: number; row?: number; col?: string}> = ({n, done, cols = 10, gap = 58, row = 104, col = C.madder}) => (
  <g>{[...Array(n)].map((_, i) => { const up = i < done; return <g key={i} transform={`translate(${(i % cols) * gap} ${Math.floor(i / cols) * row - (up ? 5 : 0)})`} opacity={up ? 1 : 0.28}>
    <Ink id={'hc' + i} s={Poly([-15, 60], [-11, 12], [11, 12], [15, 60])} fill={up ? [C.woad, C.verd, C.wood][i % 3] : undefined} sw={1.8} still /><Ink id={'hh' + i} s={E(0, 0, 22, 26)} fill={up ? C.skin : undefined} sw={1.6} still />{up ? <Ink id={'hk' + i} s={Poly([-13, -4], [-9, -15], [9, -15], [13, -4])} fill={col} sw={1.4} still /> : null}</g>; })}</g>
);
