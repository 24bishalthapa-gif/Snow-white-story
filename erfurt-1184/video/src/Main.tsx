import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Captions} from './lib/captions';
import './lib/fonts';
import {Paper, Grain, Grade, Vignette, InkBleed, inkCover, PageEdge} from './lib/fx';
import {easeIO, prog, clamp} from './lib/ink';
import {FPS, OFF, L, END, wt, SHORT_END} from './timing';
import {Hall} from './scenes/Hall';
import {HALL_KEYS, HALL_KEYS_V} from './scenes/hallKeys';
import {Opening, Erfurt, Rivals, MapScene, Seal, Beam, Diagram, RingSink, Tally, Dawn} from './scenes/Pages';

type Tr = 'page' | 'bleed' | 'dissolve' | 'cut';
type Sc = {a: number; b: number; tin: Tr; draw: (T: number, V: boolean) => React.ReactNode; grade?: (T: number) => [string, number] | null};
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
  {a: L[9], b: L[17], tin: 'page', draw: (T, V) => <Hall T={T} keys={V ? HALL_KEYS_V : HALL_KEYS} />, grade: hallGrade},
  {a: L[17], b: L[18], tin: 'dissolve', draw: (T) => <Beam T={T} />, grade: () => ['#f0d9ad', 0.35]},
  {a: L[18], b: L[22], tin: 'cut', draw: (T, V) => <Hall T={T} keys={V ? HALL_KEYS_V : HALL_KEYS} />, grade: hallGrade},
  {a: L[22], b: L[25], tin: 'page', draw: (T) => <Diagram T={T} />},
  {a: L[25], b: L[26], tin: 'dissolve', draw: (T) => <RingSink T={T} />},
  {a: L[26], b: L[28], tin: 'bleed', draw: (T) => <Tally T={T} />},
  {a: L[28], b: L[30], tin: 'bleed', draw: (T, V) => <Hall T={T} keys={V ? HALL_KEYS_V : HALL_KEYS} />, grade: hallGrade},
  {a: L[30], b: L[31], tin: 'page', draw: (T) => <Dawn T={T} />, grade: () => ['#f3ece0', 0.35]},
  {a: L[31], b: BUILD, tin: 'page', draw: (T) => <Opening T={T} reprise />},
  {a: BUILD, b: END + 1, tin: 'bleed', draw: (T, V) => <Hall T={T} keys={V ? HALL_KEYS_V : HALL_KEYS} />, grade: hallGrade},
];
const HALF: Record<Tr, number> = {page: 0.38, bleed: 0, dissolve: 0.25, cut: 0};

const Layered: React.FC<{sc: Sc; T: number; V: boolean; style?: React.CSSProperties}> = ({sc, T, V, style}) => {
  const g = sc.grade ? sc.grade(T) : null;
  return (
    <AbsoluteFill style={style}>
      <Paper />
      {sc.draw(T, V)}
      {g ? <Grade color={g[0]} op={g[1]} /> : null}
    </AbsoluteFill>
  );
};

export const Main: React.FC<{audio?: boolean; short?: boolean}> = ({audio = true, short = false}) => {
  const frame = useCurrentFrame();
  const {width: W, height: H} = useVideoConfig();
  const V = H > W;
  const T = frame / FPS - (short ? 0 : OFF);
  const endT = short ? SHORT_END : END;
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
      if (sc.tin === 'page') { edge = W - p * (W + 180); style = {clipPath: `inset(0 0 0 ${Math.max(0, edge)}px)`}; }
      if (sc.tin === 'dissolve') style = {opacity: p};
    }
    out.push(<Layered key={i} sc={sc} T={T} V={V} style={style} />);
  });
  SCENES.forEach((sc) => { if (sc.tin === 'bleed') bleed = Math.max(bleed, inkCover(T, sc.a)); });
  const fadeOut = clamp((T - (endT - 1.0)) / 1.0);
  return (
    <AbsoluteFill style={{background: '#EDE0C4'}}>
      {out}
      {edge > -200 && edge < W ? <PageEdge x={edge} /> : null}
      <InkBleed cov={bleed} seed={Math.round(T)} />
      <Grain />
      <Vignette op={0.5} />
      {short ? <Captions T={T} /> : null}
      {fadeOut > 0 ? <AbsoluteFill style={{background: '#1E1712', opacity: fadeOut}} /> : null}
      {audio ? <Audio src={staticFile('mix.wav')} /> : null}
    </AbsoluteFill>
  );
};
