// Ink: every drawn shape. A flat, slightly mis-registered colour fill under a hand-drawn
// rough.js outline and hatching. The outline "boils" (is redrawn with a new seed) every few frames.
import rough from 'roughjs';
import React from 'react';
import {useCurrentFrame} from 'remotion';

export const C = {
  vellum: '#EDE0C4', vellumD: '#DCCBA6', ink: '#1E1712', madder: '#A3302A', madderD: '#7E2420',
  woad: '#3E5872', woadD: '#2D4157', verd: '#5E7F5A', verdD: '#3F5A3E', verdL: '#8FA97F', gold: '#C9A23A', goldL: '#E8CB6A',
  stone: '#BFB096', stoneD: '#9C8C70', wood: '#9A774D', woodD: '#6E5233', skin: '#E9D3B0', iron: '#8E8C86', fur: '#D9CDB4',
};
export type Pt = [number, number];
export type Shape =
  | {k: 'poly'; p: Pt[]} | {k: 'rect'; x: number; y: number; w: number; h: number}
  | {k: 'ell'; x: number; y: number; w: number; h: number} | {k: 'path'; d: string}
  | {k: 'line'; p: Pt[]} | {k: 'curve'; p: Pt[]};

const G = rough.generator();
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rnd = (seed: number) => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

type P = {d: string; stroke: string; strokeWidth: number; fill?: string};
const cache = new Map<string, P[]>();
function gen(s: Shape, o: any): P[] {
  const key = JSON.stringify(s) + JSON.stringify(o);
  let v = cache.get(key);
  if (v) return v;
  let dr;
  switch (s.k) {
    case 'poly': dr = G.polygon(s.p, o); break;
    case 'rect': dr = G.rectangle(s.x, s.y, s.w, s.h, o); break;
    case 'ell': dr = G.ellipse(s.x, s.y, s.w, s.h, o); break;
    case 'path': dr = G.path(s.d, o); break;
    case 'line': dr = G.linearPath(s.p, o); break;
    case 'curve': dr = G.curve(s.p, o); break;
  }
  v = G.toPaths(dr) as P[];
  if (cache.size > 40000) cache.clear();
  cache.set(key, v);
  return v;
}
const flat = (s: Shape, fill: string, dx: number, dy: number, op?: number) => {
  const t = `translate(${dx} ${dy})`;
  switch (s.k) {
    case 'poly': return <polygon transform={t} points={s.p.map((q) => q.join(',')).join(' ')} fill={fill} opacity={op} />;
    case 'rect': return <rect transform={t} x={s.x} y={s.y} width={s.w} height={s.h} fill={fill} opacity={op} />;
    case 'ell': return <ellipse transform={t} cx={s.x} cy={s.y} rx={s.w / 2} ry={s.h / 2} fill={fill} opacity={op} />;
    case 'path': return <path transform={t} d={s.d} fill={fill} opacity={op} />;
    default: return null;
  }
};
export const useBoil = (rate = 4) => Math.floor(useCurrentFrame() / rate);

export type InkProps = {
  s: Shape; fill?: string; fillOp?: number; sw?: number; rough?: number; bow?: number; color?: string;
  hatch?: {c?: string; gap?: number; ang?: number; w?: number; style?: string}; off?: [number, number];
  op?: number; id?: string; still?: boolean; boilRate?: number;
};
export const Ink: React.FC<InkProps> = ({s, fill, fillOp, sw = 2.2, rough: r = 1.1, bow = 1, color = C.ink, hatch, off = [3, 2], op, id, still, boilRate = 4}) => {
  const b = useBoil(boilRate);
  const base = hash(id ?? JSON.stringify(s));
  const seed = ((base + (still ? 0 : (b % 3) * 7919)) % 2147483646) + 1;
  const o: any = {seed, roughness: r, bowing: bow, stroke: sw > 0 ? color : 'none', strokeWidth: sw, disableMultiStroke: sw < 1.2, preserveVertices: false};
  if (hatch) { o.fill = hatch.c ?? C.ink; o.fillStyle = hatch.style ?? 'hachure'; o.hachureGap = hatch.gap ?? 7; o.hachureAngle = hatch.ang ?? -41; o.fillWeight = hatch.w ?? 1.1; }
  const ps = s.k === 'line' || s.k === 'curve' || sw > 0 || hatch ? gen(s, o) : [];
  return (
    <g opacity={op}>
      {fill ? flat(s, fill, off[0], off[1], fillOp) : null}
      {ps.map((p, i) => <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill={p.fill ?? 'none'} strokeLinecap="round" strokeLinejoin="round" />)}
    </g>
  );
};
// helpers
export const R = (x: number, y: number, w: number, h: number): Shape => ({k: 'rect', x, y, w, h});
export const E = (x: number, y: number, w: number, h: number): Shape => ({k: 'ell', x, y, w, h});
export const Poly = (...p: Pt[]): Shape => ({k: 'poly', p});
export const Ln = (...p: Pt[]): Shape => ({k: 'line', p});
export const Cv = (...p: Pt[]): Shape => ({k: 'curve', p});
export const Pth = (d: string): Shape => ({k: 'path', d});
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 2.2);
export const easeIO = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
