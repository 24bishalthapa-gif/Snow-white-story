import React from 'react';
import {AbsoluteFill, Img, staticFile, useVideoConfig} from 'remotion';
import {C, rnd, clamp, easeIO, prog} from './ink';
export const Paper: React.FC = () => { const {width: W, height: H} = useVideoConfig(); return <Img src={staticFile(H > W ? 'vellum_v.jpg' : 'vellum.jpg')} style={{position: 'absolute', inset: 0, width: W, height: H}} />; };
export const Grain: React.FC<{op?: number}> = ({op = 1}) => { const {width: W, height: H} = useVideoConfig(); return <Img src={staticFile(H > W ? 'grain_v.jpg' : 'grain.jpg')} style={{position: 'absolute', inset: 0, width: W, height: H, mixBlendMode: 'multiply', opacity: op}} />; };
export const Grade: React.FC<{color: string; op?: number; mode?: any}> = ({color, op = 1, mode = 'multiply'}) => (
  <AbsoluteFill style={{background: color, mixBlendMode: mode, opacity: op}} />
);
export const Vignette: React.FC<{op?: number; color?: string}> = ({op = 0.55, color = '30,23,18'}) => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 50%, rgba(${color},0) 55%, rgba(${color},${op}) 100%)`}} />
);
// a ragged ink blot polygon
export const blotPath = (cx: number, cy: number, r: number, seed: number, n = 28) => {
  const R = rnd(seed); const pts: string[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const rr = r * (0.82 + R() * 0.3); pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`); }
  return pts.join(' ');
};
// Ink bleed: blots spread to cover the frame, then drain away. cov(t) in 0..1
export const inkCover = (t: number, at: number, inD = 0.45, outD = 0.5) => (t < at ? easeIO(prog(t, at - inD, at)) : 1 - easeIO(prog(t, at, at + outD)));
export const InkBleed: React.FC<{cov: number; seed?: number}> = ({cov, seed = 3}) => {
  const {width: W, height: H} = useVideoConfig();
  if (cov <= 0.001) return null;
  const R = rnd(seed); const blots = [];
  for (let i = 0; i < 14; i++) { const x = R() * W, y = R() * H, d = 0.2 + R() * 0.6; blots.push({x, y, d}); }
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      {blots.map((b, i) => { const r = clamp((cov - b.d * 0.5) / (1 - b.d * 0.5)) * 1500; return r > 1 ? <polygon key={i} points={blotPath(b.x, b.y, r, seed * 31 + i)} fill={C.ink} /> : null; })}
      {cov > 0.97 ? <rect width={W} height={H} fill={C.ink} /> : null}
    </svg>
  );
};
// Page turn: the incoming page is revealed right-to-left behind a lifting page edge. p in 0..1
export const PageEdge: React.FC<{x: number}> = ({x}) => { const {width: W, height: H} = useVideoConfig(); return (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    <defs>
      <linearGradient id="curl" x1="0" x2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="0.7" stopColor="#1E1712" stopOpacity="0.35" /><stop offset="1" stopColor="#1E1712" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="flap" x1="0" x2="1"><stop offset="0" stopColor="#d7c49c" /><stop offset="0.8" stopColor="#f3e8cf" /><stop offset="1" stopColor="#c9b48a" /></linearGradient>
    </defs>
    <rect x={x - 60} y={0} width={60} height={H} fill="url(#curl)" />
    <path d={`M ${x} -10 Q ${x + 70} ${H / 2} ${x} ${H + 10} L ${x + 110} ${H + 10} Q ${x + 150} ${H / 2} ${x + 110} -10 Z`} fill="url(#flap)" stroke={C.ink} strokeWidth={2} />
  </svg>
); };
