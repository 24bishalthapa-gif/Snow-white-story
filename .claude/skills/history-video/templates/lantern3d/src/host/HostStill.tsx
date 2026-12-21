// Gutan at his desk, in the Lantern Box world: the opening/closing shot of every episode.
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {CardArt, PaperCard, PaperBridge, surfaceTex} from '../stage/paper';
import {Cam, Lens, Lights, Desk, LampGlow, Dust, V3} from '../stage/world';
import {CaseCardArt} from '../stage/casefile';
import {Ink, C, Poly, R, E} from '../lib/ink';
import {Gutan, GUTAN, HourglassBook} from './gutan';
import {Placed} from '../Demo';

const BankerLamp: React.FC = () => (
  <g>
    <Ink id="blb" s={E(0, -14, 150, 30)} fill="#8a6a2a" sw={2} still />
    <Ink id="bls" s={R(-8, -190, 16, 176)} fill="#b38a3a" sw={1.8} still />
    <Ink id="blh" s={Poly([-120, -186], [120, -186], [96, -250], [-96, -250])} fill="#2f5a46" sw={2.4} hatch={{gap: 9, ang: 20, w: 0.6, c: '#1f3d30'}} still />
    <Ink id="blg" s={Poly([-116, -186], [116, -186], [110, -176], [-110, -176])} fill="#ffd98a" sw={1.4} still />
  </g>
);

export const HostStill: React.FC<{look: 'logo' | 'orang'}> = ({look}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const wall = useMemo(() => surfaceTex('#2a2026', 2), []);
  const cards: Placed[] = [
    {id: 'gutan', freeze: true, box: [-330, -690, 660, 695], res: 1.8, u: 0.0062, position: [-0.35, -0.32, 0], art: <Gutan L={GUTAN[look]} id="g" pose="think" />},
    {id: 'hcase', box: [0, 0, 600, 380], res: 2.2, border: 0, u: 0.0026, position: [-2.0, -0.315, 1.7], rotation: [-Math.PI / 2, 0, 0.18], shadow: false,
      art: <CaseCardArt f={f} no="001" where="—" when="—" who="you" stamps={[{text: 'YOU ARE HERE', at: -1, x: 430, y: 300, rot: -9}]} />},
    {id: 'hbook', freeze: true, box: [-160, -210, 320, 215], u: 0.0042, position: [0.75, -0.315, 1.7], rotation: [-Math.PI / 2, 0, -0.2], shadow: false, art: <HourglassBook id="hb" />},
    {id: 'blamp', freeze: true, box: [-125, -255, 250, 260], u: 0.006, position: [1.75, -0.32, 1.0], art: <BankerLamp />},
  ];
  const cam = {p: [0.35, 2.6, 11.2] as V3, l: [0.2, 1.55, 0] as V3, fov: 40, focus: [-0.3, 3.0, 0] as V3, blur: 2.5, roll: 0};
  return (
    <AbsoluteFill style={{background: '#120e12'}}>
      {cards.map((k) => <CardArt key={k.id} {...k}>{k.art}</CardArt>)}
      <ThreeCanvas width={width} height={height} shadows flat>
        <PaperBridge />
        <Cam c={cam} />
        <Lights preset="lamp" />
        <Desk />
        <mesh position={[0, 4, -2.5]} receiveShadow><planeGeometry args={[30, 14]} /><meshLambertMaterial map={wall} /></mesh>
        {cards.map(({art, ...k}) => <PaperCard key={k.id} {...k} />)}
        <LampGlow at={[1.75, 0.7, 1.05]} power={1.1} reach={7} />
        <spotLight position={[-2.5, 3.5, 5]} target-position={[-0.35, 3, 0]} angle={0.45} penumbra={0.8} color="#ffd9a8" intensity={14} distance={14} decay={1.2} castShadow />
        <pointLight position={[1.2, 0.9, 2.6]} color="#ffc27a" intensity={2.4} distance={6} decay={1.3} />
        <pointLight position={[-3, 4, -1.5]} color="#7d8ad8" intensity={1.2} distance={8} decay={1.5} />
        <Dust f={f} center={[1.4, 1.4, 1]} size={[2.5, 2, 1.5]} n={90} />
        <Lens focus={cam.focus} blur={cam.blur} range={2} />
      </ThreeCanvas>
      <Img src={staticFile('grain_v.jpg')} style={{position: 'absolute', inset: 0, width, height, mixBlendMode: 'multiply', opacity: 0.3}} />
    </AbsoluteFill>
  );
};
void THREE;
