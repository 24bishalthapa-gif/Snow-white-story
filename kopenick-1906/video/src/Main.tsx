import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Captions} from './lib/captions';
import './lib/fonts';
import {Paper, Grain, Grade, Vignette, InkBleed, inkCover, PageEdge} from './lib/fx';
import {easeIO, prog, clamp} from './lib/ink';
import {FPS, OFF, L, END, wt, SHORT_END} from './timing';
import {Hook, Prison, Expel, Officer, Shop, Woods, Road, MapTrain, Beer, Hall, Office, Cash, Escape, News, Court, Fame, Statue} from './scenes/Kop';

type Tr = 'page' | 'bleed' | 'dissolve' | 'cut';
type Sc = {a: number; b: number; tin: Tr; draw: (T: number, V: boolean) => React.ReactNode; grade?: (T: number) => [string, number] | null};
export const SCENES: Sc[] = [
  {a: -OFF, b: L[4], tin: 'cut', draw: (T) => <Hook T={T} />, grade: () => ['#f3e2bd', 0.35]},
  {a: L[4], b: L[6], tin: 'bleed', draw: (T) => <Prison T={T} />, grade: (T) => (T < L[5] + 1.5 ? ['#cfd5d8', 0.55] : ['#f3e2bd', 0.35])},
  {a: L[6], b: L[9], tin: 'page', draw: (T) => <Expel T={T} />},
  {a: L[9], b: L[11], tin: 'page', draw: (T) => <Officer T={T} />, grade: () => ['#f6e3bf', 0.35]},
  {a: L[11], b: L[13], tin: 'page', draw: (T) => <Shop T={T} />, grade: () => ['#f0d9ad', 0.35]},
  {a: L[13], b: L[15], tin: 'bleed', draw: (T) => <Woods T={T} />, grade: () => ['#8fa0bd', 0.6]},
  {a: L[15], b: L[18], tin: 'dissolve', draw: (T) => <Road T={T} />, grade: () => ['#f6e3bf', 0.3]},
  {a: L[18], b: L[19], tin: 'page', draw: (T) => <MapTrain T={T} />},
  {a: L[19], b: L[20], tin: 'page', draw: (T) => <Beer T={T} />, grade: () => ['#efcf98', 0.4]},
  {a: L[20], b: L[22], tin: 'bleed', draw: (T) => <Hall T={T} />, grade: () => ['#f3e2bd', 0.35]},
  {a: L[22], b: L[24], tin: 'cut', draw: (T) => <Office T={T} />, grade: () => ['#f0d9ad', 0.35]},
  {a: L[24], b: L[25], tin: 'cut', draw: (T) => <Hall T={T} />, grade: () => ['#f3e2bd', 0.35]},
  {a: L[25], b: L[29], tin: 'page', draw: (T) => <Cash T={T} />, grade: () => ['#f0d9ad', 0.35]},
  {a: L[29], b: L[31], tin: 'page', draw: (T) => <Escape T={T} />, grade: () => ['#e9dcc4', 0.35]},
  {a: L[31], b: L[32], tin: 'bleed', draw: (T) => <News T={T} />},
  {a: L[32], b: L[34], tin: 'page', draw: (T) => <Court T={T} />, grade: () => ['#f3e2bd', 0.35]},
  {a: L[34], b: L[35], tin: 'page', draw: (T) => <Fame T={T} />, grade: () => ['#f6e3bf', 0.35]},
  {a: L[35], b: END + 1, tin: 'bleed', draw: (T) => <Statue T={T} />, grade: () => ['#f3e2bd', 0.35]},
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
