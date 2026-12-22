// Onoda (1974), Short, 1080x1920. Lantern Box paper dioramas with the dynamic camera kit.
// Every scene is a small set mounted only while it is on screen; times come from the owner's voiceover
// (timeline.json: word times from Vosk, character lines inserted by tools/build_voice.py).
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CardArt, PaperCard, PaperBridge, CardSpec, surfaceTex} from './stage/paper';
import {Cam, Lens, Lights, Desk, Thread, LampGlow, Dust, camAt, motionAt, Shot, Key, V3, LIGHT} from './stage/world';
import {Captions, Word} from './stage/captions';
import {NameTagArt} from './stage/casefile';
import {Puppet, Pose} from './lib/puppet';
import {clamp, lerp, easeIO, easeOut, C} from './lib/ink';
import {FONT} from './stage/fonts';
import * as A from './art';
import * as B2 from './art2';
import TL from './timeline.json';

const FPS = 30;
export const ONODA_FRAMES = Math.ceil((TL.duration + 1.4) * FPS);
const F = (t: number) => Math.round(t * FPS);
const WORDS = TL.words as (Word & {who?: string})[];
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, '');
// frame where a word is first said at or after time `after` (s)
const cue = (w: string, after = 0) => { const x = WORDS.find((k) => k.s >= after - 0.05 && norm(k.w) === norm(w)); return x ? F(x.s) : F(after); };
const CH = Object.fromEntries(TL.chars.map((c) => [c.who, c])) as Record<string, {s: number; e: number}>;
// is a character talking at frame f (for mouth flaps)
const talking = (who: string, f: number) => { const c = CH[who]; return f >= F(c.s) && f <= F(c.e) && Math.floor(f / 3) % 2 === 0; };

type Placed = CardSpec & {art: React.ReactNode; u: number; position: V3; rotation?: V3; emissive?: number; shadow?: boolean; key?: string; lit?: boolean};
type Built = {cards: Placed[]; three?: React.ReactNode; light: keyof typeof LIGHT; ground?: boolean};
type Scene = {a: number; b: number; shots: Shot[]; build: (f: number) => Built};

const PB: [number, number, number, number] = [-115, -430, 240, 435]; // puppet box (with a rifle)
const DESK_Y = -0.315;
const flat = (rz = 0): V3 => [-Math.PI / 2, 0, rz];
const LK = {...A.LOOK, ...B2.LOOK2};
const pup = (id: string, L: keyof typeof LK, P: Pose, position: V3, opt: Partial<Placed> & {flip?: boolean} = {}): Placed =>
  ({id, box: PB, u: 0.0045, position, art: <Puppet id={id} L={LK[L]} flip={opt.flip} P={P} />, ...opt});
const tag = (id: string, name: string, sub: string, x: number, y: number, z: number, f: number, at: number, u = 0.0022): Placed => {
  const drop = Math.max(0, 1 - clamp((f - at) / 10));
  return {id, freeze: true, box: [-260, 5, 520, 130], u, position: [x, y + drop * 2.2, z], art: <NameTagArt id={id + 'a'} name={name} sub={sub} />};
};
const tagThread = (p: Placed) => <Thread from={[p.position[0], p.position[1] + 0.02, p.position[2]]} len={5} />;
const k = (f: number, p: V3, l: V3, o: Partial<Key> = {}): Key => ({f, p, l, fov: 40, blur: 2, ...o});

// ---------- shared sets ----------
const JungleGround: React.FC<{c?: string}> = ({c = '#5b5a36'}) => {
  const tex = useMemo(() => surfaceTex(c, 6, (g, r) => { for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,60,30' : '110,90,50'},${0.25 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 10, 2 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill(); } }), [c]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]} receiveShadow><planeGeometry args={[40, 30]} /><meshLambertMaterial map={tex} /></mesh>;
};
// the jungle flats around a clearing; v shifts the layout so sets don't repeat exactly
const jungle = (v: number, opts: {near?: boolean} = {}): Placed[] => {
  const s = (i: number) => ((v * 7 + i * 13) % 10) / 10;
  const out: Placed[] = [
    {id: 'ridge' + (v % 2), freeze: true, box: [-1200, -560, 2400, 565], res: 1, u: 0.007, position: [0, 0, -11], art: <A.Ridge id={'rg' + (v % 2)} h={420} />, shadow: false},
    {id: 'ridgeN' + (v % 2), freeze: true, box: [-1200, -420, 2400, 425], res: 1, u: 0.006, position: [1, 0, -8], art: <A.Ridge id={'rgn' + (v % 2)} h={300} c="#4c7051" />, shadow: false},
  ];
  [[-3.2, -5.5, 1.0, 30], [3.0, -6.2, 1.1, -50], [-1.2, -7.2, 0.9, 20], [1.6, -4.4, 1.0, 60], [-4.4, -3.0, 1.2, -30], [4.6, -2.6, 1.15, 40]].forEach(([x, z, sc, lean], i) => {
    out.push({id: 'palm' + i, freeze: true, box: [-260, -760, 520, 765], res: 1.2, u: 0.006 * sc, position: [x + (s(i) - 0.5) * 0.6, 0, z], art: <A.Palm id={'pm' + i} h={560 + i * 20} lean={lean} />});
  });
  [[-2.2, -2.0], [2.4, -1.6], [-0.6, -3.6], [0.9, -2.9], [-3.4, -0.6], [3.5, -0.4]].forEach(([x, z], i) => {
    out.push({id: 'fern' + i, freeze: true, box: [-300, -300, 600, 305], res: 1.2, u: 0.0035, position: [x + (s(i + 3) - 0.5) * 0.5, 0, z], art: <A.Fern id={'fn' + i} w={280} />});
  });
  [[-1.5, -1.2], [1.6, -4.0], [-2.8, -4.6]].forEach(([x, z], i) => out.push({id: 'bush' + i, freeze: true, box: [-220, -200, 440, 205], res: 1.2, u: 0.0042, position: [x, 0, z], art: <A.Bush id={'bs' + i} w={320} />}));
  if (opts.near) [[-1.25, 1.2], [1.35, 1.0]].forEach(([x, z], i) => out.push({id: 'fernN' + i, freeze: true, box: [-300, -300, 600, 305], res: 1.2, u: 0.0042, position: [x, 0, z], art: <A.Fern id={'fnn' + i} w={300} c="#3c6537" />}));
  return out;
};
const DeskSet: React.FC<{lamp?: V3}> = ({lamp = [1.6, 0.9, 0.6]}) => (
  <>
    <Desk />
    <LampGlow at={lamp} power={1} reach={6} />
    <spotLight position={[-1.2, 3.2, 2.4]} target-position={[0, -0.3, 0]} angle={0.6} penumbra={0.8} color="#ffd9a8" intensity={10} distance={10} decay={1.3} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0006} />
  </>
);
const Sea: React.FC = () => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -2]} receiveShadow><planeGeometry args={[60, 40]} /><meshStandardMaterial color="#3f6f7a" roughness={0.25} metalness={0.15} /></mesh>;
const Sand: React.FC = () => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -7]} receiveShadow><planeGeometry args={[60, 8]} /><meshLambertMaterial color="#d9c49a" /></mesh>;
const Bullets: React.FC<{n?: number; at: V3}> = ({n = 60, at}) => (
  <group position={at}>
    {[...Array(n)].map((_, i) => {
      const row = Math.floor(i / 12), col = i % 12;
      return (
        <group key={i} position={[col * 0.034 + (row % 2) * 0.017, 0.035, row * 0.03]}>
          <mesh castShadow><cylinderGeometry args={[0.011, 0.011, 0.07, 14]} /><meshStandardMaterial color="#e0b850" metalness={0.45} roughness={0.38} /></mesh>
          <mesh position={[0, 0.045, 0]} castShadow><coneGeometry args={[0.0105, 0.024, 14]} /><meshStandardMaterial color="#d08a50" metalness={0.45} roughness={0.4} /></mesh>
        </group>
      );
    })}
  </group>
);
const Flash: React.FC<{f: number; at: number; pos: V3; power?: number}> = ({f, at, pos, power = 1}) => {
  const d = f - at; const g = d >= 0 && d < 6 ? (d < 2 ? 1 : 1 - (d - 2) / 4) : 0;
  return g > 0 ? <LampGlow at={pos} power={2.2 * g * power} reach={6} /> : null;
};


type Box = [number, number, number, number];
// a spring from 0 to 1 that starts at frame `at` (bubbles and pop-ins)
const popS = (f: number, at: number) => (f < at ? 0 : spring({frame: f - at, fps: FPS, config: {damping: 11, stiffness: 170}}));
// a bubble card scaled by its pop (unlit, so it reads as clean white in any light)
const bub = (id: string, art: React.ReactNode, box: Box, u: number, position: V3, sc: number): Placed[] => (sc <= 0.01 ? [] : [{id, box, u: u * sc, position, art, shadow: false, lit: false, border: 4}]);
// how many of these frames have been reached (words typed so far)
const upTo = (f: number, cues: number[]) => cues.filter((c) => f >= c).length;
// the map cards: one map of the region, one close-up of Lubang, far apart so a cut moves between them
const MAPU = 0.004, BIG0: V3 = [-2, 2.2, -2], DET0: V3 = [20, 2, -2];
const mw = (o: V3, p: [number, number], dz = 0): V3 => [o[0] + p[0] * MAPU, o[1] - p[1] * MAPU, o[2] + dz];
const mk = (f: number, xy: [number, number] | V3, z0: number, d: number, o: Partial<Key> = {}): Key => k(f, [xy[0], xy[1], z0 + d], [xy[0], xy[1], z0], {fov: 40, focus: [xy[0], xy[1], z0], blur: 0.3, ...o});
const bigMap = (): Placed => ({id: 'mapBig', freeze: true, box: [0, 0, B2.MAP.big.W, B2.MAP.big.H], res: 2.4, border: 0, u: MAPU, position: BIG0, shadow: false, lit: false, art: <B2.MapArt k="big" cities={['tokyo', 'manila']} />});
const detMap = (): Placed => ({id: 'mapDet', freeze: true, box: [0, 0, B2.MAP.det.W, B2.MAP.det.H], res: 2.2, border: 0, u: MAPU, position: DET0, shadow: false, lit: false, art: <B2.MapArt k="det" />});
// a flight on the big map: the dashed route so far, the plane turned along it, a ring when it lands
const flight = (id: string, from: string, to: string, bend: number, t: number, ring: number, label?: string): Placed[] => {
  const m = B2.MAP.big, tt = clamp(t), {p, ang} = B2.flightAt(m.pts[from], m.pts[to], bend, tt);
  return [
    {id: 'route' + id, box: [0, 0, m.W, m.H], res: 2, border: 0, u: MAPU, position: [BIG0[0], BIG0[1], BIG0[2] + 0.004], shadow: false, lit: false, art: <B2.FlightPath k="big" from={from} to={to} bend={bend} p={tt} ring={ring} label={label} />},
    {id: 'planeTop', freeze: true, box: [-70, -70, 140, 140], res: 2, border: 3, u: 0.0013, position: mw(BIG0, p, 0.012), rotation: [0, 0, -ang], shadow: false, lit: false, art: <B2.PlaneTop />},
  ];
};
const logCard = (x: number, z: number): Placed => ({id: 'log', freeze: true, box: [-155, -100, 350, 104], res: 1.4, u: 0.0045, position: [x, 0, z], art: <B2.Log />});
// a wooden ammunition crate with rounds standing in it
const AmmoCrate: React.FC<{at: V3}> = ({at}) => (
  <group position={at}>
    <mesh position={[0, 0.1, 0]} castShadow receiveShadow><boxGeometry args={[0.5, 0.2, 0.24]} /><meshLambertMaterial color="#8a6a44" /></mesh>
    <mesh position={[0, 0.07, 0.1205]}><boxGeometry args={[0.5, 0.012, 0.002]} /><meshLambertMaterial color="#5c432b" /></mesh>
    <mesh position={[0, 0.14, 0.1205]}><boxGeometry args={[0.5, 0.012, 0.002]} /><meshLambertMaterial color="#5c432b" /></mesh>
    <Bullets at={[-0.205, 0.16, -0.075]} n={60} />
  </group>
);
// the three things thrown at Onoda in the last scene: in, a bounce off him, a fall to the ground (same path in both scenes)
const THROWN = [['leafB', 'leaflets', 145, -1], ['env', 'letters', 146, 1], ['fam', 'family', 147.5, -1]] as const;
const thrownAt = (f: number, at: number, side: number, ox: number): {p: V3; r: V3} | null => {
  const d = f - (at - 8);
  if (d < 0) return null;
  if (d < 8) { const t = d / 8; return {p: [lerp(ox + side * 2.4, ox + side * 0.22, t), lerp(2.2, 1.25, t), lerp(-0.6, -1.1, t)], r: [0, 0, t * 4 * side]}; }
  const kk = d - 8, y = 1.25 + 0.03 * kk - 0.0026 * kk * kk;
  if (y <= 0.012) { const kl = (0.03 + Math.sqrt(0.0009 + 4 * 0.0013 * 1.238)) / 0.0052; return {p: [ox + side * (0.22 + 0.028 * kl), 0.012, -1.1 + 0.004 * kl], r: [-Math.PI / 2, 0, side * 0.4]}; }
  return {p: [ox + side * (0.22 + 0.028 * kk), y, -1.1 + 0.004 * kk], r: [kk * 0.25, 0, side * (2 + kk * 0.3)]};
};
const thrownCards = (f: number, ox: number): Placed[] => THROWN.flatMap(([id, w, t, side]) => {
  const q = thrownAt(f, cue(w, t), side, ox); if (!q) return [];
  const art = id === 'leafB' ? <A.Leaflet id="lfb" big /> : id === 'env' ? <A.Envelope id="ev" /> : <A.FamilyPhoto id="fp" />;
  const box: Box = id === 'leafB' ? [0, 0, 300, 400] : id === 'env' ? [0, 0, 320, 200] : [0, 0, 300, 380];
  return [{id, freeze: true, box, res: 1.6, border: 0, u: 0.0011, position: q.p, rotation: q.r, shadow: true, art}];
});

// ---------- the scenes ----------
const S: Scene[] = [];
const add = (a: number, b: number, shots: (a: number, b: number) => Shot[], build: (f: number, a: number, b: number) => Built) => S.push({a, b, shots: shots(a, b), build: (f) => build(f, a, b)});
const T = (t: number) => F(t) - 4; // scene boundary a little before a sentence

// 1. "In 1974, a Japanese soldier walked out of the jungle to surrender."
add(0, T(5.31), (a, b) => [{a, b, hand: 0.006, keys: [
  k(a, [0.4, 4.6, 4.2], [0, 0.6, -2.5], {fov: 48, focus: [0, 1, -1.6], blur: 1.5}),
  k(a + 40, [0.2, 1.4, 3.4], [0, 1.05, -1.5], {focus: [0, 1, -1.6], ease: 'out'}),
  k(b, [0.15, 1.3, 2.9], [0, 1.05, -1.3], {focus: [0, 1, -1.2]})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a)), z = lerp(-3.4, -1.2, p);
  return {light: 'day', cards: [...jungle(1, {near: true}), pup('onO', 'onodaO', {walk: Math.floor(f / 2) / 15, hd: 2}, [0, 0, z])]};
});
// 2. "His war had ended twenty-nine years earlier." a flip counter runs back from 1974 to 1945 and Onoda turns young
add(T(5.31), T(8.73), (a, b) => [{a, b, hand: 0.003, hits: [{f: cue('earlier', 7.5), a: 0.012}], keys: [
  k(a, [0.7, 1.6, 3.2], [0, 1.4, -1.3], {fov: 42, focus: [0, 1.4, -1.3], blur: 1.4}),
  k(b, [0.12, 1.5, 2.3], [0, 1.45, -1.3], {fov: 42, focus: [0, 1.4, -1.3], blur: 1.6})]}],
(f) => {
  const s0 = cue('ended', 6), s1 = cue('earlier', 7.5);
  const yr = 1974 - Math.round(29 * easeIO(clamp((f - s0) / (s1 - s0))));
  const flip = f > s0 && f < s1 ? (f % 2) * 0.6 : 0;
  return {light: 'day', cards: [...jungle(11, {near: true}),
    {id: 'year', box: [0, 0, 520, 300], res: 2, border: 4, u: 0.0016, position: [-0.416, 2.4, -1.25], art: <A.YearFlip year={yr} flip={flip} />},
    f >= s1 ? pup('yY', 'onodaYrifle', {hd: 0}, [0, 0, -1.4]) : pup('yO', 'onodaO', {hd: -4}, [0, 0, -1.4])]};
});
// 3. "His rifle still worked, and he had five hundred rounds." his hideout: on a log with the rifle, a crate of rounds
add(T(8.73), T(12.81), (a, b) => {
  const c5 = cue('five', 10.5);
  return [{a, b, hand: 0.003, hits: [{f: c5, a: 0.01}], keys: [
    k(a, [-1.1, 1.15, 2.0], [-0.4, 0.8, -1.3], {fov: 42, focus: [-0.4, 0.8, -1.3], blur: 2}),
    k(c5 - 6, [-0.75, 1.05, 1.6], [-0.35, 0.78, -1.3], {fov: 42, focus: [-0.4, 0.8, -1.3], blur: 2}),
    k(c5 + 3, [0.5, 0.64, -0.3], [0.5, 0.2, -1.05], {fov: 36, focus: [0.5, 0.22, -1.05], blur: 3, ease: 'out'}),
    k(b, [0.5, 0.6, -0.38], [0.5, 0.2, -1.05], {fov: 34, focus: [0.5, 0.22, -1.05], blur: 3})]}];
},
(f) => {
  const cw = cue('worked', 9.5), work = f > cw && f < cw + 14 ? Math.sin(((f - cw) / 14) * Math.PI) * 22 : 0;
  return {light: 'day', cards: [...jungle(12), logCard(-0.4, -1.42), pup('rS', 'onodaO', {sit: true, ra: 25 + work, re: 55, la: 20, le: 40, hd: 10}, [-0.45, 0, -1.3])],
    three: <AmmoCrate at={[0.5, 0, -1.05]} />};
});
// 4. "His name was Hiroo Onoda."
add(T(12.81), T(15.42), (a, b) => [{a, b, hand: 0.004, keys: [
  k(a, [1.2, 1.3, 2.6], [-2, 1.1, -0.5], {roll: -0.2, focus: [0, 1.2, -0.6], blur: 2}),
  k(a + 10, [0.3, 1.2, 2.4], [0, 1.05, -0.6], {roll: 0, focus: [0, 1.2, -0.6], blur: 2, ease: 'out'}),
  k(b, [0.2, 1.25, 1.9], [0, 1.15, -0.6], {focus: [0, 1.2, -0.6], blur: 2})]}],
(f, a) => {
  const t = tag('tOnoda', 'Hiroo Onoda', 'Second Lieutenant, 1944', 0.3, 1.85, -0.4, f, cue('hiroo', 12.5));
  return {light: 'day', ground: false, cards: [{id: 'barracks', freeze: true, box: [-1150, -710, 2300, 715], res: 1, border: 0, u: 0.0034, position: [0.3, 0, -3.2], shadow: false, art: <B2.Barracks />},
    ...[-2.6, 3.4].map((x, i) => ({id: 'palm' + i, key: 'yp' + i, freeze: true, box: [-260, -760, 520, 765] as Box, res: 1.2, u: 0.0045, position: [x, 0, -2.6] as V3, art: <A.Palm id={'pm' + i} h={560 + i * 20} lean={[20, -30][i]} />})),
    ...(['soldierA', 'soldierB', 'akatsu'] as const).map((L, i) => pup('dr' + i, L, {walk: Math.floor(f / 2) / 15 + i * 0.3}, [lerp(-2.4, 2.4, ((f / 160 + i * 0.33) % 1)), 0, -2.3 - i * 0.15])),
    pup('onY', 'onodaY', {la: 6, ra: -4, hd: 0}, [0, 0, -0.6]), t],
    three: <><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow><planeGeometry args={[40, 30]} /><meshLambertMaterial color="#b8a27e" /></mesh>{tagThread(t)}</>};
});
// 5. "In December 1944, the army sent him, a young lieutenant trained in guerrilla warfare, to Lubang, a small island
// in the Philippines." a real map: the plane flies from Tokyo to Lubang, then a cut to the island itself
add(T(15.42), T(24.66), (a, b) => {
  const cs = cue('sent', 17.5), cl = cue('lubang', 21), csm = cue('small', 22);
  const M = B2.MAP.big, tk = mw(BIG0, M.pts.tokyo), lb = mw(BIG0, M.pts.lubang), mid = mw(BIG0, B2.flightAt(M.pts.tokyo, M.pts.lubang, -0.2, 0.5).p);
  const dl = mw(DET0, B2.MAP.det.pts.lubang);
  return [
    {a, b: csm - 1, hand: 0.002, hits: [{f: cl, a: 0.008}], keys: [
      mk(a, [tk[0] - 0.4, tk[1] - 0.05], BIG0[2], 3.6), mk(cs, [tk[0] - 0.35, tk[1] - 0.12], BIG0[2], 3.1),
      mk(Math.round((cs + cl) / 2), [mid[0], mid[1]], BIG0[2], 5.6), mk(cl, [lb[0] + 0.1, lb[1] + 0.15], BIG0[2], 3.2),
      mk(csm - 1, [lb[0], lb[1]], BIG0[2], 0.7, {ease: 'in'})]},
    {a: csm - 1, b, hand: 0.002, keys: [mk(csm - 1, [dl[0], dl[1]], DET0[2], 1.2), mk(csm + 12, [dl[0] + 0.12, dl[1] - 0.05], DET0[2], 3.2, {ease: 'out'}), mk(b, [DET0[0] + 520 * MAPU, DET0[1] - 660 * MAPU], DET0[2], 6.3)]}];
},
(f) => {
  const cs = cue('sent', 17.5), cl = cue('lubang', 21), csm = cue('small', 22);
  if (f < csm - 1) return {light: 'map', ground: false, cards: [bigMap(), ...flight('1', 'tokyo', 'lubang', -0.2, easeIO(clamp((f - cs) / (cl - cs))), clamp((f - cl) / 8), 'Lubang')]};
  return {light: 'map', ground: false, cards: [detMap()]};
});
// 6. "His orders: never surrender, and never take his own life." an officer on a crate, his men in a line, his words typed out
const ORD = () => [cue('never', 25.5), cue('surrender', 25.9), cue('never', 27), cue('take', 27.4), cue('his', 27.7), cue('own', 28), cue('life', 28.1)];
add(T(24.66), T(29.19), (a, b) => {
  const w = ORD();
  return [{a, b, hand: 0.004, hits: [{f: w[1], a: 0.012}, {f: w[6], a: 0.012}], keys: [
    k(a, [0.5, 1.5, 3.9], [0.2, 1.4, -1.6], {fov: 44, focus: [0, 1.3, -1.6], blur: 1.4}),
    k(w[0] - 4, [-0.45, 1.85, 2.9], [-0.5, 1.95, -1.5], {fov: 44, focus: [-0.6, 1.9, -1.5], blur: 1.6, ease: 'out'}),
    k(w[2] - 2, [-0.3, 1.8, 2.8], [-0.35, 1.85, -1.5], {fov: 44, focus: [-0.4, 1.9, -1.5], blur: 1.6}),
    k(b, [-0.15, 1.75, 2.7], [-0.2, 1.8, -1.5], {fov: 44, focus: [-0.3, 1.9, -1.5], blur: 1.6})]}];
},
(f) => {
  const w = ORD(), n = upTo(f, w), talk = f >= w[0] - 2 && f <= w[6] + 8 && Math.floor(f / 3) % 2 === 0;
  return {light: 'day', cards: [...jungle(13),
    {id: 'tentC', freeze: true, box: [-265, -265, 530, 270], res: 1.2, u: 0.0045, position: [2.3, 0, -3.6], art: <B2.CampTent />},
    {id: 'crate', freeze: true, box: [-95, -115, 190, 120], res: 1.4, u: 0.0045, position: [-0.95, 0, -1.56], art: <B2.CrateArt />},
    pup('off', 'officer', {mouth: talk ? 3 : 0, ra: n > 0 ? 70 : -6, re: n > 0 ? 20 : 14, hd: -2}, [-0.95, 0.5, -1.5]),
    ...(['onodaYrifle', 'soldierA', 'akatsu', 'soldierB'] as const).map((L, i) => pup('ln' + i, L, {hd: 4}, [0.3 + i * 0.5, 0, -1.25 - i * 0.3], {flip: true})),
    ...bub('bubO', <B2.SpeechBubble id="sbo" w={700} h={440} size={74} lines={['NEVER SURRENDER.', 'NEVER TAKE', 'YOUR OWN LIFE.']} n={n} />, [-360, -225, 720, 525], 0.0016, [-0.45, 2.75, -1.45], popS(f, w[0] - 6))]};
});
// 7. "The Americans landed in February 1945." landing craft on a calm sea
add(T(29.19), T(32.40), (a, b) => [{a, b, hand: 0.006, keys: [
  k(a, [-1.3, 0.42, 2.2], [0.3, 0.3, -1.6], {fov: 42, focus: [0.2, 0.3, -1.4], blur: 1.4}),
  k(b - 10, [-0.5, 0.38, 1.7], [0.3, 0.3, -1.6], {fov: 42, focus: [0.2, 0.3, -1.4], blur: 1.4}),
  k(b, [-0.6, 0.5, 2.8], [6, 0.5, -1], {fov: 42, roll: -0.22, focus: [0, 0.3, -2], blur: 1.2, ease: 'in'})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a));
  const boats: Placed[] = [[-1.7, -0.9], [0.3, -1.6], [2.2, -0.6]].map(([x, z], i) => ({id: 'lc', key: 'lc' + i, freeze: true, box: [-210, -100, 470, 105], res: 1.4, u: 0.004, position: [x, 0.0, z - p * 2.2 + 0.6], art: <A.LandingCraft id="lca" />}));
  const shore: Placed[] = [[-3, -7.4], [-1.2, -7.8], [0.8, -7.5], [2.6, -7.9], [4.2, -7.3]].map(([x, z], i) => ({id: 'palm' + (i % 6), key: 'sp' + i, freeze: true, box: [-260, -760, 520, 765], res: 1.2, u: 0.0055, position: [x, 0.02, z], art: <A.Palm id={'pm' + (i % 6)} h={560 + (i % 6) * 20} lean={30} />}));
  return {light: 'day', ground: false, cards: [{id: 'ridge0', freeze: true, box: [-1200, -560, 2400, 565], res: 1, u: 0.007, position: [0, 0, -11], art: <A.Ridge id="rg0" h={420} />, shadow: false}, ...shore, ...boats], three: <><Sea /><Sand /></>};
});
// 8. "Onoda and three of his men slipped into the hills."
add(T(32.40), T(36.18), (a, b) => [{a, b, hand: 0.006, keys: [
  k(a, [-1.8, 1.0, 2.6], [-4, 1.0, -1], {fov: 42, roll: 0.2, focus: [-0.8, 1, -1.4], blur: 1.8}),
  k(a + 9, [-1.6, 1.0, 2.6], [-0.8, 0.9, -1.4], {fov: 42, roll: 0, focus: [-0.8, 1, -1.4], blur: 1.8, ease: 'out'}),
  k(b, [0.9, 1.05, 2.4], [1.0, 0.95, -2.0], {fov: 42, focus: [1, 1, -2], blur: 1.8})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a)), w = Math.floor(f / 2) / 15;
  const men = (['onodaO', 'akatsu', 'shimada', 'kozuka'] as const).map((L, i) => pup('m' + i, L, {walk: w + i * 0.27, hd: 3}, [lerp(-1.8, 1.6, p) - i * 0.55, 0, -1.4 - i * 0.18 - p * 0.6]));
  return {light: 'day', cards: [...jungle(2), ...men]};
});
// 9. "That October, they found a note from the islanders. 'The war ended ... Come down from the mountains.'"
add(T(36.18), T(43.95), (a, b) => {
  const cq = cue('the', 39.4);
  return [
    {a, b: cq - 2, hand: 0.005, keys: [k(a, [1.4, 1.2, 2.6], [0, 1.0, -1.2], {fov: 42, focus: [-0.3, 1.2, -1.4], blur: 1.8}), k(cq - 2, [0.6, 1.25, 1.6], [-0.3, 1.2, -1.35], {fov: 40, focus: [-0.3, 1.2, -1.4], blur: 2})]},
    {a: cq - 2, b, hand: 0.003, hits: [{f: cq - 2, a: 0.008}], keys: [k(cq - 2, [-0.1, 1.28, -0.45], [-0.3, 1.25, -1.36], {fov: 34, focus: [-0.3, 1.25, -1.37], blur: 3}), k(cq + 6, [-0.22, 1.27, -0.75], [-0.3, 1.25, -1.36], {fov: 30, focus: [-0.3, 1.25, -1.37], blur: 3, ease: 'out'}), k(b, [-0.24, 1.26, -0.8], [-0.3, 1.25, -1.36], {fov: 29, focus: [-0.3, 1.25, -1.37], blur: 3})]}];
},
() => ({light: 'day', cards: [...jungle(3),
  {id: 'trunk', freeze: true, box: [-80, -1200, 160, 1205], res: 1.2, u: 0.0022, position: [-0.3, 0, -1.42], art: <A.Palm id="tr" h={1100} lean={10} />},
  {id: 'note', freeze: true, box: [0, 0, 392, 262], res: 2.2, border: 3, u: 0.0011, position: [-0.515, 1.39, -1.37], art: <A.Note />, shadow: true},
  pup('n1', 'onodaOnone', {la: 30, le: 50, ra: 40, re: 70, hd: -6}, [0.4, 0, -1.2], {flip: true}), pup('n2', 'kozuka', {hd: -4}, [0.95, 0, -1.6], {flip: true})]}));
// 10. "But they had just been shot at. If the war was over, why would anyone shoot?"
add(T(43.95), T(48.78), (a, b) => {
  const cs = cue('shot', 43.9), cw = cue('if', 45.5);
  return [{a, b: cw - 2, hand: 0.006, hits: [{f: cs, a: 0.03}], keys: [k(a, [0.4, 1.0, 2.6], [0.3, 0.8, -1.4], {fov: 44, focus: [0, 0.8, -1.4], blur: 1.6}), k(cw - 2, [0.3, 1.0, 2.4], [0.3, 0.8, -1.4], {fov: 44, focus: [0, 0.8, -1.4], blur: 1.6})]},
    {a: cw - 2, b, hand: 0.003, keys: [k(cw - 2, [0.35, 1.25, 0.6], [-0.2, 1.15, -1.3], {fov: 34, focus: [-0.2, 1.2, -1.3], blur: 3}), k(b, [0.25, 1.22, 0.3], [-0.2, 1.15, -1.3], {fov: 32, focus: [-0.2, 1.2, -1.3], blur: 3})]}];
},
(f) => {
  const cs = cue('shot', 43.9), duck = clamp((f - cs) / 5);
  return {light: 'day', cards: [...jungle(4, {near: true}),
    pup('d1', 'onodaO', {lean: -12 * duck, hd: 10 * duck}, [-0.2, 0, -1.3]), pup('d2', 'akatsu', {lean: -18 * duck}, [-0.85, 0, -1.6]), pup('d3', 'shimada', {lean: -15 * duck}, [0.6, 0, -1.7])],
    three: <Flash f={f} at={cs} pos={[2.6, 0.9, -2.2]} />};
});
// 11. "So it had to be propaganda." Onoda with the note; his verdict stamps itself in a thought bubble
add(T(48.78), T(50.91), (a, b) => [{a, b, hand: 0.003, hits: [{f: cue('propaganda', 49.3), a: 0.016}], keys: [
  k(a, [0.5, 1.6, 2.0], [0.05, 1.75, -1.3], {fov: 40, focus: [0, 1.6, -1.3], blur: 2}),
  k(b, [0.38, 1.65, 1.65], [0.1, 1.8, -1.3], {fov: 40, focus: [0, 1.6, -1.3], blur: 2})]}],
(f, a) => {
  const cp = cue('propaganda', 49.3);
  return {light: 'day', cards: [...jungle(4, {near: true}), pup('pp', 'onodaPaper', {ra: 75, re: 35, hd: -10}, [-0.35, 0, -1.3]), pup('pk', 'kozuka', {hd: -4}, [-1.0, 0, -1.65]),
    ...bub('bubP', <B2.ThoughtBubble id="tbp" w={580} h={440}><g transform="translate(-216 -150) scale(1.1)"><A.Note /></g><g transform="translate(10 50) rotate(-12)"><A.StampArt text="PROPAGANDA" k={f - cp} /></g></B2.ThoughtBubble>,
      [-350, -290, 700, 680], 0.0015, [0.22, 2.15, -1.25], popS(f, a + 3))]};
});
// 12. "Then planes dropped leaflets, with a surrender order from a Japanese general."
add(T(50.91), T(55.35), (a, b) => [{a, b, hand: 0.006, keys: [
  k(a, [0, 0.8, 2.2], [0.4, 3.2, -3], {fov: 50, focus: [0, 3, -3], blur: 1}), k(b, [0, 0.75, 2.0], [0.0, 2.2, -2], {fov: 48, focus: [0, 1.6, -1.2], blur: 1.2})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a));
  const plane: Placed = {id: 'plane', freeze: true, box: [-350, -110, 700, 210], res: 1.4, u: 0.0035, position: [lerp(-5, 5, clamp(p * 1.6)), 4.6, -4.5], art: <g transform="scale(-1 1)"><A.Plane /></g>, shadow: false};
  const leaves: Placed[] = [...Array(14)].map((_, i) => {
    const t0 = 0.15 + (i % 7) * 0.06, q = clamp((p - t0) / 0.75);
    const x = -2 + (i * 0.37) % 4 + Math.sin(f / 9 + i) * 0.25, y = lerp(4.3, 0.2 + (i % 3) * 0.3, q);
    return {id: 'leafS', key: 'lf' + i, freeze: true, box: [0, 0, 300, 400], res: 1, u: 0.0007, position: [x, y, -1.2 - (i % 5) * 0.5], rotation: [Math.sin(f / 6 + i) * 0.8, f / 10 + i, Math.cos(f / 7 + i) * 0.6], art: <A.Leaflet id="lfs" />, shadow: false};
  });
  return {light: 'day', cards: [...jungle(5, {near: true}), plane, ...leaves]};
});
// 13. "Onoda studied them, and decided they were fake." on his log with the leaflet; he circles a line, then: FAKE
add(T(55.35), T(59.10), (a, b) => {
  const cs = cue('studied', 55.8), cf = cue('fake', 57.8);
  return [{a, b, hand: 0.003, hits: [{f: cf, a: 0.016}], keys: [
    k(a, [0.7, 1.0, 2.4], [-0.1, 0.85, -1.3], {fov: 42, focus: [-0.3, 0.8, -1.3], blur: 1.8}),
    k(cs + 8, [0.05, 1.45, 2.4], [-0.05, 1.5, -1.3], {fov: 44, focus: [0, 1.5, -1.3], blur: 2, ease: 'out'}),
    k(b, [0.0, 1.5, 2.15], [-0.05, 1.55, -1.3], {fov: 44, focus: [0, 1.5, -1.3], blur: 2})]}];
},
(f) => {
  const cs = cue('studied', 55.8), ct = cue('them', 56.5), cd = cue('decided', 57), cf = cue('fake', 57.8);
  return {light: 'day', cards: [...jungle(15), logCard(-0.45, -1.42), pup('fs', 'onodaPaper', {sit: true, ra: 70, re: 40, la: 30, le: 50, hd: -14}, [-0.5, 0, -1.3]),
    ...bub('bubF', <B2.ThoughtBubble id="tbf" w={540} h={600}><g transform="translate(-160 -230) scale(1.07)"><A.Leaflet id="lfb" big /></g><g transform="translate(0 -61)"><B2.PenCircle w={300} h={70} p={clamp((f - ct) / (cd - ct))} /></g><g transform="translate(0 95) rotate(-10)"><A.StampArt text="FAKE" k={f - cf} /></g></B2.ThoughtBubble>,
      [-345, -375, 690, 900], 0.0015, [0.15, 2.15, -1.25], popS(f, cs + 2))]};
});
// 14. "In 1952, letters from the men's own families fell from the sky, with photographs. A clever trick, he decided."
add(T(59.10), T(67.44), (a, b) => {
  const ct = cue('a', 65.1), cl = cue('letters', 60);
  return [
    {a, b: ct - 2, hand: 0.005, keys: [k(a, [0, 0.8, 2.4], [0.2, 3.0, -3], {fov: 50, focus: [0, 2.5, -2], blur: 1}), k(cl + 20, [0, 1.0, 2.8], [0.0, 1.9, -2.0], {fov: 50, focus: [0, 1.6, -1.6], blur: 1.2}), k(ct - 2, [0.1, 1.45, 3.0], [-0.1, 1.25, -1.4], {fov: 44, focus: [0, 1.2, -1.4], blur: 1.6})]},
    {a: ct - 2, b, hand: 0.003, hits: [{f: cue('trick', 65.5), a: 0.014}], keys: [k(ct - 2, [0.5, 1.6, 2.0], [0.1, 1.8, -1.3], {fov: 40, focus: [0, 1.6, -1.3], blur: 2}), k(b, [0.38, 1.62, 1.7], [0.1, 1.82, -1.3], {fov: 40, focus: [0, 1.6, -1.3], blur: 2})]}];
},
(f, a) => {
  const ct = cue('a', 65.1), cl = cue('letters', 60), cr = cue('trick', 65.5);
  if (f < ct - 2) {
    const plane: Placed = {id: 'plane', freeze: true, box: [-350, -110, 700, 210], res: 1.4, u: 0.0035, position: [lerp(-5, 5, clamp((f - a) / 70)), 4.6, -4.5], art: <g transform="scale(-1 1)"><A.Plane /></g>, shadow: false};
    const falling: Placed[] = [...Array(12)].map((_, i) => {
      const q = clamp((f - cl + 14 - (i % 6) * 7) / 110), env = i % 2 === 0;
      const x = -1.8 + (i * 0.33) % 3.6 + Math.sin(f / 9 + i) * 0.22, y = lerp(4.4, 0.05 + (i % 3) * 0.02, q);
      return {id: env ? 'env' : 'fam', key: 'fl' + i, freeze: true, box: (env ? [0, 0, 320, 200] : [0, 0, 300, 380]) as Box, res: 1.2, border: 0, u: 0.001, position: [x, y, -1.0 - (i % 4) * 0.45] as V3,
        rotation: (q >= 1 ? [-Math.PI / 2, 0, i] : [Math.sin(f / 6 + i) * 0.9, f / 9 + i, Math.cos(f / 7 + i) * 0.6]) as V3, art: env ? <A.Envelope id="ev" /> : <A.FamilyPhoto id="fp" />, shadow: false};
    });
    return {light: 'day', cards: [...jungle(6, {near: true}), plane, ...falling,
      pup('l0', 'onodaO', {hd: -12}, [-0.3, 0, -1.3]), pup('l1', 'shimada', {hd: -14}, [0.45, 0, -1.6], {flip: true}), pup('l2', 'kozuka', {hd: -10}, [-0.95, 0, -1.7])]};
  }
  return {light: 'day', cards: [...jungle(6, {near: true}), pup('lp', 'onodaPaper', {ra: 75, re: 35, hd: -10}, [-0.35, 0, -1.3]),
    ...bub('bubT', <B2.ThoughtBubble id="tbt" w={540} h={580}><g transform="translate(-157 -215) scale(1.05)"><A.FamilyPhoto id="fp" /></g><g transform="translate(0 110) rotate(-10)"><A.StampArt text="TRICK" k={f - cr} /></g></B2.ThoughtBubble>,
      [-345, -365, 690, 880], 0.0015, [0.22, 2.2, -1.25], popS(f, ct + 2))]};
});
// 15. "One of his men walked out and surrendered. Another was shot in 1954."
add(T(67.44), T(72.84), (a, b) => {
  const c2 = cue('another', 69.9);
  return [{a, b: c2 - 2, hand: 0.005, keys: [k(a, [0.2, 1.15, 3.2], [-0.2, 0.9, -1.4], {fov: 42, focus: [0, 1, -1.4], blur: 1.6}), k(c2 - 2, [-1.6, 1.1, 2.8], [-2.2, 0.9, -1.5], {fov: 42, focus: [-2.2, 1, -1.5], blur: 1.6})]},
    {a: c2 - 2, b, hand: 0.005, hits: [{f: cue('shot', 69.9), a: 0.025}], keys: [k(c2 - 2, [0.4, 1.0, 2.2], [0.35, 0.8, -1.5], {fov: 40, focus: [0.4, 1, -1.5], blur: 2}), k(b, [0.4, 1.0, 1.9], [0.35, 0.75, -1.5], {fov: 38, focus: [0.4, 1, -1.5], blur: 2})]}];
},
(f, a) => {
  const cw = cue('walked', 67), cs = cue('shot', 69.9), w = Math.floor(f / 2) / 15;
  const leave = clamp((f - cw) / 40), fallen = clamp((f - cs - 2) / 7);
  return {light: 'day', cards: [...jungle(6),
    pup('r0', 'onodaO', {hd: f > cw ? -8 : 0}, [-0.5, 0, -1.35]),
    pup('r1', f > cw ? 'akatsuUp' : 'akatsu', f > cw ? {walk: w, la: 165, ra: 165, le: 10, re: 10, hd: 4} : {}, [-1.1 - leave * 2.5, 0, -1.55], {flip: f > cw}),
    {...pup('r2', 'shimada', {}, [0.35, 0, -1.5]), rotation: [-fallen * 1.45, 0, 0]},
    pup('r3', 'kozuka', {}, [0.95, 0, -1.65])],
    three: <Flash f={f} at={cs} pos={[2.4, 1.0, -2.4]} />};
  void a;
});
// 16. "The last was killed in 1972, in a gunfight with police, while the two of them were burning villagers' rice."
add(T(72.84), T(79.65), (a, b) => {
  const cg = cue('gunfight', 72.8);
  return [{a, b, hand: 0.006, hits: [{f: cg, a: 0.03}], keys: [
    k(a, [-0.5, 1.2, 3.2], [0.5, 0.6, -1.6], {fov: 44, focus: [0.3, 0.7, -1.6], blur: 1.6}),
    k(cg, [0.0, 1.0, 2.6], [0.3, 0.7, -1.6], {fov: 42, focus: [0.3, 0.7, -1.6], blur: 1.6}),
    k(b, [0.6, 0.85, 2.2], [0.6, 0.6, -1.8], {fov: 40, focus: [0.5, 0.6, -1.8], blur: 2})]}];
},
(f) => {
  const cg = cue('gunfight', 72.8), fallen = clamp((f - cg - 3) / 7), T2 = Math.floor(f / 2) / 15;
  return {light: 'night', ground: false, cards: [
    {id: 'ridgeN1', freeze: true, box: [-1200, -420, 2400, 425], res: 1, u: 0.006, position: [1, 0, -8], art: <A.Ridge id="rgn1" h={300} c="#2c3f33" />, shadow: false},
    {id: 'paddyB', freeze: true, box: [-700, -130, 1400, 135], res: 1.2, u: 0.0035, position: [0.6, 0, -2.4], art: <A.Paddy id="pdb" />},
    {id: 'fire', box: [-330, -110, 660, 115], res: 1.2, u: 0.0035, position: [0.8, 0, -2.35], art: <A.Fire t={T2} w={600} />, emissive: 0.9, shadow: false},
    {id: 'hut1', freeze: true, box: [-180, -350, 360, 355], res: 1.2, u: 0.0038, position: [-1.8, 0, -3.6], art: <A.Hut id="h1" />},
    pup('k0', 'onodaO', {hd: f > cg ? -10 : 0}, [-0.4, 0, -1.4]),
    {...pup('k1', 'kozuka', {}, [0.25, 0, -1.6]), rotation: [-fallen * 1.45, 0, 0]},
    pup('pol', 'police', {}, [-2.4, 0, -2.2])],
    three: <><JungleGround c="#3a3a26" /><LampGlow at={[0.8, 0.25, -2.2]} power={1.4 + Math.sin(f * 0.9) * 0.15} reach={5} /><Flash f={f} at={cg} pos={[-2.2, 1.0, -2.0]} /><Flash f={f} at={cg + 7} pos={[-2.2, 1.0, -2.0]} power={0.8} /></>};
});
// 17. "Islanders say Onoda killed as many as thirty people." Onoda fires at night; thirty paper figures fall one by one
// while a year tag runs 1945 -> 1972 (the deaths came over decades, not in one fight)
const FIG = [...Array(30)].map((_, i) => {
  const row = i % 3, col = Math.floor(i / 3);
  return {x: -0.2 + col * 0.42 + row * 0.14, z: -2.6 - row * 0.9, kind: [0, 0, 1, 0, 2, 0, 1, 0, 2, 0][(i * 7) % 10]};
});
const SH0 = (a: number) => a + 14;
add(T(79.65), T(84.03), (a, b) => [{a, b, hand: 0.004, hits: [...Array(10)].map((_, i) => ({f: SH0(a) + i * 10, a: 0.012})), keys: [
  k(a, [-2.3, 1.0, 1.4], [-0.5, 0.85, -1.6], {fov: 42, focus: [-1.25, 0.9, -1.2], blur: 1.4}),
  k(a + 40, [-2.0, 1.15, 1.9], [0.8, 0.9, -2.6], {fov: 46, focus: [0.6, 0.8, -2.8], blur: 1.2, ease: 'whip'}),
  k(b, [-1.0, 1.7, 3.4], [0.9, 0.7, -2.8], {fov: 54, focus: [0.9, 0.6, -2.8], blur: 0.9})]}],
(f, a) => {
  const s0 = SH0(a), yr = 1945 + Math.min(27, Math.max(0, Math.round(27 * clamp((f - s0) / 100))));
  const shot = (f - s0) >= 0 && (f - s0) % 10 < 3 && f - s0 < 100;
  return {light: 'night', ground: false, cards: [
    {id: 'ridgeN1', freeze: true, box: [-1200, -420, 2400, 425], res: 1, u: 0.006, position: [1.5, 0, -8], art: <A.Ridge id="rgn1" h={300} c="#2c3f33" />, shadow: false},
    ...[0, 1, 2].map((i) => ({id: 'palm' + i, key: 'kp' + i, freeze: true, box: [-260, -760, 520, 765] as Box, res: 1.2, u: 0.0055, position: [[-2.6, 2.2, 4.6][i], 0, [-3.2, -5.6, -5][i]] as V3, art: <A.Palm id={'pm' + i} h={560 + i * 20} lean={[30, -50, 20][i]} />})),
    ...[0, 1].map((i) => ({id: 'fern' + i, key: 'kf' + i, freeze: true, box: [-300, -300, 600, 305] as Box, res: 1.2, u: 0.0035, position: [[-1.9, -0.6][i], 0, [-0.9, -1.9][i]] as V3, art: <A.Fern id={'fn' + i} w={280} />})),
    pup('k0', 'onodaO', {ra: 78, re: 4, la: 60, le: 40, hd: 6, lean: -4}, [-1.25, 0, -1.2]),
    ...(shot ? [{id: 'muz', box: [-45, -75, 130, 150] as Box, res: 1.2, border: 0, u: 0.0018, position: [-0.62, 0.86, -1.15] as V3, art: <B2.Muzzle />, emissive: 1, shadow: false, lit: false}] : []),
    ...FIG.map((g, i) => {
      const t0 = s0 + 2 + i * 3.3, fall = clamp((f - t0) / 5);
      return {id: 'fig' + g.kind, key: 'fg' + i, freeze: true, box: [-70, -320, 140, 325] as Box, res: 1.2, u: 0.0024, position: [g.x, 0, g.z] as V3, rotation: [-fall * 1.5, 0, 0] as V3, art: <B2.Figure kind={g.kind} />};
    }),
    {id: 'year', box: [0, 0, 520, 300], res: 2, border: 4, u: 0.0019, position: [0.9, 2.05, -2.6], art: <A.YearFlip year={yr} flip={0} />}],
    three: <><JungleGround c="#3a3a26" />{shot ? <LampGlow at={[-0.6, 0.9, -1.0]} power={0.8} reach={2.6} /> : null}</>};
});
// 18. "Back in Japan, he had already been declared dead." a clerk in an office in Japan stamps his file
add(T(84.03), T(87.24), (a, b) => {
  const cd = cue('dead', 86.2);
  return [{a, b, hand: 0.003, hits: [{f: cd, a: 0.014}], keys: [
    k(a, [0.7, 1.35, 2.8], [0, 1.05, -1.7], {fov: 44, focus: [0, 1, -1.6], blur: 1.4}),
    k(cd - 10, [0.25, 1.25, 1.5], [-0.1, 0.85, -1.45], {fov: 42, focus: [-0.15, 0.75, -1.4], blur: 1.8}),
    k(cd + 2, [-0.18, 1.35, -0.25], [-0.2, 0.68, -1.4], {fov: 38, focus: [-0.2, 0.68, -1.4], blur: 2.6, ease: 'out'}),
    k(b, [-0.18, 1.33, -0.3], [-0.2, 0.68, -1.4], {fov: 37, focus: [-0.2, 0.68, -1.4], blur: 2.6})]}];
},
(f) => {
  const cd = cue('dead', 86.2), up = clamp((f - (cd - 16)) / 8), down = clamp((f - (cd - 4)) / 4) - clamp((f - (cd + 1)) / 5), lift = clamp((f - (cd + 1)) / 5);
  return {light: 'lamp', cards: [
    {id: 'office', freeze: true, box: [-1000, -1000, 2000, 1005], res: 0.9, border: 0, u: 0.0034, position: [0, 0, -2.6], shadow: false, art: <B2.OfficeWall />},
    pup('clk', 'clerkJ', {ra: 20 + up * 75 - down * 50 + lift * 70, re: 30 - lift * 25, la: 10, hd: -10}, [0.25, 0, -1.8], {flip: true}),
    {id: 'odesk', freeze: true, box: [-335, -335, 670, 340], res: 1.2, u: 0.002, position: [0, 0, -1.05], art: <B2.OfficeDesk />},
    {id: 'dead', box: [0, 0, 560, 380], res: 2, border: 3, u: 0.0011, position: [-0.5, 0.675, -1.62], rotation: [-1.42, 0, 0.03], shadow: false, art: <A.DeadFile stamp={f >= cd} />},
    {id: 'dflag', freeze: true, box: [-45, -235, 175, 245], res: 1.4, u: 0.0016, position: [0.5, 0.66, -1.5], art: <B2.DeskFlag />}],
    three: <><Desk /><ambientLight intensity={0.35} color="#ffe6c8" /><LampGlow at={[0.9, 1.7, -1.2]} power={0.8} reach={4} /><spotLight position={[-1, 3, 2]} target-position={[0, 0.7, -1.4]} angle={0.6} penumbra={0.7} intensity={12} color="#ffe2b8" distance={10} decay={1.3} castShadow /></>};
});
// 19. "Then, in February 1974, a young Japanese traveller named Norio Suzuki went looking for him."
add(T(87.24), T(94.17), (a, b) => [{a, b, hand: 0.005, keys: [
  k(a, [2.4, 1.2, 2.6], [6, 1.0, -1], {fov: 42, roll: -0.2, focus: [0.6, 1, -1.2], blur: 1.6}),
  k(a + 9, [2.0, 1.2, 2.6], [1.6, 1.0, -1.2], {fov: 42, roll: 0, focus: [1.6, 1, -1.2], blur: 1.6, ease: 'out'}),
  k(Math.round((a + b) / 2), [1.1, 1.18, 2.4], [0.95, 1.02, -1.2], {fov: 42, focus: [0.95, 1, -1.2], blur: 1.7, ease: 'linear'}),
  k(b, [0.35, 1.15, 2.2], [0.15, 1.05, -1.2], {fov: 40, focus: [0.1, 1.1, -1.2], blur: 1.8, ease: 'linear'})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a)), t = tag('tSuz', 'Norio Suzuki', 'traveller, 24', 0.3, 1.95, -1.0, f, cue('norio', 87));
  return {light: 'day', cards: [...jungle(7), pup('su', 'suzuki', {walk: Math.floor(f / 2) / 15, hd: -3}, [lerp(1.8, 0.1, p), 0, -1.2], {flip: true}),
    {id: 'bpack', freeze: true, box: [-60, -170, 120, 175], res: 1.4, u: 0.0045, position: [lerp(1.8, 0.1, p) + 0.12, 0.35, -1.23], art: <A.Backpack />}, t],
    three: tagThread(t)};
});
// 20. "Suzuki said he was searching for Lieutenant Onoda, a panda, and the Abominable Snowman, in that order."
// a pop-up book: as each is named, a paper stand-up of it flips up out of the jungle floor and Suzuki turns to it
const SEEK = () => ({cL: cue('lieutenant', 95.5), cp: cue('panda', 96.8), cy: cue('abominable', 98), co: cue('in', 99.5)});
add(T(94.17), T(100.83), (a, b) => {
  const {cL, cp, cy, co} = SEEK();
  return [{a, b, hand: 0.004, hits: [{f: cL + 4, a: 0.008}, {f: cp + 4, a: 0.008}, {f: cy + 4, a: 0.01}], keys: [
    k(a, [2.0, 1.2, 2.3], [1.45, 1.0, -1.2], {fov: 44, focus: [1.5, 1.0, -1.1], blur: 1.6}),
    k(cL - 4, [1.6, 1.2, 2.1], [1.4, 1.05, -1.1], {fov: 44, focus: [1.5, 1.0, -1.1], blur: 1.6}),
    k(cL + 4, [0.15, 1.1, 1.5], [-0.9, 0.75, -1.95], {fov: 42, focus: [-0.9, 0.8, -1.95], blur: 1.8, ease: 'whip'}),
    k(cp - 4, [0.05, 1.08, 1.35], [-0.9, 0.75, -1.95], {fov: 42, focus: [-0.9, 0.8, -1.95], blur: 1.8}),
    k(cp + 4, [0.0, 1.0, 1.3], [0.05, 0.55, -2.3], {fov: 40, focus: [0.05, 0.5, -2.3], blur: 2, ease: 'whip'}),
    k(cy - 4, [0.0, 0.98, 1.2], [0.05, 0.55, -2.3], {fov: 40, focus: [0.05, 0.5, -2.3], blur: 2}),
    k(cy + 5, [0.25, 1.25, 1.3], [0.9, 1.0, -2.9], {fov: 42, focus: [0.9, 0.9, -2.9], blur: 2, ease: 'whip'}),
    k(co, [0.25, 1.25, 1.4], [0.88, 1.0, -2.9], {fov: 42, focus: [0.9, 0.9, -2.9], blur: 2}),
    k(b, [0.55, 1.55, 3.6], [0.5, 0.85, -2.1], {fov: 50, focus: [0.4, 0.8, -1.9], blur: 1.4, ease: 'out'})]}];
},
(f, a, b) => {
  const {cL, cp, cy} = SEEK();
  const x = lerp(2.2, 1.55, easeOut(clamp((f - a) / (cL - a)))), walking = f < cL;
  const up = (at: number) => { const s = popS(f, at); return s <= 0.001 ? null : -(1 - s) * (Math.PI / 2); };
  const stand = (id: string, at: number, box: Box, u: number, pos: V3, art: React.ReactNode): Placed[] => { const r = up(at); return r === null ? [] : [{id, freeze: true, box, res: 1.6, u, position: pos, rotation: [r, 0.1, 0], art}]; };
  const look = f >= cy ? 14 : f >= cp ? 6 : f >= cL ? 2 : -3;
  return {light: 'day', cards: [...jungle(16),
    ...stand('upO', cL, [-115, -330, 240, 335], 0.0042, [-0.9, 0, -1.95], <Puppet id="upOp" L={A.LOOK.onodaOnone} P={{hd: 4}} />),
    {id: 'fernU0', freeze: true, box: [-300, -300, 600, 305], res: 1.2, u: 0.0022, position: [-0.75, 0, -1.8], art: <A.Fern id="fnu0" w={280} />},
    ...stand('upP', cp, [-105, -265, 210, 270], 0.0034, [0.05, 0, -2.3], <A.Panda />),
    {id: 'fernU1', freeze: true, box: [-300, -300, 600, 305], res: 1.2, u: 0.0022, position: [0.2, 0, -2.15], art: <A.Fern id="fnu1" w={280} c="#3c6537" />},
    ...stand('upY', cy, [-135, -295, 270, 300], 0.0062, [0.9, 0, -2.9], <A.Yeti />),
    {id: 'bushU', freeze: true, box: [-220, -200, 440, 205], res: 1.2, u: 0.0035, position: [1.05, 0, -2.7], art: <A.Bush id="bsu" w={320} />},
    pup('ss', 'suzuki', {walk: walking ? Math.floor(f / 2) / 15 : undefined, hd: look}, [x, 0, -1.05], {flip: true}),
    {id: 'bpack', freeze: true, box: [-60, -170, 120, 175], res: 1.4, u: 0.0045, position: [x + 0.12, 0.35, -1.08], art: <A.Backpack />}]};
});
// 21. "He found Onoda in four days." four days and nights spin past, then Onoda steps out
add(T(100.83), T(103.38), (a, b) => [{a, b, hand: 0.004, keys: [k(a, [0, 1.3, 3.4], [0, 1.6, -2], {fov: 46, focus: [0, 1.2, -1.6], blur: 1.2}), k(b, [0, 1.15, 2.6], [0, 1.1, -1.6], {fov: 42, focus: [0, 1.1, -1.4], blur: 1.6})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a - 22)), ang = p * 4 * Math.PI * 2, out = clamp((f - (b - 24)) / 14);
  return {light: Math.cos(ang) > 0 ? 'day' : 'night', cards: [...jungle(8),
    {id: 'sun', freeze: true, box: [-140, -140, 280, 280], res: 1.2, u: 0.004, position: [Math.sin(ang) * 3, 1.2 + Math.cos(ang) * 2.4, -7], art: <A.Sun />, shadow: false, lit: false},
    {id: 'moon', freeze: true, box: [-125, -85, 170, 170], res: 1.2, u: 0.006, position: [-Math.sin(ang) * 3, 1.2 - Math.cos(ang) * 2.4, -7], art: <A.Moon />, shadow: false, lit: false},
    pup('su2', 'suzuki', {hd: 6}, [0.9, 0, -1.0], {flip: true}),
    pup('oo', 'onodaO', {hd: -4}, [lerp(-2.2, -0.5, easeOut(out)), 0, -1.5])]};
});
// 22-24. at the campfire: Suzuki's line, Onoda refuses, Onoda's line
const camp = (f: number, opt: {suz?: Pose; ono?: Pose} = {}): Built => ({light: 'night', ground: false, cards: [...jungle(9),
  {id: 'tent', freeze: true, box: [-190, -235, 380, 240], res: 1.3, u: 0.0045, position: [1.8, 0, -2.2], art: <A.Tent />},
  {id: 'fireC', box: [-80, -110, 160, 115], res: 1.6, u: 0.004, position: [0.05, 0, -1.0], art: <A.Campfire t={Math.floor(f / 2) / 15} />, emissive: 0.9, shadow: false},
  pup('cs', 'suzuki', {hd: 4, la: 10, ...opt.suz}, [0.75, 0, -1.2], {flip: true}),
  pup('co', 'onodaOnone', {hd: -2, ...opt.ono}, [-0.65, 0, -1.3]),
  {id: 'rifleL', freeze: true, box: [-180, -30, 1310, 130], res: 1.2, border: 3, u: 0.0008, position: [-1.05, 0.02, -1.45], rotation: [0, 0, 1.25], art: <A.RifleFlat />}],
  three: <><JungleGround /><LampGlow at={[0.05, 0.3, -0.95]} power={0.75 + Math.sin(f * 0.8) * 0.08 + Math.sin(f * 2.1) * 0.05} reach={5} /></>});
add(T(103.38), T(107.6), (a, b) => [{a, b, hand: 0.004, keys: [k(a, [0.9, 1.25, 1.6], [0.7, 1.2, -1.2], {fov: 38, focus: [0.75, 1.3, -1.2], blur: 2.4}), k(b, [0.85, 1.25, 1.3], [0.7, 1.22, -1.2], {fov: 36, focus: [0.75, 1.3, -1.2], blur: 2.4})]}],
(f) => camp(f, {suz: {mouth: talking('suzuki', f) ? 3 : 0, ra: 30, re: 40}}));
add(T(107.6), T(112.0), (a, b) => {
  const cc = cue('only', 109.5);
  return [{a, b: cc - 2, hand: 0.005, keys: [k(a, [0.2, 1.1, 2.6], [0, 0.9, -1.2], {fov: 42, focus: [-0.3, 1, -1.3], blur: 1.8}), k(cc - 2, [0, 1.1, 2.3], [-0.2, 0.9, -1.2], {fov: 42, focus: [-0.3, 1, -1.3], blur: 1.8})]},
    {a: cc - 2, b, hand: 0.004, hits: [{f: cc - 2, a: 0.008}], keys: [k(cc - 2, [-0.5, 1.25, 0.8], [-0.62, 1.2, -1.3], {fov: 36, focus: [-0.6, 1.3, -1.3], blur: 2.6, ease: 'out'}), k(b, [-0.52, 1.25, 0.6], [-0.62, 1.22, -1.3], {fov: 34, focus: [-0.6, 1.3, -1.3], blur: 2.6})]}];
},
(f, a) => camp(f, {ono: {hd: Math.sin((f - a) / 3) * 10 * clamp(1 - (f - a) / 50)}}));
add(T(112.0), T(115.57), (a, b) => [{a, b, hand: 0.003, keys: [k(a, [-0.4, 1.28, 0.75], [-0.62, 1.22, -1.3], {fov: 32, focus: [-0.6, 1.3, -1.3], blur: 2.8}), k(b, [-0.45, 1.28, 0.55], [-0.62, 1.23, -1.3], {fov: 30, focus: [-0.6, 1.3, -1.3], blur: 2.8})]}],
(f) => camp(f, {ono: {mouth: talking('onoda', f) ? 3 : 0, hd: 3}}));
// 25. "So Suzuki flew home with photos as proof." back on the map: the plane flies to Tokyo with his photos on a string
add(T(115.57), T(118.81), (a, b) => {
  const M = B2.MAP.big, mid = mw(BIG0, B2.flightAt(M.pts.lubang, M.pts.tokyo, 0.2, 0.5).p), tk = mw(BIG0, M.pts.tokyo), ca = cue('proof', 117.5);
  return [{a, b, hand: 0.002, hits: [{f: ca, a: 0.008}], keys: [mk(a, [mid[0] - 0.25, mid[1] - 0.6], BIG0[2], 4.4), mk(ca - 8, [mid[0] + 0.25, mid[1] + 0.35], BIG0[2], 4.6), mk(b, [tk[0] - 0.3, tk[1] - 0.15], BIG0[2], 2.4, {ease: 'out'})]}];
},
(f) => {
  const M = B2.MAP.big, cf = cue('flew', 116), ca = cue('proof', 117.5), t = easeIO(clamp((f - cf + 8) / (ca - cf + 4)));
  const snaps: Placed[] = [0, 1].map((i) => {
    const q = B2.flightAt(M.pts.lubang, M.pts.tokyo, 0.2, clamp(t - 0.06 - i * 0.05)).p;
    return {id: 'snap' + i, freeze: true, box: [-130, -150, 260, 300] as Box, res: 1.6, border: 3, u: 0.0008, position: mw(BIG0, q, 0.01 + i * 0.002), rotation: [0, 0, Math.sin(f / 4 + i * 2) * 0.25] as V3, shadow: false, lit: false,
      art: <g transform="translate(-130 -150)"><A.Snapshot id={'sn' + i} v={i} /></g>};
  });
  const tk = mw(BIG0, M.pts.tokyo), big = popS(f, ca + 2);
  return {light: 'map', ground: false, cards: [bigMap(), ...flight('2', 'lubang', 'tokyo', 0.2, t, clamp((f - ca) / 8)), ...(t > 0.02 && big < 0.05 ? snaps : []),
    ...bub('snapBig', <g transform="translate(-130 -150)"><A.Snapshot id="sn0" v={0} /></g>, [-135, -155, 270, 310], 0.0024, [tk[0] - 0.42, tk[1] - 0.15, BIG0[2] + 0.03], big)]};
});
// 26. "Japan tracked down Onoda's old commander, Major Yoshimi Taniguchi. He was a bookseller now."
add(T(118.81), T(125.23), (a, b) => {
  const cb = cue('bookseller', 123);
  return [{a, b, hand: 0.004, keys: [k(a, [0.6, 1.3, 1.6], [0.1, 1.2, -1.0], {fov: 38, focus: [0, 1.25, -1.0], blur: 2.2}), k(cb - 4, [0.3, 1.25, 1.3], [0, 1.2, -1.0], {fov: 36, focus: [0, 1.25, -1.0], blur: 2.2}), k(cb + 8, [0.6, 1.5, 3.4], [0, 1.2, -1.4], {fov: 44, focus: [0, 1.2, -1.2], blur: 1.4, ease: 'out'}), k(b, [0.65, 1.5, 3.5], [0, 1.2, -1.4], {fov: 44, focus: [0, 1.2, -1.2], blur: 1.4})]}];
},
(f) => {
  const t = tag('tTan', 'Yoshimi Taniguchi', 'former major', 0.25, 1.9, -0.8, f, cue('major', 118.5));
  return {light: 'lamp', cards: [...[-1.9, 0, 1.9].map((x, i) => ({id: 'shelf' + i, freeze: true, box: [-310, -905, 620, 910] as [number, number, number, number], res: 1.1, u: 0.0034, position: [x, 0, -1.9] as V3, art: <A.Shelf id={'sh' + i} w={600} />})),
    pup('ta', 'taniguchiOld', {la: 30, le: 60, ra: 10, hd: -3}, [0, 0, -1.0]), t],
    three: <><Desk />{tagThread(t)}<ambientLight intensity={0.4} color="#ffd9b0" /><LampGlow at={[-0.9, 2.3, -0.8]} power={0.9} reach={5} /><spotLight position={[1.5, 3, 2]} target-position={[0, 1, -1]} angle={0.55} penumbra={0.7} intensity={12} color="#ffe2b8" distance={10} decay={1.3} castShadow /></>};
});
// 27. "On March 9th, 1974, he flew to Lubang, walked into the jungle, and read Onoda his orders."
add(T(125.23), T(132.47), (a, b) => {
  const cw = cue('walked', 128.8), M = B2.MAP.big, mid = mw(BIG0, B2.flightAt(M.pts.tokyo, M.pts.lubang, -0.2, 0.5).p), lb = mw(BIG0, M.pts.lubang);
  return [{a, b: cw - 2, hand: 0.002, keys: [mk(a, [mid[0], mid[1] + 0.25], BIG0[2], 5.8), mk(cue('lubang', 128) - 2, [mid[0] - 0.35, mid[1] - 0.45], BIG0[2], 4.2), mk(cw - 2, [lb[0], lb[1]], BIG0[2], 0.9, {ease: 'in'})]},
    {a: cw - 2, b, hand: 0.005, keys: [k(cw - 2, [-0.6, 1.2, 2.8], [3, 1.1, -1.2], {fov: 42, roll: -0.18, focus: [0, 1.1, -1.3], blur: 1.6}), k(cw + 8, [-0.4, 1.2, 2.8], [0, 1.0, -1.3], {fov: 42, roll: 0, focus: [0, 1.1, -1.3], blur: 1.6, ease: 'out'}), k(b, [0, 1.2, 2.2], [0, 1.05, -1.3], {fov: 40, focus: [0, 1.1, -1.3], blur: 1.8})]}];
},
(f) => {
  const cw = cue('walked', 128.8), cr = cue('read', 130.3), cm = cue('march', 125.2), cl = cue('lubang', 128);
  if (f < cw - 2) return {light: 'map', ground: false, cards: [bigMap(), ...flight('3', 'tokyo', 'lubang', -0.2, easeIO(clamp((f - cm) / (cl - cm))), clamp((f - cl) / 8))]};
  const q = clamp((f - cw) / (cr - cw));
  return {light: 'day', cards: [...jungle(10),
    pup('tw', f >= cr ? 'taniguchiPaper' : 'taniguchiOld', {walk: f < cr ? Math.floor(f / 2) / 15 : undefined, ra: f >= cr ? 75 : -6, re: f >= cr ? 30 : 14}, [lerp(-1.8, -0.55, q), 0, -1.3]),
    pup('os', 'onodaO', {hd: -2}, [0.6, 0, -1.35], {flip: true})]};
});
// 28. Taniguchi: "The Fourteenth Area Army has ceased all combat activity." his words typed in a bubble; Onoda salutes
const TW = WORDS.filter((w) => w.who === 'taniguchi').map((w) => F(w.s));
add(T(132.47), T(137.71), (a, b) => {
  const c = CH.taniguchi;
  return [{a, b, hand: 0.003, keys: [
    k(a, [-0.05, 1.65, 3.4], [0.0, 1.6, -1.3], {fov: 46, focus: [-0.2, 1.6, -1.3], blur: 1.6}),
    k(F(c.e) - 1, [0.05, 1.65, 3.1], [0.05, 1.62, -1.3], {fov: 46, focus: [0, 1.6, -1.3], blur: 1.6}),
    k(b, [0.5, 1.45, 1.2], [0.55, 1.35, -1.35], {fov: 40, focus: [0.6, 1.3, -1.35], blur: 2.2, ease: 'out'})]}];
},
(f) => {
  const c = CH.taniguchi, n = upTo(f, TW), sal = f >= F(c.e) - 4;
  return {light: 'day', cards: [...jungle(10),
    pup('tr', 'taniguchiPaper', {ra: 75, re: 30, mouth: talking('taniguchi', f) ? 3 : 0, hd: -4}, [-0.55, 0, -1.3]),
    pup(sal ? 'os3' : 'os2', sal ? 'onodaOnone' : 'onodaO', sal ? {ra: 150, re: 70, hd: -2} : {hd: -2}, [0.6, 0, -1.35], {flip: true}),
    ...(sal ? [{id: 'rifleG', freeze: true, box: [-180, -30, 1310, 130] as Box, res: 1.2, border: 3, u: 0.0005, position: [0.25, 0.012, -1.15] as V3, rotation: [-Math.PI / 2, 0, 0.3] as V3, art: <A.RifleFlat />}] : []),
    ...bub('bubC', <B2.SpeechBubble id="sbc" w={780} h={560} size={70} lines={['THE FOURTEENTH', 'AREA ARMY HAS', 'CEASED ALL', 'COMBAT ACTIVITY.']} n={n} />, [-400, -285, 800, 640], 0.0015, [-0.2, 2.6, -1.3], popS(f, TW[0] - 4))]};
});
// 29. "Two days later, in Manila, Onoda handed his sword to President Marcos, who pardoned him."
add(T(137.71), T(143.02), (a, b) => {
  const cs = cue('sword', 137.5);
  return [{a, b, hand: 0.004, keys: [k(a, [-2.4, 1.4, 3.4], [-6, 1.2, -1], {fov: 44, roll: 0.2, focus: [0, 1.1, -1.2], blur: 1.4}), k(a + 9, [-0.6, 1.35, 3.4], [0, 1.1, -1.2], {fov: 44, roll: 0, focus: [0, 1.1, -1.2], blur: 1.4, ease: 'out'}), k(cs, [0, 1.2, 2.9], [0, 1.0, -1.2], {fov: 44, focus: [0, 1, -1.2], blur: 1.6}), k(b, [0.1, 1.15, 2.4], [0.05, 1.0, -1.2], {fov: 42, focus: [0, 1, -1.2], blur: 1.6})]}];
},
(f) => {
  const cs = cue('sword', 137.5), cm = cue('marcos', 137.5), give = easeIO(clamp((f - cs) / 24));
  const t = tag('tMar', 'Ferdinand Marcos', 'President of the Philippines', 0.45, 2.0, -1.1, f, cm, 0.0019);
  return {light: 'lamp', cards: [{id: 'palace', freeze: true, box: [-1200, -1000, 2400, 1005], res: 0.9, border: 0, u: 0.0034, position: [0, 0, -2.6], art: <A.PalaceWall />, shadow: false},
    pup('pm', 'marcos', {ra: give > 0.6 ? 40 : -6, re: 50, hd: -2}, [0.7, 0, -1.25], {flip: true}),
    pup('po', 'onodaOnone', {ra: 40, re: 60, la: 30, le: 60, hd: 3}, [-0.6, 0, -1.25]),
    {id: 'sword', freeze: true, box: [-180, -30, 660, 60], res: 1.6, u: 0.0012, position: [lerp(-0.45, 0.18, give), 0.95 + Math.sin(give * Math.PI) * 0.06, -1.15], art: <A.Sword />}, t],
    three: <><Desk /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1.5]} receiveShadow><planeGeometry args={[12, 5]} /><meshLambertMaterial color="#7a2e26" /></mesh>{tagThread(t)}<ambientLight intensity={0.5} color="#fff1dc" /><spotLight position={[0, 3.5, 2.5]} target-position={[0, 1, -1.2]} angle={0.6} penumbra={0.7} intensity={14} color="#fff0d8" distance={10} decay={1.3} castShadow /></>};
});
// 30. "Twenty-nine years. Leaflets, letters, even his own family: none of it could end his war."
// the counter runs 1945 -> 1974 over him; a leaflet, a letter and the family photo fly at him and bounce off
const OX = 0.3;
add(T(143.02), T(150.73), (a, b) => {
  const cl = cue('leaflets', 145), cn = cue('none', 148.3);
  return [{a, b, hand: 0.003, hits: THROWN.map(([, w, t]) => ({f: cue(w, t), a: 0.012})), keys: [
    k(a, [0.6, 1.85, 3.2], [OX, 1.8, -1.3], {fov: 42, focus: [OX, 1.6, -1.3], blur: 1.6}),
    k(cl - 10, [0.4, 1.25, 2.6], [OX, 1.05, -1.3], {fov: 46, focus: [OX, 1.1, -1.3], blur: 1.6, ease: 'out'}),
    k(cn, [0.35, 1.15, 2.5], [OX, 0.95, -1.3], {fov: 46, focus: [OX, 1, -1.3], blur: 1.6}),
    k(b, [0.3, 1.1, 2.3], [OX, 1.0, -1.3], {fov: 44, focus: [OX, 1, -1.3], blur: 1.8})]}];
},
(f, a) => {
  const s0 = a + 4, s1 = cue('years', 144) + 4, up = clamp((f - (cue('leaflets', 145) - 16)) / 10);
  const yr = 1945 + Math.round(29 * easeIO(clamp((f - s0) / (s1 - s0)))), flip = f > s0 && f < s1 ? (f % 2) * 0.6 : 0;
  const hit = THROWN.reduce((m, [, w, t]) => { const d = f - cue(w, t); return d >= 0 && d < 6 ? Math.sin((d / 6) * Math.PI) : m; }, 0);
  return {light: 'day', cards: [...jungle(14),
    ...(up < 1 ? [{id: 'year', box: [0, 0, 520, 300] as Box, res: 2, border: 4, u: 0.0016, position: [OX - 0.416, 2.4 + up * 2.2, -1.25] as V3, art: <A.YearFlip year={yr} flip={flip} />}] : []),
    pup('fO', 'onodaO', {hd: -2 + hit * 6, lean: hit * 3}, [OX, 0, -1.3], {flip: true}), ...thrownCards(f, OX)]};
});
// 31. "One old bookseller, reading out an order, could." Taniguchi walks in, the order appears, Onoda salutes
add(T(150.73), ONODA_FRAMES, (a, b) => {
  const cr = cue('reading', 152), cc = cue('could', 153.3);
  return [{a, b, hand: 0.003, hits: [{f: cc, a: 0.012}], keys: [
    k(a, [-0.2, 1.3, 3.1], [-0.2, 1.2, -1.3], {fov: 44, focus: [-0.2, 1.1, -1.3], blur: 1.6}),
    k(cr + 4, [-0.2, 1.7, 3.5], [-0.2, 1.72, -1.3], {fov: 46, focus: [-0.2, 1.6, -1.3], blur: 1.6}),
    k(cc + 6, [-0.05, 1.6, 3.2], [-0.05, 1.6, -1.3], {fov: 46, focus: [0, 1.4, -1.3], blur: 1.6, ease: 'out'}),
    k(b, [0, 2.3, 5.6], [0, 1.45, -1.6], {fov: 46, focus: [0, 1.2, -1.4], blur: 1.2})]}];
},
(f, a) => {
  const cr = cue('reading', 152), cc = cue('could', 153.3), q = clamp((f - a) / (cr - 6 - a)), sal = f >= cc;
  return {light: 'day', cards: [...jungle(14), ...thrownCards(99999, OX),
    pup('fT', f >= cr ? 'taniguchiPaper' : 'taniguchiOld', {walk: q < 1 ? Math.floor(f / 2) / 15 : undefined, ra: f >= cr ? 75 : -6, re: f >= cr ? 30 : 14, hd: -3}, [lerp(-2.1, -0.75, easeOut(q)), 0, -1.3]),
    pup(sal ? 'fS' : 'fO', sal ? 'onodaOnone' : 'onodaO', sal ? {ra: 150, re: 70, hd: -2} : {hd: -2}, [OX, 0, -1.3], {flip: true}),
    ...(sal ? [{id: 'rifleG', freeze: true, box: [-180, -30, 1310, 130] as Box, res: 1.2, border: 3, u: 0.0005, position: [OX - 0.35, 0.012, -1.1] as V3, rotation: [-Math.PI / 2, 0, 0.3] as V3, art: <A.RifleFlat />}] : []),
    ...bub('bubE', <B2.SpeechBubble id="sbc" w={780} h={560} size={70} lines={['THE FOURTEENTH', 'AREA ARMY HAS', 'CEASED ALL', 'COMBAT ACTIVITY.']} n={99} />, [-400, -285, 800, 640], 0.0014, [-0.3, 2.6, -1.3], popS(f, cr))]};
});

const sceneAt = (f: number) => S.find((s) => f >= s.a && f < s.b) ?? S[S.length - 1];
export const SCENES = S;

export const Onoda: React.FC = () => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const sc = sceneAt(f);
  const shot = sc.shots.find((s) => f >= s.a && f < s.b) ?? sc.shots[sc.shots.length - 1];
  const c = camAt(shot, f), mo = motionAt(shot, f, width / height);
  const B = sc.build(f);
  const arts = B.cards.filter((x, i, arr) => arr.findIndex((y) => y.id === x.id) === i);
  return (
    <AbsoluteFill style={{background: '#16121b'}}>
      {arts.map((x) => <CardArt key={x.id} {...x}>{x.art}</CardArt>)}
      <ThreeCanvas width={width} height={height} shadows flat>
        <PaperBridge />
        <Cam c={c} />
        <Lights preset={B.light} />
        {(B.light === 'day' || B.light === 'night') && B.ground !== false ? <JungleGround /> : null}
        {B.three}
        {B.cards.map(({art, key, ...x}) => <PaperCard key={key ?? x.id} {...x} />)}
        <Dust f={f} center={[c.l[0], c.l[1] + 0.2, c.l[2] + 0.8]} size={[2.4, 1.8, 1.4]} n={70} />
        <Lens focus={c.focus} blur={c.blur} motion={mo} range={1.4} />
      </ThreeCanvas>
      <Img src={staticFile('grain_v.jpg')} style={{position: 'absolute', inset: 0, width, height, mixBlendMode: 'multiply', opacity: 0.16}} />
      {process.env.REMOTION_NOCAP === '1' ? null : <Captions words={WORDS} t={f / FPS} />}
    </AbsoluteFill>
  );
};
void THREE;
