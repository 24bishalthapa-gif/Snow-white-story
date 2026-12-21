// Case Files kit demo, 7 s vertical: the choice beat on the desk, the closing stamp, and a name tag in the town.
// Sound for it: audio/kit_mix.py (paper foley at the same frames).
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CardArt, PaperCard, PaperBridge} from './stage/paper';
import {Cam, Lens, Lights, Desk, Base, SkyCard, Thread, LampGlow, shotAt, camAt, Shot} from './stage/world';
import {Captions, Word} from './stage/captions';
import {CaseCardArt, ChoiceArt, NameTagArt, slide} from './stage/casefile';
import {useCards, Placed} from './Demo';

// frames the sound mix uses too (audio/kit_mix.py)
export const KIT = {slideA: 8, slideB: 16, dropA: 30, dropB: 38, push: 72, stamp: 132, tagPin: 186};

const DESK_Y = -0.312;
const SHOTS: Shot[] = [
  {a: 0, b: 112, keys: [
    {f: 0, p: [0.6, 4.2, 6.3], l: [0.6, -0.31, 4.05], fov: 45, focus: [0.6, -0.31, 3.5], blur: 2.5},
    {f: 111, p: [0.6, 3.95, 6.1], l: [0.6, -0.31, 4.0], fov: 45, focus: [0.6, -0.31, 3.5], blur: 2.5}]},
  {a: 112, b: 180, keys: [
    {f: 112, p: [0.62, 2.55, 4.75], l: [0.6, -0.31, 3.3], fov: 44, focus: [0.6, -0.31, 3.1], blur: 4},
    {f: 179, p: [0.62, 2.4, 4.6], l: [0.6, -0.31, 3.3], fov: 43, focus: [0.6, -0.31, 3.1], blur: 4}]},
  {a: 180, b: 210, keys: [
    {f: 180, p: [0.15, 1.7, 1.15], l: [-0.1, 1.55, -2.5], fov: 38, focus: [-0.05, 1.9, -2.45], blur: 5},
    {f: 209, p: [0.1, 1.68, 0.95], l: [-0.1, 1.55, -2.5], fov: 37, focus: [-0.05, 1.9, -2.45], blur: 5}]},
];

const WORDS: Word[] = (() => {
  const lines: [number, number, string][] = [[42, 70, 'What do you do?'], [80, 106, 'You walk away.'], [128, 168, 'Case closed.'], [184, 206, 'Johann Maelzel.']];
  const out: Word[] = [];
  lines.forEach(([a, b, s]) => { const w = s.split(' '); w.forEach((x, i) => out.push({w: x, s: (a + ((b - a) * i) / w.length) / 30, e: (a + ((b - a) * (i + 1)) / w.length) / 30})); });
  return out;
})();

const useKitCards = (f: number): Placed[] => {
  const picked = f >= KIT.push;
  const a = slide([{f: KIT.slideA, p: [-0.45, DESK_Y, 6.2], rz: 0.25}, {f: KIT.dropA, p: [-0.45, DESK_Y, 3.85], rz: 0.04}, {f: KIT.push, p: [-0.45, DESK_Y, 3.85], rz: 0.04}, {f: KIT.push + 22, p: [-0.55, DESK_Y, 4.05], rz: 0.1}], f);
  const b = slide([{f: KIT.slideB, p: [0.7, DESK_Y, 6.2], rz: -0.3}, {f: KIT.dropB, p: [0.7, DESK_Y, 3.85], rz: -0.05}, {f: KIT.push, p: [0.7, DESK_Y, 3.85], rz: -0.05}, {f: KIT.push + 22, p: [0.75, DESK_Y + 0.002, 3.62], rz: 0.0}], f);
  // the town from the main demo (minus its own case card and letter), so the name-tag shot has a world behind it
  const town = useCards(f).filter((k) => k.id !== 'case' && k.id !== 'letter');
  const pupA = town.find((k) => k.id === 'pupA')!;
  return [
    ...town,
    {id: 'kcase', box: [0, 0, 600, 380], res: 2.4, border: 0, u: 0.0026, position: [-0.18, -0.315, 2.6], rotation: [-Math.PI / 2, 0, 0.1], shadow: false,
      art: <CaseCardArt f={f} no="001" where="a paper town" when="tonight, at dusk" who="you"
        stamps={[{text: 'YOU ARE HERE', at: -1, x: 430, y: 300, rot: -9}, {text: 'CLOSED', at: KIT.stamp, x: 300, y: 196, rot: 6, color: '#2D4157'}]} />},
    {id: 'choiceA', box: [0, 0, 360, 230], border: 0, u: 0.0026, position: a.p, rotation: [-Math.PI / 2, 0, a.rz], shadow: false,
      art: <ChoiceArt id="ca" letter="A" text="Go back inside" />},
    {id: 'choiceB', box: [0, 0, 360, 230], border: 0, u: 0.0026, position: b.p, rotation: [-Math.PI / 2, 0, b.rz], shadow: false,
      art: <ChoiceArt id="cb" letter="B" text="Walk away" picked={picked} />},
    {id: 'tag', freeze: true, box: [-150, 5, 300, 130], u: 0.0028, position: [pupA.position[0] + 0.3, 2.2, -2.45],
      art: <NameTagArt id="tg" name="Johann Maelzel" sub="showman" />},
  ];
};

export const KitDemo: React.FC = () => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const cards = useKitCards(f);
  const c = camAt(shotAt(SHOTS, f), f);
  const tag = cards.find((k) => k.id === 'tag')!;
  const flick = Math.sin(f * 0.9) * 0.03 + Math.sin(f * 2.3) * 0.02;
  return (
    <AbsoluteFill style={{background: '#16121b'}}>
      {cards.map((k) => <CardArt key={k.id} {...k}>{k.art}</CardArt>)}
      <ThreeCanvas width={width} height={height} shadows flat>
        <PaperBridge />
        <Cam c={c} />
        <Lights preset="dusk" />
        <Desk />
        <Base />
        <SkyCard top="#2c3456" mid="#8a6f8f" low="#f0b27a" />
        <Thread from={[2.3, 4.85, -8.7]} len={3} />
        <Thread from={[-2.4, 4.25, -8.5]} len={3} />
        <Thread from={[0.6, 5.3, -8.9]} len={3} />
        <Thread from={[tag.position[0], tag.position[1] - 0.075, tag.position[2]]} len={3} />
        {cards.map(({art, ...k}) => <PaperCard key={k.id} {...k} />)}
        <LampGlow at={[-1.25, 2.12, -1.88]} flicker={flick} />
        <LampGlow at={[1.45, 2.12, -4.88]} flicker={-flick} power={0.9} />
        {/* the archivist's desk lamp: a warm pool of light on the desk (part of the constant frame) */}
        <pointLight position={[1.9, 2.0, 3.9]} color="#ffc27a" intensity={2.2} distance={5} decay={1.4} />
        <Lens focus={c.focus} blur={c.blur} />
      </ThreeCanvas>
      <Img src={staticFile('grain_v.jpg')} style={{position: 'absolute', inset: 0, width, height, mixBlendMode: 'multiply', opacity: 0.35}} />
      <Captions words={WORDS} t={f / 30} />
    </AbsoluteFill>
  );
};
