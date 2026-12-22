// Historian Gutan as a pop-up: he is NOT in the scene. He folds into the frame from the left edge like the flap of a
// pop-up book, says his line (an explanation or a correction), and folds away. Use him only where something needs
// explaining, a few seconds at a time; the story stays the star.
//
// He lives on his own transparent canvas on top of the scene, so the scene's depth of field and motion blur never
// touch him: he stays sharp. Put <PopUpArt> outside <ThreeCanvas> and <PopUpLayer> after the scene's canvas.
import React from 'react';
import {spring, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CardArt, PaperCard, PaperBridge} from '../stage/paper';
import {Gutan, GUTAN, Face} from './gutan';

export type PopTiming = {inAt: number; outAt: number}; // frames: starts unfolding / starts folding away
const BOX: [number, number, number, number] = [-335, -700, 670, 705];
const U = 0.00095; // bust about 40% of the frame width

// 0 (edge-on, hidden) .. 1 (facing us), with the overshoot of a paper flap
export const popAmount = (f: number, fps: number, t: PopTiming) => {
  const a = spring({frame: f - t.inAt, fps, config: {damping: 11, stiffness: 170, mass: 0.7}});
  const b = spring({frame: f - t.outAt, fps, config: {damping: 20, stiffness: 220}});
  return Math.max(0, a - b);
};

// mouth: 0 closed, 1 talking, 2 open (from the voice's loudness per frame)
export const popFace = (f: number, mouth: number[], t: PopTiming): Face => {
  const m = mouth[f] ?? 0;
  const k = f - t.inAt;
  const blink = [22, 71, 118].some((b) => k >= b && k < b + 3);
  return {
    brow: k < 26 ? -0.4 : 0.1,      // "not quite": a frown, then explaining
    browR: k < 26 ? 0.9 : 0.2,
    eye: blink ? 'blink' : k < 14 ? 'side' : 'open',
    mouth: m === 2 ? 'o' : m === 1 ? 'talk' : k < 26 ? 'smirk' : 'line',
  };
};

export const PopUpArt: React.FC<{f: number; mouth: number[]; t: PopTiming}> = ({f, mouth, t}) => (
  <CardArt id="popGutan" box={BOX} res={1.6}>
    <Gutan L={GUTAN.logo} id="pg" pose="think" face={popFace(f, mouth, t)} />
  </CardArt>
);

export const PopUpLayer: React.FC<{f: number; t: PopTiming}> = ({f, t}) => {
  const {width, height, fps} = useVideoConfig();
  const s = popAmount(f, fps, t);
  if (s <= 0.001 && (f < t.inAt || f > t.outAt + 30)) return null;
  // camera at z=5, fov 30: the frame is 2.68 high, 1.51 wide at z=0
  const halfW = 5 * Math.tan((15 * Math.PI) / 180) * (width / height);
  const hingeX = -halfW - 0.02, baseY = -0.6;
  const sway = Math.sin(f / 9) * 0.02 * Math.min(1, s);
  return (
    <ThreeCanvas width={width} height={height} style={{position: 'absolute', inset: 0}} camera={{position: [0, 0, 5], fov: 30}} gl={{alpha: true}}>
      <PaperBridge />
      <ambientLight intensity={1.05} color="#fff1dc" />
      <directionalLight position={[-2, 3, 4]} intensity={1.1} color="#ffd9a8" />
      <group position={[hingeX, baseY, 0]} rotation={[0, (1 - s) * 1.55, sway]}>
        <PaperCard id="popGutan" box={BOX} res={1.6} u={U} position={[335 * U + 0.03, 0, 0]} shadow={false} emissive={0.12} />
      </group>
    </ThreeCanvas>
  );
};
