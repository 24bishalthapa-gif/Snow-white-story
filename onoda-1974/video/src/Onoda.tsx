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
import {clamp, lerp, easeIO, easeOut} from './lib/ink';
import * as A from './art';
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
type Built = {cards: Placed[]; three?: React.ReactNode; light: keyof typeof LIGHT};
type Scene = {a: number; b: number; shots: Shot[]; build: (f: number) => Built};

const PB: [number, number, number, number] = [-115, -430, 240, 435]; // puppet box (with a rifle)
const DESK_Y = -0.315;
const flat = (rz = 0): V3 => [-Math.PI / 2, 0, rz];
const pup = (id: string, L: keyof typeof A.LOOK, P: Pose, position: V3, opt: Partial<Placed> & {flip?: boolean} = {}): Placed =>
  ({id, box: PB, u: 0.0045, position, art: <Puppet id={id} L={A.LOOK[L]} flip={opt.flip} P={P} />, ...opt});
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
// 2. "His war had ended twenty-nine years earlier." a flip calendar runs 1945 -> 1974
add(T(5.31), T(8.73), (a, b) => [{a, b, hand: 0.003, hits: [{f: cue('twentynine', 5.3), a: 0.012}], keys: [
  k(a, [0.9, 0.9, 3.6], [0, 0.0, 0], {fov: 34, blur: 1.5}), k(a + 10, [0.3, 0.6, 3.0], [0, 0.0, 0], {fov: 34, ease: 'out', blur: 1.5}),
  k(cue('twentynine', 5.3), [0.1, 0.5, 2.8], [0, 0.0, 0], {fov: 34, blur: 1.5}), k(b, [0.05, 0.45, 2.3], [0, 0.0, 0], {fov: 32, ease: 'out', blur: 1.5})]}],
(f, a) => {
  const s0 = a + 8, s1 = cue('earlier', 5.3);
  const yr = 1945 + Math.round(29 * easeIO(clamp((f - s0) / (s1 - s0))));
  const flip = f > s0 && f < s1 ? (f % 2) * 0.6 : 0;
  return {light: 'desk', cards: [{id: 'year', box: [0, 0, 520, 300], res: 2, border: 0, u: 0.0016, position: [-0.416, -0.32 + 0.48, -0.02], rotation: [-0.12, 0, 0], art: <A.YearFlip year={yr} flip={flip} />}],
    three: <DeskSet />};
});
// 3. "His rifle still worked, and he had five hundred rounds."
add(T(8.73), T(12.81), (a, b) => {
  const c5 = cue('five', 8.7);
  return [{a, b, hand: 0.003, hits: [{f: c5, a: 0.008}], keys: [
    k(a, [-1.0, 0.25, 0.7], [-0.6, -0.3, 0], {fov: 36, focus: [-0.6, -0.3, 0], blur: 3}),
    k(c5 - 6, [0.4, 0.25, 0.75], [0.35, -0.3, 0.05], {fov: 36, focus: [0.4, -0.3, 0], blur: 3}),
    k(c5 + 4, [0.75, 0.2, 0.85], [0.75, -0.27, 0.15], {fov: 30, focus: [0.75, -0.3, 0.2], blur: 3, ease: 'out'}),
    k(b, [0.75, 0.17, 0.78], [0.75, -0.27, 0.15], {fov: 28, focus: [0.75, -0.27, 0.2], blur: 3})]}];
},
() => ({light: 'desk', cards: [{id: 'rifle', freeze: true, box: [-180, -30, 1310, 130], res: 1.6, border: 4, u: 0.0013, position: [-1.0, DESK_Y + 0.003, -0.05], rotation: flat(-0.06), shadow: true, art: <A.RifleFlat />}],
  three: <><DeskSet /><Bullets at={[0.55, DESK_Y, 0.1]} n={60} /></>}));
// 4. "His name was Hiroo Onoda."
add(T(12.81), T(15.42), (a, b) => [{a, b, hand: 0.004, keys: [
  k(a, [1.2, 1.3, 2.6], [-2, 1.1, -0.5], {roll: -0.2, focus: [0, 1.2, -0.6], blur: 2}),
  k(a + 10, [0.3, 1.2, 2.4], [0, 1.05, -0.6], {roll: 0, focus: [0, 1.2, -0.6], blur: 2, ease: 'out'}),
  k(b, [0.2, 1.25, 1.9], [0, 1.15, -0.6], {focus: [0, 1.2, -0.6], blur: 2})]}],
(f, a) => {
  const t = tag('tOnoda', 'Hiroo Onoda', 'Second Lieutenant, 1944', 0.3, 1.85, -0.4, f, cue('hiroo', 12.5));
  return {light: 'lamp', cards: [{id: 'bdrop', freeze: true, box: [-450, -1100, 900, 1105], res: 0.9, border: 0, u: 0.0034, position: [0, 0, -1.6], shadow: false, art: <A.Backdrop />},
    pup('onY', 'onodaY', {la: 6, ra: -4, hd: 0}, [0, 0, -0.6]), t], three: <><Desk />{tagThread(t)}<spotLight position={[-1.5, 3, 2.5]} target-position={[0, 1, -0.6]} angle={0.5} penumbra={0.7} intensity={14} color="#ffe2b8" distance={10} decay={1.3} castShadow /></>};
});
// 5. "In December 1944, the army sent him ... to Lubang, a small island in the Philippines."
add(T(15.42), T(24.66), (a, b) => {
  const cl = cue('lubang', 15), cs = cue('small', 15);
  return [{a, b, hand: 0.003, hits: [{f: cl, a: 0.008}], keys: [
    k(a, [0.2, 2.3, 1.6], [0, DESK_Y, 0.05], {fov: 42, focus: [0, DESK_Y, 0], blur: 1}),
    k(cl - 10, [0.05, 1.9, 1.3], [0, DESK_Y, 0.05], {fov: 40, focus: [0, DESK_Y, 0], blur: 1}),
    k(cs, [-0.25, 0.55, 0.75], [-0.38, DESK_Y, 0.42], {fov: 34, focus: [-0.38, DESK_Y, 0.42], blur: 2.5, ease: 'out'}),
    k(b, [-0.3, 0.42, 0.68], [-0.38, DESK_Y, 0.42], {fov: 30, focus: [-0.38, DESK_Y, 0.42], blur: 2.5})]}];
},
(f, a) => {
  const route = clamp((f - (a + 30)) / (cue('lubang', 15) - a - 30)), mark = clamp((f - cue('lubang', 15)) / 10);
  return {light: 'desk', cards: [{id: 'map', box: [0, 0, 800, 760], res: 1.8, border: 0, u: 0.0016, position: [-0.64, DESK_Y + 0.002, -0.6], rotation: flat(0), shadow: false, art: <A.PhilMap route={route} mark={mark} />}], three: <DeskSet />};
});
// 6. "His orders: never surrender, and never take his own life." (the gold object)
add(T(24.66), T(29.19), (a, b) => {
  const c1 = cue('surrender', 24.5), c2 = cue('life', 24.5);
  return [{a, b, hand: 0.002, hits: [{f: c1, a: 0.01}, {f: c2, a: 0.01}], keys: [
    k(a, [0.05, 1.2, 0.9], [0, DESK_Y, 0.05], {fov: 36, focus: [0, DESK_Y, 0.1], blur: 1.5}),
    k(c1, [0.02, 0.95, 0.75], [0, DESK_Y, 0.12], {fov: 34, focus: [0, DESK_Y, 0.12], blur: 1.5, ease: 'out'}),
    k(c2, [0.0, 0.8, 0.7], [0, DESK_Y, 0.18], {fov: 32, focus: [0, DESK_Y, 0.18], blur: 1.5, ease: 'out'}),
    k(b, [-0.02, 0.75, 0.66], [0, DESK_Y, 0.18], {fov: 31, focus: [0, DESK_Y, 0.18], blur: 1.5})]}];
},
(f) => {
  const n = f >= cue('life', 24.5) ? 2 : f >= cue('surrender', 24.5) ? 1 : 0;
  return {light: 'desk', cards: [{id: 'orders', box: [0, 0, 420, 560], res: 2, border: 0, u: 0.0012, position: [-0.252, DESK_Y + 0.002, -0.15], rotation: flat(0), shadow: false, art: <A.OrderSheet lines={n} />}], three: <><DeskSet /><pointLight position={[0.2, -0.1, 0.4]} color="#ffdca0" intensity={0.5} distance={1.2} decay={2} /></>};
});
// 7. "The Americans landed in February 1945." landing craft on a calm sea
add(T(29.19), T(32.40), (a, b) => [{a, b, hand: 0.006, keys: [
  k(a, [-1.5, 0.55, 3.4], [0.5, 0.3, -3], {fov: 42, focus: [0, 0.3, -2], blur: 1.2}),
  k(b - 10, [-0.6, 0.5, 2.8], [0.5, 0.3, -3], {fov: 42, focus: [0, 0.3, -2], blur: 1.2}),
  k(b, [-0.6, 0.5, 2.8], [6, 0.5, -1], {fov: 42, roll: -0.22, focus: [0, 0.3, -2], blur: 1.2, ease: 'in'})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a));
  const boats: Placed[] = [[-1.4, -0.6], [0.4, -1.2], [2.0, -0.3]].map(([x, z], i) => ({id: 'lc', key: 'lc' + i, freeze: true, box: [-210, -100, 470, 105], res: 1.4, u: 0.0026, position: [x, 0.0, z - p * 2.2 + 0.4], art: <A.LandingCraft id="lca" />}));
  const shore: Placed[] = [[-3, -7.4], [-1.2, -7.8], [0.8, -7.5], [2.6, -7.9], [4.2, -7.3]].map(([x, z], i) => ({id: 'palm' + (i % 6), key: 'sp' + i, freeze: true, box: [-260, -760, 520, 765], res: 1.2, u: 0.0055, position: [x, 0.02, z], art: <A.Palm id={'pm' + (i % 6)} h={560 + (i % 6) * 20} lean={30} />}));
  return {light: 'day', cards: [{id: 'ridge0', freeze: true, box: [-1200, -560, 2400, 565], res: 1, u: 0.007, position: [0, 0, -11], art: <A.Ridge id="rg0" h={420} />, shadow: false}, ...shore, ...boats], three: <><Sea /><Sand /></>};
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
// 11. "So it had to be propaganda."
add(T(48.78), T(50.91), (a, b) => {
  const cp = cue('propaganda', 48.5);
  return [{a, b, hand: 0.002, hits: [{f: cp, a: 0.014}], keys: [k(a, [0.1, 0.95, 0.7], [0, DESK_Y, 0], {fov: 34, focus: [0, DESK_Y, 0], blur: 1.5}), k(b, [0.05, 0.8, 0.6], [0, DESK_Y, 0.02], {fov: 32, focus: [0, DESK_Y, 0], blur: 1.5})]}];
},
(f) => ({light: 'desk', cards: [{id: 'note', freeze: true, box: [0, 0, 392, 262], res: 2.2, border: 3, u: 0.0014, position: [-0.27, DESK_Y + 0.002, -0.18], rotation: flat(0.05), art: <A.Note />, shadow: false},
  {id: 'stProp', box: [-300, -60, 600, 120], res: 2, border: 0, u: 0.0011, position: [0.02, DESK_Y + 0.004, 0.02], rotation: flat(0.12), shadow: false, art: <A.StampArt text="PROPAGANDA" k={f - cue('propaganda', 48.5)} />}],
  three: <DeskSet />}));
// 12. "Then planes dropped leaflets, with a surrender order from a Japanese general."
add(T(50.91), T(55.35), (a, b) => [{a, b, hand: 0.006, keys: [
  k(a, [0, 0.8, 2.2], [0.4, 3.2, -3], {fov: 50, focus: [0, 3, -3], blur: 1}), k(b, [0, 0.75, 2.0], [0.0, 2.2, -2], {fov: 48, focus: [0, 1.6, -1.2], blur: 1.2})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a));
  const plane: Placed = {id: 'plane', freeze: true, box: [-350, -110, 700, 210], res: 1.4, u: 0.0035, position: [lerp(-5, 5, clamp(p * 1.6)), 4.6, -4.5], art: <A.Plane />, shadow: false};
  const leaves: Placed[] = [...Array(14)].map((_, i) => {
    const t0 = 0.15 + (i % 7) * 0.06, q = clamp((p - t0) / 0.75);
    const x = -2 + (i * 0.37) % 4 + Math.sin(f / 9 + i) * 0.25, y = lerp(4.3, 0.2 + (i % 3) * 0.3, q);
    return {id: 'leafS', key: 'lf' + i, freeze: true, box: [0, 0, 300, 400], res: 1, u: 0.0007, position: [x, y, -1.2 - (i % 5) * 0.5], rotation: [Math.sin(f / 6 + i) * 0.8, f / 10 + i, Math.cos(f / 7 + i) * 0.6], art: <A.Leaflet id="lfs" />, shadow: false};
  });
  return {light: 'day', cards: [...jungle(5, {near: true}), plane, ...leaves]};
});
// 13. "Onoda studied them, and decided they were fake."
add(T(55.35), T(59.10), (a, b) => {
  const cf = cue('fake', 55);
  return [{a, b, hand: 0.002, hits: [{f: cf, a: 0.014}], keys: [k(a, [0.3, 0.7, 0.9], [0, DESK_Y, 0.05], {fov: 34, focus: [0, DESK_Y, 0], blur: 2}), k(b, [0.05, 0.85, 0.55], [0, DESK_Y, 0.08], {fov: 32, focus: [0, DESK_Y, 0.05], blur: 2})]}];
},
(f) => ({light: 'desk', cards: [{id: 'leafB', freeze: true, box: [0, 0, 300, 400], res: 2.2, border: 0, u: 0.0013, position: [-0.195, DESK_Y + 0.002, -0.3], rotation: flat(-0.04), shadow: false, art: <A.Leaflet id="lfb" big />},
  {id: 'stFake', box: [-200, -60, 400, 120], res: 2, border: 0, u: 0.0012, position: [0.0, DESK_Y + 0.004, 0.02], rotation: flat(0.15), shadow: false, art: <A.StampArt text="FAKE" k={f - cue('fake', 55)} />}],
  three: <DeskSet />}));
// 14. "In 1952, letters from the men's own families fell from the sky, with photographs. A clever trick, he decided."
add(T(59.10), T(67.44), (a, b) => {
  const ct = cue('a', 65.1);
  return [{a, b: ct - 2, hand: 0.004, keys: [k(a, [0.3, 1.4, 1.4], [0, DESK_Y, 0], {fov: 40, focus: [0, DESK_Y, 0], blur: 1.4}), k(ct - 2, [0.1, 0.9, 0.8], [0.05, DESK_Y, 0.1], {fov: 36, focus: [0.05, DESK_Y, 0.1], blur: 2})]},
    {a: ct - 2, b, hand: 0.004, keys: [k(ct - 2, [0.05, 0.55, 0.55], [0.1, DESK_Y, 0.12], {fov: 30, focus: [0.1, DESK_Y, 0.12], blur: 2.5}), k(b, [0.4, 1.6, 1.6], [0.05, DESK_Y, 0], {fov: 38, focus: [0, DESK_Y, 0], blur: 1.4, ease: 'out'})]}];
},
(f, a) => {
  const fall = (at: number) => Math.max(0, 1 - clamp((f - at) / 9));
  const cl = cue('letters', 59), cp = cue('photographs', 59), ct = cue('a', 65.1);
  const turn = clamp((f - ct - 6) / 8);
  return {light: 'desk', cards: [
    ...[[-0.5, -0.2, 0.2], [0.1, -0.35, -0.15], [-0.2, 0.15, 0.08]].map(([x, z, r], i) => ({id: 'env', key: 'env' + i, freeze: true, box: [0, 0, 320, 200] as [number, number, number, number], res: 1.6, border: 0, u: 0.0012, position: [x, DESK_Y + 0.002 + i * 0.002 + fall(cl + i * 5) * 2, z] as V3, rotation: flat(r), shadow: false, art: <A.Envelope id="ev" />})),
    {id: 'fam', freeze: true, box: [0, 0, 300, 380], res: 2, border: 0, u: 0.0011, position: [0.0, DESK_Y + 0.01 + fall(cp) * 2, 0.0], rotation: [-Math.PI / 2 + turn * Math.PI, 0, -0.08], shadow: false, art: <A.FamilyPhoto id="fp" />},
  ], three: <DeskSet />};
  void a;
});
// 15. "One of his men walked out and surrendered. Another was shot in 1954."
add(T(67.44), T(72.84), (a, b) => {
  const c2 = cue('another', 69.9);
  return [{a, b: c2 - 2, hand: 0.005, keys: [k(a, [0.2, 1.15, 3.2], [-0.2, 0.9, -1.4], {fov: 42, focus: [0, 1, -1.4], blur: 1.6}), k(c2 - 2, [-0.6, 1.1, 2.8], [-0.8, 0.9, -1.4], {fov: 42, focus: [-0.5, 1, -1.4], blur: 1.6})]},
    {a: c2 - 2, b, hand: 0.005, hits: [{f: cue('shot', 69.9), a: 0.025}], keys: [k(c2 - 2, [0.4, 1.0, 2.2], [0.35, 0.8, -1.5], {fov: 40, focus: [0.4, 1, -1.5], blur: 2}), k(b, [0.4, 1.0, 1.9], [0.35, 0.75, -1.5], {fov: 38, focus: [0.4, 1, -1.5], blur: 2})]}];
},
(f, a) => {
  const cw = cue('walked', 67), cs = cue('shot', 69.9), w = Math.floor(f / 2) / 15;
  const leave = clamp((f - cw) / 40), fallen = clamp((f - cs - 2) / 7);
  return {light: 'day', cards: [...jungle(6),
    pup('r0', 'onodaO', {hd: f > cw ? -8 : 0}, [-0.5, 0, -1.35]),
    pup('r1', 'akatsu', {walk: f > cw ? w : undefined}, [-1.1 - leave * 2.5, 0, -1.55], {flip: f > cw}),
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
  return {light: 'night', cards: [
    {id: 'ridgeN1', freeze: true, box: [-1200, -420, 2400, 425], res: 1, u: 0.006, position: [1, 0, -8], art: <A.Ridge id="rgn1" h={300} c="#2c3f33" />, shadow: false},
    {id: 'paddyB', freeze: true, box: [-700, -130, 1400, 135], res: 1.2, u: 0.0035, position: [0.6, 0, -2.4], art: <A.Paddy id="pdb" />},
    {id: 'fire', box: [-330, -110, 660, 115], res: 1.2, u: 0.0035, position: [0.8, 0, -2.35], art: <A.Fire t={T2} w={600} />, emissive: 0.9, shadow: false},
    {id: 'hut1', freeze: true, box: [-180, -350, 360, 355], res: 1.2, u: 0.0038, position: [-1.8, 0, -3.6], art: <A.Hut id="h1" />},
    pup('k0', 'onodaO', {hd: f > cg ? -10 : 0}, [-0.4, 0, -1.4]),
    {...pup('k1', 'kozuka', {}, [0.25, 0, -1.6]), rotation: [-fallen * 1.45, 0, 0]},
    pup('pol', 'police', {}, [-2.4, 0, -2.2])],
    three: <><JungleGround c="#3a3a26" /><LampGlow at={[0.8, 0.25, -2.2]} power={1.4 + Math.sin(f * 0.9) * 0.15} reach={5} /><Flash f={f} at={cg} pos={[-2.2, 1.0, -2.0]} /><Flash f={f} at={cg + 7} pos={[-2.2, 1.0, -2.0]} power={0.8} /></>};
});
// 17. "Islanders say Onoda killed as many as thirty people." quiet village at night
add(T(79.65), T(84.03), (a, b) => [{a, b, hand: 0.003, keys: [k(a, [0, 1.0, 3.4], [0, 0.8, -2.5], {fov: 42, focus: [0, 0.9, -2.6], blur: 1.4}), k(b, [0, 0.95, 2.6], [0, 0.85, -2.5], {fov: 40, focus: [0, 0.9, -2.6], blur: 1.4})]}],
() => ({light: 'night', cards: [
  {id: 'ridgeN1', freeze: true, box: [-1200, -420, 2400, 425], res: 1, u: 0.006, position: [1, 0, -8], art: <A.Ridge id="rgn1" h={300} c="#2c3f33" />, shadow: false},
  ...[[-1.9, -3.2], [0, -3.6], [1.9, -3.1], [-0.9, -5.2], [1.0, -5.4]].map(([x, z], i) => ({id: 'hut' + (i % 2 ? 'L' : '1'), key: 'vh' + i, freeze: true, box: [-180, -350, 360, 355] as [number, number, number, number], res: 1.2, u: 0.0038, position: [x, 0, z] as V3, art: i % 2 ? <A.Hut id="hL" lit /> : <A.Hut id="h1" />})),
  ...[0, 1, 2].map((i) => ({id: 'palm' + i, key: 'vp' + i, freeze: true, box: [-260, -760, 520, 765] as [number, number, number, number], res: 1.2, u: 0.0055, position: [[-3.2, 3.0, 0.2][i], 0, [-4.4, -4.8, -7][i]] as V3, art: <A.Palm id={'pm' + i} h={560 + i * 20} lean={[30, -50, 20][i]} />}))],
  three: <><JungleGround c="#3a3a26" /><LampGlow at={[-0.9, 0.6, -5.1]} power={0.5} reach={3} /><LampGlow at={[1.0, 0.6, -5.3]} power={0.4} reach={3} /></>}));
// 18. "Back in Japan, he had already been declared dead."
add(T(84.03), T(87.24), (a, b) => {
  const cd = cue('dead', 84);
  return [{a, b, hand: 0.002, hits: [{f: cd, a: 0.012}], keys: [k(a, [-0.4, 0.8, 0.9], [0, DESK_Y, 0.05], {fov: 36, focus: [0, DESK_Y, 0], blur: 1.8}), k(b, [0.0, 0.85, 0.65], [0.02, DESK_Y, 0.06], {fov: 34, focus: [0, DESK_Y, 0.05], blur: 1.8})]}];
},
(f) => ({light: 'desk', cards: [{id: 'dead', box: [0, 0, 560, 380], res: 2, border: 0, u: 0.0012, position: [-0.336, DESK_Y + 0.002, -0.22], rotation: flat(0.03), shadow: false, art: <A.DeadFile stamp={f >= cue('dead', 84)} />}], three: <DeskSet />}));
// 19. "Then, in February 1974, a young Japanese traveller named Norio Suzuki went looking for him."
add(T(87.24), T(94.17), (a, b) => [{a, b, hand: 0.005, keys: [
  k(a, [2.4, 1.2, 2.6], [6, 1.0, -1], {fov: 42, roll: -0.2, focus: [0.6, 1, -1.2], blur: 1.6}),
  k(a + 9, [2.0, 1.2, 2.6], [0.6, 1.0, -1.2], {fov: 42, roll: 0, focus: [0.6, 1, -1.2], blur: 1.6, ease: 'out'}),
  k(b, [0.4, 1.15, 2.2], [0.1, 1.05, -1.2], {fov: 40, focus: [0, 1.1, -1.2], blur: 1.8})]}],
(f, a, b) => {
  const p = clamp((f - a) / (b - a)), t = tag('tSuz', 'Norio Suzuki', 'traveller, 24', 0.3, 1.95, -1.0, f, cue('norio', 87));
  return {light: 'day', cards: [...jungle(7), pup('su', 'suzuki', {walk: Math.floor(f / 2) / 15, hd: -3}, [lerp(1.8, 0.1, p), 0, -1.2], {flip: true}),
    {id: 'bpack', freeze: true, box: [-60, -170, 120, 175], res: 1.4, u: 0.0045, position: [lerp(1.8, 0.1, p) + 0.12, 0.35, -1.23], art: <A.Backpack />}, t],
    three: tagThread(t)};
});
// 20. "Suzuki said he was searching for Lieutenant Onoda, a panda, and the Abominable Snowman, in that order."
add(T(94.17), T(100.83), (a, b) => {
  const cp = cue('panda', 94), cy = cue('abominable', 94);
  return [{a, b, hand: 0.003, hits: [{f: cp, a: 0.006}, {f: cy, a: 0.008}], keys: [
    k(a, [0, 1.0, 1.0], [0, -0.25, 0.05], {fov: 40, focus: [0, DESK_Y, 0.1], blur: 1.2}),
    k(cp - 4, [0, 0.85, 1.05], [0, -0.2, -0.05], {fov: 40, focus: [0, DESK_Y, 0], blur: 1.2}),
    k(cy + 6, [0.05, 0.55, 1.25], [0.02, -0.08, -0.25], {fov: 42, focus: [0, -0.1, -0.25], blur: 1.2, ease: 'out'}),
    k(b, [0.05, 0.55, 1.3], [0.02, -0.08, -0.25], {fov: 42, focus: [0, -0.1, -0.25], blur: 1.2})]}];
},
(f, a) => {
  const cL = cue('lieutenant', 94), cp = cue('panda', 94), cy = cue('abominable', 94);
  const n = f >= cy ? 3 : f >= cp ? 2 : f >= cL ? 1 : 0;
  const pop = (at: number) => spring({frame: f - at, fps: FPS, config: {damping: 10, stiffness: 160}});
  return {light: 'desk', cards: [
    {id: 'list', box: [0, 0, 520, 400], res: 2, border: 0, u: 0.0012, position: [-0.31, DESK_Y + 0.002, -0.05], rotation: flat(0.02), shadow: false, art: <A.SearchList n={n} ticks={0} />},
    {id: 'panda', freeze: true, box: [-100, -260, 200, 265], res: 1.6, u: 0.0016, position: [-0.14, DESK_Y, -0.3], rotation: [-(1 - pop(cp)) * 1.5, 0.15, 0], art: <A.Panda />},
    {id: 'yeti', freeze: true, box: [-130, -290, 260, 295], res: 1.6, u: 0.0018, position: [0.17, DESK_Y, -0.42], rotation: [-(1 - pop(cy)) * 1.5, -0.15, 0], art: <A.Yeti />},
  ], three: <DeskSet />};
  void a;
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
const camp = (f: number, opt: {suz?: Pose; ono?: Pose} = {}): Built => ({light: 'night', cards: [...jungle(9),
  {id: 'tent', freeze: true, box: [-190, -235, 380, 240], res: 1.3, u: 0.0045, position: [1.8, 0, -2.2], art: <A.Tent />},
  {id: 'fireC', box: [-80, -110, 160, 115], res: 1.6, u: 0.004, position: [0.05, 0, -1.0], art: <A.Campfire t={Math.floor(f / 2) / 15} />, emissive: 0.9, shadow: false},
  pup('cs', 'suzuki', {hd: 4, la: 10, ...opt.suz}, [0.75, 0, -1.2], {flip: true}),
  pup('co', 'onodaO', {hd: -2, ...opt.ono}, [-0.65, 0, -1.3])],
  three: <><JungleGround /><LampGlow at={[0.05, 0.3, -0.95]} power={1.3 + Math.sin(f * 0.8) * 0.12 + Math.sin(f * 2.1) * 0.08} reach={5} /></>});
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
// 25. "So Suzuki flew home with photos as proof."
add(T(115.57), T(118.81), (a, b) => {
  const cp = cue('photos', 115.5);
  return [{a, b, hand: 0.003, hits: [{f: cp, a: 0.01}], keys: [k(a, [0.3, 1.1, 1.0], [0, DESK_Y, 0], {fov: 38, focus: [0, DESK_Y, 0], blur: 1.6}), k(b, [0.1, 0.8, 0.65], [0.02, DESK_Y, 0.04], {fov: 34, focus: [0, DESK_Y, 0.04], blur: 1.8, ease: 'out'})]}];
},
(f) => {
  const cp = cue('photos', 115.5), fall = (at: number) => Math.max(0, 1 - clamp((f - at) / 8));
  return {light: 'desk', cards: [0, 1].map((i) => ({id: 'snap' + i, freeze: true, box: [0, 0, 260, 300] as [number, number, number, number], res: 2, border: 0, u: 0.0011, position: [-0.3 + i * 0.26, DESK_Y + 0.002 + i * 0.002 + fall(cp + i * 6) * 1.5, -0.2 + i * 0.05] as V3, rotation: flat(i ? -0.12 : 0.1), shadow: false, art: <A.Snapshot id={'sn' + i} v={i} />})),
    three: <><DeskSet /><Flash f={f} at={cp} pos={[0, 0.6, 0.4]} power={0.8} /></>};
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
  const cw = cue('walked', 126);
  return [{a, b: cw - 2, hand: 0.005, keys: [k(a, [0, 0.8, 2.0], [0.4, 3.2, -3], {fov: 50, focus: [0, 3, -3], blur: 1}), k(cw - 2, [0, 0.8, 2.0], [-3, 2.6, -3], {fov: 50, roll: 0.2, focus: [0, 3, -3], blur: 1, ease: 'in'})]},
    {a: cw - 2, b, hand: 0.005, keys: [k(cw - 2, [-0.6, 1.2, 2.8], [3, 1.1, -1.2], {fov: 42, roll: -0.18, focus: [0, 1.1, -1.3], blur: 1.6}), k(cw + 8, [-0.4, 1.2, 2.8], [0, 1.0, -1.3], {fov: 42, roll: 0, focus: [0, 1.1, -1.3], blur: 1.6, ease: 'out'}), k(b, [0, 1.2, 2.2], [0, 1.05, -1.3], {fov: 40, focus: [0, 1.1, -1.3], blur: 1.8})]}];
},
(f, a) => {
  const cw = cue('walked', 126), cr = cue('read', 126), p = clamp((f - a) / (cw - a));
  if (f < cw - 2) return {light: 'day', cards: [...jungle(5, {near: true}), {id: 'plane', freeze: true, box: [-350, -110, 700, 210], res: 1.4, u: 0.0035, position: [lerp(-5, 5, p), 4.6, -4.5], art: <A.Plane />, shadow: false}]};
  const q = clamp((f - cw) / (cr - cw));
  return {light: 'day', cards: [...jungle(10),
    pup('tw', 'taniguchiOld', {walk: f < cr ? Math.floor(f / 2) / 15 : undefined, la: f >= cr ? 40 : 8, le: f >= cr ? 70 : 10, ra: f >= cr ? 40 : -6, re: f >= cr ? 70 : 14}, [lerp(-1.8, -0.55, q), 0, -1.3]),
    pup('os', 'onodaO', {ra: f >= cr ? 150 : -6, re: f >= cr ? 70 : 14, hd: -2}, [0.6, 0, -1.35], {flip: true})]};
});
// 28. Taniguchi: "The Fourteenth Area Army has ceased all combat activity." the gold order, read aloud
add(T(132.47), T(137.71), (a, b) => [{a, b, hand: 0.002, keys: [k(a, [0.15, 0.85, 0.7], [0, DESK_Y, 0.1], {fov: 34, focus: [0, DESK_Y, 0.1], blur: 1.6}), k(b, [0.0, 0.7, 0.55], [0, DESK_Y, 0.16], {fov: 30, focus: [0, DESK_Y, 0.16], blur: 1.6})]}],
(f) => {
  const c = CH.taniguchi, read = 1 + Math.floor(3 * clamp((f - F(c.s)) / (F(c.e) - F(c.s))));
  const g = Math.max(0, 1 - Math.abs(f - F(c.e) + 10) / 14);
  return {light: 'desk', cards: [{id: 'cease', box: [0, 0, 420, 560], res: 2, border: 0, u: 0.0012, position: [-0.252, DESK_Y + 0.002, -0.15], rotation: flat(0), shadow: false, art: <A.CeaseOrder read={read} />, emissive: g * 0.15}],
    three: <><DeskSet /><pointLight position={[0.1 - g * 0.2, -0.15, 0.4]} color="#ffdca0" intensity={0.3 + g * 1.2} distance={1.2} decay={2} /></>};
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
// 30-31. "Twenty-nine years. Leaflets, letters, even his own family: none of it could end his war. One old bookseller, reading out an order, could."
const montage = (f: number, glint: number): Built => ({light: 'desk', cards: [
  {id: 'year', box: [0, 0, 520, 300], res: 2, border: 0, u: 0.0012, position: [-1.35, DESK_Y + 0.002, -0.55], rotation: flat(0.1), shadow: false, art: <A.YearFlip year={1974} flip={0} />},
  {id: 'leafB', freeze: true, box: [0, 0, 300, 400], res: 2.2, border: 0, u: 0.0013, position: [-0.75, DESK_Y + 0.003, -0.25], rotation: flat(-0.15), shadow: false, art: <A.Leaflet id="lfb" big />},
  {id: 'env', freeze: true, box: [0, 0, 320, 200], res: 1.6, border: 0, u: 0.0012, position: [-0.25, DESK_Y + 0.003, -0.5], rotation: flat(0.2), shadow: false, art: <A.Envelope id="ev" />},
  {id: 'fam', freeze: true, box: [0, 0, 300, 380], res: 2, border: 0, u: 0.0011, position: [0.1, DESK_Y + 0.004, -0.2], rotation: flat(-0.06), shadow: false, art: <A.FamilyPhoto id="fp" />},
  {id: 'note', freeze: true, box: [0, 0, 392, 262], res: 2.2, border: 3, u: 0.0012, position: [-0.65, DESK_Y + 0.004, 0.35], rotation: flat(0.08), art: <A.Note />, shadow: false},
  {id: 'cease', box: [0, 0, 420, 560], res: 2, border: 0, u: 0.0012, position: [0.55, DESK_Y + 0.005, 0.0], rotation: flat(-0.05), shadow: false, art: <A.CeaseOrder read={3} />, emissive: glint * 0.15},
], three: <><DeskSet lamp={[2.1, 0.9, 0.2]} /><pointLight position={[0.8 - glint * 0.2, -0.15, 0.5]} color="#ffdca0" intensity={0.3 + glint * 1.2} distance={1.3} decay={2} /></>});
add(T(143.02), T(150.73), (a, b) => {
  const cl = cue('leaflets', 145), ce = cue('letters', 145), cf = cue('family', 145), cn = cue('none', 148);
  return [{a, b, hand: 0.003, hits: [{f: cl, a: 0.006}, {f: ce, a: 0.006}, {f: cf, a: 0.006}], keys: [
    k(a, [-1.2, 0.5, 0.4], [-1.2, DESK_Y, -0.45], {fov: 34, focus: [-1.2, DESK_Y, -0.45], blur: 2.4}),
    k(cl, [-0.6, 0.45, 0.45], [-0.6, DESK_Y, -0.05], {fov: 32, focus: [-0.6, DESK_Y, -0.05], blur: 2.4, ease: 'out'}),
    k(ce, [-0.1, 0.45, 0.1], [-0.1, DESK_Y, -0.4], {fov: 32, focus: [-0.1, DESK_Y, -0.4], blur: 2.4, ease: 'out'}),
    k(cf, [0.25, 0.45, 0.4], [0.25, DESK_Y, 0.0], {fov: 32, focus: [0.25, DESK_Y, 0.0], blur: 2.4, ease: 'out'}),
    k(cn, [0.25, 0.48, 0.45], [0.25, DESK_Y, 0.0], {fov: 32, focus: [0.25, DESK_Y, 0.0], blur: 2.4}),
    k(b, [0, 2.2, 1.5], [-0.2, DESK_Y, -0.1], {fov: 42, focus: [-0.2, DESK_Y, 0], blur: 1, ease: 'out'})]}];
},
(f) => montage(f, 0));
add(T(150.73), ONODA_FRAMES, (a, b) => {
  const co = cue('order', 150.5);
  return [{a, b, hand: 0.002, keys: [k(a, [0, 2.2, 1.5], [-0.2, DESK_Y, -0.1], {fov: 42, focus: [-0.2, DESK_Y, 0], blur: 1}), k(co, [0.75, 0.8, 0.85], [0.8, DESK_Y, 0.15], {fov: 34, focus: [0.8, DESK_Y, 0.15], blur: 2.2, ease: 'out'}), k(b, [0.78, 0.72, 0.75], [0.8, DESK_Y, 0.17], {fov: 32, focus: [0.8, DESK_Y, 0.17], blur: 2.2})]}];
},
(f) => montage(f, Math.max(0, 1 - Math.abs(f - cue('could', 151) - 6) / 14)));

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
        {B.light === 'day' || B.light === 'night' ? (B.three ? null : <JungleGround />) : null}
        {B.three}
        {B.cards.map(({art, key, ...x}) => <PaperCard key={key ?? x.id} {...x} />)}
        <Dust f={f} center={[c.l[0], c.l[1] + 0.2, c.l[2] + 0.8]} size={[2.4, 1.8, 1.4]} n={70} />
        <Lens focus={c.focus} blur={c.blur} motion={mo} range={1.4} />
      </ThreeCanvas>
      <Img src={staticFile('grain_v.jpg')} style={{position: 'absolute', inset: 0, width, height, mixBlendMode: 'multiply', opacity: 0.16}} />
      <Captions words={WORDS} t={f / FPS} />
    </AbsoluteFill>
  );
};
void THREE;
