// The Turk 1770, the vertical Short: its own voiceover (TS). Action stays above the captions band (screen y < 1350).
import React from 'react';
import {Ink, C, R, clamp, lerp, easeIO, easeIn, prog} from '../lib/ink';
import {Stage, Layer, camAt, Key} from '../lib/cam';
import {Puppet, LOOKS} from '../lib/puppet';
import {Labels} from '../lib/labels';
import {TS} from '../timing';
import {TurkSet, MID, PieceAt, Hall, Sconce, Glow, CandleStick, Piece, sq} from './turk';

const {L, wt} = TS;
const PS = 2.2;
// subject y in world should sit at screen y≈720 of 1920: shift the camera down
const k = (t: number, x: number, y: number, z: number, d = 0.9, e: Key['e'] = 'io'): Key => ({t, d, x, y: y + 240 / z, z, e});
const lbl = (scene: string, cam: any, T: number) => <Labels scene={scene} cam={cam} T={T} />;
const TipKing: React.FC<{T: number; t0: number}> = ({T, t0}) => {
  const [x, y] = sq(6, 0);
  return <g transform={`translate(${x} ${y}) rotate(${-90 * easeIn(prog(T, t0, t0 + 0.35))} 12 0)`}><Piece k="k" id="stk" /></g>;
};

// 1. Napoleon at the board, a sly hand, the Turk's eyes (L1..L3)
export const SNap: React.FC<{T: number}> = ({T}) => {
  const tCheat = wt('cheat', 0), tCaught = wt('caught', L[2]);
  const cam = camAt([
    k(-0.5, -380, -160, 0.95), k(0, -360, -150, 1.0, 3.2),
    k(tCheat - 0.4, -300, -90, 1.5, 0.8),
    k(L[2] - 0.1, 0, -340, 2.1, 0.5, 'o'),
    k(tCaught + 0.6, -10, -250, 1.15, 0.9),
  ], T);
  const mv = prog(T, tCheat - 0.1, tCheat + 0.6);
  const pieces: PieceAt[] = MID.map((p) => (p.id === 'w8' ? {...p, to: [4, 5] as [number, number], mv: mv * 0.55, lift: mv > 0 ? 12 : 0} : p));
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="sn" /></Layer>
        <Layer>
          <Sconce x={420} y={300} T={T} id="sns" s={1.6} />
          <TurkSet T={T} pieces={pieces} turk={{eyes: T > L[2] - 0.2 ? -1 : 0.4, glare: prog(T, L[2] - 0.1, L[2] + 0.3)}} />
          <Puppet id="snn" x={-560} y={300} s={PS} L={LOOKS.napoleon} P={T > tCheat - 0.4 ? {ra: 72, re: 18, hd: 8, mouth: T > tCaught ? 5 : 1} : {ra: 20, re: 40, la: 70, le: 100}} />
        </Layer>
      </Stage>
      {lbl('snap', cam, T)}
    </>
  );
};
// 2. Tilt up the machine: cabinet, clockwork, the carved face (L3..L4)
export const STilt: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([k(L[3] - 0.5, -60, 140, 1.25), k(L[3], -40, 120, 1.25, 0.2), k(L[3] + 0.6, 0, -250, 1.15, 4.2)], T);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="st" /></Layer>
        <Layer><TurkSet T={T} cab={{gearSpin: 0}} turk={{eyes: 0.2}} /></Layer>
      </Stage>
      {lbl('stilt', cam, T)}
    </>
  );
};
// 3. The doors and the candle (L4..L5)
export const SDoors: React.FC<{T: number}> = ({T}) => {
  const tOpen = wt('opened', L[4]), tCandle = wt('candle', L[4]);
  const cam = camAt([k(L[4] - 0.5, 0, 60, 1.05), k(tOpen, -60, 90, 1.2, 1.4), k(tCandle, -180, 80, 1.45, 1.2)], T);
  const dL = prog(T, tOpen - 0.2, tOpen + 0.6), dR = prog(T, tOpen + 0.4, tOpen + 1.2);
  const glow = prog(T, tCandle, tCandle + 0.6);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="sd" /></Layer>
        <Layer>
          <TurkSet T={T} cab={{dL, dR, dB: glow, glow}} turk={{eyes: 0.6}} />
          <Puppet id="sdm" x={560} y={300} s={PS} flip L={LOOKS.maelzel} P={T > tCandle - 0.4 ? {ra: 90, re: 20} : {ra: 40, re: 30}} />
          {T > tCandle - 0.4 ? <g transform={`translate(${560 - 116 * PS * 0.9} ${300 - 200 * PS + 8})`}><Glow x={0} y={-40} r={180} op={0.8} id="sdg" /><CandleStick t={T} s={1.4} id="sdc" /></g> : null}
        </Layer>
      </Stage>
      {lbl('sdoors', cam, T)}
    </>
  );
};
// 4. Three cheats, a sweep, a fair game lost anyway (L5..L10)
export const SGame: React.FC<{T: number}> = ({T}) => {
  const t1 = wt('illegal', L[6]), tShook = wt('shook', L[6]), tBack = wt('back', L[6]);
  const t2 = wt('cheated', L[7]), tTook = wt('took', L[7]);
  const tSwept = wt('swept', L[8]), tFloor = wt('floor', L[8]);
  const tFresh = wt('fresh', L[9]), tLost = wt('lost', L[9]);
  const cam = camAt([
    k(L[5] - 0.5, -280, -140, 1.0), k(L[5], -260, -140, 1.05, 2.5),
    k(t1 - 0.3, -140, -110, 1.4, 0.7), k(tShook - 0.2, 0, -320, 1.7, 0.5),
    k(t2 - 0.3, -160, -110, 1.4, 0.6), k(tTook, 40, -200, 1.35, 0.6),
    k(L[8] - 0.2, -60, -260, 1.6, 0.5), k(tSwept - 0.1, -300, -140, 0.95, 0.35, 'o'),
    k(L[9], -280, -140, 1.05, 0.8), k(tLost - 0.2, -420, -170, 1.5, 0.6),
  ], T);
  // cheat 1: a knight jumps illegally and is put back; cheat 2: a bishop slides and is taken off
  const fresh = T > tFresh;
  const pieces: PieceAt[] = fresh ? MID : MID.filter((p) => !(p.id === 'w9' && T > tTook + 0.6)).map((p) =>
    p.id === 'w8' ? {...p, to: [5, 6] as [number, number], mv: prog(T, t1 - 0.1, t1 + 0.5) - prog(T, tBack - 0.3, tBack + 0.3)} :
    p.id === 'w9' ? {...p, to: [7, 6] as [number, number], mv: prog(T, t2 - 0.1, t2 + 0.5), lift: prog(T, tTook, tTook + 0.6) * 140} : p);
  const sweep = fresh ? 0 : prog(T, tSwept, tFloor + 0.8);
  const shock = T > tSwept + 0.2 && T < tFresh;
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="sg" /></Layer>
        <Layer>
          <Sconce x={420} y={300} T={T} id="sgs" s={1.6} />
          <TurkSet T={T} pieces={pieces} sweep={sweep}
            turk={{eyes: -1, glare: prog(T, t2, t2 + 0.4), shake: T > tShook && T < tShook + 1.0 ? prog(T, tShook, tShook + 1.0) : 0,
              sweepArm: !fresh && T > tSwept - 0.15 ? prog(T, tSwept - 0.15, tSwept + 0.45) : 0,
              reach: T > tBack - 0.5 && T < tBack + 0.4 ? sq(5, 6) : T > tTook - 0.3 && T < tTook + 0.7 ? sq(7, 6) : fresh && T > tLost - 1.0 && T < tLost ? sq(4, 3) : null}} />
          {fresh ? <TipKing T={T} t0={tLost} /> : null}
          <Puppet id="sgn" x={-560} y={300} s={PS} L={LOOKS.napoleon}
            P={shock || (fresh && T > tLost) ? {mouth: 5, hd: -10, ra: 150, re: 40, la: 30, lean: -6} : (T > t1 - 0.4 && T < t1 + 0.7) || (T > t2 - 0.4 && T < t2 + 0.7) || (T > L[8] - 0.3 && T < tSwept) ? {ra: 72, re: 18, hd: 6, mouth: 1} : fresh ? {ra: 60, re: 30, hd: 8} : {ra: 20, re: 40, la: 70, le: 100, hd: 4}} />
        </Layer>
      </Stage>
      {lbl('sgame', cam, T)}
    </>
  );
};
// 5. The open, lit cabinet; push into the Turk's eyes; black (L10..end)
export const SEnd: React.FC<{T: number}> = ({T}) => {
  const cam = camAt([k(L[10] - 0.5, -100, 40, 1.0), k(L[10] + 0.2, -60, 60, 1.05, 1.6), k(L[11] - 0.2, 0, -350, 2.4, 2.6)], T);
  const dark = prog(T, TS.VO_END + 0.2, TS.VO_END + 1.2);
  return (
    <>
      <Stage cam={cam}>
        <Layer d={0.6}><Hall id="se" /></Layer>
        <Layer>
          <TurkSet T={T} cab={{dL: 1, dR: 1, dB: 1, glow: 1}} turk={{eyes: 0, glare: 0.5}} />
          <rect x={-3000} y={-3000} width={6000} height={6000} fill="#120c08" opacity={dark} />
        </Layer>
      </Stage>
      {lbl('send', cam, T)}
    </>
  );
};
