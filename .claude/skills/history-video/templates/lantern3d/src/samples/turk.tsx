// The Turk 1770: shared props. The cabinet (doors that swing, a drawer, a cutaway with the hidden player),
// the carved Turk (turban, robes, pipe, an arm that reaches for a square), the chessboard and pieces.
// World units: the floor is y = 300, the cabinet top y = -30, the Turk's head about y = -340.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ink, C, Poly, E, R, Ln, Cv, Pt, rnd, clamp, lerp, easeOut, easeIO, prog} from '../lib/ink';
import {Flame} from '../lib/props';
import {Puppet, LOOKS} from '../lib/puppet';

// palette for this story: walnut, candle amber, Ottoman teal
export const K = {
  wal: '#6a4429', walD: '#45291a', walL: '#8d6240', brass: '#c19a3e', brassD: '#8a6a24', teal: '#2f6b6a', tealD: '#214f4e',
  amber: '#f0b24a', cream: '#f1e7cf', turban: '#efe6d2', dark: '#2a1d14', pieceD: '#2b211b', pieceL: '#f0e6cf',
};
export const useT2 = (T: number) => { const f = useCurrentFrame(); return Math.floor(f / 2) * 2 / 30 + (T - f / 30); };

// ---------- small things ----------
export const Gear: React.FC<{x: number; y: number; r: number; a: number; id: string; teeth?: number; fill?: string}> = ({x, y, r, a, id, teeth = 12, fill = K.brass}) => {
  const pts: Pt[] = [];
  for (let i = 0; i < teeth * 2; i++) { const t = (i / (teeth * 2)) * Math.PI * 2; const rr = i % 2 ? r : r * 0.82; pts.push([Math.cos(t) * rr, Math.sin(t) * rr]); }
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <Ink id={id} s={Poly(...pts)} fill={fill} sw={1.8} still />
      <Ink id={id + 'h'} s={E(0, 0, r * 0.9, r * 0.9)} sw={1.2} still />
      <Ink id={id + 'c'} s={E(0, 0, r * 0.28, r * 0.28)} fill={K.brassD} sw={1.4} still />
      {[0, 1, 2].map((k) => <Ink key={k} id={id + 's' + k} s={Ln([0, 0], [Math.cos((k * 2 * Math.PI) / 3) * r * 0.42, Math.sin((k * 2 * Math.PI) / 3) * r * 0.42])} sw={1.4} still />)}
    </g>
  );
};
export const Glow: React.FC<{x: number; y: number; r: number; op: number; id: string; col?: string}> = ({x, y, r, op, id, col = K.amber}) => op <= 0 ? null : (
  <g style={{mixBlendMode: 'screen'}} opacity={op}>
    <defs><radialGradient id={id}><stop offset="0" stopColor={col} stopOpacity="0.95" /><stop offset="0.45" stopColor={col} stopOpacity="0.35" /><stop offset="1" stopColor={col} stopOpacity="0" /></radialGradient></defs>
    <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
  </g>
);
export const CandleStick: React.FC<{t: number; s?: number; lit?: boolean; id?: string}> = ({t, s = 1, lit = true, id = 'cs'}) => (
  <g transform={`scale(${s})`}>
    <Ink id={id + 'b'} s={Poly([-30, 0], [30, 0], [16, -10], [-16, -10])} fill={K.brass} sw={1.8} />
    <Ink id={id + 's'} s={R(-6, -40, 12, 32)} fill={K.brass} sw={1.6} />
    <Ink id={id + 'c'} s={R(-9, -100, 18, 62)} fill={K.cream} sw={1.8} />
    {lit ? <g transform="translate(0 -100)"><Flame t={t} s={0.5} /></g> : <Ink id={id + 'w'} s={Ln([0, -100], [0, -112])} sw={2} />}
  </g>
);
// a chess piece in profile, standing on its base at (0,0)
export type PK = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';
export const Piece: React.FC<{k: PK; dark?: boolean; s?: number; id: string}> = ({k, dark, s = 1, id}) => {
  const f = dark ? K.pieceD : K.pieceL;
  const base = <Ink id={id + 'ba'} s={Poly([-15, 0], [15, 0], [12, -8], [-12, -8])} fill={f} sw={1.5} still />;
  let body: React.ReactNode;
  switch (k) {
    case 'p': body = <><Ink id={id + 'pb'} s={Poly([-9, -8], [9, -8], [5, -28], [-5, -28])} fill={f} sw={1.5} still /><Ink id={id + 'ph'} s={E(0, -34, 16, 16)} fill={f} sw={1.5} still /></>; break;
    case 'r': body = <Ink id={id + 'rb'} s={Poly([-10, -8], [10, -8], [9, -36], [12, -36], [12, -46], [6, -46], [6, -41], [2, -41], [2, -46], [-2, -46], [-2, -41], [-6, -41], [-6, -46], [-12, -46], [-12, -36], [-9, -36])} fill={f} sw={1.5} still />; break;
    case 'n': body = <Ink id={id + 'nb'} s={Poly([-10, -8], [10, -8], [8, -26], [12, -38], [2, -50], [-8, -46], [-14, -36], [-6, -34], [-8, -24])} fill={f} sw={1.5} still />; break;
    case 'b': body = <><Ink id={id + 'bb'} s={Poly([-9, -8], [9, -8], [5, -30], [-5, -30])} fill={f} sw={1.5} still /><Ink id={id + 'bh'} s={E(0, -40, 15, 22)} fill={f} sw={1.5} still /></>; break;
    case 'q': body = <><Ink id={id + 'qb'} s={Poly([-10, -8], [10, -8], [6, -40], [-6, -40])} fill={f} sw={1.5} still /><Ink id={id + 'qh'} s={Poly([-11, -40], [11, -40], [14, -54], [6, -48], [0, -58], [-6, -48], [-14, -54])} fill={f} sw={1.5} still /></>; break;
    case 'k': body = <><Ink id={id + 'kb'} s={Poly([-10, -8], [10, -8], [6, -44], [-6, -44])} fill={f} sw={1.5} still /><Ink id={id + 'kh'} s={Poly([-10, -44], [10, -44], [8, -52], [-8, -52])} fill={f} sw={1.5} still /><Ink id={id + 'kc'} s={Poly([-2, -52], [2, -52], [2, -58], [6, -58], [6, -62], [2, -62], [2, -67], [-2, -67], [-2, -62], [-6, -62], [-6, -58], [-2, -58])} fill={f} sw={1.2} still /></>; break;
  }
  return <g transform={`scale(${s})`}>{base}{body}</g>;
};

// ---------- the board on the cabinet top ----------
// file f 0..7 (left to right), rank r 0..7 (front to back) -> world point on the board top
export const sq = (f: number, r: number): Pt => { const k = lerp(1, 0.86, r / 7); return [lerp(-225, 225, (f + 0.5) / 8) * k, lerp(-40, -84, (r + 0.5) / 8)]; };
export type PieceAt = {k: PK; d: boolean; f: number; r: number; id: string; lift?: number; to?: [number, number]; mv?: number};
// a fixed middle-game position
export const MID: PieceAt[] = [
  {k: 'r', d: false, f: 0, r: 0, id: 'w0'}, {k: 'k', d: false, f: 6, r: 0, id: 'w1'}, {k: 'r', d: false, f: 5, r: 0, id: 'w2'},
  {k: 'p', d: false, f: 0, r: 1, id: 'w3'}, {k: 'p', d: false, f: 1, r: 1, id: 'w4'}, {k: 'p', d: false, f: 5, r: 1, id: 'w5'}, {k: 'p', d: false, f: 6, r: 1, id: 'w6'}, {k: 'p', d: false, f: 7, r: 1, id: 'w7'},
  {k: 'n', d: false, f: 2, r: 2, id: 'w8'}, {k: 'b', d: false, f: 3, r: 2, id: 'w9'}, {k: 'p', d: false, f: 4, r: 3, id: 'wa'}, {k: 'q', d: false, f: 3, r: 1, id: 'wb'},
  {k: 'r', d: true, f: 0, r: 7, id: 'b0'}, {k: 'k', d: true, f: 6, r: 7, id: 'b1'}, {k: 'r', d: true, f: 5, r: 7, id: 'b2'}, {k: 'q', d: true, f: 3, r: 7, id: 'b3'},
  {k: 'p', d: true, f: 0, r: 6, id: 'b4'}, {k: 'p', d: true, f: 1, r: 6, id: 'b5'}, {k: 'p', d: true, f: 5, r: 6, id: 'b6'}, {k: 'p', d: true, f: 6, r: 6, id: 'b7'}, {k: 'p', d: true, f: 7, r: 6, id: 'b8'},
  {k: 'n', d: true, f: 5, r: 5, id: 'b9'}, {k: 'b', d: true, f: 2, r: 5, id: 'ba'}, {k: 'p', d: true, f: 4, r: 4, id: 'bb'}, {k: 'p', d: true, f: 3, r: 5, id: 'bc'},
];
export const Board: React.FC<{pieces?: PieceAt[]; sweep?: number; T?: number}> = ({pieces = MID, sweep = 0}) => {
  const R0 = rnd(77);
  // back to front so nearer pieces overlap farther ones
  const ps = [...pieces].sort((a, b) => b.r - a.r);
  return (
    <g>
      <Ink id="bdtop" s={Poly([-252, -36], [252, -36], [218, -88], [-218, -88])} fill={K.walD} sw={2.2} still />
      {[...Array(8)].map((_, r) => [...Array(8)].map((__, f) => {
        if ((f + r) % 2 === 0) return null;
        const k0 = lerp(1, 0.86, r / 7), k1 = lerp(1, 0.86, (r + 1) / 7);
        const y0 = lerp(-40, -84, r / 8), y1 = lerp(-40, -84, (r + 1) / 8);
        const x = (ff: number, k: number) => lerp(-225, 225, ff / 8) * k;
        return <polygon key={f + '_' + r} points={`${x(f, k0)},${y0} ${x(f + 1, k0)},${y0} ${x(f + 1, k1)},${y1} ${x(f, k1)},${y1}`} fill={K.cream} opacity={0.85} />;
      }))}
      <Ink id="bdfr" s={R(-256, -36, 512, 14)} fill={K.wal} sw={2} still />
      {ps.map((p) => {
        const v = R0(), v2 = R0(), v3 = R0();
        let [x, y] = sq(p.f, p.r);
        if (p.to && p.mv !== undefined) { const [tx, ty] = sq(p.to[0], p.to[1]); const m = easeIO(p.mv); x = lerp(x, tx, m); y = lerp(y, ty, m) - Math.sin(m * Math.PI) * 50; }
        y -= p.lift ?? 0;
        let rot = 0;
        if (sweep > 0) {
          // each piece is knocked off in turn, flying left and down to the floor
          const st = clamp((sweep - (p.f / 8) * 0.35) / 0.65);
          if (st > 0) { const fx = -(260 + v * 420) * st - (p.f - 3) * 30 * st, fy = -Math.sin(Math.min(st, 0.5) * Math.PI) * (80 + v2 * 80) + Math.max(0, st - 0.4) * (520 + v3 * 120); x += fx; y = Math.min(y + fy, 300 - (st > 0.9 ? 0 : 0)); rot = st * (180 + v * 360) * (v2 > 0.5 ? 1 : -1); }
        }
        const s = lerp(1, 0.84, p.r / 7);
        return <g key={p.id} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><Piece k={p.k} dark={p.d} id={'pc' + p.id} /></g>;
      })}
    </g>
  );
};

// ---------- the cabinet ----------
const Door: React.FC<{x0: number; x1: number; hinge: 'l' | 'r'; p: number; id: string; y0?: number; y1?: number}> = ({x0, x1, hinge, p, id, y0 = -22, y1 = 188}) => {
  const w = x1 - x0, th = easeIO(p) * 1.95; // up to about 110°
  const hx = hinge === 'l' ? x0 : x1, dir = hinge === 'l' ? 1 : -1;
  const ex = hx + dir * w * Math.cos(th), dy = Math.sin(th) * 22;
  const inner = Math.cos(th) < 0;
  return (
    <g>
      <Ink id={id + Math.round(th * 20)} s={Poly([hx, y0], [ex, y0 - dy], [ex, y1 + dy], [hx, y1])} fill={inner ? K.walD : K.wal} sw={2.2} />
      {Math.cos(th) > 0.3 ? <><Ink id={id + 'pn' + Math.round(th * 20)} s={Poly([hx + dir * 18 * Math.cos(th), y0 + 18], [ex - dir * 18 * Math.cos(th), y0 + 18 - dy], [ex - dir * 18 * Math.cos(th), y1 - 18 + dy], [hx + dir * 18 * Math.cos(th), y1 - 18])} sw={1.4} />
        <circle cx={ex - dir * 16 * Math.cos(th)} cy={(y0 + y1) / 2} r={5} fill={K.brass} stroke={C.ink} strokeWidth={1.2} /></> : null}
    </g>
  );
};
export type CabProps = {
  T: number; dL?: number; dR?: number; dB?: number; drawer?: number; glow?: number; gearSpin?: number;
  cut?: number; opX?: number; opLook?: number; candleIn?: boolean; keyIn?: number;
};
// cut: 0 = the cabinet as the audience saw it; 1 = the front cut away, showing the hidden player
export const Cabinet: React.FC<CabProps> = ({T, dL = 0, dR = 0, dB = 0, drawer = 0, glow = 0, gearSpin = 0, cut = 0, opX = 0, opLook = 0, candleIn = true, keyIn = 0}) => {
  const a = gearSpin * 360;
  return (
    <g>
      {/* body */}
      <Ink id="cabbody" s={R(-310, -30, 620, 290)} fill={K.walD} sw={2.6} still />
      {/* interiors (seen when the doors are open) */}
      <g>
        <rect x={-296} y={-20} width={206} height={206} fill={K.dark} />
        <rect x={-86} y={-20} width={382} height={206} fill={K.dark} />
        <Glow x={-190} y={80} r={190} op={glow} id="cabglow" />
        {cut < 0.5 ? <g>
          {/* left cupboard: crowded with clockwork */}
          <Gear x={-230} y={20} r={44} a={a} id="g1" /><Gear x={-160} y={70} r={36} a={-a * 1.2} id="g2" /><Gear x={-232} y={128} r={40} a={a * 0.9} id="g3" />
          <Gear x={-140} y={150} r={26} a={-a * 1.6} id="g4" /><Gear x={-130} y={6} r={22} a={a * 2} id="g5" />
          <Ink id="rod1" s={Ln([-290, 100], [-96, 100])} sw={3} color={K.brassD} still />
          {/* right compartment: a few rods and wheels, mostly empty-looking */}
          <Gear x={210} y={40} r={30} a={a} id="g6" /><Gear x={30} y={130} r={24} a={-a} id="g7" />
          <Ink id="rod2" s={Ln([-80, 70], [290, 70])} sw={3} color={K.brassD} still /><Ink id="rod3" s={Ln([120, -16], [120, 182])} sw={3} color={K.brassD} still />
          <Ink id="cush" s={Poly([-70, 186], [60, 186], [52, 160], [-62, 160])} fill="#6e3a2c" sw={1.6} still />
        </g> : null}
      </g>
      {/* back door: a slit of light when open */}
      {dB > 0 ? <rect x={-290} y={-14} width={190} height={194} fill={K.amber} opacity={0.18 * dB} /> : null}
      {/* the hidden player (cutaway) */}
      {cut > 0 ? (
        <g opacity={cut}>
          <rect x={-296} y={-20} width={592} height={270} fill="#1a120c" />
          <Glow x={lerp(-160, 160, opX) + 40} y={40} r={160} op={0.9} id="opglow" />
          {/* the dummy clockwork stays at the front: dotted outline */}
          <rect x={-296} y={-20} width={206} height={206} fill="none" stroke={K.brass} strokeWidth={2.4} strokeDasharray="8 7" opacity={0.7} />
          <Gear x={-230} y={24} r={30} a={a} id="cg1" fill={K.brassD} /><Gear x={-150} y={120} r={26} a={-a} id="cg2" fill={K.brassD} />
          {/* seat on its rail */}
          <Ink id="rail" s={Ln([-280, 236], [280, 236])} sw={3.4} color={K.brass} still />
          <g transform={`translate(${lerp(-150, 150, opX)} 0)`}>
            <Ink id="seat" s={R(-60, 206, 120, 22)} fill={K.wal} sw={1.8} still />
            {[-40, 40].map((x) => <circle key={x} cx={x} cy={236} r={8} fill={K.brass} stroke={C.ink} strokeWidth={1.4} />)}
            <Puppet id="op" x={-30} y={218} s={0.72} L={LOOKS.operator} P={{sit: true, hd: -18 + opLook * 10, ra: 150, re: 20, la: 20, le: 30}} />
            {candleIn ? <g transform="translate(70 190)"><CandleStick t={T} s={0.5} id="opc" /></g> : null}
          </g>
        </g>
      ) : null}
      {/* doors */}
      {cut < 1 ? <g opacity={1 - cut}>
        <Door x0={-298} x1={-88} hinge="l" p={dL} id="dl" />
        <Door x0={-86} x1={105} hinge="l" p={dR} id="dr1" />
        <Door x0={105} x1={298} hinge="r" p={dR} id="dr2" />
      </g> : null}
      {/* drawer */}
      <g transform={`translate(0 ${drawer * 30})`}>
        <Ink id="drw" s={R(-298, 194, 596, 58)} fill={K.wal} sw={2.2} still />
        {[-150, 150].map((x) => <circle key={x} cx={x} cy={223} r={7} fill={K.brass} stroke={C.ink} strokeWidth={1.2} />)}
      </g>
      {/* trim, feet */}
      <Ink id="cabtrim" s={R(-318, -40, 636, 14)} fill={K.walL} sw={2} still />
      {[-290, 290].map((x) => <g key={x}><Ink id={'cft' + x} s={R(x - 16, 258, 32, 26)} fill={K.walD} sw={1.8} still /><Ink id={'cwh' + x} s={E(x, 290, 22, 22)} fill={K.brass} sw={1.6} still /></g>)}
      {/* the winding key */}
      {keyIn > 0 ? <g transform={`translate(312 120) rotate(${keyIn * 720})`}><Ink id="key" s={Poly([0, -4], [44, -4], [44, -22], [70, -22], [70, 22], [44, 22], [44, 4], [0, 4])} fill={K.brass} sw={1.6} /></g> : null}
    </g>
  );
};

// ---------- the Turk ----------
// two-bone arm reaching from shoulder S toward target P (clamped to reach)
const ik = (S: Pt, P: Pt, a: number, b: number, bend = 1): [Pt, Pt] => {
  let dx = P[0] - S[0], dy = P[1] - S[1]; let d = Math.hypot(dx, dy);
  const mx = a + b - 1; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; }
  const base = Math.atan2(dy, dx), cosA = (a * a + d * d - b * b) / (2 * a * d);
  const ang = base + bend * Math.acos(clamp(cosA, -1, 1));
  const El: Pt = [S[0] + Math.cos(ang) * a, S[1] + Math.sin(ang) * a];
  return [El, [S[0] + dx, S[1] + dy]];
};
const limb = (A: Pt, B: Pt, w0: number, w1: number): Pt[] => {
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l;
  return [[A[0] + nx * w0, A[1] + ny * w0], [B[0] + nx * w1, B[1] + ny * w1], [B[0] - nx * w1, B[1] - ny * w1], [A[0] - nx * w0, A[1] - ny * w0]];
};
export type TurkProps = {
  T: number; head?: number; eyes?: number; reach?: Pt | null; robe?: number; shake?: number; glare?: number; sweepArm?: number; dim?: number;
};
// head: turn -1..1; eyes: glance -1..1; reach: board point for the right hand (screen left) or null to rest;
// robe: 0..1 lifts the robe panel to show clockwork; shake: 0..1 head shake; glare: brows down; sweepArm: 0..1 big swipe
export const Turk: React.FC<TurkProps> = ({T, head = 0, eyes = 0, reach = null, robe = 0, shake = 0, glare = 0, sweepArm = 0}) => {
  const hx = head * 10 + Math.sin(shake * Math.PI * 6) * 14 * Math.sin(shake * Math.PI);
  const S: Pt = [-104, -250];
  let tgt: Pt = reach ?? [-150, -60];
  if (sweepArm > 0) { const s = easeIO(sweepArm); tgt = [lerp(260, -330, s), lerp(-120, -70, s) - Math.sin(s * Math.PI) * 30]; }
  const [El, H] = ik(S, tgt, 170, 175, 1);
  const SL: Pt = [104, -250], HL: Pt = [150, -64];
  const [EL] = ik(SL, HL, 150, 150, -1);
  const pupil = eyes * 4;
  return (
    <g>
      {/* torso */}
      <Ink id="tkbody" s={Poly([-120, -262], [120, -262], [150, -36], [-150, -36])} fill={K.teal} sw={2.6} still />
      <Ink id="tkshade" s={Poly([-120, -262], [-60, -262], [-86, -36], [-150, -36])} sw={0} hatch={{gap: 7, ang: 60, w: 1}} still />
      <Ink id="tkfur" s={Poly([-44, -266], [44, -266], [30, -36], [-30, -36])} fill="#d9c9a4" sw={2} hatch={{gap: 4, ang: 90, w: 0.6}} still />
      <Ink id="tksash" s={R(-150, -120, 300, 24)} fill={C.madder} sw={2} still />
      {/* robe lifted: clockwork in the body */}
      {robe > 0 ? (
        <g>
          <rect x={-90} y={-230} width={180} height={110} fill={K.dark} />
          <Gear x={-40} y={-180} r={30} a={T * 40} id="tbg1" /><Gear x={34} y={-170} r={24} a={-T * 52} id="tbg2" />
          <g transform={`translate(0 ${-robe * 120})`}><Ink id="tkpanel" s={Poly([-96, -232], [96, -232], [92, -118], [-92, -118])} fill={K.tealD} sw={2.2} still /></g>
        </g>
      ) : null}
      {/* left arm with the pipe (screen right) */}
      <Ink id="tklu" s={Poly(...limb(SL, EL, 30, 24))} fill={K.teal} sw={2.2} />
      <Ink id="tklf" s={Poly(...limb(EL, HL, 24, 18))} fill={K.teal} sw={2.2} />
      <Ink id="tklh" s={E(HL[0], HL[1], 34, 30)} fill={K.walL} sw={2} still />
      <Ink id="tkpipe" s={Cv([HL[0] + 6, HL[1] - 4], [HL[0] + 70, HL[1] - 50], [HL[0] + 150, HL[1] - 110])} sw={5} color={K.walD} still />
      <Ink id="tkbowl" s={Poly([HL[0] + 144, HL[1] - 112], [HL[0] + 168, HL[1] - 112], [HL[0] + 164, HL[1] - 90], [HL[0] + 148, HL[1] - 90])} fill={K.walD} sw={1.6} still />
      {/* head */}
      <g transform={`translate(${hx} 0)`}>
        <Ink id="tkneck" s={R(-24, -300, 48, 44)} fill={K.walL} sw={2} still />
        <Ink id="tkface" s={E(0, -338, 104, 120)} fill={K.walL} sw={2.4} still />
        <Ink id="tkbeard" s={Poly([-46, -322], [46, -322], [38, -290], [16, -270], [-16, -270], [-38, -290])} fill={C.ink} sw={1.6} hatch={{gap: 4, ang: 80, w: 0.8, c: '#5a4632'}} still />
        <Ink id="tkstache" s={Poly([-40, -318], [-8, -328], [0, -322], [8, -328], [40, -318], [30, -312], [0, -318], [-30, -312])} fill={C.ink} sw={1.2} still />
        {/* eyes */}
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <path d={`M ${sd * 22 - 14} -348 Q ${sd * 22} -${360} ${sd * 22 + 14} -348 Q ${sd * 22} -340 ${sd * 22 - 14} -348 Z`} fill="#f6eedb" stroke={C.ink} strokeWidth={1.8} />
            <circle cx={sd * 22 + pupil} cy={-348} r={4.4} fill={C.ink} />
            <path d={`M ${sd * 22 - 18} ${-364 + (sd < 0 ? glare * 8 : 0)} L ${sd * 22 + 16} ${-364 + (sd > 0 ? glare * 8 : 0)}`} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
          </g>
        ))}
        <path d="M 0 -344 L 6 -324 L -2 -322" stroke={C.ink} strokeWidth={1.8} fill="none" />
        {/* turban */}
        <Ink id="tkturb" s={Poly([-62, -372], [-70, -402], [-48, -440], [0, -458], [48, -440], [70, -402], [62, -372])} fill={K.turban} sw={2.4} still />
        <Ink id="tkturb2" s={Cv([-64, -398], [-20, -414], [30, -404], [66, -420])} sw={1.6} still />
        <Ink id="tkturb3" s={Cv([-58, -424], [-10, -436], [40, -428], [56, -440])} sw={1.6} still />
        <Ink id="tkjewel" s={E(0, -404, 22, 26)} fill={C.madder} sw={1.6} still />
        <Ink id="tkplume" s={Poly([0, -416], [8, -470], [16, -500], [6, -496], [-4, -460])} fill={K.cream} sw={1.4} still />
      </g>
      {/* right arm (screen left): reaches for pieces */}
      <Ink id="tkru" s={Poly(...limb(S, El, 30, 24))} fill={K.teal} sw={2.2} />
      <Ink id="tkrf" s={Poly(...limb(El, H, 24, 18))} fill={K.teal} sw={2.2} />
      <Ink id="tkcuff" s={E(H[0], H[1] - 2, 40, 22)} fill="#d9c9a4" sw={1.6} />
      <Ink id="tkrh" s={E(H[0], H[1] + 10, 34, 30)} fill={K.walL} sw={2} />
      <circle cx={El[0]} cy={El[1]} r={5} fill={K.brass} stroke={C.ink} strokeWidth={1.3} />
      <circle cx={S[0]} cy={S[1]} r={5} fill={K.brass} stroke={C.ink} strokeWidth={1.3} />
    </g>
  );
};

// the whole machine: Turk behind, cabinet in front, board on top
export const TurkSet: React.FC<{T: number; cab?: Partial<CabProps>; turk?: Partial<TurkProps>; pieces?: PieceAt[]; sweep?: number; noBoard?: boolean}> = ({T, cab = {}, turk = {}, pieces, sweep = 0, noBoard}) => (
  <g>
    <Turk T={T} {...turk} />
    <Cabinet T={T} {...cab} />
    {noBoard ? null : <Board pieces={pieces} sweep={sweep} />}
  </g>
);

// ---------- rooms ----------
// a palace hall: panelled wall, tall windows with candle sconces, parquet floor
export const Hall: React.FC<{id: string; w?: number; night?: boolean}> = ({id, w = 3600, night = true}) => (
  <g>
    <Ink id={id + 'wall'} s={R(-w / 2, -2200, w, 2500)} fill={night ? '#cdb98f' : '#e3d3ad'} sw={0} off={[0, 0]} still />
    {[...Array(Math.floor(w / 520))].map((_, i) => {
      const x = -w / 2 + 260 + i * 520;
      return (
        <g key={i}>
          <Ink id={id + 'pan' + i} s={R(x - 200, -200, 400, 420)} sw={1.6} still />
          <Ink id={id + 'pan2' + i} s={R(x - 170, -170, 340, 360)} sw={1.1} still />
          {i % 2 === 0 ? <><Ink id={id + 'win' + i} s={Poly([x - 110, -260], [x - 110, -700], [x, -780], [x + 110, -700], [x + 110, -260])} fill={night ? '#2b3550' : '#9fb4c4'} sw={2.2} still />
            <Ink id={id + 'wm' + i} s={Ln([x, -770], [x, -260])} sw={1.4} still /><Ink id={id + 'wt' + i} s={Ln([x - 110, -520], [x + 110, -520])} sw={1.4} still /></> :
            <g transform={`translate(${x} -380)`}><Ink id={id + 'sc' + i} s={R(-8, 0, 16, 60)} fill={C.gold} sw={1.4} still /></g>}
        </g>
      );
    })}
    <Ink id={id + 'upper'} s={R(-w / 2, -2200, w, 1340)} fill={night ? '#bfa97c' : '#d8c69c'} sw={0} off={[0, 0]} still />
    <Ink id={id + 'cornice'} s={R(-w / 2, -880, w, 40)} fill={C.gold} sw={2} still />
    <Ink id={id + 'floor'} s={R(-w / 2, 300, w, 1900)} fill="#a27e52" sw={0} off={[0, 0]} still />
    {[...Array(Math.floor(w / 90))].map((_, i) => <Ink key={i} id={id + 'fl' + i} s={Ln([-w / 2 + i * 90, 300], [-w / 2 + i * 90 - 400, 2200])} sw={1} still />)}
    <Ink id={id + 'skirt'} s={Ln([-w / 2, 300], [w / 2, 300])} sw={3} still />
  </g>
);
// a flickering sconce flame with a glow
export const Sconce: React.FC<{x: number; y: number; T: number; id: string; s?: number}> = ({x, y, T, id, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Glow x={0} y={-60} r={120} op={0.55 + 0.1 * Math.sin(T * 9 + x)} id={id + 'g'} />
    <CandleStick t={T} s={0.8} id={id} />
  </g>
);
