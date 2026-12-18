// Working example of every piece in lib/flow.tsx (one shot every 4 seconds). Register it as a Composition to see it move:
// <Composition id="FlowTest" component={FlowTest} durationInFrames={840} fps={30} width={1920} height={1080} />
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import './lib/fonts';
import {Ink, C, Poly, R, Ln, Pt, clamp, lerp, easeIO, prog} from './lib/ink';
import {Stage, Layer} from './lib/cam';
import {Paper, Grain, Vignette} from './lib/fx';
import {Puppet, Look} from './lib/puppet';
import {House} from './lib/props';
import {WATER, EARTH, WaterBody, Foam, Whirlpool, HoleClip, orbit, Waterfall, Pour, Geyser, Section, crater, Level, FlowArrows, smooth, Measure, InkBar, HeadCount} from './lib/flow';

const MAN: Look = {robe: C.woad, trim: C.gold, hat: 'cap', beard: true}, MAN2: Look = {robe: C.wood, hat: 'cap', hatC: C.madder, young: true};
const Rig: React.FC<{id: string}> = ({id}) => (
  <g><Ink id={id + 'd'} s={R(-95, -6, 190, 26)} fill={C.woodD} sw={2.4} hatch={{gap: 8, ang: 0, w: 0.7}} /><Ink id={id + 'h'} s={R(-86, -44, 50, 38)} fill={C.vellumD} sw={2} />
    <Ink id={id + 't'} s={Poly([-34, -6], [-9, -250], [9, -250], [34, -6])} sw={3.4} color={C.madderD} />
    {[0, 1, 2, 3, 4, 5].map((i) => { const a = (k: number) => lerp(33, 9, k / 6), y = (k: number) => -6 - k * 40; return <Ink key={i} id={id + 'x' + i} s={Ln([-a(i), y(i)], [a(i + 1), y(i + 1)], [-a(i + 1), y(i + 1)], [a(i), y(i)])} sw={1.9} color={C.madderD} />; })}</g>
);
const Barge: React.FC<{id: string}> = ({id}) => <g><Ink id={id} s={Poly([-70, -16], [70, -16], [58, 16], [-58, 16])} fill={C.wood} sw={2.4} hatch={{gap: 8, ang: 0, w: 0.8}} /><Ink id={id + 'c'} s={R(-46, -32, 42, 16)} fill={C.madderD} sw={1.8} /><Ink id={id + 'c2'} s={R(6, -28, 40, 12)} fill={C.woadD} sw={1.8} /></g>;
const base = (x: number) => (x < -620 ? 60 : x < 420 ? 60 + 26 * Math.sin((Math.PI * (x + 620)) / 1040) : x < 540 ? lerp(60, -30, easeIO((x - 420) / 120)) : -34);
const strata = [{y: 0, fill: EARTH.a, hatch: {}}, {y: 190, fill: EARTH.b, hatch: {ang: 30}}, {y: 300, fill: EARTH.salt, hatch: {gap: 22, ang: 88, c: '#8d8577'}}];

export const FlowTest: React.FC = () => {
  const f = useCurrentFrame(), {width: W, height: H} = useVideoConfig(), V = H > W, T = f / 30, k = Math.min(6, Math.floor(T / 4)), t = T - k * 4, q = V ? 0.62 : 0.42;
  const cam = (x: number, y: number, z: number) => ({x, y, z: V ? z * 0.9 : z, r: 0});
  let s: React.ReactNode = null, c = cam(0, 0, 1);
  if (k === 0) { const sink = prog(t, 1, 4) * 260;
    s = <><Whirlpool T={T} q={q} R={V ? 2100 : 1500} /><HoleClip id="hc" q={q}><g transform={`translate(0 ${40 + sink}) rotate(9) scale(1.25)`}><Rig id="rg" /></g></HoleClip>{[0, 1, 2, 3, 4].map((i) => { const o = orbit(t, {t0: -1, t1: 4 + i, r: 460 + i * 60, a: i * 1.35 + 0.4}, 170, q); return o.gone ? null : <g key={i} transform={`translate(${o.x} ${o.y}) rotate(${o.rot}) scale(${o.s})`}><Barge id={'b' + i} /></g>; })}</>; }
  if (k === 1) { const p = prog(t, 0, 4), top = (x: number) => base(x); c = cam(0, 330, 0.98); // hole widens, mine floods
    s = <><WaterBody T={T} x0={-1400} x1={520} y={lerp(8, 44, p)} b={120} id="lk" /><g transform={`translate(-60 ${lerp(4, 40, p)}) rotate(${p * 10}) scale(0.8)`}><Rig id="rg" /></g>
      <Section id="s1" x0={-1400} x1={1400} b={2400} top={top} strata={strata}><Level T={T} id="l1" x={-490} y={600} n={8} lamp={1 - p * 0.7} fill={p * 0.5} /><Pour T={T} id="pr" x={-60} y0={70} y1={620} w={lerp(10, 78, p)} /></Section><Foam T={T} x={-60} y={680} w={90} h={30} /><g transform={`translate(690 -32)`}><House id="hs" w={110} h={80} roof={C.madder} /></g></>; }
  if (k === 2) { const cr = crater(base, -60, 560, 520, 330, 1); c = cam(-230, 120, 1.25); // waterfall into an empty lake
    s = <><Ink id="bank" s={R(-620, 20, 1060, 330)} fill="#B79B70" sw={0} off={[0, 0]} hatch={{gap: 18, ang: 88, w: 0.8}} still /><WaterBody T={T} x0={-640} x1={430} y={lerp(322, 280, t / 4)} b={380} id="pl" col={WATER.sea} dark={WATER.seaD} /><WaterBody T={T} x0={-1500} x1={-612} y={14} b={90} id="cn" col={WATER.sea} dark={WATER.seaD} />
      <Section id="s2" x0={-1500} x1={1000} b={2400} top={cr} strata={strata} step={10} /><Waterfall T={T} x={-622} y={14} to={lerp(322, 280, t / 4)} w={84} p={prog(t, 0, 0.8)} /><Measure x={-400} y0={14} y1={300} p={prog(t, 1.2, 1.8)} text="about 150 ft" size={54} /></>; }
  if (k === 3) { c = cam(760, -130, 1.35); s = <><Section id="s3" x0={-600} x1={2100} b={2400} top={base} strata={strata} /><Ink id="sh" s={R(742, -34, 36, 2400)} fill={EARTH.void} sw={2.4} /><Geyser T={T} x={760} y={-34} h={400 * clamp(t / 1.6)} w={150} /><g transform="translate(1010 -32)"><House id="hs" w={110} h={80} roof={C.madder} /></g></>; }
  if (k === 4) { const p = prog(t, 0.4, 3.6); c = cam(0, 0, 1); // rising stream in a room, with puppets
    s = <><Ink id="wl" s={R(-1100, V ? -1400 : -420, 2200, V ? 1740 : 760)} fill={EARTH.salt} sw={2.4} hatch={{gap: 24, ang: 88, c: '#8d8577', w: 1}} still /><Ink id="fl" s={R(-1100, 340, 2200, 300)} fill={EARTH.saltD} sw={2.6} /><Puppet id="m1" x={-330} y={400} s={1.25} L={MAN} P={{mouth: 5, la: 60, le: 40}} /><Puppet id="m2" x={150} y={400} s={1.25} flip L={MAN2} P={{walk: Math.floor(T * 15) / 15}} /><WaterBody T={T} x0={-1100} x1={1100} y={lerp(420, 310, p)} b={V ? 1500 : 640} id="st" col={WATER.mud} dark={WATER.mudD} amp={8} /></>; }
  if (k === 5) { const rv = 1.6, dir = t > rv ? -1 : 1, path = smooth([[-120, -210], [-190, -80], [-40, 20], [-90, 130], [80, 220], [130, 330]] as Pt[]); // map: a canal runs backwards
    s = <><Ink id="sea" s={Poly(...smooth([[-1100, 340], [-600, 300], [-200, 350], [130, 316], [500, 350], [1100, 300]] as Pt[]), [1100, 1100], [-1100, 1100])} fill={WATER.sea} sw={3} hatch={{gap: 14, ang: 90, w: 0.8}} /><polyline points={path.map((a) => a.join(',')).join(' ')} fill="none" stroke={C.ink} strokeWidth={68} strokeLinejoin="round" /><polyline points={path.map((a) => a.join(',')).join(' ')} fill="none" stroke={WATER.fresh} strokeWidth={60} strokeLinejoin="round" /><Ink id="lkm" s={Poly(...smooth([[-380, -330], [-260, -440], [-60, -430], [90, -340], [60, -230], [-90, -180], [-260, -200], [-380, -330]] as Pt[]))} fill={WATER.fresh} sw={3.4} />
      <FlowArrows path={path} s={dir > 0 ? t * 150 : rv * 150 - (t - rv) * 210} dir={dir} op={clamp(Math.abs(t - rv) / 0.2)} /></>; }
  if (k === 6) s = <><g transform={`translate(${V ? -260 : -800} ${V ? -700 : -230})`}><HeadCount n={50} done={Math.min(50, Math.floor(prog(t, 0.2, 2.6) * 7.01) * 8)} /></g><InkBar id="b1" x={V ? -400 : -60} y={-190} per={V ? 14 : 18} parts={[[30, C.madder], [2, C.gold]]} p={prog(t, 0.4, 1.6)} text="$32 million" /><InkBar id="b2" x={V ? -400 : -60} y={10} per={V ? 14 : 18} parts={[[8.96, C.madder], [3.2, C.woad], [0.64, C.gold]]} p={prog(t, 1.4, 2.4)} text="$12.8 million" /></>;
  return <AbsoluteFill style={{background: C.vellum}}><Paper /><Stage cam={c}><Layer>{s}</Layer></Stage><Grain /><Vignette op={0.5} /></AbsoluteFill>;
};
