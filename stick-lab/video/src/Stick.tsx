import React from 'react';
import {AbsoluteFill, Sequence, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {act, body, limbs, GROUND, P, Body} from './rig';

const h = delayRender('font');
new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`).load().then((f) => { document.fonts.add(f); continueRender(h); });
const W = 1080, H = 1920, SEG = 90;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const line = (pts: P[]) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
// hand-drawn: split each segment and nudge the points, new nudges every few frames (line boil)
const wobble = (pts: P[], seed: number, amp: number): P[] => {
  const out: P[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    for (let k = 1; k <= 3; k++) { const t = k / 3; const j = k === 3 ? 0.4 : 1; out.push([a[0] + (b[0] - a[0]) * t + (rnd(seed + i * 9 + k) - 0.5) * amp * j, a[1] + (b[1] - a[1]) * t + (rnd(seed + i * 13 + k + 50) - 0.5) * amp * j]); }
  }
  return out;
};
const ring = (c: P, r: number, seed: number, amp: number) => { const pts: P[] = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2 + 0.3; const rr = r + (rnd(seed + i) - 0.5) * amp; pts.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]); } return line(pts) + ' Z'; };
const Title: React.FC<{t: string; sub: string; c: string; o?: string}> = ({t, sub, c, o = '#111'}) => (
  <div style={{position: 'absolute', top: 170, width: W, textAlign: 'center', fontFamily: 'Anton', color: c, WebkitTextStroke: `10px ${o}`, paintOrder: 'stroke fill'}}>
    <div style={{fontSize: 150, lineHeight: 1}}>{t}</div><div style={{fontSize: 56, marginTop: 14}}>{sub}</div>
  </div>
);

// 1. notebook doodle: ballpoint ink on lined paper, line boil on threes
const Notebook: React.FC<{f: number}> = ({f}) => {
  const b = body(act(f)), seed = Math.floor(f / 3) * 31;
  return (<AbsoluteFill style={{background: '#fbf8ef'}}><svg width={W} height={H}>
    {[...Array(34)].map((_, i) => <line key={i} x1={0} x2={W} y1={120 + i * 58} y2={120 + i * 58} stroke="#9cc3e6" strokeWidth={3} />)}
    <line x1={130} x2={130} y1={0} y2={H} stroke="#e58a8a" strokeWidth={4} />
    <path d={line(wobble([[60, GROUND + 4], [1020, GROUND + 4]], seed + 7, 10))} stroke="#1c2a6b" strokeWidth={7} fill="none" strokeLinecap="round" />
    <g stroke="#1c2a6b" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {limbs(b).map((l, i) => <path key={i} d={line(wobble(l, seed + i * 100, 9))} />)}
      <path d={ring(b.head, b.r, seed + 900, 8)} fill="#fbf8ef" />
    </g>
  </svg><Title t="NOTEBOOK" sub="ballpoint doodle, line boil" c="#fbf8ef" o="#1c2a6b" /></AbsoluteFill>);
};

// 2. neon: glowing lines on black, motion trails
const NeonFig: React.FC<{b: Body; c: string; o: number}> = ({b, c, o}) => (
  <g stroke={c} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={o}>
    {limbs(b).map((l, i) => <path key={i} d={line(l)} />)}<circle cx={b.head[0]} cy={b.head[1]} r={b.r} />
  </g>
);
const Neon: React.FC<{f: number}> = ({f}) => (
  <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 70%, #1d1240, #05040c 70%)'}}><svg width={W} height={H}>
    <defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
    <g filter="url(#glow)">
      <line x1={0} x2={W} y1={GROUND + 6} y2={GROUND + 6} stroke="#ff3dd2" strokeWidth={8} />
      {[...Array(9)].map((_, i) => <line key={i} x1={W / 2} y1={GROUND + 6} x2={-800 + i * 330} y2={H} stroke="#ff3dd2" strokeWidth={3} opacity={0.5} />)}
      {[4, 3, 2, 1].map((k) => <NeonFig key={k} b={body(act(Math.max(0, f - k * 1.5)))} c="#7a5cff" o={0.12 * (5 - k)} />)}
      <NeonFig b={body(act(f))} c="#5ff6ff" o={1} />
    </g>
  </svg><Title t="NEON" sub="glow and motion trails" c="#5ff6ff" o="#120a2e" /></AbsoluteFill>
);

// 3. bold flat: thick limbs, a face, colour-blocked set, squash on landing
const Bold: React.FC<{f: number}> = ({f}) => {
  const q = act(f), b = body(q), sh = 1 - Math.min(1, q.air / 420) * 0.6;
  return (<AbsoluteFill style={{background: '#ffcf3f'}}><svg width={W} height={H}>
    <circle cx={820} cy={560} r={260} fill="#ff8a3d" /><rect x={-40} y={1100} width={480} height={420} rx={40} fill="#3fc1a5" />
    <rect x={0} y={GROUND} width={W} height={H - GROUND} fill="#2b2d6e" />
    <ellipse cx={b.hip[0]} cy={GROUND + 8} rx={110 * sh} ry={20 * sh} fill="#000" opacity={0.25} />
    <g stroke="#2b2d6e" strokeWidth={30} fill="none" strokeLinecap="round" strokeLinejoin="round">{limbs(b).map((l, i) => <path key={i} d={line(l)} />)}</g>
    <circle cx={b.head[0]} cy={b.head[1]} r={b.r + 10} fill="#ff5a6e" stroke="#2b2d6e" strokeWidth={14} />
    <circle cx={b.head[0] + 18} cy={b.head[1] - 8} r={8} fill="#2b2d6e" /><circle cx={b.head[0] + 42} cy={b.head[1] - 8} r={8} fill="#2b2d6e" />
    <path d={`M${b.head[0] + 14} ${b.head[1] + 22} Q${b.head[0] + 32} ${b.head[1] + 38} ${b.head[0] + 50} ${b.head[1] + 18}`} stroke="#2b2d6e" strokeWidth={8} fill="none" strokeLinecap="round" />
  </svg><Title t="BOLD" sub="flat colour, a face, squash" c="#fff" o="#2b2d6e" /></AbsoluteFill>);
};

// 4. chalkboard: grainy chalk lines, smudges
const Chalk: React.FC<{f: number}> = ({f}) => {
  const b = body(act(f)), seed = Math.floor(f / 2) * 17;
  return (<AbsoluteFill style={{background: 'radial-gradient(circle at 40% 40%, #35574a, #1d3229)'}}><svg width={W} height={H}>
    <defs><filter id="chalk"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed % 50} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="d" /><feComposite in="d" in2="n" operator="in" /></filter></defs>
    <g filter="url(#chalk)" stroke="#f3f1e6" strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={line(wobble([[40, GROUND + 6], [1040, GROUND + 6]], seed, 6))} strokeWidth={10} />
      {limbs(b).map((l, i) => <path key={i} d={line(wobble(l, seed + i * 40, 5))} />)}
      <path d={ring(b.head, b.r, seed + 500, 5)} />
      <path d="M760 360 l60 -60 M820 300 l-10 70 M820 300 l-70 10" stroke="#ffd56b" />
    </g>
  </svg><Title t="CHALK" sub="classroom board" c="#f3f1e6" o="#1d3229" /></AbsoluteFill>);
};

// 5. draw-on: the marker draws him first, then he moves
const DrawOn: React.FC<{f: number}> = ({f}) => {
  const b = body(act(Math.max(f, 22))), rev = Math.min(1, f / 20);
  const ls = limbs(b);
  return (<AbsoluteFill style={{background: '#f7f7f4'}}><svg width={W} height={H}>
    <line x1={60} x2={60 + 960 * rev} y1={GROUND + 4} y2={GROUND + 4} stroke="#222" strokeWidth={6} strokeLinecap="round" />
    <g stroke="#1460d9" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx={b.head[0]} cy={b.head[1]} r={b.r} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, rev * 1.5)} />
      {ls.map((l, i) => { const t = Math.min(1, Math.max(0, rev * 6 - 1 - i)); return <path key={i} d={line(l)} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} />; })}
    </g>
  </svg><Title t="DRAW-ON" sub="marker sketches him live" c="#f7f7f4" o="#1460d9" /></AbsoluteFill>);
};

// 6. ragdoll physics: verlet points and sticks; a ball knocks him down the stairs
type Pt = {x: number; y: number; px: number; py: number};
const STEP0 = 330, STEPW = 150, STEPH = 100, TOP = 1000;
const floorAt = (x: number) => (x < STEP0 ? TOP : Math.min(GROUND, TOP + (Math.floor((x - STEP0) / STEPW) + 1) * STEPH));
const ragdoll = (f: number) => {
  const st = body({...act(0), x: 285, hipL: 4, hipR: -4, shL: -10, shR: 10, kneeL: 0, kneeR: 0, air: 0, torso: 2, elL: 8, elR: 8, squash: 0});
  const dy = TOP - GROUND;
  const names: (keyof Body)[] = ['head', 'neck', 'hip', 'kneeL', 'footL', 'kneeR', 'footR', 'elbL', 'handL', 'elbR', 'handR'];
  const P0 = names.map((n) => { const p = st[n] as P; return {x: p[0], y: p[1] + dy, px: p[0], py: p[1] + dy}; });
  const S: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [1, 7], [7, 8], [1, 9], [9, 10], [0, 2], [3, 5], [7, 9]];
  const len = S.map(([a, c]) => Math.hypot(P0[a].x - P0[c].x, P0[a].y - P0[c].y));
  const ball = {x: -200, y: TOP - 230, vx: 46, vy: 0, r: 70};
  for (let t = 0; t < f; t++) {
    const live = t > 10;
    if (live) { ball.vy += 1.6; ball.x += ball.vx; ball.y += ball.vy; if (ball.y > floorAt(ball.x) - ball.r) { ball.y = floorAt(ball.x) - ball.r; ball.vy *= -0.5; } }
    for (const p of P0) {
      const vx = (p.x - p.px) * 0.99, vy = (p.y - p.py) * 0.99;
      p.px = p.x; p.py = p.y;
      if (live || t > 0) { p.x += vx; p.y += vy + (live ? 1.7 : 0); }
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (live && d < ball.r + 14) { const k = (ball.r + 14 - d) / d; p.x += (p.x - ball.x) * k; p.y += (p.y - ball.y) * k; }
    }
    for (let it = 0; it < 10; it++) {
      S.forEach(([a, c], i) => { const A = P0[a], C = P0[c]; const dx = C.x - A.x, dy2 = C.y - A.y, d = Math.hypot(dx, dy2) || 1, k = (d - len[i]) / d / 2; A.x += dx * k; A.y += dy2 * k; C.x -= dx * k; C.y -= dy2 * k; });
      for (const p of P0) { const g = floorAt(p.x) - 6; if (p.y > g) { p.y = g; p.px = p.x - (p.x - p.px) * 0.6; } }
    }
  }
  return {pts: P0, ball};
};
const Ragdoll: React.FC<{f: number}> = ({f}) => {
  const {pts, ball} = ragdoll(f), q = (i: number): P => [pts[i].x, pts[i].y];
  const L2: P[][] = [[q(1), q(2)], [q(2), q(3), q(4)], [q(2), q(5), q(6)], [q(1), q(7), q(8)], [q(1), q(9), q(10)]];
  const head: P = [pts[0].x, pts[0].y];
  let stairs = `M0 ${TOP} L${STEP0} ${TOP}`; for (let i = 0; i < 6; i++) { const y = Math.min(GROUND, TOP + (i + 1) * STEPH); stairs += ` L${STEP0 + i * STEPW} ${y} L${STEP0 + (i + 1) * STEPW} ${y}`; }
  stairs += ` L${W} ${GROUND} L${W} ${H} L0 ${H} Z`;
  return (<AbsoluteFill style={{background: '#e9eef5'}}><svg width={W} height={H}>
    <path d={stairs} fill="#c9d3e2" stroke="#33415c" strokeWidth={8} strokeLinejoin="round" />
    <circle cx={ball.x} cy={ball.y} r={ball.r} fill="#e8473c" stroke="#33415c" strokeWidth={8} />
    <g stroke="#1b2233" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round">{L2.map((l, i) => <path key={i} d={line(l)} />)}<circle cx={head[0]} cy={head[1]} r={46} fill="#e9eef5" /></g>
  </svg><Title t="RAGDOLL" sub="real physics, no keyframes" c="#fff" o="#33415c" /></AbsoluteFill>);
};

const STYLES = [Notebook, Neon, Bold, Chalk, DrawOn, Ragdoll];
export const STICK_FRAMES = STYLES.length * SEG;
const Seg: React.FC<{C: React.FC<{f: number}>}> = ({C}) => <C f={useCurrentFrame()} />;
export const Stick: React.FC = () => (<AbsoluteFill>{STYLES.map((C, i) => <Sequence key={i} from={i * SEG} durationInFrames={SEG}><Seg C={C} /></Sequence>)}</AbsoluteFill>);
