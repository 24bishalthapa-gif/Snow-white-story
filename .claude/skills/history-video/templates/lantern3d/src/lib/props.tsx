import React from 'react';
import {Ink, C, Poly, E, R, Ln, Cv, Pt, rnd, lerp} from './ink';

export const Ring: React.FC<{s?: number; id?: string}> = ({s = 1, id = 'ring'}) => (
  <g transform={`scale(${s})`}>
    <ellipse cx={0} cy={0} rx={22} ry={14} fill="none" stroke={C.gold} strokeWidth={9} />
    <ellipse cx={0} cy={0} rx={22} ry={14} fill="none" stroke={C.ink} strokeWidth={1.4} />
    <ellipse cx={0} cy={0} rx={13} ry={7} fill="none" stroke={C.ink} strokeWidth={1.2} />
    <path d="M -14 -9 Q -4 -15 8 -13" stroke={C.goldL} strokeWidth={2.4} fill="none" />
    <Ink id={id + 'g'} s={E(0, -15, 12, 9)} fill={C.madder} sw={1.3} />
  </g>
);
export const Crown: React.FC<{s?: number}> = ({s = 1}) => (
  <g transform={`scale(${s})`}>
    <Ink id="bigcrown" s={Poly([-60, 30], [-66, -34], [-36, -6], [-12, -52], [12, -6], [36, -52], [60, -6], [70, -34], [64, 30])} fill={C.gold} sw={3} hatch={{gap: 7, ang: 30, c: '#8a6a1c', w: 1}} />
    <Ink id="bigcrownb" s={R(-64, 12, 130, 22)} fill={C.goldL} sw={2.6} />
    {[-40, 0, 40].map((x, i) => <Ink key={i} id={'cj' + i} s={E(x, 23, 14, 12)} fill={i === 1 ? C.woad : C.madder} sw={1.8} />)}
    {[-66, -12, 36, 70].map((x, i) => <Ink key={i} id={'cb' + i} s={E(x, i % 2 ? -52 : -34, 10, 10)} fill={C.goldL} sw={1.6} />)}
  </g>
);
// heater shield with a simple charge
export const Shield: React.FC<{fieldC: string; chargeC: string; charge: 'chevron' | 'bend' | 'fess' | 'cross' | 'pale'; id: string; s?: number}> = ({fieldC, chargeC, charge, id, s = 1}) => {
  const out: Pt[] = [[-60, -70], [60, -70], [60, 0], [40, 50], [0, 80], [-40, 50], [-60, 0]];
  const ch: Record<string, Pt[]> = {
    chevron: [[-60, 30], [0, -30], [60, 30], [60, 0], [0, -60], [-60, 0]],
    bend: [[-60, -70], [-30, -70], [60, 30], [60, 60], [40, 50]],
    fess: [[-60, -20], [60, -20], [60, 12], [-60, 12]],
    cross: [[-12, -70], [12, -70], [12, -14], [60, -14], [60, 10], [12, 10], [12, 80], [-12, 80], [-12, 10], [-60, 10], [-60, -14], [-12, -14]],
    pale: [[-18, -70], [18, -70], [18, 80], [-18, 80]],
  };
  return (
    <g transform={`scale(${s})`}>
      <Ink id={id + 'f'} s={Poly(...out)} fill={fieldC} sw={0} off={[0, 0]} />
      <Ink id={id + 'c'} s={Poly(...ch[charge])} fill={chargeC} sw={1.6} off={[2, 2]} />
      <Ink id={id + 'o'} s={Poly(...out)} sw={4} hatch={{gap: 9, ang: 45, w: 0.7}} />
    </g>
  );
};
export const Flame: React.FC<{t: number; s?: number; seed?: number}> = ({t, s = 1, seed = 1}) => {
  const k = Math.floor(t * 12 + seed) % 3;
  const h = 40 + k * 6;
  return (
    <g transform={`scale(${s})`}>
      <Ink id={'fl' + k} s={Poly([-16, 0], [-14, -h * 0.5], [-4, -h * 0.8], [0, -h], [6, -h * 0.7], [16, -h * 0.45], [16, 0])} fill={C.madder} sw={1.8} />
      <Ink id={'fli' + k} s={Poly([-7, 0], [-5, -h * 0.4], [1, -h * 0.6], [8, -h * 0.35], [8, 0])} fill={C.goldL} sw={1.2} />
    </g>
  );
};
// unfurling speech-scroll with wavy lines in place of words
export const Scroll: React.FC<{w: number; p: number; col: string; id: string; flip?: boolean}> = ({w, p, col, id, flip}) => {
  const ww = Math.max(8, w * p);
  return (
    <g transform={flip ? 'scale(-1 1)' : undefined}>
      <Ink id={id + 'b' + Math.round(ww / 10)} s={Poly([0, -16], [ww, -20], [ww + 4, 14], [0, 18])} fill={C.vellum} sw={2} />
      <Ink id={id + 'e'} s={E(0, 1, 14, 38)} fill={col} sw={1.8} />
      <g transform={`translate(${ww} 0)`}><Ink id={id + 'e2'} s={E(2, -3, 14, 38)} fill={col} sw={1.8} /></g>
      {[...Array(Math.max(0, Math.floor((ww - 20) / 26)))].map((_, i) => (
        <path key={i} d={`M ${12 + i * 26} -2 q 5 -8 10 0 t 10 0`} stroke={col} strokeWidth={2.4} fill="none" />
      ))}
    </g>
  );
};
export const Barrel: React.FC<{id: string}> = ({id}) => (
  <g>
    <Ink id={id} s={Poly([-34, 0], [-40, -40], [-34, -86], [34, -86], [40, -40], [34, 0])} fill={C.wood} sw={2} hatch={{gap: 7, ang: 90, w: 0.8}} />
    <Ink id={id + 'h1'} s={Ln([-38, -20], [38, -20])} sw={3} /><Ink id={id + 'h2'} s={Ln([-38, -66], [38, -66])} sw={3} />
  </g>
);
export const House: React.FC<{w: number; h: number; roof: string; id: string; timber?: boolean}> = ({w, h, roof, id, timber = true}) => (
  <g>
    <Ink id={id + 'w'} s={R(-w / 2, -h, w, h)} fill={C.vellumD} sw={2} />
    {timber ? <><Ink id={id + 't1'} s={Ln([-w / 2, -h / 2], [w / 2, -h / 2])} sw={2.4} /><Ink id={id + 't2'} s={Ln([-w / 2, -h], [0, -h / 2], [w / 2, -h])} sw={2} /></> : null}
    <Ink id={id + 'r'} s={Poly([-w / 2 - 10, -h], [0, -h - w * 0.75], [w / 2 + 10, -h])} fill={roof} sw={2.2} hatch={{gap: 6, ang: 20}} />
    <Ink id={id + 'd'} s={R(-10, -34, 20, 34)} fill={C.woodD} sw={1.6} />
  </g>
);
// St Mary's on its hill: a Romanesque church with two towers
export const Church: React.FC<{id: string}> = ({id}) => (
  <g>
    <Ink id={id + 'n'} s={R(-220, -200, 340, 200)} fill={C.stone} sw={2.4} hatch={{gap: 9, ang: -30, w: 0.8}} />
    <Ink id={id + 'nr'} s={Poly([-230, -200], [-50, -300], [130, -200])} fill={C.madderD} sw={2.4} hatch={{gap: 7, ang: 10}} />
    <Ink id={id + 'ap'} s={Poly([120, 0], [120, -150], [170, -140], [190, -80], [180, 0])} fill={C.stone} sw={2.2} />
    {[-160, -90, -20, 50].map((x, i) => <Ink key={i} id={id + 'win' + i} s={Poly([x - 10, -90], [x - 10, -140], [x, -152], [x + 10, -140], [x + 10, -90])} fill={C.ink} sw={1.4} />)}
    {[-300, -220].map((x, i) => (
      <g key={i}>
        <Ink id={id + 'tw' + i} s={R(x, -420, 80, 420)} fill={C.stone} sw={2.4} hatch={{gap: 10, ang: -30, w: 0.8}} />
        <Ink id={id + 'sp' + i} s={Poly([x - 8, -420], [x + 40, -560], [x + 88, -420])} fill={C.verdD} sw={2.4} hatch={{gap: 6, ang: 75}} />
        <Ink id={id + 'tww' + i} s={Poly([x + 30, -320], [x + 30, -360], [x + 40, -372], [x + 50, -360], [x + 50, -320])} fill={C.ink} sw={1.4} />
        <Ink id={id + 'crs' + i} s={Ln([x + 40, -560], [x + 40, -600])} sw={3} /><Ink id={id + 'crs2' + i} s={Ln([x + 28, -584], [x + 52, -584])} sw={3} />
      </g>
    ))}
    <Ink id={id + 'dr'} s={Poly([-60, 0], [-60, -60], [-40, -80], [-20, -60], [-20, 0])} fill={C.woodD} sw={2} />
  </g>
);
export const Horse: React.FC<{t: number; s?: number; id: string; walk?: number}> = ({s = 1, id, walk = 0}) => {
  const a = Math.sin(walk * Math.PI * 2) * 18;
  const leg = (x: number, ph: number, k: string) => (
    <g transform={`translate(${x} -70) rotate(${a * ph})`}>
      <Ink id={id + k} s={Poly([-7, 0], [7, 0], [6, 66], [-6, 66])} fill="#6e5a44" sw={1.8} />
      <Ink id={id + k + 'h'} s={R(-8, 62, 16, 8)} fill={C.ink} sw={1} />
      <circle r={3.6} fill={C.gold} stroke={C.ink} strokeWidth={1.2} />
    </g>
  );
  return (
    <g transform={`scale(${s})`}>
      {leg(-50, -1, 'l1')}{leg(40, 1, 'l2')}
      <Ink id={id + 'tl'} s={Poly([-78, -120], [-100, -70], [-92, -66], [-74, -100])} fill={C.ink} sw={1.2} />
      <Ink id={id + 'b'} s={E(0, -105, 170, 76)} fill="#8a7055" sw={2.2} hatch={{gap: 7, ang: 70, w: 0.8}} />
      <Ink id={id + 'n'} s={Poly([50, -130], [90, -190], [112, -186], [84, -110])} fill="#8a7055" sw={2} />
      <Ink id={id + 'hd'} s={Poly([86, -196], [138, -160], [130, -146], [88, -164])} fill="#8a7055" sw={2} />
      <Ink id={id + 'mn'} s={Poly([52, -140], [86, -198], [80, -180], [58, -128])} fill={C.ink} sw={1} />
      <Ink id={id + 'cl'} s={Poly([-40, -142], [40, -142], [44, -80], [-44, -80])} fill={C.madder} sw={1.8} />
      {leg(-30, 1, 'l3')}{leg(60, -1, 'l4')}
      <circle cx={102} cy={-182} r={2.4} fill={C.ink} />
    </g>
  );
};
export const Candle: React.FC<{t: number}> = ({t}) => (
  <g>
    <Ink id="cnd" s={R(-10, -80, 20, 80)} fill={C.fur} sw={1.8} />
    <g transform="translate(0 -80)"><Flame t={t} s={0.6} /></g>
  </g>
);
// splinters / debris sprite
export const Splinter: React.FC<{id: string; l?: number}> = ({id, l = 40}) => <Ink id={id} s={Poly([0, -3], [l, -1], [l + 8, 1], [0, 4])} fill={C.wood} sw={1.3} />;
