// Historian Gutan, the host: a paper-puppet bust that sits behind the archivist's desk.
// Drawn with the same ink engine as the town puppets (rough outlines, off-register fills, hatching, brass pins),
// so he belongs to the paper world. Origin (0,0) = the middle of the bust's bottom edge (the desk line).
// Keeps the logo's signs: laurel wreath, red cape, hourglass book, the chin-on-hand thinking pose.
import React from 'react';
import {Ink, C, Poly, E, R, Ln, Pth} from '../lib/ink';

export type GutanLook = {fur: string; furD: string; face: string; faceL: string; pads: boolean; name: string};
export const GUTAN: Record<'logo' | 'orang', GutanLook> = {
  // A: the logo's colours (charcoal fur, grey face, no cheek pads)
  logo: {fur: '#2f2a29', furD: '#1d1918', face: '#6f6866', faceL: '#8a8381', pads: false, name: 'A · logo colours'},
  // B: a real Bornean orangutan male: rust-orange hair, dark slate face, big cheek pads (flanges)
  orang: {fur: '#a9502a', furD: '#7a3519', face: '#4f4440', faceL: '#6b5d57', pads: true, name: 'B · orangutan'},
};
export type Face = {
  brow?: number;    // -1 frown … 0 … 1 raised (both brows)
  browR?: number;   // extra lift for one brow (skeptical look), 0..1
  eye?: 'open' | 'blink' | 'side';
  mouth?: 'line' | 'talk' | 'o' | 'smirk';
};
export type GutanPose = 'think' | 'rest' | 'present';

const Pin: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g><circle cx={x} cy={y} r={7} fill={C.gold} stroke={C.ink} strokeWidth={1.8} /><circle cx={x - 2} cy={y - 2} r={2.4} fill={C.goldL} /></g>
);

// shaggy outline: an ellipse with tufts (deterministic)
const shag = (cx: number, cy: number, rx: number, ry: number, n: number, amp: number, from = 0, to = Math.PI * 2) => {
  const p: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    const tuft = i % 2 ? 1 + amp : 1 - amp * 0.3;
    p.push([cx + Math.cos(a) * rx * tuft, cy + Math.sin(a) * ry * tuft]);
  }
  return p;
};

// the raised forearm: from the elbow on the desk up to the chin, with long orangutan hair hanging from its underside
const forearm = (): [number, number][] => {
  const top: [number, number][] = [[40, -262], [86, -270]];
  const elbow: [number, number][] = [[205, -40], [205, 0], [120, 0]];
  const hair: [number, number][] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) { // inner edge from elbow back up to the wrist, with tufts
    const t = i / n, x = 120 - t * 105, y = -10 - t * 245;
    hair.push([x - (i % 2 ? 26 : 6), y + (i % 2 ? 14 : 0)]);
  }
  return [...top, ...elbow, ...hair];
};

const Laurel: React.FC<{id: string}> = ({id}) => {
  const leaves: React.ReactNode[] = [];
  const N = 7;
  for (const side of [-1, 1]) {
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const x = side * (175 - t * 150), y = -560 - Math.sin(t * Math.PI * 0.55) * 70;
      const ang = side * (60 - t * 45);
      for (const up of [1, -1]) {
        leaves.push(
          <g key={`${side}${i}${up}`} transform={`translate(${x} ${y}) rotate(${ang + up * side * 38})`}>
            <Ink id={`${id}l${side}${i}${up}`} s={E(0, -18, 15, 38)} fill={up > 0 ? C.gold : '#b38a2a'} sw={1.6} still />
            <Ink id={`${id}v${side}${i}${up}`} s={Ln([0, -4], [0, -32])} sw={1} color="#7a5a1a" still />
          </g>,
        );
      }
    }
    leaves.unshift(<Ink key={'st' + side} id={`${id}st${side}`} s={{k: 'curve', p: [[side * 178, -556], [side * 140, -590], [side * 90, -615], [side * 22, -628]]}} sw={3} color="#7a5a1a" still />);
  }
  return <g>{leaves}</g>;
};

export const GutanHead: React.FC<{L: GutanLook; face?: Face; id: string}> = ({L, face = {}, id}) => {
  const brow = face.brow ?? -0.4, br = face.browR ?? 0;
  const eye = face.eye ?? 'open', mouth = face.mouth ?? 'line';
  const by = (side: number) => -505 - brow * 10 - (side > 0 ? br * 18 : 0); // brow height per side
  return (
    <g>
      {/* cheek pads (orangutan flanges) sit behind the face */}
      {/* hair: a shaggy dome (wider on an orangutan, to frame the cheek pads) */}
      <Ink id={id + 'hair'} s={Poly(...shag(0, -470, L.pads ? 215 : 165, 190, 38, 0.09))} fill={L.fur} sw={2.6} hatch={{gap: 8, ang: 75, w: 0.9, c: L.furD}} still />
      {/* cheek pads (orangutan flanges): bare skin, the face colour, framing the face */}
      {L.pads ? <Ink id={id + 'pads'} s={Pth('M -112 -560 C -200 -560, -222 -470, -205 -400 C -192 -345, -150 -315, -100 -322 L 100 -322 C 150 -315, 192 -345, 205 -400 C 222 -470, 200 -560, 112 -560 Z')} fill={L.face} sw={2.6} still /> : null}
      {L.pads ? [-1, 1].map((s) => <Ink key={'pl' + s} id={id + 'padl' + s} s={{k: 'curve', p: [[s * 150, -520], [s * 178, -450], [s * 160, -370]]}} sw={1.4} color={L.faceL} still />) : null}
      {/* face mask */}
      <Ink id={id + 'face'} s={Pth('M -100 -545 C -60 -585, 60 -585, 100 -545 C 128 -505, 118 -472, 104 -452 C 138 -410, 126 -348, 64 -330 C 22 -320, -22 -320, -64 -330 C -126 -348, -138 -410, -104 -452 C -118 -472, -128 -505, -100 -545 Z')} fill={L.face} sw={2.6} still />
      {/* muzzle, a little lighter */}
      <Ink id={id + 'muz'} s={Pth('M -78 -430 C -40 -448, 40 -448, 78 -430 C 104 -392, 86 -348, 40 -338 C 12 -332, -12 -332, -40 -338 C -86 -348, -104 -392, -78 -430 Z')} fill={L.faceL} sw={1.6} still />
      {/* eyes deep under the brow */}
      {[-1, 1].map((s) => (
        <g key={'e' + s}>
          {eye === 'blink'
            ? <Ink id={id + 'bl' + s} s={{k: 'curve', p: [[s * 22, -474], [s * 45, -468], [s * 68, -474]]}} sw={3} />
            : <>
              <Ink id={id + 'ew' + s} s={E(s * 45, -476, 40, 24)} fill="#efe3c8" sw={2} still />
              <circle cx={s * 45 + (eye === 'side' ? 9 : 2)} cy={-475} r={8.5} fill="#3a2414" />
              <circle cx={s * 45 + (eye === 'side' ? 9 : 2)} cy={-475} r={4.5} fill={C.ink} />
              <circle cx={s * 45 + (eye === 'side' ? 6 : -1)} cy={-478} r={2} fill="#fff" />
            </>}
        </g>
      ))}
      {/* the heavy brow ridge: one shape per side so a single brow can lift */}
      {[-1, 1].map((s) => (
        <Ink key={'b' + s} id={id + 'br' + s + Math.round(brow * 10) + Math.round(br * 10)} s={Poly([s * 6, by(s) + 14 + brow * 6], [s * 40, by(s) - 6], [s * 84, by(s) + 2], [s * 96, by(s) + 16], [s * 60, by(s) + 12], [s * 14, by(s) + 26 + brow * 6])} fill={L.furD} sw={2} still />
      ))}
      {/* nose */}
      <Ink id={id + 'nb'} s={{k: 'curve', p: [[-10, -455], [-14, -430], [-20, -414]]}} sw={1.6} still />
      <Ink id={id + 'nb2'} s={{k: 'curve', p: [[10, -455], [14, -430], [20, -414]]}} sw={1.6} still />
      {[-1, 1].map((s) => <ellipse key={'n' + s} cx={s * 16} cy={-410} rx={8} ry={5.5} fill={C.ink} transform={`rotate(${s * 20} ${s * 16} -410)`} />)}
      {/* mouth */}
      {mouth === 'line' ? <Ink id={id + 'm'} s={{k: 'curve', p: [[-50, -366], [0, -372], [50, -366]]}} sw={3} /> : null}
      {mouth === 'smirk' ? <Ink id={id + 'ms'} s={{k: 'curve', p: [[-48, -370], [0, -372], [46, -382]]}} sw={3} /> : null}
      {mouth === 'talk' ? <Ink id={id + 'mt'} s={Pth('M -42 -374 C -20 -380, 20 -380, 42 -374 C 26 -352, -26 -352, -42 -374 Z')} fill="#3a1f1a" sw={2.4} /> : null}
      {mouth === 'o' ? <Ink id={id + 'mo'} s={E(0, -364, 34, 40)} fill="#3a1f1a" sw={2.4} /> : null}
      <Laurel id={id + 'lr'} />
    </g>
  );
};

const Mitt: React.FC<{id: string; L: GutanLook}> = ({id, L}) => (
  <g>
    <Ink id={id} s={Pth('M -48 -10 C -52 -48, -20 -62, 8 -60 C 40 -58, 56 -36, 52 -6 C 50 20, 20 34, -10 30 C -38 26, -46 10, -48 -10 Z')} fill={L.face} sw={2.4} still />
    {[-22, 0, 22].map((x) => <Ink key={x} id={id + 'k' + x} s={{k: 'curve', p: [[x - 6, -52], [x, -42], [x + 6, -30]]}} sw={1.4} still />)}
  </g>
);

export const HourglassBook: React.FC<{id: string; open?: boolean}> = ({id, open}) => (
  open ? (
    <g>
      <Ink id={id + 'o'} s={Poly([-170, 0], [0, -14], [170, 0], [170, -110], [0, -124], [-170, -110])} fill="#efe3c8" sw={2.2} still />
      <Ink id={id + 'sp'} s={Ln([0, -14], [0, -124])} sw={2.4} still />
      {[-1, 1].flatMap((s) => [-92, -74, -56, -38].map((y) => <Ink key={s + '' + y} id={id + 'tx' + s + y} s={Ln([s * 24, y - s * 2], [s * 140, y + 6])} sw={1} color="#5a4a40" still />))}
    </g>
  ) : (
    <g>
      <Ink id={id} s={R(-150, -200, 300, 200)} fill="#6b3f22" sw={2.6} hatch={{gap: 10, ang: 30, w: 0.6, c: '#4a2a16'}} still />
      <Ink id={id + 'pg'} s={R(140, -192, 14, 186)} fill="#efe3c8" sw={1.4} still />
      <Ink id={id + 'fr'} s={R(-130, -182, 260, 164)} sw={2} color={C.gold} still />
      <Ink id={id + 'hg'} s={Poly([-30, -150], [30, -150], [4, -100], [30, -50], [-30, -50], [-4, -100])} fill={C.gold} sw={2} still />
    </g>
  )
);

export const Gutan: React.FC<{L: GutanLook; pose?: GutanPose; face?: Face; id: string}> = ({L, pose = 'think', face, id}) => (
  <g>
    {/* shoulders and chest */}
    <Ink id={id + 'tor'} s={Poly(...shag(0, -60, 300, 300, 30, 0.04, Math.PI, Math.PI * 2), [300, 0], [-300, 0])} fill={L.fur} sw={2.6} hatch={{gap: 9, ang: 80, w: 0.8, c: L.furD}} still />
    {pose === 'think' ? <Ink id={id + 'ua'} s={Poly([150, -250], [232, -228], [215, -20], [120, -30])} fill={L.fur} sw={2.4} hatch={{gap: 8, ang: 80, w: 0.8, c: L.furD}} still /> : null}
    {/* the red cape over both shoulders, gold clasp */}
    <Ink id={id + 'capeL'} s={Poly([-305, 0], [-300, -150], [-262, -250], [-170, -318], [-80, -300], [-40, -200], [-70, 0])} fill={C.madder} sw={2.6} still />
    <Ink id={id + 'capeR'} s={Poly([305, 0], [300, -150], [262, -250], [170, -318], [90, -305], [130, -160], [170, 0])} fill={C.madderD} sw={2.6} still />
    {[[-250, -180, -180, 0], [-200, -260, -130, -10], [-130, -290, -95, -40], [240, -200, 230, -10]].map(([a, b, c, d], i) => <Ink key={i} id={id + 'fold' + i} s={{k: 'curve', p: [[a, b], [(a + c) / 2 + 12, (b + d) / 2], [c, d]]}} sw={1.6} color="#5e1a16" still />)}
    <Ink id={id + 'clasp'} s={E(-86, -296, 34, 34)} fill={C.gold} sw={2} still />
    <GutanHead L={L} face={face} id={id + 'h'} />
    {/* arms, joined with brass pins at shoulder and elbow */}
    {pose === 'think' ? (
      <g>
        <Ink id={id + 'fa'} s={Poly(...forearm())} fill={L.fur} sw={2.4} hatch={{gap: 9, ang: 100, w: 0.8, c: L.furD}} still />
        <g transform="translate(58 -268) rotate(-8)"><Mitt id={id + 'mt'} L={L} /></g>
        <Pin x={165} y={-40} />
      </g>
    ) : null}
    {pose === 'rest' || pose === 'present' ? (
      <g>
        {[-1, 1].map((s) => (
          <g key={s}>
            <Ink id={id + 'ua' + s} s={Poly([s * 170, -250], [s * 245, -225], [s * 220, -20], [s * 150, -30])} fill={L.fur} sw={2.4} hatch={{gap: 8, ang: 15, w: 0.8, c: L.furD}} still />
            <g transform={`translate(${s * (pose === 'present' && s > 0 ? 150 : 130)} ${pose === 'present' && s > 0 ? -120 : -10})`}><Mitt id={id + 'mt' + s} L={L} /></g>
            <Pin x={s * 205} y={-236} />
          </g>
        ))}
      </g>
    ) : null}
  </g>
);
