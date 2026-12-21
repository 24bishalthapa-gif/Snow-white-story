// Style sample, 18 s vertical: The Turk (1770). Shows the "dynamic + crisp" camera kit (dive, whip pans with
// camera motion blur, snap zooms, punch-ins with a hit of shake, handheld drift) and Historian Gutan as a pop-up
// explainer who folds in from the edge only for the reveal. Voices: Kokoro (narrator am_michael, Gutan bm_george).
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CardArt, PaperCard, PaperBridge, surfaceTex} from '../stage/paper';
import {Cam, Lens, Lights, Desk, Base, SkyCard, Thread, LampGlow, Dust, shotAt, camAt, motionAt, Shot, V3} from '../stage/world';
import {Captions, Word} from '../stage/captions';
import {NameTagArt} from '../stage/casefile';
import {useCards as useTownCards, Placed} from '../Demo';
import {Puppet, LOOKS} from '../lib/puppet';
import {lerp, clamp, easeIO} from '../lib/ink';
import {TurkSet, Hall, sq} from './turk';
import {PopUpArt, PopUpLayer, PopTiming} from '../host/PopUp';
import timing from './turk_timing.json';

export const TURK_FRAMES = 534;
const POP: PopTiming = {inAt: 350, outAt: 503};
const TOWN_END = 88;

// ---- shots (frames at 30 fps; the voice timing is in audio/turk_sample.py) ----
const SHOTS: Shot[] = [
  // "Vienna, 1770." a dive from above the roofs down into the street, then a whip pan out to the right
  {a: 0, b: TOWN_END, hand: 0.006, keys: [
    {f: 0, p: [0.3, 6.8, 7.5], l: [0.2, 0.6, -4], fov: 50, focus: [0.1, 1.5, -2], blur: 1.5},
    {f: 36, p: [0.1, 1.7, 2.4], l: [0.1, 1.6, -3.5], fov: 42, focus: [0.1, 2.0, -1.2], blur: 2, ease: 'out'},
    {f: 74, p: [0.05, 1.6, 1.8], l: [0.1, 1.6, -3.5], fov: 42, focus: [0.1, 2.0, -1.2], blur: 2},
    {f: TOWN_END, p: [0.1, 1.6, 1.8], l: [7, 1.3, -0.6], fov: 42, roll: -0.25, focus: [0.1, 2.0, -1.2], blur: 2, ease: 'in'}]},
  // "A wooden Turk plays chess" the whip lands in the hall, then a slow push on the machine
  {a: TOWN_END, b: 148, hand: 0.005, keys: [
    {f: TOWN_END, p: [-0.3, 1.25, 4.2], l: [-5, 1.2, 0.6], fov: 42, roll: 0.22, focus: [0, 1, -0.6], blur: 2},
    {f: 100, p: [-0.2, 1.2, 4.0], l: [0, 0.95, -0.6], fov: 42, roll: 0, focus: [0, 1, -0.6], blur: 2, ease: 'out'},
    {f: 147, p: [0, 1.15, 3.2], l: [0, 0.95, -0.6], fov: 40, focus: [0, 1, -0.6], blur: 2}]},
  // "against the empress's court" punch-in on the watchers, then whip left
  {a: 148, b: 188, hand: 0.004, hits: [{f: 149, a: 0.02}], keys: [
    {f: 148, p: [1.3, 1.35, 2.3], l: [1.55, 1.15, -0.25], fov: 40, focus: [1.5, 1.2, -0.2], blur: 2.5},
    {f: 156, p: [1.35, 1.32, 2.0], l: [1.55, 1.15, -0.25], fov: 34, focus: [1.5, 1.2, -0.2], blur: 2.5, ease: 'out'},
    {f: 176, p: [1.35, 1.32, 1.95], l: [1.55, 1.15, -0.25], fov: 34, focus: [1.5, 1.2, -0.2], blur: 2.5},
    {f: 188, p: [1.35, 1.32, 1.95], l: [-4, 1.1, -0.2], fov: 34, roll: 0.2, focus: [1.5, 1.2, -0.2], blur: 2.5, ease: 'in'}]},
  // "Its maker, Wolfgang von Kempelen, opens the doors." lands on Kempelen, then drifts to the cabinet as it opens
  {a: 188, b: 296, hand: 0.005, keys: [
    {f: 188, p: [-0.85, 1.15, 2.7], l: [3, 1.0, -0.3], fov: 40, roll: -0.18, focus: [-1.1, 1.1, -0.3], blur: 2.5},
    {f: 200, p: [-0.85, 1.15, 2.7], l: [-0.95, 1.0, -0.4], fov: 40, roll: 0, focus: [-1.1, 1.1, -0.3], blur: 2.5, ease: 'out'},
    {f: 250, p: [-0.75, 1.1, 2.45], l: [-0.9, 1.0, -0.4], fov: 40, focus: [-1.1, 1.1, -0.3], blur: 2.5},
    {f: 274, p: [-0.1, 0.85, 2.15], l: [-0.05, 0.55, -0.6], fov: 40, focus: [0, 0.45, -0.6], blur: 2.5, ease: 'out'},
    {f: 295, p: [-0.05, 0.8, 2.0], l: [-0.05, 0.55, -0.6], fov: 40, focus: [0, 0.45, -0.6], blur: 2.5}]},
  // "Nothing inside but clockwork." a snap zoom into the gears
  {a: 296, b: 350, hits: [{f: 301, a: 0.012}], hand: 0.003, keys: [
    {f: 296, p: [-0.05, 0.8, 2.0], l: [-0.2, 0.5, -0.6], fov: 40, focus: [-0.4, 0.5, -0.6], blur: 2},
    {f: 305, p: [-0.05, 0.8, 2.0], l: [-0.42, 0.47, -0.6], fov: 17, focus: [-0.45, 0.48, -0.6], blur: 2, ease: 'out'},
    {f: 349, p: [-0.05, 0.8, 1.95], l: [-0.42, 0.47, -0.6], fov: 15.5, focus: [-0.45, 0.48, -0.6], blur: 2}]},
  // Gutan: "Not quite. A strong player hid in there..." the cabinet sits right of centre; a push on the reveal
  {a: 350, b: TURK_FRAMES, hand: 0.004, hits: [{f: 388, a: 0.01}], keys: [
    {f: 350, p: [-0.55, 0.85, 2.3], l: [-0.42, 0.62, -0.6], fov: 40, focus: [0, 0.5, -0.6], blur: 1.6},
    {f: 383, p: [-0.5, 0.82, 2.2], l: [-0.42, 0.6, -0.6], fov: 40, focus: [0, 0.5, -0.6], blur: 1.6},
    {f: 392, p: [-0.2, 0.75, 2.5], l: [-0.15, 0.47, -0.6], fov: 40, focus: [0, 0.4, -0.6], blur: 1.6, ease: 'out'},
    {f: TURK_FRAMES - 1, p: [-0.18, 0.72, 2.3], l: [-0.15, 0.47, -0.6], fov: 40, focus: [0, 0.4, -0.6], blur: 1.6}]},
];

// ---- the hall set (at the origin; the town set is mounted only while its shot is on) ----
const TU = 0.0021, HU = 0.0036;
const useHallCards = (f: number): Placed[] => {
  const f2 = Math.floor(f / 2) * 2, T = f2 / 30;
  // the Turk's move: the arm reaches for a square and comes back
  const rch = clamp((f2 - 112) / 16) * (1 - clamp((f2 - 140) / 14));
  const reach = rch > 0 ? ([lerp(-150, sq(2, 4)[0], easeIO(rch)), lerp(-60, sq(2, 4)[1] - 10, easeIO(rch))] as [number, number]) : null;
  const cab = {
    dL: clamp((f2 - 252) / 18), dR: clamp((f2 - 266) / 18),
    gearSpin: f2 >= 280 ? (f2 - 280) / 40 : 0, glow: f2 >= 270 && f2 < 390 ? 0.7 : 0,
    cut: clamp((f2 - 386) / 12), opX: easeIO(clamp((f2 - 445) / 55)), opLook: f2 > 460 ? 1 : 0,
  };
  const tagY = 1.95 + Math.max(0, 1 - clamp((f - 200) / 10)) * 1.6 - Math.sin(clamp((f - 210) / 12) * Math.PI) * 0.03;
  return [
    {id: 'hall', freeze: true, box: [-1200, -1000, 2400, 1300], res: 1.1, border: 0, u: HU, position: [0, 300 * HU, -2.4], shadow: false, art: <Hall id="hl" w={2400} />},
    {id: 'turk', box: [-345, -515, 690, 830], res: 2.2, u: TU, position: [0, 300 * TU, -0.6],
      art: <TurkSet T={T} cab={cab} turk={{reach, head: f2 > 150 && f2 < 200 ? 0.6 : 0, eyes: f2 > 150 && f2 < 200 ? 1 : 0}} />},
    {id: 'kemp', box: [-100, -345, 200, 350], u: 0.0042, position: [-1.15, 0, -0.3],
      art: <Puppet id="kp" L={LOOKS.kempelen} P={{ra: f2 > 246 ? 75 : 10, re: f2 > 246 ? 20 : 10, la: 8, hd: 4, mouth: 0}} />},
    {id: 'empress', box: [-100, -345, 200, 350], u: 0.004, position: [1.4, 0, -0.15],
      art: <Puppet id="em" L={LOOKS.empress} flip P={{la: 10, ra: 14, hd: f2 > 150 ? -6 : 2}} />},
    {id: 'gentA', box: [-100, -345, 200, 350], u: 0.0041, position: [1.95, 0, -0.6], art: <Puppet id="ga" L={LOOKS.gentA} flip P={{la: 6, ra: 30, re: 40, hd: 4}} />},
    {id: 'ladyA', box: [-100, -345, 200, 350], u: 0.0039, position: [0.95, 0, -0.85], art: <Puppet id="la" L={LOOKS.ladyA} flip P={{la: 8, ra: 8}} />},
    {id: 'ktag', freeze: true, box: [-240, 5, 480, 130], u: 0.0017, position: [-0.95, tagY, -0.25], art: <NameTagArt id="kt" name="Wolfgang von Kempelen" sub="the maker" />},
  ];
};
const townTagY = (f: number) => 2.35 + Math.max(0, 1 - clamp((f - 10) / 9)) * 2.2;

const HallFloor: React.FC = () => {
  const tex = useMemo(() => surfaceTex('#8a6440', 5, (g, r) => {
    g.strokeStyle = 'rgba(40,24,12,0.5)'; g.lineWidth = 2;
    for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let i = 0; i < 60; i++) { const x = Math.floor(r() * 16) * 32, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 32, y); g.stroke(); }
  }), []);
  return <mesh position={[0, -0.16, -0.6]} receiveShadow><boxGeometry args={[9, 0.32, 4.2]} /><meshLambertMaterial map={tex} /></mesh>;
};

const WORDS = (timing as {words: Word[]}).words;
const MOUTH = (timing as {mouth: number[]}).mouth;

export const TurkPop: React.FC = () => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const town = f < TOWN_END;
  const shot = shotAt(SHOTS, f);
  const c = camAt(shot, f);
  const mo = motionAt(shot, f, width / height);
  const townCards = useTownCards(f).filter((k) => k.id !== 'case' && k.id !== 'letter');
  townCards.push({id: 'vtag', freeze: true, box: [-130, 5, 260, 130], u: 0.0042, position: [0.1, townTagY(f), -1.3], art: <NameTagArt id="vt" name="Vienna" sub="1770" />});
  const hallCards = useHallCards(f);
  const cards = town ? townCards : hallCards;
  const flick = Math.sin(f * 0.9) * 0.03 + Math.sin(f * 2.3) * 0.02;
  return (
    <AbsoluteFill style={{background: '#16121b'}}>
      {cards.map((k) => <CardArt key={k.id} {...k}>{k.art}</CardArt>)}
      <PopUpArt f={f} mouth={MOUTH} t={POP} />
      <ThreeCanvas width={width} height={height} shadows flat>
        <PaperBridge />
        <Cam c={c} />
        {town ? (
          <>
            <Lights preset="dusk" />
            <Desk />
            <Base />
            <SkyCard top="#2c3456" mid="#8a6f8f" low="#f0b27a" />
            <Thread from={[2.3, 4.85, -8.7]} len={3} />
            <Thread from={[-2.4, 4.25, -8.5]} len={3} />
            <Thread from={[0.6, 5.3, -8.9]} len={3} />
            <Thread from={[0.1, townTagY(f) + 0.02, -1.3]} len={4} />
            <LampGlow at={[-1.25, 2.12, -1.88]} flicker={flick} />
            <LampGlow at={[1.45, 2.12, -4.88]} flicker={-flick} power={0.9} />
            <Dust f={f} center={[-0.4, 1.6, -1.4]} size={[3, 2.4, 1.6]} />
          </>
        ) : (
          <>
            <Lights preset="lamp" />
            <ambientLight intensity={0.35} color="#ffd9b0" />
            <Desk />
            <HallFloor />
            <Thread from={[-0.95, hallCards[6].position[1] + 0.02, -0.25]} len={4} />
            <LampGlow at={[-1.51, 2.5, -2.3]} flicker={flick} power={0.9} reach={5} />
            <LampGlow at={[2.23, 2.5, -2.3]} flicker={-flick} power={0.9} reach={5} />
            <spotLight position={[-1.5, 3.4, 3.2]} target-position={[0, 0.7, -0.6]} angle={0.55} penumbra={0.7} color="#ffcf98" intensity={16} distance={12} decay={1.3} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0006} />
            <pointLight position={[0.2, 0.55, 0.2]} color="#ffb35c" intensity={(f >= 270 && f < 390 ? 1.2 : 0) + (f >= 386 ? 0.8 : 0)} distance={2.2} decay={1.5} />
            <Dust f={f} center={[0, 1.3, 0.4]} size={[3, 2, 1.6]} n={110} />
          </>
        )}
        {cards.map(({art, ...k}) => <PaperCard key={k.id} {...k} />)}
        <Lens focus={c.focus} blur={c.blur} motion={mo} range={1.6} />
      </ThreeCanvas>
      <PopUpLayer f={f} t={POP} />
      <Img src={staticFile('grain_v.jpg')} style={{position: 'absolute', inset: 0, width, height, mixBlendMode: 'multiply', opacity: 0.16}} />
      <Captions words={WORDS} t={f / 30} />
    </AbsoluteFill>
  );
};
void THREE;
