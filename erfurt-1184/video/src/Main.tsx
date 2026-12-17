import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate} from 'remotion';
import './lib/fonts';
import {Paper, Grain, Grade, Vignette, InkBleed, inkCover, PageEdge} from './lib/fx';
import {easeIO, prog, clamp} from './lib/ink';
import {FPS, OFF, L, END, wt} from './timing';
import {Hall} from './scenes/Hall';
import {HALL_KEYS} from './scenes/hallKeys';
import {Opening, Erfurt, Rivals, MapScene, Seal, Beam, Diagram, RingSink, Tally, Dawn} from './scenes/Pages';

type Tr = 'page' | 'bleed' | 'dissolve' | 'cut';
type Sc = {a: number; b: number; tin: Tr; draw: (T: number) => React.ReactNode; grade?: (T: number) => [string, number] | null};
const hallGrade = (T: number): [string, number] => {
  if (T < 72) return ['#f6e3bf', 0.45];
  if (T < 85.3) return ['#d5e2c6', 0.5];
  if (T < 96) return ['#f6e3bf', 0.45];
  if (T < 140) return ['#cfd8dc', 0.55];
  if (T < 165) return ['#dfe2dc', 0.4];
  return ['#f3e2bd', 0.4];
};
const BUILD = wt('building', 171);
export const SCENES: Sc[] = [
  {a: -OFF, b: L[3], tin: 'cut', draw: (T) => <Opening T={T} />},
  {a: L[3], b: L[5], tin: 'bleed', draw: (T) => <Erfurt T={T} />, grade: () => ['#f7e7c4', 0.4]},
  {a: L[5], b: L[7], tin: 'page', draw: (T) => <Rivals T={T} />},
  {a: L[7], b: L[8], tin: 'page', draw: (T) => <MapScene T={T} />},
  {a: L[8], b: L[9], tin: 'bleed', draw: (T) => <Seal T={T} />, grade: () => ['#efcf98', 0.42]},
  {a: L[9], b: L[17], tin: 'page', draw: (T) => <Hall T={T} keys={HALL_KEYS} />, grade: hallGrade},
  {a: L[17], b: L[18], tin: 'dissolve', draw: (T) => <Beam T={T} />, grade: () => ['#f0d9ad', 0.35]},
  {a: L[18], b: L[22], tin: 'cut', draw: (T) => <Hall T={T} keys={HALL_KEYS} />, grade: hallGrade},
  {a: L[22], b: L[25], tin: 'page', draw: (T) => <Diagram T={T} />},
  {a: L[25], b: L[26], tin: 'dissolve', draw: (T) => <RingSink T={T} />},
  {a: L[26], b: L[28], tin: 'bleed', draw: (T) => <Tally T={T} />},
  {a: L[28], b: L[30], tin: 'bleed', draw: (T) => <Hall T={T} keys={HALL_KEYS} />, grade: hallGrade},
  {a: L[30], b: L[31], tin: 'page', draw: (T) => <Dawn T={T} />, grade: () => ['#f3ece0', 0.35]},
  {a: L[31], b: BUILD, tin: 'page', draw: (T) => <Opening T={T} reprise />},
  {a: BUILD, b: END + 1, tin: 'bleed', draw: (T) => <Hall T={T} keys={HALL_KEYS} />, grade: hallGrade},
];
const HALF: Record<Tr, number> = {page: 0.38, bleed: 0, dissolve: 0.25, cut: 0};

const Layered: React.FC<{sc: Sc; T: number; style?: React.CSSProperties}> = ({sc, T, style}) => {
  const g = sc.grade ? sc.grade(T) : null;
  return (
    <AbsoluteFill style={style}>
      <Paper />
      {sc.draw(T)}
      {g ? <Grade color={g[0]} op={g[1]} /> : null}
    </AbsoluteFill>
  );
};

export const Main: React.FC<{audio?: boolean}> = ({audio = true}) => {
  const frame = useCurrentFrame();
  const T = frame / FPS - OFF;
  const out: React.ReactNode[] = [];
  let bleed = 0, edge = -9999;
  SCENES.forEach((sc, i) => {
    const h = HALF[sc.tin];
    const nx = SCENES[i + 1];
    const hn = nx ? HALF[nx.tin] : 0;
    if (T < sc.a - h || T >= sc.b + hn) return;
    let style: React.CSSProperties | undefined;
    if (T < sc.a + h) {
      const p = easeIO(prog(T, sc.a - h, sc.a + h));
      if (sc.tin === 'page') { edge = 1920 - p * 2100; style = {clipPath: `inset(0 0 0 ${Math.max(0, edge)}px)`}; }
      if (sc.tin === 'dissolve') style = {opacity: p};
    }
    out.push(<Layered key={i} sc={sc} T={T} style={style} />);
  });
  SCENES.forEach((sc) => { if (sc.tin === 'bleed') bleed = Math.max(bleed, inkCover(T, sc.a)); });
  const fadeOut = clamp((T - (END - 1.2)) / 1.2);
  return (
    <AbsoluteFill style={{background: '#EDE0C4'}}>
      {out}
      {edge > -200 && edge < 1920 ? <PageEdge x={edge} /> : null}
      <InkBleed cov={bleed} seed={Math.round(T)} />
      <Grain />
      <Vignette op={0.5} />
      {fadeOut > 0 ? <AbsoluteFill style={{background: '#1E1712', opacity: fadeOut}} /> : null}
      {audio ? <Audio src={staticFile('mix.wav')} /> : null}
    </AbsoluteFill>
  );
};
