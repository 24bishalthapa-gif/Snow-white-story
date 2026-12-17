// Hand-lettered labels: an ink arrow draws itself toward the subject, its head pops, then the name is
// stamped letter by letter (each letter lands with a small overshoot, gold ink drying to its colour),
// and a quill underline swashes under it. Positions are given in world space and follow the camera.
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {Cam} from './cam';
import {C, clamp, easeOut, easeIO} from './ink';
import {FELL, FELL_SC} from './fonts';
import ALL from '../labels.json';
import SHORT from '../labels_short.json';

type Lab = {scene: string; t0: number; t1: number; kind: 'name' | 'title' | 'note'; text: string; sub?: string; subT?: number;
  at: [number, number]; to?: [number, number]; d?: number; screen?: boolean; color?: string};
const COL: Record<string, string> = {madder: C.madder, woad: C.woad, verd: '#3f6a3a', ink: C.ink};
const back = (t: number) => { const c1 = 1.9, c3 = c1 + 1; t = clamp(t); return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

export const toScreen = (cam: Cam, p: [number, number], d = 1, W = 1920, H = 1080): [number, number] => {
  const s = 1 + (cam.z - 1) * d, r = (cam.r * Math.min(d, 1) * Math.PI) / 180;
  const x = (p[0] - cam.x * d) * s, y = (p[1] - cam.y * d) * s;
  return [W / 2 + x * Math.cos(r) - y * Math.sin(r), H / 2 + x * Math.sin(r) + y * Math.cos(r)];
};
const halo = (w: number, c = 'rgba(237,224,196,0.96)') => [...Array(12)].map((_, i) => { const a = (i / 12) * Math.PI * 2; return `${(Math.cos(a) * w).toFixed(1)}px ${(Math.sin(a) * w).toFixed(1)}px 0 ${c}`; }).join(',') + ', 0 3px 10px rgba(30,23,18,0.35)';

const Letters: React.FC<{text: string; T: number; t0: number; step: number; color: string}> = ({text, T, t0, step, color}) => (
  <>
    {[...text].map((ch, i) => {
      const p = clamp((T - (t0 + i * step)) / 0.26);
      if (p <= 0) return <span key={i} style={{opacity: 0}}>{ch === ' ' ? '\u00a0' : ch}</span>;
      const b = back(p);
      return (
        <span key={i} style={{display: 'inline-block', opacity: clamp(p * 3), transform: `translateY(${(1 - b) * 18}px) scale(${1.55 - 0.55 * b}) rotate(${(1 - b) * (i % 2 ? 8 : -8)}deg)`,
          color: p < 0.55 ? C.gold : color, transformOrigin: '50% 80%'}}>{ch === ' ' ? '\u00a0' : ch}</span>
      );
    })}
  </>
);

const One: React.FC<{L: Lab; cam: Cam; T: number}> = ({L, cam, T}) => {
  const {width: W, height: H} = useVideoConfig();
  if (T < L.t0 || T > L.t1) return null;
  const out = 1 - easeIO(clamp((T - (L.t1 - 0.3)) / 0.3));
  const A = L.screen ? L.at : toScreen(cam, L.at, L.d ?? 1, W, H);
  const B = L.to ? (L.screen ? L.to : toScreen(cam, L.to, L.d ?? 1, W, H)) : null;
  const color = COL[L.color ?? (L.kind === 'name' ? 'madder' : 'ink')];
  const size = L.kind === 'title' ? 92 : L.kind === 'name' ? 60 : 50;
  const step = L.kind === 'title' ? 0.045 : 0.03;
  const tText = L.t0 + (B ? 0.22 : 0.05);
  const tLine = tText + L.text.length * step + 0.12;
  const ul = easeOut(clamp((T - tLine) / 0.35));
  // text placement: on the far side of the arrow
  let tx = '-50%', ty = '-50%', ox = 0, oy = 0;
  if (B) {
    const dx = B[0] - A[0], dy = B[1] - A[1];
    if (Math.abs(dx) >= Math.abs(dy) * 0.8) { tx = dx > 0 ? '-100%' : '0%'; ox = dx > 0 ? -16 : 16; }
    else { ty = dy > 0 ? '-100%' : '0%'; oy = dy > 0 ? -12 : 12; }
  }
  // arrow
  let arrow = null;
  if (B) {
    const p = easeOut(clamp((T - L.t0) / 0.38));
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len, bend = (B[0] > A[0] ? 1 : -1) * 0.18 * len;
    const cx = (A[0] + B[0]) / 2 + nx * bend, cy = (A[1] + B[1]) / 2 + ny * bend;
    const ang = Math.atan2(B[1] - cy, B[0] - cx);
    const hp = back(clamp((T - L.t0 - 0.3) / 0.24)), hl = 22 * hp;
    const head = `M ${B[0] - Math.cos(ang - 0.45) * hl} ${B[1] - Math.sin(ang - 0.45) * hl} L ${B[0]} ${B[1]} L ${B[0] - Math.cos(ang + 0.45) * hl} ${B[1] - Math.sin(ang + 0.45) * hl}`;
    const d = `M ${A[0]} ${A[1]} Q ${cx} ${cy} ${B[0]} ${B[1]}`;
    arrow = (
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: out}}>
        <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke="rgba(237,224,196,0.9)" strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke={C.ink} strokeWidth={3.6} fill="none" strokeLinecap="round" />
        {hp > 0.01 ? <><path d={head} stroke="rgba(237,224,196,0.9)" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={head} stroke={C.ink} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></> : null}
        <circle cx={A[0]} cy={A[1]} r={5 * back(clamp((T - L.t0) / 0.2))} fill={C.ink} />
      </svg>
    );
  }
  const subP = L.sub ? clamp((T - (L.subT ?? tLine)) / 0.35) : 0;
  return (
    <>
      {arrow}
      <div style={{position: 'absolute', left: A[0] + ox, top: A[1] + oy, transform: `translate(${tx}, ${ty}) translateY(${(1 - out) * -14}px)`, opacity: out,
        textAlign: tx === '-100%' ? 'right' : tx === '0%' ? 'left' : 'center', whiteSpace: 'nowrap'}}>
        <div style={{fontFamily: L.kind === 'title' ? FELL_SC : FELL, fontSize: size, lineHeight: 1.05, textShadow: halo(L.kind === 'title' ? 5 : 4), letterSpacing: L.kind === 'title' ? 3 : 0.5}}>
          <Letters text={L.text} T={T} t0={tText} step={step} color={color} />
        </div>
        <div style={{height: 4, marginTop: 4, borderRadius: 3, background: color, transform: `scaleX(${ul}) rotate(-0.7deg)`, transformOrigin: tx === '-100%' ? '100% 50%' : tx === '0%' ? '0% 50%' : '50% 50%',
          opacity: ul > 0.001 ? 1 : 0, boxShadow: '0 0 0 3px rgba(237,224,196,0.85)'}} />
        {L.sub ? (
          <div style={{fontFamily: FELL, fontStyle: 'italic', fontSize: size * 0.6, color: C.ink, textShadow: halo(3), opacity: subP, transform: `translateY(${(1 - easeOut(subP)) * 10}px)`, marginTop: 2}}>{L.sub}</div>
        ) : null}
      </div>
    </>
  );
};

export const Labels: React.FC<{scene: string; cam: Cam; T: number}> = ({scene, cam, T}) => {
  const {width, height} = useVideoConfig();
  return (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    {((height > width ? SHORT : ALL) as Lab[]).filter((l) => l.scene === scene).map((l, i) => <One key={i} L={l} cam={cam} T={T} />)}
  </AbsoluteFill>
  );
};
