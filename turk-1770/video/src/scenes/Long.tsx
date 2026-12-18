// The Turk 1770, long form: every scene. Scenes are functions of voice time T (seconds), keyed to TL.
import React from 'react';
import {Ink, C, Poly, E, R, Ln, Cv, Pt, rnd, clamp, lerp, easeOut, easeIn, easeIO, prog} from '../lib/ink';
import {Stage, Layer, camAt, Key} from '../lib/cam';
import {Puppet, LOOKS, Look} from '../lib/puppet';
import {Labels} from '../lib/labels';
import {TL} from '../timing';
import {K, TurkSet, Turk, Cabinet, Board, MID, PieceAt, Hall, Sconce, Glow, CandleStick, Gear, Piece, useT2, sq} from './turk';

const {L, wt, we} = TL;
const PS = 2.2; // puppet scale next to the cabinet
const FONT = 'Fell';
const lbl = (scene: string, cam: any, T: number) => <Labels scene={scene} cam={cam} T={T} />;

// ---------- shared pieces ----------
const Sheet: React.FC<{p: number}> = ({p}) => {
  if (p >= 1) return null;
  const e = easeIn(p);
  return (
    <g transform={`translate(${e * 900} ${-e * 700}) rotate(${e * 40})`} opacity={1 - clamp((p - 0.7) / 0.3)}>
      <Ink id="sheet" s={Poly([-360, 300], [-340, -20], [-180, -300], [-80, -470], [60, -480], [170, -320], [330, -40], [360, 300], [200, 280], [40, 300], [-120, 280])} fill="#e9dfc8" sw={2.6} />
      <Ink id="sheetf" s={Cv([-200, 280], [-160, 0], [-60, -300])} sw={1.4} /><Ink id="sheetf2" s={Cv([120, 290], [120, 0], [60, -350])} sw={1.4} />
    </g>
  );
};
const Crowd: React.FC<{x: number; y?: number; n: number; s?: number; gap?: number; flip?: boolean; id: string; looks?: Look[]; dark?: number; hd?: number}> = ({x, y = 300, n, s = PS, gap = 150, flip, id, looks, dark = 0, hd = 0}) => {
  const Ls = looks ?? [LOOKS.gentA, LOOKS.ladyA, LOOKS.gentB, LOOKS.gentC];
  return (
    <g opacity={1 - dark * 0.0}>
      {[...Array(n)].map((_, i) => <Puppet key={i} id={id + i} x={x + i * gap * (flip ? 1 : -1)} y={y + (i % 2) * 14} s={s} flip={flip} L={Ls[i % Ls.length]} P={{hd: hd + (i % 3) * 3, la: 6, ra: -4}} />)}
      {dark > 0 ? [...Array(n)].map((_, i) => <rect key={'d' + i} x={x + i * gap * (flip ? 1 : -1) - 70 * s} y={y - 300 * s} width={140 * s} height={300 * s} fill="#140e0a" opacity={0} />) : null}
    </g>
  );
};
const Roundel: React.FC<{x: number; y: number; p: number; id: string; r?: number; children: React.ReactNode}> = ({x, y, p, id, r = 130, children}) => p <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${easeOut(p)})`}>
    <defs><clipPath id={id + 'cl'}><circle cx={0} cy={0} r={r} /></clipPath></defs>
    <circle r={r} fill={C.vellumD} />
    <g clipPath={`url(#${id}cl)`}>{children}</g>
    <Ink id={id + 'r1'} s={E(0, 0, r * 2 + 10, r * 2 + 10)} sw={10} color={C.gold} still />
    <Ink id={id + 'r2'} s={E(0, 0, r * 2 + 22, r * 2 + 22)} sw={2} />
  </g>
);
const Smoke: React.FC<{x: number; y: number; T: number; t0: number; op?: number; id: string; n?: number; spread?: number; s?: number}> = ({x, y, T, t0, op = 1, id, n = 7, spread = 1, s = 1}) => {
  if (T < t0) return null;
  return (
    <g opacity={op}>
      {[...Array(n)].map((_, i) => {
        const age = ((T - t0) * 0.45 + i / n) % 1;
        const R0 = rnd(i * 13 + 5);
        const px = x + Math.sin(age * 5 + i) * 30 * spread + (R0() - 0.5) * 40 * spread, py = y - age * 420 * s;
        const r = (30 + age * 90) * s;
        return <Ink key={i} id={id + i + '_' + Math.floor(age * 8)} s={E(px, py, r * 1.4, r)} fill="#6d655d" fillOp={0.55 * (1 - age)} sw={1.2} op={Math.min(1, (T - t0) * 2) * (1 - age)} />;
      })}
    </g>
  );
};
const Doc: React.FC<{id: string; w?: number; h?: number; lines?: number}> = ({id, w = 260, h = 340, lines = 8}) => (
  <g>
    <Ink id={id + 'p'} s={R(-w / 2, -h / 2, w, h)} fill="#f4ead2" sw={2.2} still />
    {[...Array(lines)].map((_, i) => <Ink key={i} id={id + 'l' + i} s={Ln([-w / 2 + 26, -h / 2 + 50 + i * ((h - 100) / lines)], [w / 2 - 26 - (i % 3) * 30, -h / 2 + 50 + i * ((h - 100) / lines)])} sw={1.4} still />)}
  </g>
);
const Floor = () => <Ink id="flr" s={Ln([-3000, 300], [3000, 300])} sw={3} still />;
// a king that tips over at time t0
const TipKing: React.FC<{T: number; t0: number; x: number; y: number; s?: number; id: string}> = ({T, t0, x, y, s = 1, id}) => (
  <g transform={`translate(${x} ${y}) rotate(${-90 * easeIn(prog(T, t0, t0 + 0.35))} 12 0) scale(${s})`}><Piece k="k" id={id} /></g>
);

// ---------- 1. Hook: the unveiling, a parade of losers, the title (L1..L4) ----------
export const Hook: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([
    {t: -1, x: 0, y: -120, z: 0.58}, {t: 0.2, d: 5, x: 0, y: -90, z: 0.66, e: 'io'},
    {t: L[2], d: 0.9, x: -180, y: -120, z: 1.0, e: 'io'},
    {t: L[3], d: 2.2, x: 0, y: -300, z: 1.45, e: 'io'},
  ], T);
  const sheet = prog(T, 1.4, 3.0);
  // opponents in turn, each loses (L2..L3)
  const opp = [LOOKS.gentA, LOOKS.ladyA, LOOKS.gentC, LOOKS.gentB];
  const k = clamp(Math.floor((T - L[2]) / 1.9), 0, 3);
  const tk = L[2] + k * 1.9;
  const inMont = T >= L[2] && T < L[3];
  const pieces: PieceAt[] = MID.filter((p) => p.k !== 'k' || p.d);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="hk" /></Layer>
        <Layer>
          <Sconce x={-900} y={300} T={T} id="hks1" s={1.6} /><Sconce x={900} y={300} T={T} id="hks2" s={1.6} />
          <TurkSet T={T} pieces={pieces} turk={{eyes: inMont ? -1 : 0, reach: inMont && T - tk > 0.2 && T - tk < 1.1 ? sq(1, 1) : null}} />
          {inMont ? <TipKing T={T} t0={tk + 1.0} x={sq(6, 0)[0]} y={sq(6, 0)[1]} id={'hkk' + k} /> : <g transform={`translate(${sq(6, 0)[0]} ${sq(6, 0)[1]})`}><Piece k="k" id="hkk" /></g>}
          {inMont ? <Puppet id={'hko' + k} x={-560} y={300} s={PS} L={opp[k]} P={T - tk > 1.1 ? {hd: 12, mouth: 5, ra: 30, re: 60} : {ra: 60, re: 30, hd: 8}} /> : null}
          {!inMont && T < L[2] ? <Crowd x={-620} n={3} id="hkc" gap={210} /> : null}
          {!inMont && T < L[2] ? <Crowd x={620} n={3} id="hkd" gap={210} flip /> : null}
          <Sheet p={sheet} />
        </Layer>
      </Stage>
      {lbl('hook', cam, T)}
    </>
  );
};

// ---------- 2. A dare at the palace (L4..L8) ----------
export const Dare: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const cam = camAt([
    {t: L[4] - 1, x: 0, y: -120, z: 0.6}, {t: L[5], d: 1.2, x: 560, y: -160, z: 1.0, e: 'io'},
    {t: L[6], d: 1.4, x: -380, y: -140, z: 0.82, e: 'io'}, {t: L[7], d: 1.2, x: 420, y: -170, z: 1.05, e: 'io'},
  ], T);
  const cupT = (T2 * 2.2) % 3;
  const shake = T > L[7] && T < L[7] + 1.6 ? prog(T, L[7], L[7] + 1.6) : 0;
  const talk = T > wt('told', L[7]) && T < L[8];
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="dr" /></Layer>
        <Layer>
          {/* throne on a dais */}
          <Ink id="dais" s={R(-1000, 240, 420, 60)} fill={C.madderD} sw={2.2} still />
          <Ink id="thr" s={Poly([-900, 240], [-900, -260], [-840, -320], [-700, -320], [-640, -260], [-640, 240])} fill={C.madder} sw={2.4} hatch={{gap: 9, ang: 45, w: 0.7}} still />
          <Ink id="thrg" s={R(-904, -40, 268, 18)} fill={C.gold} sw={1.6} still />
          <Puppet id="emp" x={-820} y={240} s={PS} L={LOOKS.empress} P={{sit: true, hd: 4, ra: 20, re: 50}} />
          {/* conjuror at a little table with three cups */}
          <Ink id="ctab" s={R(-160, 40, 300, 20)} fill={K.wal} sw={2} still /><Ink id="ctl" s={Ln([-120, 60], [-120, 300])} sw={4} still /><Ink id="ctr" s={Ln([100, 60], [100, 300])} sw={4} still />
          {[0, 1, 2].map((i) => {
            const lift = Math.floor(cupT) === i ? Math.sin((cupT % 1) * Math.PI) * 40 : 0;
            return <g key={i} transform={`translate(${-90 + i * 90} ${40 - lift})`}><Ink id={'cup' + i} s={Poly([-26, 0], [26, 0], [16, -56], [-16, -56])} fill={C.madder} sw={2} still /></g>;
          })}
          <Ink id="cball" s={E(-90 + Math.floor(cupT) * 90, 30, 18, 18)} fill={C.goldL} sw={1.4} />
          <Puppet id="conj" x={-10} y={300} s={PS} flip L={LOOKS.conjuror} P={{ra: 40 + Math.sin(T2 * 6) * 20, re: 40, la: 30, mouth: 2}} />
          {/* Kempelen watches, then speaks up */}
          <Puppet id="kem" x={520} y={300} s={PS} flip L={LOOKS.kempelen} P={talk ? {ra: 60, re: 40, mouth: 3 + Math.round(Math.sin(T2 * 14) + 1), hd: -4} : {la: 70, le: 100, ra: 70, re: 100, hd: Math.sin(shake * Math.PI * 6) * 10 * Math.sin(shake * Math.PI)}} />
          <Crowd x={1000} n={3} id="drc" flip gap={200} />
        </Layer>
      </Stage>
      {lbl('dare', cam, T)}
    </>
  );
};

// ---------- 3. The machine and the ritual (L8..L18) ----------
export const Machine: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const tLater = L[8], tTurk = wt('turk', L[8]);
  const cam = camAt([
    {t: L[8] - 1, x: 0, y: -120, z: 0.6}, {t: L[9], d: 1.6, x: 0, y: -150, z: 0.72, e: 'io'},
    {t: L[9] + 1.7, d: L[10] - L[9] - 1.8, x: 40, y: -190, z: 0.84, e: 'io'},
    {t: L[10], d: 1.2, x: 200, y: -60, z: 0.9, e: 'io'}, {t: L[10] + 1.3, d: L[11] - L[10] - 1.4, x: 240, y: -80, z: 0.98, e: 'io'},
    {t: L[11], d: 1.2, x: -40, y: 80, z: 1.25, e: 'io'}, {t: L[11] + 1.3, d: L[12] - L[11] - 1.4, x: -80, y: 90, z: 1.34, e: 'io'},
    {t: L[12], d: 1.2, x: -200, y: 80, z: 1.4, e: 'io'}, {t: L[12] + 1.3, d: L[13] - L[12] - 1.4, x: -230, y: 90, z: 1.52, e: 'io'},
    {t: L[13], d: 1.2, x: 0, y: -220, z: 1.3, e: 'io'},
    {t: L[14], d: 1.2, x: 120, y: -120, z: 0.95, e: 'io'},
    {t: L[15], d: 1.0, x: -200, y: -160, z: 1.1, e: 'io'},
    {t: L[16], d: 1.0, x: 0, y: -120, z: 0.8, e: 'io'},
    {t: L[17], d: 3.4, x: 0, y: 90, z: 1.6, e: 'io'},
  ], T);
  // wheeled in under a sheet, sheet off on "Turk"
  const roll = easeOut(prog(T, tLater - 0.4, tLater + 2.4));
  const sheet = prog(T, tTurk, tTurk + 1.2);
  const dL = prog(T, wt('unlocked', L[11]), wt('unlocked', L[11]) + 0.8) - prog(T, L[14] - 0.6, L[14]);
  const dR = prog(T, wt('swung', L[11]), wt('swung', L[11]) + 0.8) - prog(T, L[14] - 0.6, L[14]);
  const tBack = wt('back', L[12]), tCandle = wt('candle', L[12]);
  const glow = prog(T, tCandle, tCandle + 0.6) * (1 - prog(T, L[14] - 0.6, L[14]));
  const robe = prog(T, wt('lifted', L[13]), wt('lifted', L[13]) + 0.6) - prog(T, L[14] - 0.4, L[14]);
  const keyIn = T > wt('key', L[14]) - 0.3 && T < L[15] ? prog(T, wt('key', L[14]), wt('key', L[14]) + 1.0) : 0;
  const alive = T > wt('life', L[14]);
  // false move: the opponent moves a pawn two squares sideways, the Turk shakes its head and puts it back
  const tFalse = wt('false', L[15]), tShook = wt('shook', L[15]), tBack2 = wt('back', L[15]);
  const pieces: PieceAt[] = MID.map((p) => (p.id === 'w8' ? {...p, to: [4, 4] as [number, number], mv: prog(T, tFalse - 0.2, tFalse + 0.5) - prog(T, tBack2 - 0.3, tBack2 + 0.4)} : p));
  const tWon = wt('won', L[16]);
  const kemX = T < tLater + 2.4 ? lerp(1100, 560, roll) : 560;
  const holdCandle = T > tBack - 0.3 && T < L[13];
  const showOpp = T > L[15] - 0.5 && T < L[17];
  const shadow = prog(T, L[17] + 1.5, L[17] + 2.6);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="mc" /></Layer>
        <Layer>
          <Sconce x={-1000} y={300} T={T} id="mcs1" s={1.6} />
          <g transform={`translate(${T < tLater + 2.4 ? lerp(700, 0, roll) : 0} 0)`}>
            <TurkSet T={T} pieces={pieces}
              cab={{dL: clamp(dL), dR: clamp(dR), dB: prog(T, tBack, tBack + 0.6) * (1 - prog(T, L[14] - 0.6, L[14])), glow, keyIn, gearSpin: alive ? (T - L[14]) * 0.3 : 0}}
              turk={{robe: clamp(robe), head: alive && T < L[15] ? Math.sin((T - L[14]) * 2) * 0.8 : 0, eyes: alive ? -0.8 : 0,
                shake: T > tShook && T < tShook + 1.0 ? prog(T, tShook, tShook + 1.0) : 0,
                reach: T > tBack2 - 0.6 && T < tBack2 + 0.6 ? sq(4, 4) : T > tWon - 0.6 && T < tWon + 0.6 ? sq(3, 4) : null}} />
            {/* the faint shadow moving behind the closed doors */}
            {shadow > 0 && shadow < 1 ? <ellipse cx={lerp(160, -180, shadow)} cy={90} rx={60} ry={90} fill="#120c08" opacity={0.28 * Math.sin(shadow * Math.PI)} /> : null}
            <Sheet p={sheet} />
            {T < tTurk ? <Sheet p={0} /> : null}
          </g>
          {showOpp ? <><Puppet id="mco" x={-560} y={300} s={PS} L={LOOKS.gentA} P={T > tFalse - 0.4 && T < tFalse + 0.8 ? {ra: 70, re: 20} : T > tWon ? {hd: 14, mouth: 5, ra: 20} : {ra: 10}} />
            {T > tWon ? <TipKing T={T} t0={tWon + 0.2} x={sq(6, 0)[0]} y={sq(6, 0)[1]} id="mck" /> : null}</> : null}
          <g>
            <Puppet id="mck2" x={kemX} y={300} s={PS} flip L={LOOKS.kempelen} P={T < tLater + 2.4 ? {walk: T2 * 1.2, la: 60, le: 40} : holdCandle ? {ra: 90, re: 20} : {la: 10, ra: T > L[10] && T < L[11] ? 60 : 8, re: 30}} />
            {holdCandle ? <g transform={`translate(${kemX - 116 * PS * 0.9} ${300 - 200 * PS + 8})`}><Glow x={0} y={-40} r={180} op={0.8} id="mcg" /><CandleStick t={T} s={1.4} id="mcc" /></g> : null}
          </g>
        </Layer>
      </Stage>
      {lbl('machine', cam, T)}
    </>
  );
};

// ---------- 4. On tour (L18..L22) ----------
export const Crate: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([{t: L[18] - 1, x: 0, y: -100, z: 0.72}, {t: L[18] + 0.5, d: 3, x: 0, y: -60, z: 0.8, e: 'io'}], T);
  const lid = easeIO(prog(T, wt('apart', L[18]) - 0.2, wt('apart', L[18]) + 0.9));
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="cr" night={false} /></Layer>
        <Layer>
          <TurkSet T={T} turk={{head: -0.3}} />
          {/* the crate front rises in front of it all */}
          <g transform={`translate(0 ${lerp(900, 0, lid)})`}>
            <Ink id="crate" s={R(-520, -480, 980, 780)} fill="#a5814f" sw={2.6} still />
            {[...Array(6)].map((_, i) => <Ink key={i} id={'crl' + i} s={Ln([-520, -480 + i * 130], [460, -480 + i * 130])} sw={1.6} still />)}
            <Ink id="crx" s={Ln([-520, -480], [460, 300])} sw={4} still /><Ink id="crx2" s={Ln([460, -480], [-520, 300])} sw={4} still />
          </g>
          <Puppet id="crk" x={720} y={300} s={PS} flip L={LOOKS.kempelen} P={{ra: 50 + Math.sin(T * 4) * 6, re: 60, hd: -6}} />
        </Layer>
      </Stage>
      {lbl('crate', cam, T)}
    </>
  );
};
export const Tour: React.FC<{T: number}> = ({T}) => {
  // Joseph II points, then the route draws itself across a map: Vienna, Paris, London
  const tTour = wt('tour', L[19]);
  const cam = camAt([{t: L[19] - 1, x: -500, y: -80, z: 1.0}, {t: tTour - 0.8, d: 1.2, x: 0, y: 0, z: 0.62, e: 'io'}], T);
  const route = easeIO(prog(T, tTour - 0.2, L[20] + 0.6));
  const V: Pt = [520, 160], P: Pt = [-260, 120], Lo: Pt = [-340, -200];
  const pt = (p: number): Pt => p < 0.6 ? [lerp(V[0], P[0], p / 0.6), lerp(V[1], P[1], p / 0.6) - Math.sin((p / 0.6) * Math.PI) * 120] : [lerp(P[0], Lo[0], (p - 0.6) / 0.4), lerp(P[1], Lo[1], (p - 0.6) / 0.4)];
  const pts: Pt[] = [...Array(Math.max(2, Math.round(route * 40)))].map((_, i, a) => pt((i / (a.length - 1)) * route));
  const city = (q: Pt, name: string, t0: number) => T > t0 ? (
    <g key={name}><Ink id={'cty' + name} s={E(q[0], q[1], 26, 26)} fill={C.madder} sw={2} still />
      <text x={q[0] + 26} y={q[1] - 22} fontFamily={FONT} fontSize={58} fill={C.ink} opacity={clamp((T - t0) * 3)}>{name}</text></g>) : null;
  return (
    <>
      <Stage cam={cam}>
        <Layer>
          <Ink id="mapbg" s={R(-1400, -800, 2800, 1600)} fill="#e6d5ae" sw={0} off={[0, 0]} still />
          {/* rough land outline, no sea drawn */}
          <Ink id="land" s={Poly([-1300, 700], [-1100, 300], [-700, 160], [-520, -40], [-600, -200], [-480, -420], [-300, -520], [-200, -360], [-80, -380], [200, -300], [600, -260], [1000, -320], [1300, -200], [1300, 700])} fill="#d9c79a" sw={2.4} still hatch={{gap: 14, ang: 30, w: 0.6}} />
          <Ink id="isle" s={Poly([-560, -300], [-440, -520], [-320, -620], [-260, -560], [-300, -380], [-400, -260])} fill="#d9c79a" sw={2.4} still />
          {pts.length > 1 ? <path d={'M ' + pts.map((q) => q.join(' ')).join(' L ')} stroke={C.madder} strokeWidth={6} strokeDasharray="18 12" fill="none" strokeLinecap="round" /> : null}
          {city(V, 'Vienna', tTour - 0.6)}
          {city(P, 'Paris', tTour + 0.6)}
          {city(Lo, 'London', tTour + 1.6)}
          {route > 0 ? <g transform={`translate(${pt(route)[0]} ${pt(route)[1]}) scale(0.18)`}><Turk T={T} /><Cabinet T={T} /></g> : null}
          {/* the emperor, in an oval portrait first */}
          <Roundel x={-500} y={-80} p={1 - prog(T, tTour - 0.9, tTour - 0.3)} id="jos" r={260}>
            <Ink id="josbg" s={R(-300, -300, 600, 600)} fill="#cdb98f" sw={0} still />
            <Puppet id="jos" x={-20} y={520} s={2.6} L={LOOKS.joseph} P={{ra: 80, re: 10, hd: 4}} />
          </Roundel>
        </Layer>
      </Stage>
      {lbl('tour', cam, T)}
    </>
  );
};
export const Franklin: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([{t: L[20] - 1, x: -200, y: -120, z: 0.95}, {t: L[20] + 0.4, d: 3, x: -260, y: -140, z: 1.05, e: 'io'}], T);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="fr" night={false} /></Layer>
        <Layer>
          <TurkSet T={T} turk={{eyes: -1, reach: T % 2.4 > 1.4 ? sq(2, 3) : null}} />
          <Puppet id="frk" x={-560} y={300} s={PS} L={LOOKS.franklin} P={{ra: 30 + Math.sin(T * 2) * 10, re: 70, hd: 8}} />
        </Layer>
      </Stage>
      {lbl('franklin', cam, T)}
    </>
  );
};
export const London: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([{t: L[21] - 1, x: 900, y: -100, z: 0.6}, {t: L[21] + 0.2, d: 4, x: 200, y: -100, z: 0.62, e: 'io'}], T);
  // a queue: the front player loses and leaves, the next steps up
  const step = (T - L[21]) / 1.4;
  const k = Math.max(0, Math.floor(step));
  const looks = [LOOKS.gentB, LOOKS.ladyA, LOOKS.gentC, LOOKS.gentA, LOOKS.townA ?? LOOKS.gentB];
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="ln" night={false} /></Layer>
        <Layer>
          <TurkSet T={T} turk={{eyes: -1, reach: step % 1 > 0.4 && step % 1 < 0.8 ? sq(2, 2) : null}} />
          {[...Array(6)].map((_, i) => {
            const pos = i - (step % 1 > 0.85 ? (step % 1 - 0.85) / 0.15 : 0);
            const x = -560 - pos * 230;
            return <Puppet key={i + k} id={'lq' + ((i + k) % 5)} x={x} y={300} s={PS} L={looks[(i + k) % 5]} P={i === 0 ? {ra: 60, re: 30, mouth: step % 1 > 0.7 ? 5 : 0} : {hd: 6}} />;
          })}
        </Layer>
      </Stage>
      {lbl('london', cam, T)}
    </>
  );
};

// ---------- 5. The showman and the emperor (L22..L25) ----------
export const Maelzel: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const cam = camAt([{t: L[22] - 1, x: 0, y: -120, z: 0.7}, {t: wt('showman', L[22]), d: 1.4, x: 360, y: -140, z: 1.0, e: 'io'}, {t: wt('sell', L[22]) - 1.2, d: 1.4, x: 120, y: -100, z: 0.74, e: 'io'}], T);
  const bill = easeOut(prog(T, wt('sell', L[22]) - 0.6, wt('sell', L[22]) + 0.4));
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="ma" /></Layer>
        <Layer>
          {/* Kempelen's grave marker first, then the showman steps in */}
          <g opacity={1 - prog(T, L[22] + 1.2, L[22] + 2)}>
            <Ink id="grave" s={Poly([-120, 300], [-120, -40], [-80, -100], [80, -100], [120, -40], [120, 300])} fill={C.stone} sw={2.4} still />
            <text x={0} y={60} textAnchor="middle" fontFamily={FONT} fontSize={64} fill={C.ink}>1804</text>
          </g>
          <g opacity={prog(T, L[22] + 1.4, L[22] + 2.2)}>
            <TurkSet T={T} turk={{eyes: 0.6}} />
            <Puppet id="mal" x={560} y={300} s={PS} flip L={LOOKS.maelzel} P={{ra: 110 + Math.sin(T2 * 3) * 10, re: 20, la: 60, mouth: 3}} />
            <g transform={`translate(-760 ${-60 + (1 - bill) * 40}) rotate(-3) scale(${bill})`}>
              <Ink id="bill" s={R(-200, -280, 400, 560)} fill="#f2e6c6" sw={2.6} still />
              <text x={0} y={-180} textAnchor="middle" fontFamily={FONT} fontSize={50} fill={C.madder}>THE</text>
              <text x={0} y={-110} textAnchor="middle" fontFamily={FONT} fontSize={56} fill={C.ink}>AUTOMATON</text>
              <text x={0} y={-40} textAnchor="middle" fontFamily={FONT} fontSize={46} fill={C.ink}>CHESS PLAYER</text>
              <g transform="translate(0 200) scale(0.32)"><Turk T={T} /><Cabinet T={T} /></g>
            </g>
          </g>
        </Layer>
      </Stage>
      {lbl('maelzel', cam, T)}
    </>
  );
};
// Schönbrunn: a long baroque front in imperial yellow
export const Palace: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([{t: L[23] - 1, x: 0, y: -200, z: 0.5}, {t: L[23], d: 4, x: 0, y: -160, z: 0.6, e: 'io'}], T);
  const Y = '#e3b84f', YD = '#c99a32';
  return (
    <>
      <Stage cam={cam}>
        <Layer>
          <Ink id="pky" s={R(-2400, -1200, 4800, 1500)} fill="#c9d3d6" sw={0} off={[0, 0]} still />
          <Ink id="pal" s={R(-1500, -600, 3000, 900)} fill={Y} sw={2.6} still />
          <Ink id="palc" s={R(-360, -780, 720, 1080)} fill={Y} sw={2.6} still />
          <Ink id="palr" s={Poly([-1540, -600], [-1500, -660], [1500, -660], [1540, -600])} fill="#7a8a8a" sw={2.4} still />
          <Ink id="palcr" s={Poly([-400, -780], [0, -900], [400, -780])} fill="#7a8a8a" sw={2.4} still />
          {[...Array(17)].map((_, i) => [0, 1, 2].map((r) => {
            const x = -1400 + i * 175;
            if (Math.abs(x) < 380 && r === 2) return null;
            return <Ink key={i + '_' + r} id={'pw' + i + r} s={R(x - 34, -520 + r * 260, 68, 150)} fill="#f0ead8" sw={1.8} still />;
          }))}
          {[-280, -140, 0, 140, 280].map((x) => <Ink key={x} id={'pcol' + x} s={R(x - 14, -760, 28, 1060)} fill={YD} sw={1.6} still />)}
          <Ink id="pgr" s={R(-2400, 300, 4800, 400)} fill="#b9a982" sw={2} still />
        </Layer>
      </Stage>
      {lbl('palace', cam, T)}
    </>
  );
};
export const Napoleon: React.FC<{T: number}> = ({T}) => {
  const t0 = L[24];
  const tBroke = wt('broke', t0), tThree = wt('three', t0), tLast = wt('last', t0), tSwipe = wt('swipe', t0), tCleared = wt('cleared', t0);
  const cam = camAt([
    {t: t0 - 4, x: -240, y: -140, z: 0.85}, {t: t0, d: 1.2, x: -160, y: -120, z: 1.0, e: 'io'},
    {t: tLast - 0.3, d: 0.8, x: 0, y: -240, z: 1.35, e: 'io'},
    {t: tSwipe - 0.2, d: 0.4, x: -260, y: -100, z: 0.82, e: 'o'},
  ], T);
  // three cheats in a row
  const ch = [tBroke, tBroke + 1.0, tThree];
  const cheat = ch.reduce((a, t, i) => (T > t ? i : a), -1);
  const pieces: PieceAt[] = MID.map((p) => p.id === 'w8' ? {...p, to: [5, 6] as [number, number], mv: prog(T, ch[0], ch[0] + 0.5) - prog(T, ch[0] + 0.7, ch[0] + 1.0)} :
    p.id === 'w9' ? {...p, to: [7, 7] as [number, number], mv: prog(T, ch[1], ch[1] + 0.5) - prog(T, ch[1] + 0.7, ch[1] + 1.0)} :
    p.id === 'wb' ? {...p, to: [3, 6] as [number, number], mv: prog(T, ch[2], ch[2] + 0.5)} : p);
  const sweep = prog(T, tSwipe, tCleared + 0.8);
  const shock = T > tSwipe + 0.2;
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="np" /></Layer>
        <Layer>
          <Sconce x={-1000} y={300} T={T} id="nps" s={1.6} />
          <TurkSet T={T} pieces={sweep > 0 ? MID : pieces} sweep={sweep}
            turk={{eyes: -1, glare: prog(T, ch[1], ch[1] + 0.5), shake: T > ch[0] + 0.5 && T < ch[0] + 1.0 ? prog(T, ch[0] + 0.5, ch[0] + 1.0) : 0,
              sweepArm: T > tSwipe - 0.1 ? prog(T, tSwipe - 0.1, tSwipe + 0.5) : 0,
              reach: T > ch[0] + 0.6 && T < ch[0] + 1.0 ? sq(5, 6) : T > ch[1] + 0.6 && T < ch[1] + 1.0 ? sq(7, 7) : null}} />
          <Puppet id="nap" x={-560} y={300} s={PS} L={LOOKS.napoleon} P={shock ? {mouth: 5, hd: -10, ra: 150, re: 40, la: 30, lean: -6} : cheat >= 0 && T < tSwipe ? {ra: 70, re: 20, hd: 6, mouth: 1} : {ra: 20, re: 40, la: 70, le: 100}} />
          <Puppet id="npm" x={620} y={300} s={PS} flip L={LOOKS.maelzel} P={shock ? {mouth: 5, ra: 30} : {ra: 10}} />
        </Layer>
      </Stage>
      {lbl('napoleon', cam, T)}
    </>
  );
};

// ---------- 6. America (L25..L28) ----------
export const Ship: React.FC<{T: number; night?: boolean; scene?: string; a?: number}> = ({T, night, scene = 'ship', a = L[25]}) => {
  const cam = camAt([{t: a - 1, x: -300, y: -120, z: 0.8}, {t: a, d: 4, x: 200, y: -140, z: 0.9, e: 'io'}], T);
  const x = lerp(-700, 500, prog(T, a - 0.5, a + 5));
  const bob = Math.sin(T * 1.6) * 6, rk = Math.sin(T * 1.2) * 1.5;
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.3}>
          <Ink id={'sky' + scene} s={R(-2000, -1200, 4000, 1600)} fill={night ? '#26304a' : '#cfd8d6'} sw={0} off={[0, 0]} still />
          {night ? [...Array(40)].map((_, i) => { const R0 = rnd(i + 9); return <circle key={i} cx={-1600 + R0() * 3200} cy={-900 + R0() * 700} r={2 + R0() * 2} fill="#f1e7cf" opacity={0.7} />; }) : null}
        </Layer>
        <Layer>
          <Ink id={'sea' + scene} s={R(-3000, 160, 6000, 800)} fill={night ? '#1c2438' : '#8aa0a6'} sw={0} off={[0, 0]} still />
          <Ink id={'hz' + scene} s={Ln([-3000, 160], [3000, 160])} sw={2.4} still />
          <g transform={`translate(${x} ${130 + bob}) rotate(${rk})`}>
            <Ink id="hull" s={Poly([-260, -40], [260, -40], [210, 50], [-220, 50])} fill={K.walD} sw={2.6} still />
            {[-120, 40, 180].map((mx, i) => <g key={i}>
              <Ink id={'mast' + i} s={Ln([mx, -40], [mx, -460 + i * 40])} sw={4} still />
              <Ink id={'sail' + i} s={Poly([mx - 90, -420 + i * 40], [mx + 90, -420 + i * 40], [mx + 100, -180], [mx - 100, -180])} fill={night ? '#a59f8f' : '#efe7d4'} sw={2.2} still />
            </g>)}
            {night ? <Glow x={240} y={-80} r={90} op={0.9} id="lant" /> : null}
          </g>
        </Layer>
      </Stage>
      {lbl(scene, cam, T)}
    </>
  );
};
export const Poe: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const cam = camAt([{t: L[26] - 1, x: 0, y: -120, z: 1.0}, {t: L[26], d: 4, x: 60, y: -140, z: 1.15, e: 'io'}, {t: L[26] + 4.1, d: L[27] - L[26] - 4.2, x: 110, y: -150, z: 1.28, e: 'io'}, {t: L[27], d: 0.5, x: 240, y: -70, z: 1.9, e: 'o'}], T);
  const write = T > L[26] + 1.5 && T < L[27];
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Ink id="poew" s={R(-2000, -1200, 4000, 1500)} fill="#5a4a3a" sw={0} off={[0, 0]} still /><Ink id="poefl" s={R(-2000, 300, 4000, 500)} fill="#3e3128" sw={0} off={[0, 0]} still /></Layer>
        <Layer>
          <Glow x={360} y={-120} r={500} op={0.7} id="poeg" />
          <Ink id="desk" s={R(-100, 0, 700, 30)} fill={K.wal} sw={2.2} still />
          <Ink id="deskl" s={R(-80, 30, 30, 270)} fill={K.walD} sw={2} still /><Ink id="deskr" s={R(540, 30, 30, 270)} fill={K.walD} sw={2} still />
          <g transform="translate(470 0)"><CandleStick t={T} s={1.2} id="poec" /></g>
          <Puppet id="poe" x={0} y={300} s={PS} L={LOOKS.poe} P={{sit: true, hd: 14, ra: write ? 70 + Math.sin(T2 * 10) * 6 : 50, re: 60, la: 60, le: 70}} />
          <g transform="translate(260 -8) rotate(-4)"><Ink id="essay" s={R(-80, -10, 160, 14)} fill="#f4ead2" sw={1.6} still /></g>
          {/* the essay, as a page */}
          <g transform={`translate(260 -260) scale(${easeOut(prog(T, L[26] + 1.2, L[26] + 1.8))})`}>
            <Doc id="poed" w={300} h={380} lines={7} />
            <text x={0} y={-140} textAnchor="middle" fontFamily={FONT} fontSize={30} fill={C.ink}>Maelzel's</text>
            <text x={0} y={-104} textAnchor="middle" fontFamily={FONT} fontSize={30} fill={C.ink}>Chess-Player</text>
            {T > L[27] ? <g transform="translate(0 80) scale(0.2)"><Cabinet T={T} cut={1} opX={0.3} /></g> : null}
          </g>
        </Layer>
      </Stage>
      {lbl('poe', cam, T)}
    </>
  );
};

// ---------- 7. The secret (L28..L34) ----------
export const Cutaway: React.FC<{T: number}> = ({T}) => {
  // doors open in turn; the hidden player slides away from whichever side is open
  const tEach = wt('each', L[30]), tClosed = wt('closed', L[30]);
  const cam = camAt([
    {t: L[28] - 1, x: 0, y: -100, z: 0.8}, {t: L[28], d: 2.4, x: 0, y: 60, z: 1.15, e: 'io'},
    {t: L[29], d: 1.2, x: -190, y: 80, z: 1.5, e: 'io'},
    {t: L[30], d: 1.2, x: 0, y: 60, z: 1.1, e: 'io'}, {t: L[30] + 1.3, d: L[31] - L[30] - 1.3, x: 30, y: 50, z: 1.22, e: 'io'},
  ], T);
  const d1 = prog(T, tEach, tEach + 0.7) - prog(T, tEach + 2.2, tEach + 2.8);
  const d2 = prog(T, tEach + 2.8, tEach + 3.5) - prog(T, tClosed + 0.8, tClosed + 1.4);
  const opX = 0.5 + 0.5 * easeIO(clamp(d1 * 1.4)) - 0.9 * easeIO(clamp(d2 * 1.4));
  const cut = T < L[30] - 0.2 ? easeIO(prog(T, L[28] - 0.1, L[28] + 0.9)) : 0.72;
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="cu" /></Layer>
        <Layer>
          <TurkSet T={T} cab={{cut, opX: clamp(opX, 0.05, 1), dL: clamp(d1), dR: clamp(d2), glow: 0}} turk={{eyes: 0.4}} />
        </Layer>
      </Stage>
      {lbl('cutaway', cam, T)}
    </>
  );
};
export const Magnets: React.FC<{T: number}> = ({T}) => {
  // a slice through the board: a piece with a magnet in its base holds an iron disc up against the underside
  const tLift = wt('lifted', L[32]), tDrop = wt('dropped', L[32]);
  const cam = camAt([{t: L[31] - 1, x: 0, y: -60, z: 0.85}, {t: L[31], d: L[32] - L[31] + 1, x: 20, y: -40, z: 0.95, e: 'io'}, {t: L[32] + 1, d: 2, x: -60, y: -20, z: 1.0, e: 'io'}, {t: L[32] + 3.1, d: L[33] - L[32] - 3.0, x: -100, y: 0, z: 1.1, e: 'io'}], T);
  const lift = easeIO(prog(T, tLift - 0.1, tLift + 0.5));
  const fall = prog(T, tDrop - 0.3, tDrop + 0.1);
  const sw = T > tDrop ? Math.sin((T - tDrop) * 6) * 22 * Math.exp(-(T - tDrop) * 1.1) : 0;
  const pieceX = [-420, -140, 140, 420];
  return (
    <>
      <Stage cam={cam}>
        <Layer>
          <Ink id="mgbg" s={R(-1400, -800, 2800, 1600)} fill="#2a1d14" sw={0} off={[0, 0]} still />
          <Glow x={0} y={400} r={700} op={0.5} id="mgg" />
          {/* board slice */}
          <Ink id="mgb" s={R(-760, -120, 1520, 70)} fill={K.wal} sw={2.6} still />
          {[...Array(8)].map((_, i) => <rect key={i} x={-760 + i * 190} y={-120} width={190} height={14} fill={i % 2 ? K.cream : K.walD} />)}
          {pieceX.map((x, i) => {
            const me = i === 1;
            const ly = me ? -lift * 220 : 0;
            const strings = me ? (T < tDrop - 0.3 ? 0 : easeIn(fall) * 120) : 0;
            return (
              <g key={i}>
                <g transform={`translate(${x} ${-120 + ly}) scale(4)`}><Piece k={i === 1 ? 'n' : i === 2 ? 'b' : 'p'} id={'mgp' + i} /></g>
                <Ink id={'mgm' + i} s={R(x - 24, -132 + ly, 48, 12)} fill={C.madder} sw={1.6} />
                {/* the thread and the iron disc underneath */}
                <Ink id={'mgt' + i} s={Ln([x, -50], [x + (me ? sw : 0), -40 + strings])} sw={1.6} color="#cfc5ae" />
                <g transform={`translate(${x + (me ? sw : 0)} ${-34 + strings})`}><Ink id={'mgd' + i} s={E(0, 0, 70, 18)} fill={C.iron} sw={2} still /></g>
              </g>
            );
          })}
          {/* the player below, looking up */}
          <Puppet id="mgop" x={-120} y={760} s={2.2} L={LOOKS.operator} P={{hd: -24, ra: 20, la: 10}} />
          <g transform="translate(220 600)"><CandleStick t={T} s={1.2} id="mgc" /></g>
        </Layer>
      </Stage>
      {lbl('magnets', cam, T)}
    </>
  );
};
export const Lever: React.FC<{T: number}> = ({T}) => {
  // the hidden player copies the move on his pegboard, then works the lever; the Turk's arm follows
  const tLevers = wt('levers', L[33]);
  const cam = camAt([{t: L[33] - 1, x: 40, y: 120, z: 1.5}, {t: L[33], d: 3.5, x: 70, y: 135, z: 1.75, e: 'io'}, {t: tLevers - 0.4, d: 1.4, x: 0, y: -120, z: 0.9, e: 'io'}, {t: tLevers + 1.2, d: 5, x: -60, y: -160, z: 1.05, e: 'io'}], T);
  const m = easeIO(prog(T, tLevers + 0.2, tLevers + 2.0));
  const reach = lerp(-120, 0, m) as number;
  const hand: Pt = [lerp(-30, 70, m), lerp(150, 110, m)];
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="lv" /></Layer>
        <Layer>
          <TurkSet T={T} cab={{cut: 1, opX: 0.55, opLook: 1}} turk={{eyes: -1, reach: sq(m < 0.5 ? 2 : 3, 2 + Math.round(m * 2))}} />
          {/* pegboard on his lap */}
          <g transform="translate(60 150)">
            <Ink id="peg" s={R(-50, -10, 100, 40)} fill={K.walL} sw={1.8} still />
            {[...Array(12)].map((_, i) => <circle key={i} cx={-40 + (i % 6) * 16} cy={(i < 6 ? 0 : 16)} r={3} fill={i === Math.round(m * 6) ? C.madder : C.ink} />)}
          </g>
          {/* the lever: a brass rod from his hand up to the Turk's shoulder */}
          <Ink id="lvr" s={Ln([hand[0] + reach * 0.2, hand[1]], [-104, -250])} sw={6} color={K.brass} />
          <Ink id="lvr2" s={Ln([hand[0] + reach * 0.2, hand[1]], [-104, -250])} sw={1.4} />
          <circle cx={hand[0] + reach * 0.2} cy={hand[1]} r={10} fill={K.brass} stroke={C.ink} strokeWidth={1.6} />
        </Layer>
      </Stage>
      {lbl('lever', cam, T)}
    </>
  );
};

// ---------- 8. Inside the box (L34..L41) ----------
export const Inside: React.FC<{T: number}> = ({T}) => {
  const tCough = wt('cough', L[37]);
  const cam = camAt([
    {t: L[34] - 1, x: 0, y: -60, z: 0.85}, {t: L[34] + 0.4, d: 1.8, x: 60, y: 120, z: 1.7, e: 'io'},
    {t: L[35] + 2.0, d: 3.5, x: -100, y: 40, z: 1.15, e: 'io'},
    {t: L[37], d: 0.4, x: 60, y: 110, z: 2.2, e: 'o'}, {t: L[37] + 0.5, d: 2.5, x: 70, y: 105, z: 2.5, e: 'io'},
    {t: L[38], d: 1.6, x: 0, y: -40, z: 0.95, e: 'io'},
  ], T);
  const cough = T > tCough - 0.1 && T < L[38];
  const playing = T > L[38];
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="in" /></Layer>
        <Layer>
          <TurkSet T={T} cab={{cut: 1, opX: 0.55, opLook: cough ? 0.6 : 0.3}} turk={{eyes: -1, reach: playing && (T - L[38]) % 2.2 > 1.2 ? sq(4, 3) : null}} />
          {cough ? <g transform="translate(36 112)"><Ink id="hush" s={E(0, 0, 40, 30)} fill={C.skin} sw={1.8} /></g> : null}
          {/* the audience, a few inches away, in front */}
          <Crowd x={-640} n={2} id="inc" gap={240} hd={cough ? -8 : 4} />
          <Crowd x={640} n={2} id="ind" gap={240} flip hd={cough ? -8 : 4} />
          {playing ? <Puppet id="inop" x={-520} y={300} s={PS} L={LOOKS.gentC} P={{ra: 60, re: 30, hd: 8}} /> : null}
        </Layer>
      </Stage>
      {lbl('inside', cam, T)}
    </>
  );
};
export const Turban: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([{t: L[36] - 1, x: 0, y: -260, z: 1.15}, {t: wt('smoke', L[36]), d: 3, x: 0, y: -460, z: 1.35, e: 'io'}], T);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="tb" /></Layer>
        <Layer>
          <TurkSet T={T} turk={{eyes: -1}} />
          <Smoke x={6} y={-500} T={T} t0={wt('smoke', L[36]) - 0.3} id="tbs" n={6} spread={0.6} s={0.8} />
          <Crowd x={-560} n={3} id="tbc" gap={200} hd={8} />
        </Layer>
      </Stage>
      {lbl('turban', cam, T)}
    </>
  );
};
export const Players: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([{t: L[39] - 1, x: 0, y: -40, z: 0.75}, {t: L[39], d: 4, x: 0, y: -40, z: 0.82, e: 'io'}], T);
  const ops: Look[] = [{...LOOKS.operator, hair: '#6b4a2a', stache: true}, {...LOOKS.operator, hair: '#2a2018', beard: true}, {...LOOKS.operator, hair: '#a38c6a'}];
  return (
    <>
      <Stage cam={cam}>
        <Layer>
          <Ink id="plbg" s={R(-1400, -800, 2800, 1600)} fill="#e6d5ae" sw={0} off={[0, 0]} still />
          {ops.map((o, i) => (
            <Roundel key={i} x={-560 + i * 560} y={-40} p={prog(T, L[39] + 0.3 + i * 0.5, L[39] + 0.9 + i * 0.5)} id={'pl' + i} r={230}>
              <Ink id={'plb' + i} s={R(-260, -260, 520, 520)} fill="#2a1d14" sw={0} still />
              <Glow x={60} y={40} r={260} op={0.8} id={'plg' + i} />
              <Puppet id={'plp' + i} x={-40} y={600} s={2.8} L={o} P={{hd: -10 + i * 6}} />
            </Roundel>
          ))}
        </Layer>
      </Stage>
      {lbl('players', cam, T)}
    </>
  );
};
export const Real: React.FC<{T: number}> = ({T}) => {
  const tBrain = wt('brain', L[40]);
  const cam = camAt([{t: L[40] - 1, x: -190, y: 80, z: 1.5}, {t: tBrain - 0.3, d: 1.2, x: 0, y: -60, z: 0.9, e: 'io'}], T);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="rl" /></Layer>
        <Layer>
          <TurkSet T={T} cab={{dL: 1, glow: 0.6, gearSpin: T * 0.3, cut: easeIO(prog(T, tBrain - 0.2, tBrain + 0.6)), opX: 0.55, opLook: 1}} turk={{eyes: -1}} />
        </Layer>
      </Stage>
      {lbl('real', cam, T)}
    </>
  );
};

// ---------- 9. The end of the Turk (L41..END) ----------
export const Museum: React.FC<{T: number}> = ({T}) => {
  const tFire = wt('fire', L[42]);
  const fire = prog(T, tFire - 0.4, tFire + 1.5);
  const cam = camAt([{t: L[42] - 1, x: -200, y: -240, z: 0.5}, {t: L[42], d: tFire - L[42], x: 0, y: -280, z: 0.6, e: 'io'}, {t: tFire, d: 2.0, x: 0, y: -320, z: 0.66, e: 'io'}, {t: L[43], d: 1.2, x: 0, y: -160, z: 1.1, e: 'io'}], T);
  const BR = '#9c5a3c';
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.4}><Ink id="musky" s={R(-2600, -1600, 5200, 2000)} fill={fire > 0 ? '#5a4a4a' : '#c9d3d6'} sw={0} off={[0, 0]} still /></Layer>
        <Layer>
          {T < L[43] ? <g>
            <Ink id="mus" s={R(-900, -700, 1800, 1000)} fill={BR} sw={2.6} still hatch={{gap: 14, ang: 0, w: 0.5, c: '#7a4028'}} />
            <Ink id="musr" s={Poly([-960, -700], [0, -960], [960, -700])} fill="#5c5a55" sw={2.4} still />
            {[...Array(6)].map((_, i) => [0, 1].map((r) => <Ink key={i + '_' + r} id={'mw' + i + r} s={R(-760 + i * 280, -560 + r * 320, 120, 200)} fill={fire > 0 ? (r === 0 ? '#e8892f' : '#f0b24a') : '#3e5872'} sw={2} still />))}
            <Ink id="musd" s={R(-80, 80, 160, 220)} fill={K.walD} sw={2.2} still />
            <Ink id="musg" s={R(-2600, 300, 5200, 400)} fill="#9a8f7a" sw={2} still />
            <Glow x={0} y={-500} r={900} op={fire * 0.8} id="musfg" col="#e8702a" />
            <Smoke x={-500} y={-760} T={T} t0={tFire - 0.4} id="ms1" op={fire} n={7} spread={1.5} s={1.4} />
            <Smoke x={400} y={-760} T={T} t0={tFire} id="ms2" op={fire} n={7} spread={1.5} s={1.4} />
          </g> : <g>
            {/* the Turk in the smoke, darkening to a silhouette */}
            <g opacity={1 - prog(T, L[43] + 0.6, L[44] - 0.1) * 0.8}><TurkSet T={T} turk={{eyes: 0}} /></g>
            <rect x={-700} y={-600} width={1400} height={920} fill="#1a100a" opacity={prog(T, L[43], L[44]) * 0.75} />
            <Glow x={0} y={100} r={700} op={0.9} id="musf2" col="#e8702a" />
            <Smoke x={0} y={-200} T={T} t0={L[43] - 1} id="ms3" n={8} spread={2} s={1.3} />
          </g>}
        </Layer>
      </Stage>
      {lbl('museum', cam, T)}
    </>
  );
};
export const Secret: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([{t: L[44] - 1, x: 0, y: 0, z: 0.9}, {t: L[44], d: 3.5, x: 0, y: 20, z: 1.05, e: 'io'}], T);
  const p = easeOut(prog(T, L[44] - 0.1, L[44] + 0.7));
  return (
    <>
      <Stage cam={cam}>
        <Layer>
          <Ink id="scbg" s={R(-1400, -800, 2800, 1600)} fill="#4a3a2c" sw={0} off={[0, 0]} still />
          <g transform={`translate(0 ${(1 - p) * 120}) rotate(-2)`} opacity={p}>
            <Doc id="scd" w={760} h={940} lines={0} />
            <text x={0} y={-370} textAnchor="middle" fontFamily={FONT} fontSize={44} fill={C.ink}>THE LAST OF A VETERAN</text>
            <text x={0} y={-320} textAnchor="middle" fontFamily={FONT} fontSize={44} fill={C.ink}>CHESS PLAYER</text>
            {[...Array(4)].map((_, i) => <Ink key={i} id={'scl' + i} s={Ln([-320, -260 + i * 34], [320 - (i % 2) * 60, -260 + i * 34])} sw={1.4} still />)}
            <g transform="translate(0 200) scale(0.62)"><Turk T={T} /><Cabinet T={T} cut={prog(T, L[44] + 1.0, L[44] + 2.2)} opX={0.55} /></g>
          </g>
        </Layer>
      </Stage>
      {lbl('secret', cam, T)}
    </>
  );
};
export const Workers: React.FC<{T: number}> = ({T}) => {
  // rows of hidden people at glowing screens; the camera pulls back to show how many
  const cam = camAt([{t: L[45] - 1, x: 0, y: 0, z: 1.8}, {t: L[45], d: 7.5, x: 0, y: 0, z: 0.55, e: 'io'}], T);
  return (
    <>
      <Stage cam={cam}>
        <Layer>
          <Ink id="wkbg" s={R(-2400, -1500, 4800, 3000)} fill="#2a2420" sw={0} off={[0, 0]} still />
          {[...Array(5)].map((_, r) => [...Array(7)].map((__, c) => {
            const x = -1500 + c * 500, y = -900 + r * 450;
            return (
              <g key={r + '_' + c} transform={`translate(${x} ${y})`}>
                <Glow x={0} y={-40} r={180} op={0.5} id={'wkg' + r + c} col="#9fc2d8" />
                <Puppet id={'wkp' + ((r + c) % 4)} x={-10} y={150} s={0.9} L={[LOOKS.operator, LOOKS.gentB, LOOKS.poe, LOOKS.ladyA][(r + c) % 4]} P={{hd: 8, ra: 60, re: 40}} />
                <Ink id={'wks' + r + c} s={Poly([60, -60], [170, -80], [170, 10], [60, 20])} fill="#cfe3ee" sw={2} still />
                <Ink id={'wkd' + r + c} s={R(-120, 30, 320, 16)} fill={K.wal} sw={1.6} still />
              </g>
            );
          }))}
        </Layer>
      </Stage>
      {lbl('workers', cam, T)}
    </>
  );
};
export const Final: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([{t: L[46] - 1, x: 0, y: -300, z: 1.2}, {t: L[46], d: 3, x: 0, y: -330, z: 1.5, e: 'io'}], T);
  const out = prog(T, L[46] + 1.6, L[46] + 2.0);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="fn" /></Layer>
        <Layer>
          <TurkSet T={T} turk={{eyes: 1, glare: 0.4}} />
          <g transform="translate(240 -40)"><Glow x={0} y={-140} r={260} op={0.8 * (1 - out)} id="fng" /><CandleStick t={T} s={1.3} lit={out < 1} id="fnc" /></g>
          {out > 0 ? <Smoke x={240} y={-180} T={T} t0={L[46] + 1.7} id="fns" n={3} spread={0.3} s={0.4} /> : null}
          <rect x={-2000} y={-1500} width={4000} height={3000} fill="#120c08" opacity={out * 0.55} />
        </Layer>
      </Stage>
      {lbl('final', cam, T)}
    </>
  );
};
