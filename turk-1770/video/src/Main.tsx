import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Captions} from './lib/captions';
import './lib/fonts';
import {Paper, Grain, Grade, Vignette, InkBleed, inkCover, PageEdge} from './lib/fx';
import {easeIO, prog, clamp} from './lib/ink';
import {FPS, TL, TS} from './timing';
import * as G from './scenes/Long';
import * as S from './scenes/Short';

type Tr = 'page' | 'bleed' | 'dissolve' | 'cut';
type Sc = {a: number; b: number; tin: Tr; draw: (T: number) => React.ReactNode; grade?: (T: number) => [string, number] | null};
const warm = (): [string, number] => ['#f0d6a8', 0.38];
const L = TL.L, wt = TL.wt;
const LONG: Sc[] = [
  {a: -TL.OFF, b: L[4], tin: 'cut', draw: (T) => <G.Hook T={T} />, grade: warm},
  {a: L[4], b: L[8], tin: 'page', draw: (T) => <G.Dare T={T} />, grade: warm},
  {a: L[8], b: L[18], tin: 'dissolve', draw: (T) => <G.Machine T={T} />, grade: warm},
  {a: L[18], b: L[19], tin: 'page', draw: (T) => <G.Crate T={T} />},
  {a: L[19], b: L[20], tin: 'page', draw: (T) => <G.Tour T={T} />},
  {a: L[20], b: L[21], tin: 'page', draw: (T) => <G.Franklin T={T} />, grade: () => ['#f3e2bd', 0.3]},
  {a: L[21], b: L[22], tin: 'cut', draw: (T) => <G.London T={T} />, grade: () => ['#e4dccb', 0.35]},
  {a: L[22], b: L[23], tin: 'page', draw: (T) => <G.Maelzel T={T} />, grade: warm},
  {a: L[23], b: wt('napoleon', L[23]) - 0.4, tin: 'page', draw: (T) => <G.Palace T={T} />},
  {a: wt('napoleon', L[23]) - 0.4, b: L[25], tin: 'dissolve', draw: (T) => <G.Napoleon T={T} />, grade: warm},
  {a: L[25], b: L[26], tin: 'page', draw: (T) => <G.Ship T={T} />},
  {a: L[26], b: L[28], tin: 'page', draw: (T) => <G.Poe T={T} />, grade: () => ['#e9b978', 0.3]},
  {a: L[28], b: L[31], tin: 'bleed', draw: (T) => <G.Cutaway T={T} />, grade: warm},
  {a: L[31], b: L[33], tin: 'page', draw: (T) => <G.Magnets T={T} />},
  {a: L[33], b: L[34], tin: 'dissolve', draw: (T) => <G.Lever T={T} />, grade: warm},
  {a: L[34], b: L[36], tin: 'cut', draw: (T) => <G.Inside T={T} />, grade: () => ['#c99a6a', 0.45]},
  {a: L[36], b: L[37], tin: 'cut', draw: (T) => <G.Turban T={T} />, grade: warm},
  {a: L[37], b: L[39], tin: 'cut', draw: (T) => <G.Inside T={T} />, grade: () => ['#c99a6a', 0.45]},
  {a: L[39], b: L[40], tin: 'page', draw: (T) => <G.Players T={T} />},
  {a: L[40], b: L[41], tin: 'dissolve', draw: (T) => <G.Real T={T} />, grade: warm},
  {a: L[41], b: L[42], tin: 'bleed', draw: (T) => <G.Ship T={T} night scene="sea" a={L[41]} />},
  {a: L[42], b: L[44], tin: 'page', draw: (T) => <G.Museum T={T} />},
  {a: L[44], b: L[45], tin: 'page', draw: (T) => <G.Secret T={T} />},
  {a: L[45], b: L[46], tin: 'dissolve', draw: (T) => <G.Workers T={T} />},
  {a: L[46], b: TL.END + 1, tin: 'cut', draw: (T) => <G.Final T={T} />, grade: warm},
];
const SL = TS.L;
const SHORT: Sc[] = [
  {a: 0, b: SL[3], tin: 'cut', draw: (T) => <S.SNap T={T} />, grade: warm},
  {a: SL[3], b: SL[4], tin: 'cut', draw: (T) => <S.STilt T={T} />, grade: warm},
  {a: SL[4], b: SL[5], tin: 'cut', draw: (T) => <S.SDoors T={T} />, grade: warm},
  {a: SL[5], b: SL[10], tin: 'cut', draw: (T) => <S.SGame T={T} />, grade: warm},
  {a: SL[10], b: TS.END + 1, tin: 'dissolve', draw: (T) => <S.SEnd T={T} />, grade: warm},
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

export const Main: React.FC<{audio?: boolean; short?: boolean}> = ({audio = true, short = false}) => {
  const frame = useCurrentFrame();
  const {width: W} = useVideoConfig();
  const tm = short ? TS : TL;
  const SCENES = short ? SHORT : LONG;
  const T = frame / FPS - tm.OFF;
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
    out.push(<Layered key={i} sc={sc} T={T} style={style} />);
  });
  SCENES.forEach((sc) => { if (sc.tin === 'bleed') bleed = Math.max(bleed, inkCover(T, sc.a)); });
  const fadeOut = clamp((T - (tm.END - 1.0)) / 1.0);
  return (
    <AbsoluteFill style={{background: '#EDE0C4'}}>
      {out}
      {edge > -200 && edge < W ? <PageEdge x={edge} /> : null}
      <InkBleed cov={bleed} seed={Math.round(T)} />
      <Grain />
      <Vignette op={0.55} />
      {short ? <Captions T={T} /> : null}
      {fadeOut > 0 ? <AbsoluteFill style={{background: '#1E1712', opacity: fadeOut}} /> : null}
      {audio ? <Audio src={staticFile(short ? 'mix_short.wav' : 'mix_long.wav')} /> : null}
    </AbsoluteFill>
  );
};
