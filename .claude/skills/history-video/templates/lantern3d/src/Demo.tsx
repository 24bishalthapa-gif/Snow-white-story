// Lantern Box demo: 12 s vertical. Shows the whole identity in four shots:
//   0 the case card on the desk (rack focus up into the diorama), 1 wide of the paper town at dusk,
//   2 medium on two puppets under a lamp, 3 close-up of the gold-leaf object (the story's one bright accent).
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {CardArt, PaperCard, PaperBridge, CardSpec} from './stage/paper';
import {Cam, Lens, Lights, Desk, Base, SkyCard, Thread, LampGlow, Dust, shotAt, camAt, Shot, V3} from './stage/world';
import {Captions, Word} from './stage/captions';
import {FONT} from './stage/fonts';
import {Ink, C, R, Ln, Poly, E} from './lib/ink';
import {Puppet, LOOKS} from './lib/puppet';
import {House, Church} from './lib/props';

// ---------------- the art (2D ink, printed on cards) ----------------
const CaseCard: React.FC = () => (
  <g>
    <Ink id="cc" s={R(0, 0, 600, 380)} fill="#F3EAD6" sw={1.6} off={[0, 0]} />
    <Ink id="ccr" s={Ln([0, 70], [600, 70])} color={C.madder} sw={2.4} />
    {[118, 166, 214, 262, 310].map((y, i) => <Ink key={y} id={'ccl' + i} s={Ln([18, y], [582, y])} color="#8fa3b5" sw={1} still />)}
    <text x={28} y={52} fontFamily={FONT.fellSC} fontSize={40} fill={C.ink} letterSpacing="3px">Case File</text>
    <text x={572} y={52} fontFamily={FONT.fell} fontSize={30} fill={C.ink} textAnchor="end">No. 001</text>
    <text x={28} y={158} fontFamily={FONT.fellSC} fontSize={26} fill={C.ink}>Where</text>
    <text x={150} y={158} fontFamily={FONT.fell} fontStyle="italic" fontSize={32} fill="#2a3550">a paper town</text>
    <text x={28} y={206} fontFamily={FONT.fellSC} fontSize={26} fill={C.ink}>When</text>
    <text x={150} y={206} fontFamily={FONT.fell} fontStyle="italic" fontSize={32} fill="#2a3550">tonight, at dusk</text>
    <text x={28} y={254} fontFamily={FONT.fellSC} fontSize={26} fill={C.ink}>Who</text>
    <text x={150} y={254} fontFamily={FONT.fell} fontStyle="italic" fontSize={32} fill="#2a3550">you</text>
    <g transform="translate(430 300) rotate(-9)" opacity={0.86}>
      <Ink id="stp" s={R(-120, -34, 240, 66)} sw={4} color={C.madder} still />
      <text x={0} y={14} fontFamily={FONT.caption} fontSize={40} fill={C.madder} textAnchor="middle" letterSpacing="2px">YOU ARE HERE</text>
    </g>
  </g>
);
const LampPost: React.FC<{id: string}> = ({id}) => (
  <g>
    <Ink id={id + 'p'} s={Poly([-5, 0], [-4, -220], [4, -220], [5, 0])} fill="#2a2622" sw={1.6} />
    <Ink id={id + 'b'} s={R(-12, -12, 24, 12)} fill="#2a2622" sw={1.4} />
    <Ink id={id + 'g'} s={Poly([-16, -222], [16, -222], [20, -268], [-20, -268])} fill="#ffd98a" sw={2} />
    <Ink id={id + 'r'} s={Poly([-26, -268], [26, -268], [0, -290])} fill="#2a2622" sw={1.8} />
    <Ink id={id + 'f'} s={Ln([0, -222], [0, -268])} sw={1.4} />
  </g>
);
const Moon: React.FC = () => <Ink id="moon" s={{k: 'path', d: 'M 40 -80 A 80 80 0 1 0 40 80 A 62 62 0 1 1 40 -80 Z'}} fill="#f2e6c2" sw={2.2} hatch={{gap: 9, ang: 30, w: 0.6, c: '#b8a77a'}} />;
const Cloud: React.FC<{id: string}> = ({id}) => (
  <g>{[[-70, 0, 120, 70], [0, -20, 150, 95], [75, 2, 120, 72], [10, 18, 230, 48]].map(([x, y, w, h], i) => <Ink key={i} id={id + i} s={E(x, y, w, h)} fill="#d9c9c4" sw={1.8} />)}</g>
);
const Letter: React.FC = () => (
  <g>
    <Ink id="lt" s={Poly([0, 0], [300, 0], [300, 200], [0, 200])} fill="#efe4cb" sw={1.8} off={[0, 0]} />
    <Ink id="ltf" s={Ln([0, 0], [150, 110], [300, 0])} sw={1.4} color="#8a7a5a" />
    {[140, 160, 178].map((y, i) => <Ink key={y} id={'lw' + i} s={{k: 'curve', p: [[40, y], [90, y - 4], [140, y + 2], [200 - i * 30, y - 1]]}} sw={1.3} color="#3a3040" />)}
  </g>
);
const Houses: React.FC<{id: string; roofs: [string, string]; hs: [number, number]}> = ({id, roofs, hs}) => (
  <g>
    <g transform="translate(-125 0)"><House id={id + 'a'} w={220} h={hs[0]} roof={roofs[0]} /></g>
    <g transform="translate(118 0)"><House id={id + 'b'} w={200} h={hs[1]} roof={roofs[1]} timber={false} /></g>
    {/* lit windows */}
    {[-170, -80, 80, 150].map((x, i) => <Ink key={i} id={id + 'w' + i} s={R(x - 16, -(i < 2 ? hs[0] : hs[1]) + 40, 32, 42)} fill="#ffc96e" sw={1.6} />)}
  </g>
);

// every card in the scene: art + where it stands
export type Placed = CardSpec & {art: React.ReactNode; u: number; position: V3; rotation?: V3; emissive?: number; shadow?: boolean};
export const useCards = (f: number): Placed[] => {
  const tw = Math.floor(f / 2) / 15; // on twos
  const walkA = -0.9 + Math.min(1, f / 330) * 1.0;
  return [
    {id: 'case', freeze: true, box: [0, 0, 600, 380], res: 2.4, border: 0, art: <CaseCard />, u: 0.0026, position: [-0.18, -0.315, 2.6], rotation: [-Math.PI / 2, 0, 0.1], shadow: false},
    {id: 'wingL1', freeze: true, box: [-260, -420, 520, 425], art: <Houses id="l1" roofs={[C.madder, C.woadD]} hs={[200, 230]} />, u: 0.0085, position: [-2.7, 0, -0.6]},
    {id: 'wingL2', freeze: true, box: [-260, -420, 520, 425], art: <Houses id="l2" roofs={[C.verdD, C.madderD]} hs={[230, 190]} />, u: 0.0085, position: [-2.5, 0, -3.4]},
    {id: 'wingL3', freeze: true, box: [-260, -420, 520, 425], art: <Houses id="l3" roofs={[C.woad, C.madder]} hs={[190, 220]} />, u: 0.0085, position: [-2.2, 0, -6]},
    {id: 'wingR1', freeze: true, box: [-260, -420, 520, 425], art: <Houses id="r1" roofs={[C.woadD, C.madder]} hs={[230, 200]} />, u: 0.0085, position: [3.3, 0, -1.6]},
    {id: 'wingR2', freeze: true, box: [-260, -420, 520, 425], art: <Houses id="r2" roofs={[C.madderD, C.verdD]} hs={[200, 240]} />, u: 0.0085, position: [2.4, 0, -4.4]},
    {id: 'church', freeze: true, box: [-320, -615, 520, 620], art: <Church id="ch" />, u: 0.0075, position: [0.9, 0, -8.2]},
    {id: 'lamp1', freeze: true, box: [-30, -295, 60, 300], art: <LampPost id="lp1" />, u: 0.0085, position: [-1.25, 0, -1.9]},
    {id: 'lamp2', freeze: true, box: [-30, -295, 60, 300], art: <LampPost id="lp2" />, u: 0.0085, position: [1.45, 0, -4.9]},
    {id: 'moon', freeze: true, box: [-125, -85, 170, 170], art: <Moon />, u: 0.006, position: [2.3, 4.3, -8.7]},
    {id: 'cloud1', freeze: true, box: [-140, -75, 300, 135], art: <Cloud id="c1" />, u: 0.008, position: [-2.4, 3.7, -8.5]},
    {id: 'cloud2', freeze: true, box: [-140, -75, 300, 135], art: <Cloud id="c2" />, u: 0.006, position: [0.6, 4.9, -8.9]},
    {id: 'pupA', box: [-90, -345, 190, 350], art: <Puppet id="pa" L={LOOKS.maelzel} P={{walk: tw * 0.9, hd: -4}} />, u: 0.0056, position: [walkA, 0, -2.5]},
    {id: 'pupB', box: [-100, -345, 190, 350], art: <Puppet id="pb" L={LOOKS.ladyA} flip P={{la: 10, ra: f > 215 ? 40 : -6, re: f > 215 ? 60 : 14, hd: 4, mouth: f > 215 && f < 255 && Math.floor(f / 4) % 2 ? 2 : 0}} />, u: 0.0056, position: [0.7, 0, -2.75]},
    {id: 'pupC', box: [-90, -345, 190, 350], art: <Puppet id="pc" L={LOOKS.townA} P={{walk: tw * 0.8 + 0.3}} />, u: 0.0045, position: [-0.6 + f * 0.002, 0, -6.4]},
    {id: 'pupD', box: [-100, -345, 190, 350], art: <Puppet id="pd" L={LOOKS.townB} flip P={{walk: tw * 0.8}} />, u: 0.0045, position: [1.2 - f * 0.0015, 0, -7.1]},
    {id: 'letter', freeze: true, box: [0, 0, 300, 200], art: <Letter />, u: 0.0028, position: [-0.15, 0.004, -1.05], rotation: [-Math.PI / 2, 0, 0], shadow: false},
  ];
};

// The gold leaf: the one bright accent. A real metal seal that catches the light as the camera moves.
const sealFace = () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(110, 100, 10, 128, 128, 128); r.addColorStop(0, '#ffe7a0'); r.addColorStop(0.6, '#d6a23c'); r.addColorStop(1, '#8a5f1c');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(90,55,15,0.85)'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 96, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 80, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(90,55,15,0.9)'; g.font = '110px Frak'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S', 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
let starTex: THREE.Texture | null = null;
const star = () => {
  if (starTex) return starTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; g.translate(64, 64);
  for (const [w, l] of [[3, 62], [2, 40]] as const) for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 4 * (l === 62 ? 2 : 1)); const gr = g.createLinearGradient(0, 0, l, 0); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.lineTo(l, 0); g.lineTo(0, w); g.fill(); }
  starTex = new THREE.CanvasTexture(c); return starTex;
};
const GoldSeal: React.FC<{at: V3; f: number; glintAt: number}> = ({at, f, glintAt}) => {
  const {gl} = useThree();
  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return t; }, [gl]);
  const face = useMemo(sealFace, []);
  const g = Math.max(0, 1 - Math.abs(f - glintAt) / 14); // the glint swells and fades over ~1 s
  return (
    <group position={at}>
      <mesh castShadow>
        <cylinderGeometry args={[0.055, 0.058, 0.014, 40]} />
        <meshStandardMaterial attach="material-0" color="#b8862e" metalness={1} roughness={0.35} envMap={env} envMapIntensity={1.4} />
        <meshStandardMaterial attach="material-1" map={face} color="#f0b545" metalness={0.9} roughness={0.32} envMap={env} envMapIntensity={1.5} emissive="#ffd27a" emissiveMap={face} emissiveIntensity={0.03 + g * 0.3} />
        <meshStandardMaterial attach="material-2" color="#8a5f1c" metalness={1} roughness={0.5} />
      </mesh>
      <pointLight position={[0.15 - g * 0.3, 0.12, 0.1]} color="#ffdca0" intensity={0.08 + g * 0.35} distance={0.6} decay={2} />
      {g > 0 ? <sprite position={[0.025, 0.02, 0.02]} scale={0.13 * g} rotation={[0, 0, f * 0.02]}><spriteMaterial map={star()} blending={THREE.AdditiveBlending} depthWrite={false} transparent fog={false} color={new THREE.Color(1.6, 1.4, 1.0)} /></sprite> : null}
    </group>
  );
};

const SHOTS: Shot[] = [
  {a: 0, b: 75, keys: [
    {f: 0, p: [0.62, 2.75, 5.0], l: [0.68, -0.31, 3.15], fov: 40, focus: [0.6, -0.31, 3.15], blur: 5},
    {f: 42, p: [0.62, 2.6, 4.88], l: [0.68, -0.31, 3.15], fov: 40, focus: [0.6, -0.31, 3.15], blur: 5},
    {f: 72, p: [0.45, 2.0, 5.2], l: [0.1, 1.0, -2.5], fov: 36, focus: [0, 1, -2.6], blur: 3.5}]},
  {a: 75, b: 180, keys: [
    {f: 75, p: [-1.1, 2.3, 3.6], l: [0.1, 1.3, -4], fov: 46, focus: [0, 1, -3], blur: 1.6},
    {f: 179, p: [0.35, 1.9, 2.5], l: [0.2, 1.2, -4], fov: 46, focus: [0, 1, -3], blur: 1.6}]},
  {a: 180, b: 270, keys: [
    {f: 180, p: [0.45, 1.2, 1.0], l: [0.25, 1.0, -2.6], fov: 38, focus: [0.4, 1.3, -2.6], blur: 5},
    {f: 269, p: [0.35, 1.15, 0.6], l: [0.25, 1.0, -2.6], fov: 37, focus: [0.4, 1.3, -2.6], blur: 5}]},
  {a: 270, b: 360, keys: [
    {f: 270, p: [0.85, 0.62, 0.1], l: [0.25, 0.0, -0.8], fov: 30, focus: [0.27, 0.01, -0.76], blur: 6},
    {f: 359, p: [0.65, 0.45, -0.2], l: [0.25, 0.0, -0.8], fov: 28, focus: [0.27, 0.01, -0.76], blur: 6}]},
];

const WORDS: Word[] = (() => {
  const lines: [number, number, string][] = [[6, 62, 'This is your case file.'], [84, 172, 'You are inside a paper town,'], [188, 262, 'lit by real light.'], [278, 352, 'One thing in it is gold.']];
  const out: Word[] = [];
  lines.forEach(([a, b, s]) => { const w = s.split(' '); w.forEach((x, i) => out.push({w: x, s: (a + ((b - a) * i) / w.length) / 30, e: (a + ((b - a) * (i + 1)) / w.length) / 30})); });
  return out;
})();

export const Demo: React.FC = () => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const cards = useCards(f);
  const shot = shotAt(SHOTS, f);
  const c = camAt(shot, f);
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
        {cards.map(({art, ...k}) => <PaperCard key={k.id} {...k} />)}
        <LampGlow at={[-1.25, 2.12, -1.88]} flicker={flick} />
        <LampGlow at={[1.45, 2.12, -4.88]} flicker={-flick} power={0.9} />
        <GoldSeal at={[0.27, 0.012, -0.76]} f={f} glintAt={318} />
        <Dust f={f} center={[-0.8, 1.2, -1.6]} size={[2.4, 2.2, 1.6]} />
        <Lens focus={c.focus} blur={c.blur} />
      </ThreeCanvas>
      <Img src={staticFile('grain_v.jpg')} style={{position: 'absolute', inset: 0, width, height, mixBlendMode: 'multiply', opacity: 0.35}} />
      <Captions words={WORDS} t={f / 30} />
    </AbsoluteFill>
  );
};
