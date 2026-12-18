// Köpenick 1906: every scene. Scenes are functions of voice time T (seconds).
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ink, C, Poly, E, R, Ln, Cv, Pt, rnd, clamp, lerp, easeOut, easeIn, easeIO, prog} from '../lib/ink';
import {Stage, Layer, camAt, Key, useVertical} from '../lib/cam';
import {Puppet, LOOKS, Look, PB} from '../lib/puppet';
import {Labels} from '../lib/labels';
import {House, Horse} from '../lib/props';
import {L, wt} from '../timing';

const useT2 = (T: number) => { const f = useCurrentFrame(); return Math.floor(f / 2) * 2 / 30 + (T - f / 30); };
type VK = Key & {vx?: number; vy?: number; vz?: number};
// vertical keys follow the 16:9 ones unless overridden: a little wider, and the subject sits above the captions band
const useKeys = (keys: VK[]): Key[] => {
  const V = useVertical();
  return V ? keys.map((k) => ({...k, x: k.vx ?? k.x, y: k.vy ?? k.y + 170, z: k.vz ?? k.z * 0.9})) : keys;
};
const BRICK = '#9c4a32', BRICKD = '#7a3824', SLATE = '#4c5560';
const FONT = 'Fell';

// ---------- shared pieces ----------
const Ground: React.FC<{id: string; y?: number; w?: number}> = ({id, y = 300, w = 2600}) => (
  <g>
    <Ink id={id + 'g'} s={Ln([-w / 2, y], [w / 2, y])} sw={2.6} />
    {[...Array(Math.floor(w / 60))].map((_, i) => <Ink key={i} id={id + 'gt' + i} s={Ln([-w / 2 + 20 + i * 60, y + 6], [-w / 2 + 8 + i * 60, y + 26])} sw={1.1} />)}
  </g>
);
const Cobbles: React.FC<{id: string; y?: number; w?: number}> = ({id, y = 300, w = 2600}) => (
  <g>
    <Ink id={id + 'cf'} s={R(-w / 2, y, w, 220)} fill={C.stoneD} sw={0} off={[0, 0]} op={0.45} />
    {[...Array(Math.floor(w / 70))].map((_, i) => [0, 1, 2].map((r) => <Ink key={i + '_' + r} id={id + 'cb' + i + '_' + r} s={E(-w / 2 + 35 + i * 70 + (r % 2) * 35, y + 30 + r * 50, 52, 26)} sw={1.1} still />))}
    <Ink id={id + 'cl'} s={Ln([-w / 2, y], [w / 2, y])} sw={2.6} />
  </g>
);
// the Köpenick town hall: red brick, stepped gables, a tall tower
export const TownHall: React.FC<{id: string; doors?: number}> = ({id, doors = 0}) => (
  <g>
    <Ink id={id + 'tw'} s={R(-90, -520, 180, 820)} fill={BRICK} sw={2.6} hatch={{gap: 12, ang: 0, w: 0.6, c: BRICKD}} />
    <Ink id={id + 'sp'} s={Poly([-110, -520], [0, -760], [110, -520])} fill={SLATE} sw={2.6} hatch={{gap: 7, ang: 75}} />
    <Ink id={id + 'clk'} s={E(0, -430, 90, 90)} fill={C.vellum} sw={2.2} />
    <Ink id={id + 'clh'} s={Ln([0, -430], [0, -462], [0, -430], [22, -430])} sw={2.4} still />
    {[-1, 1].map((sd) => (
      <g key={sd}>
        <Ink id={id + 'wing' + sd} s={R(sd < 0 ? -620 : 90, -260, 530, 560)} fill={BRICK} sw={2.6} hatch={{gap: 12, ang: 0, w: 0.6, c: BRICKD}} />
        <Ink id={id + 'gab' + sd} s={Poly([sd * 90, -260], [sd * 90, -330], [sd * 160, -330], [sd * 160, -400], [sd * 230, -400], [sd * 230, -470], [sd * 330, -470], [sd * 330, -400], [sd * 400, -400], [sd * 400, -330], [sd * 470, -330], [sd * 470, -260])} fill={BRICK} sw={2.4} />
        <Ink id={id + 'roof' + sd} s={Poly([sd * 470, -260], [sd * 470, -300], [sd * 620, -300], [sd * 620, -260])} fill={SLATE} sw={2} />
        {[0, 1, 2, 3].map((k) => [0, 1].map((r) => {
          const x = sd * (150 + k * 120);
          return <Ink key={k + '_' + r} id={id + 'w' + sd + k + r} s={Poly([x - 26, -40 + r * 180], [x - 26, -150 + r * 180], [x, -180 + r * 180], [x + 26, -150 + r * 180], [x + 26, -40 + r * 180])} fill={C.woadD} sw={1.8} />;
        }))}
      </g>
    ))}
    <Ink id={id + 'band'} s={R(-620, -50, 1240, 16)} fill={C.stone} sw={1.6} />
    <Ink id={id + 'door'} s={Poly([-60, 300], [-60, 160], [0, 100], [60, 160], [60, 300])} fill={doors > 0 ? C.ink : C.woodD} sw={2.4} hatch={doors > 0 ? undefined : {gap: 8, ang: 90}} />
    {[-1, 1].map((sd) => <Ink key={sd} id={id + 'sd' + sd} s={Poly([sd * 380 - 40, 300], [sd * 380 - 40, 190], [sd * 380, 160], [sd * 380 + 40, 190], [sd * 380 + 40, 300])} fill={C.woodD} sw={2} />)}
    <Ink id={id + 'step'} s={R(-120, 286, 240, 14)} fill={C.stone} sw={1.6} />
  </g>
);
const Tree: React.FC<{id: string; s?: number; dark?: boolean}> = ({id, s = 1, dark}) => (
  <g transform={`scale(${s})`}>
    <Ink id={id + 't'} s={R(-12, -160, 24, 160)} fill={C.woodD} sw={1.8} />
    <Ink id={id + 'c'} s={Poly([0, -520], [90, -300], [50, -300], [120, -150], [-120, -150], [-50, -300], [-90, -300])} fill={dark ? '#2f4436' : C.verdD} sw={2} hatch={{gap: 7, ang: 60}} />
  </g>
);
const Bag: React.FC<{id: string; s?: number}> = ({id, s = 1}) => (
  <g transform={`scale(${s})`}>
    <Ink id={id + 'b'} s={Poly([-34, 0], [-40, -40], [-14, -64], [-20, -78], [20, -78], [14, -64], [40, -40], [34, 0])} fill="#b89c6a" sw={2} />
    <Ink id={id + 't'} s={Ln([-18, -66], [18, -66])} sw={3} />
    <text x={0} y={-22} textAnchor="middle" fontFamily={FONT} fontSize={30} fill={C.ink}>M</text>
  </g>
);
const Coin: React.FC<{x: number; y: number; id: string}> = ({x, y, id}) => <Ink id={id} s={E(x, y, 34, 12)} fill={C.gold} sw={1.4} />;
const Stack: React.FC<{x: number; y: number; n: number; id: string}> = ({x, y, n, id}) => <g>{[...Array(n)].map((_, i) => <Coin key={i} x={x} y={y - i * 7} id={id + i} />)}</g>;
const Doc: React.FC<{id: string; w?: number; h?: number; lines?: number; seal?: boolean}> = ({id, w = 260, h = 340, lines = 8, seal}) => (
  <g>
    <Ink id={id + 'p'} s={R(-w / 2, -h / 2, w, h)} fill="#f4ead2" sw={2.2} />
    {[...Array(lines)].map((_, i) => <Ink key={i} id={id + 'l' + i} s={Ln([-w / 2 + 26, -h / 2 + 50 + i * ((h - 100) / lines)], [w / 2 - 26 - (i % 3) * 30, -h / 2 + 50 + i * ((h - 100) / lines)])} sw={1.4} still />)}
    {seal ? <Ink id={id + 's'} s={E(w / 2 - 50, h / 2 - 50, 56, 56)} fill={C.madder} sw={1.8} /> : null}
  </g>
);
const Roundel: React.FC<{x: number; y: number; p: number; id: string; r?: number; children: React.ReactNode}> = ({x, y, p, id, r = 130, children}) => p <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${p})`}>
    <defs><clipPath id={id + 'cl'}><circle cx={0} cy={0} r={r} /></clipPath></defs>
    <circle r={r} fill={C.vellumD} />
    <g clipPath={`url(#${id}cl)`}>{children}</g>
    <Ink id={id + 'r1'} s={E(0, 0, r * 2 + 10, r * 2 + 10)} sw={10} color={C.gold} still />
    <Ink id={id + 'r2'} s={E(0, 0, r * 2 + 22, r * 2 + 22)} sw={2} />
  </g>
);
// a puff of ink scribble (for a quick change)
const Puff: React.FC<{x: number; y: number; p: number; id: string}> = ({x, y, p, id}) => {
  if (p <= 0 || p >= 1) return null;
  const s = Math.sin(p * Math.PI);
  return <g transform={`translate(${x} ${y}) scale(${0.4 + s})`} opacity={s}>{[0, 1, 2, 3, 4, 5].map((k) => <Ink key={k} id={id + k} s={E(Math.cos(k) * 60, Math.sin(k * 2) * 50 - 120, 130, 110)} fill={C.vellumD} sw={2} />)}</g>;
};
const salute = (on: boolean) => (on ? {la: 160, le: 115, hd: -3} : {});

// ---------- 1. Hook: the town hall taken (L1..L4) ----------
export const Hook: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const cam = camAt(useKeys([
    {t: -1, x: 0, y: -330, z: 0.62}, {t: 0.6, d: 3.5, x: -120, y: -120, z: 0.78, e: 'io'},
    {t: 6.5, d: 2.2, x: 420, y: 60, z: 1.05, e: 'io'}, {t: L[2], d: 1.4, x: 560, y: 40, z: 1.9, e: 'io', vx: 560, vz: 1.82},
    {t: L[3], d: 1.6, x: 0, y: -330, z: 0.66, e: 'io'},
  ]), T);
  const out = prog(T, 6.0, 10.5); // the captain walks off with the money
  const mayorP = prog(T, 3.5, 8.0);
  return (
    <>
    <Stage cam={cam}>
      <Layer d={0.4}><Ink id="hksky1" s={Cv([-1600, -300], [-800, -380], [0, -330], [900, -400], [1700, -320])} sw={1.6} /></Layer>
      <Layer>
        <TownHall id="th" doors={T > 1.5 ? 1 : 0} />
        <Cobbles id="hkc" />
        {[-380, 380].map((x, k) => <Puppet key={k} id={'hkg' + k} x={x + 80} y={300} s={0.8} flip={k === 1} L={LOOKS.guard} P={{ra: 5, re: 10}} />)}
        {[-1, 1].map((sd) => <Puppet key={sd} id={'hkd' + sd} x={sd * 110} y={300} s={0.85} flip={sd > 0} L={LOOKS.guardS} P={{}} />)}
        {mayorP > 0 && mayorP < 1 ? (
          <g>
            <Puppet id="hkmy" x={lerp(0, -900, mayorP)} y={330} s={0.85} flip L={LOOKS.mayor} P={{walk: T2 * 1.4, hd: 10, mouth: 2}} />
            <Puppet id="hkme" x={lerp(110, -790, mayorP)} y={330} s={0.85} flip L={LOOKS.guard} P={{walk: T2 * 1.4 + 0.5}} />
          </g>
        ) : null}
        <g>
          <Puppet id="hkcap" x={lerp(260, 900, easeIO(out))} y={340} s={1.05} L={LOOKS.captain}
            P={out > 0 && out < 1 ? {walk: T2 * 1.3, ra: 20, re: 30} : T < 4 ? {ra: 80, re: 0, mouth: 4} : {ra: 20, re: 30}} />
          {T > 5.6 ? <g transform={`translate(${lerp(260, 900, easeIO(out)) + 40} ${340 - 70})`}><Bag id="hkbag" s={0.8} /></g> : null}
        </g>
      </Layer>
    </Stage>
    <Labels scene="hook" cam={cam} T={T} />
    </>
  );
};

// ---------- 2. Prison years, then the cobbler's bench (L4..L6) ----------
export const Prison: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const t25 = wt('twenty', L[4]);
  const cam = camAt(useKeys([
    {t: L[4] - 1, x: -300, y: 0, z: 1.25}, {t: L[4] + 3, d: 2, x: -150, y: -40, z: 1.0, e: 'io'},
    {t: L[5] + 2.2, d: 1.6, x: 1250, y: 20, z: 1.15, e: 'io'},
  ]), T);
  const marks = Math.floor(clamp((T - t25 + 0.4) / 2.2) * 25);
  const open = easeIO(prog(T, L[5] + 0.2, L[5] + 1.2));
  const walk = prog(T, L[5] + 0.8, L[5] + 3.2);
  const hammer = T > L[5] + 3.2 ? Math.floor(T2 * 6) % 2 : 0;
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        {/* cell */}
        <Ink id="pcw" s={R(-760, -460, 1100, 760)} fill={C.stone} sw={2.4} hatch={{gap: 22, style: 'cross-hatch', w: 0.5}} />
        <Ink id="pcwin" s={R(-560, -340, 200, 140)} fill="#2d3540" sw={2} />
        {[0, 1, 2, 3].map((k) => <Ink key={k} id={'pcb' + k} s={R(-540 + k * 50, -340, 9, 140)} fill={C.iron} sw={1.2} />)}
        {/* tally marks for years */}
        {[...Array(marks)].map((_, k) => { const g = Math.floor(k / 5), j = k % 5; const x0 = -260 + g * 70;
          return j < 4 ? <Ink key={k} id={'tm' + k} s={Ln([x0 + j * 12, -320], [x0 + j * 12 + 2, -250])} sw={3} /> : <Ink key={k} id={'tm' + k} s={Ln([x0 - 8, -260], [x0 + 46, -310])} sw={3} />; })}
        <Ink id="pbench" s={R(-500, 120, 380, 30)} fill={C.wood} sw={2} />
        {walk <= 0 ? <Puppet id="pvg" x={-330} y={300} s={1.05} L={LOOKS.prisoner} P={{sit: true, hd: 8, re: 60, ra: 30}} /> : null}
        {/* cell bars that slide open */}
        <g transform={`translate(${open * 300} 0)`}>
          {[...Array(9)].map((_, k) => <Ink key={k} id={'pcd' + k} s={R(-100 + k * 48, -460, 12, 760)} fill={C.iron} sw={1.6} />)}
          <Ink id="pcdh" s={R(-110, -40, 440, 16)} fill={C.iron} sw={1.6} />
        </g>
        <Ink id="pcfl" s={Ln([-760, 300], [2200, 300])} sw={2.6} />
        {walk > 0 ? <Puppet id="pvw" x={lerp(-330, 1100, walk)} y={300} s={1.05} L={walk < 0.45 ? LOOKS.prisoner : LOOKS.voigt} P={walk < 1 ? {walk: T2 * 1.4} : {}} /> : null}
        {/* the cobbler's bench outside */}
        <g transform="translate(1300 300)">
          <Ink id="cbw" s={R(-420, -560, 840, 560)} fill={C.vellumD} sw={2.2} hatch={{gap: 14, ang: 90, w: 0.5}} />
          <Ink id="cbsh" s={R(-380, -420, 300, 14)} fill={C.wood} sw={1.6} />
          {[0, 1, 2, 3].map((k) => <Ink key={k} id={'boot' + k} s={Poly([-370 + k * 70, -420], [-370 + k * 70, -480], [-350 + k * 70, -480], [-350 + k * 70, -440], [-320 + k * 70, -430], [-320 + k * 70, -420])} fill={C.woodD} sw={1.4} />)}
          <Ink id="cbt" s={R(100, -120, 220, 20)} fill={C.wood} sw={1.8} />
          <Ink id="cbl" s={R(120, -100, 14, 100)} fill={C.woodD} sw={1.4} /><Ink id="cbl2" s={R(290, -100, 14, 100)} fill={C.woodD} sw={1.4} />
          <Ink id="cbboot" s={Poly([170, -120], [170, -190], [200, -190], [200, -150], [250, -140], [250, -120])} fill={C.woodD} sw={1.6} />
          {walk >= 1 ? <Puppet id="pvc" x={-20} y={0} s={1.05} L={LOOKS.voigt} P={{ra: hammer ? 70 : 40, re: hammer ? 70 : 20, hd: 6}} /> : null}
        </g>
      </Layer>
    </Stage>
    <Labels scene="prison" cam={cam} T={T} />
    </>
  );
};

// ---------- 3. Thrown out; papers and jobs; an idea (L6..L9) ----------
export const Expel: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const tStamp = wt('out', L[6]);
  const cam = camAt(useKeys([
    {t: L[6] - 1, x: 0, y: -40, z: 1.05}, {t: L[7] - 0.2, d: 1.2, x: 0, y: -20, z: 0.95, e: 'io'},
    {t: L[8], d: 1.4, x: 700, y: 0, z: 1.25, e: 'io', vx: 760},
  ]), T);
  const stamp = T > tStamp ? 1 : 0;
  const docIn = easeOut(prog(T, L[6] - 0.3, L[6] + 0.5));
  const loop = prog(T, L[7], L[7] + 0.8);
  const spin = Math.max(0, T - L[7]) * 1.6;
  const lock = easeIn(prog(T, wt('good', L[7]) - 0.5, wt('good', L[7])));
  const docOut = prog(T, L[7] - 0.6, L[7]);
  const glow = easeOut(prog(T, L[8] + 0.6, L[8] + 1.6));
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        {docOut < 1 ? (
          <g transform={`translate(${lerp(0, -1400, easeIn(docOut))} ${lerp(-700, -60, docIn)}) rotate(${-4 + docOut * -30})`}>
            <Doc id="exd" w={420} h={540} lines={9} />
            <text x={0} y={-200} textAnchor="middle" fontFamily={FONT} fontSize={44} fill={C.ink}>Ausweisung</text>
            {stamp ? <g transform="translate(60 120) rotate(-12)" opacity={0.85}><Ink id="exst" s={R(-130, -50, 260, 100)} sw={6} color={C.madder} rough={1.6} /><text x={0} y={18} textAnchor="middle" fontFamily={FONT} fontSize={56} fill={C.madder}>EXPELLED</text></g> : null}
          </g>
        ) : null}
        {loop > 0 ? (
          <g opacity={clamp(loop * 2)}>
            {/* two icons chasing each other in a circle: papers and a job */}
            <g transform={`rotate(${spin * 57})`}>
              <g transform="translate(-300 0)"><g transform={`rotate(${-spin * 57})`}><Doc id="lpd" w={150} h={190} lines={4} seal /></g></g>
              <g transform="translate(300 0)"><g transform={`rotate(${-spin * 57})`}>
                <Ink id="lpb" s={Poly([-50, 60], [-50, -40], [-10, -40], [-10, 20], [60, 34], [60, 60])} fill={C.woodD} sw={2} />
                <Ink id="lph" s={R(-60, -90, 90, 22)} fill={C.iron} sw={1.6} /><Ink id="lphh" s={R(-20, -70, 14, 60)} fill={C.wood} sw={1.4} />
              </g></g>
            </g>
            {[0, 1].map((k) => <g key={k} transform={`rotate(${k * 180 + spin * 57})`}><Ink id={'lpa' + k} s={Cv([-260, -170], [-120, -300], [120, -300], [260, -170])} sw={4} /><Ink id={'lph' + k} s={Poly([250, -195], [272, -158], [228, -160])} fill={C.ink} sw={1.4} /></g>)}
            <Puppet id="exv" x={0} y={150} s={0.8} L={LOOKS.voigt} P={{hd: T > L[7] + 4 ? 14 : 0, ra: 10, la: 10}} />
            {[0, 1].map((k) => <Ink key={k} id={'lpx' + k} s={Ln([k ? 380 : -380, -110], [k ? 220 : -220, 110])} sw={6} color={C.madder} op={clamp((T - (L[7] + 1.2 + k * 1.3)) * 4)} />)}
            {[0, 1].map((k) => <Ink key={k} id={'lpy' + k} s={Ln([k ? 220 : -220, -110], [k ? 380 : -380, 110])} sw={6} color={C.madder} op={clamp((T - (L[7] + 1.2 + k * 1.3)) * 4)} />)}
            {lock > 0 ? <g transform={`translate(0 ${lerp(-700, -170, lock)})`}>
              <Ink id="lkb" s={Cv([-50, 0], [-50, -80], [50, -80], [50, 0])} sw={14} color={C.iron} /><Ink id="lkb2" s={Cv([-50, 0], [-50, -80], [50, -80], [50, 0])} sw={2} />
              <Ink id="lk" s={R(-80, 0, 160, 120)} fill={C.gold} sw={2.4} /><Ink id="lkh" s={E(0, 50, 22, 22)} fill={C.ink} sw={1} />
            </g> : null}
          </g>
        ) : null}
        {/* the idea: an officer's uniform hanging on a hook */}
        <g transform="translate(820 0)">
          <Ink id="unhk" s={Ln([0, -330], [0, -300])} sw={4} />
          <g opacity={clamp((T - L[8]) * 2)}>
            <Ink id="unglow" s={E(0, -120, 420 * (0.8 + glow * 0.4), 520 * (0.8 + glow * 0.4))} fill={C.goldL} sw={0} op={glow * 0.5} />
            <Ink id="unt" s={Poly([-80, -300], [80, -300], [110, 60], [-110, 60])} fill={PB} sw={2.4} />
            <Ink id="unc" s={R(-40, -312, 80, 20)} fill={C.madder} sw={1.6} />
            {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={0} cy={-270 + k * 60} r={6} fill={C.gold} stroke={C.ink} strokeWidth={1.2} />)}
            <g transform="translate(0 -380)"><Ink id="ucap" s={Poly([-60, 0], [-70, -46], [60, -50], [70, -4])} fill={PB} sw={2} /><Ink id="ucb" s={R(-62, -18, 130, 16)} fill={C.madder} sw={1.4} /></g>
          </g>
          {T > L[8] ? <Puppet id="exv2" x={-330} y={300} s={1.05} L={LOOKS.voigt} P={{hd: -6, ra: 40, re: 30}} /> : null}
        </g>
      </Layer>
    </Stage>
    <Labels scene="expel" cam={cam} T={T} />
    </>
  );
};

// ---------- 4. The officer was close to a god (L9..L11) ----------
export const Officer: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const cam = camAt(useKeys([
    {t: L[9] - 1, x: -200, y: -60, z: 0.85}, {t: L[9] + 3.4, d: 4, x: 200, y: -20, z: 0.9, e: 'io'},
    {t: L[10], d: 1.3, x: 480, y: -40, z: 1.8, e: 'io', vz: 1.82},
  ]), T);
  const walk = prog(T, L[9] + 1.0, L[10] - 0.4);
  const ox = lerp(-900, 480, walk);
  const kp = easeOut(prog(T, L[9] - 0.2, L[9] + 0.4)) * (1 - easeIO(prog(T, L[9] + 3.4, L[9] + 3.9)));
  const pass = (x: number) => clamp((ox - x + 180) / 140);
  const V = useVertical();
  const civ = [{x: -500, L: LOOKS.townA}, {x: -250, L: LOOKS.townC}, {x: 0, L: LOOKS.townB}];
  return (
    <>
    <Stage cam={cam}>
      <Layer d={0.7}>{[...Array(9)].map((_, i) => <g key={i} transform={`translate(${-1300 + i * 330} 240)`}><House id={'ofh' + i} w={260} h={300 + (i % 3) * 60} roof={[C.madderD, SLATE, C.woodD][i % 3]} timber={false} /></g>)}</Layer>
      <Layer>
        <Cobbles id="ofc" w={3200} />
        {civ.map((c, k) => { const p = pass(c.x); return <Puppet key={k} id={'ofcv' + k} x={c.x} y={300 + p * 90} s={0.95} L={c.L} P={{lean: p * 14, hd: p * 16, la: 10 + p * 30}} />; })}
        <Puppet id="ofclk" x={250} y={300} s={0.95} L={LOOKS.clerk} P={{ra: pass(250) > 0.5 ? -4 : 10, la: pass(250) > 0.5 ? -4 : 10}} />
        {[650, 800].map((x, k) => <Puppet key={k} id={'ofs' + k} x={x} y={300} s={0.95} flip L={LOOKS.guard} P={salute(pass(x - 120) > 0.3)} />)}
        <Puppet id="ofo" x={ox} y={310} s={1.08} L={{...LOOKS.captain, hair: '#5a4630'}} P={walk > 0 && walk < 1 ? {walk: T2 * 1.2} : {}} />
      </Layer>
      <Layer d={0}>
        <Roundel id="kz" x={V ? -250 : -620} y={V ? -560 : -300} p={kp * 1.0} r={140}><Puppet id="kzp" x={-20} y={340} s={1.25} L={LOOKS.kaiser} P={{hd: -4}} /></Roundel>
      </Layer>
    </Stage>
    <Labels scene="officer" cam={cam} T={T} />
    </>
  );
};

// ---------- 5. Shopping for a uniform; the street test (L11..L13) ----------
export const Shop: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const cam = camAt(useKeys([
    {t: L[11] - 1, x: 0, y: -40, z: 1.0}, {t: L[12] - 0.3, d: 1.4, x: 1900, y: -20, z: 0.95, e: 'io'},
  ]), T);
  const items = [0, 1, 2, 3].map((k) => easeOut(prog(T, L[11] + 1.6 + k * 1.3, L[11] + 2.2 + k * 1.3)));
  const tSal = wt('saluted', L[12]);
  const w2 = prog(T, L[12] + 0.3, tSal + 1.6);
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <Ink id="shw" s={R(-900, -480, 1800, 780)} fill={C.vellumD} sw={2.2} hatch={{gap: 16, ang: 90, w: 0.5}} />
        {[0, 1, 2].map((r) => <Ink key={r} id={'shs' + r} s={R(-820, -420 + r * 130, 600, 12)} fill={C.wood} sw={1.4} />)}
        {[...Array(12)].map((_, k) => <Ink key={k} id={'shj' + k} s={k % 3 === 0 ? E(-780 + (k % 4) * 150, -440 + Math.floor(k / 4) * 130, 70, 50) : R(-800 + (k % 4) * 150, -480 + Math.floor(k / 4) * 130, 70, 56)} fill={[C.stoneD, C.wood, C.iron, C.verdL][k % 4]} sw={1.4} />)}
        <Puppet id="shd" x={-120} y={110} s={1.0} L={LOOKS.townB} P={{ra: 30, re: 50}} />
        <Ink id="shct" s={R(-600, 60, 900, 40)} fill={C.wood} sw={2.2} /><Ink id="shcb" s={R(-580, 100, 860, 200)} fill={C.woodD} sw={2} hatch={{gap: 9, ang: 90}} />
        {/* uniform pieces slide across the counter */}
        {items[0] > 0 ? <g transform={`translate(${lerp(-500, -380, items[0])} 40)`}><Ink id="pcap" s={Poly([-50, 0], [-58, -38], [50, -42], [58, -4])} fill={PB} sw={2} /><Ink id="pcapb" s={R(-52, -16, 110, 14)} fill={C.madder} sw={1.4} /></g> : null}
        {items[1] > 0 ? <g transform={`translate(${lerp(-400, -200, items[1])} 50) rotate(-90)`}><Ink id="ptun" s={Poly([-40, -70], [40, -70], [56, 70], [-56, 70])} fill={PB} sw={2} />{[0, 1, 2].map((k) => <circle key={k} cx={0} cy={-40 + k * 40} r={5} fill={C.gold} />)}</g> : null}
        {items[2] > 0 ? <g transform={`translate(${lerp(-200, 0, items[2])} 30) rotate(-90)`}><Ink id="psab" s={R(-5, -100, 10, 180)} fill={C.iron} sw={1.4} /><Ink id="psabh" s={R(-10, -120, 20, 22)} fill={C.gold} sw={1.2} /></g> : null}
        {items[3] > 0 ? <g transform={`translate(${lerp(0, 160, items[3])} 40)`}><Ink id="pbelt" s={R(-70, -10, 140, 16)} fill={C.woodD} sw={1.4} /><Ink id="pbk" s={R(-14, -14, 28, 24)} fill={C.gold} sw={1.2} /></g> : null}
        <Puppet id="shv" x={480} y={300} s={1.08} flip L={LOOKS.voigt} P={{ra: T > L[11] + 2 ? 40 : 10, re: 30}} />
        <Ink id="shfl" s={Ln([-900, 300], [2900, 300])} sw={2.6} />
        {/* the street test */}
        <g transform="translate(1900 0)">
          <Cobbles id="stc" w={1800} />
          {[-500, 300, 520].map((x, k) => <g key={k} transform={`translate(${x} 260)`}><House id={'sth' + k} w={240} h={520} roof={SLATE} timber={false} /></g>)}
          <Puppet id="stv" x={lerp(-700, 0, clamp(w2 * 1.6))} y={320} s={1.05} L={LOOKS.captain} P={w2 > 0 && w2 < 0.62 ? {walk: T2 * 1.2} : {}} />
          {[220, 360].map((x, k) => <Puppet key={k} id={'sts' + k} x={x} y={320} s={1.0} flip L={LOOKS.guard} P={salute(T > tSal - 0.1)} />)}
        </g>
      </Layer>
    </Stage>
    <Labels scene="shop" cam={cam} T={T} />
    </>
  );
};

// ---------- 6. 3 a.m. in the woods (L13..L15) ----------
export const Woods: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const cam = camAt(useKeys([
    {t: L[13] - 1, x: -100, y: -200, z: 0.8}, {t: L[13] + 2, d: 4, x: 0, y: -20, z: 1.0, e: 'io'}, {t: L[14], d: 1, x: 120, y: 20, z: 1.25, e: 'io'},
  ]), T);
  const puff = prog(T, L[14] - 1.4, L[14] + 0.3);
  const out = prog(T, L[14] + 0.1, L[15] + 0.6);
  return (
    <>
    <Stage cam={cam}>
      <Layer d={0.3}>
        <Ink id="wdm" s={E(620, -360, 150, 150)} fill="#f2ead2" sw={2} />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => <g key={k} transform={`translate(${-1100 + k * 360} 220)`}><Tree id={'wbt' + k} s={1.1} dark /></g>)}
      </Layer>
      <Layer>
        <Ground id="wdg" />
        {[-760, -460, 520, 860].map((x, k) => <g key={k} transform={`translate(${x} 300)`}><Tree id={'wt' + k} s={1.3} dark /></g>)}
        {/* the change behind a bush */}
        {T < L[14] - 0.6 ? <Puppet id="wdv" x={-60} y={300} s={1.05} L={LOOKS.voigt} P={{la: 30, ra: 50, re: 60, hd: 8}} /> : null}
        {T >= L[14] - 0.6 ? <Puppet id="wdc" x={lerp(-60, 420, easeIO(out))} y={300} s={1.08} L={LOOKS.captain} P={out > 0 && out < 1 ? {walk: T2 * 1.2} : {ra: 5}} /> : null}
        <Ink id="wdb" s={Poly([-260, 300], [-240, 170], [-150, 120], [-40, 150], [30, 110], [120, 170], [140, 300])} fill="#2f4436" sw={2} hatch={{gap: 6, ang: 60}} />
        <Puff id="wpf" x={-60} y={200} p={puff} />
      </Layer>
    </Stage>
    <Labels scene="woods" cam={cam} T={T} />
    </>
  );
};

// ---------- 7. Taking command on the road (L15..L18) ----------
export const Road: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const tCmd = wt('command', L[15]);
  const tSix = wt('six', L[17]);
  const cam = camAt(useKeys([
    {t: L[15] - 1, x: 0, y: -60, z: 0.85}, {t: L[16], d: 1, x: 100, y: -20, z: 1.05, e: 'io'},
    {t: L[17], d: 1.2, x: -200, y: -20, z: 0.95, e: 'io'}, {t: tSix, d: 1.4, x: 300, y: -40, z: 0.78, e: 'io'},
  ]), T);
  const march = prog(T, L[15] - 0.5, tCmd);
  const capIn = prog(T, L[15] + 1.2, tCmd);
  const fallIn = T > L[16];
  const cpl = prog(T, L[17] + 0.4, L[17] + 3.4);
  const six = prog(T, tSix - 0.2, tSix + 3.2);
  return (
    <>
    <Stage cam={cam}>
      <Layer d={0.6}>
        <Ink id="rdh" s={Cv([-1600, 200], [-700, 120], [200, 160], [1600, 110])} sw={2.2} />
        <g transform="translate(1100 160)"><Ink id="rdbk" s={R(-260, -220, 520, 220)} fill={BRICK} sw={2.2} hatch={{gap: 12, ang: 0, w: 0.5, c: BRICKD}} /><Ink id="rdbr" s={Poly([-280, -220], [0, -320], [280, -220])} fill={SLATE} sw={2} /></g>
      </Layer>
      <Layer>
        <Ground id="rdg" w={3600} />
        {[0, 1, 2, 3].map((k) => {
          const x = fallIn ? 160 + k * 130 : lerp(-700, 160, march) + k * 130 - (k === 0 && cpl > 0 ? 0 : 0);
          if (k === 0 && cpl > 0) return <Puppet key={k} id="rdcp" x={lerp(160, -1300, cpl)} y={300} s={0.95} flip L={{...LOOKS.guardS, robe: '#3d4c66'}} P={cpl < 1 ? {walk: T2 * 1.3} : {}} op={1 - prog(cpl, 0.8, 1)} />;
          return <Puppet key={k} id={'rdg' + k} x={x} y={300} s={0.95} flip={fallIn} L={k === 0 ? {...LOOKS.guardS, robe: '#3d4c66'} : LOOKS.guard} P={!fallIn && march < 1 ? {walk: T2 * 1.3 + k * 0.25} : fallIn && T < L[16] + 1.5 ? salute(true) : {}} />;
        })}
        {[0, 1, 2, 3, 4, 5].map((k) => six > 0 ? <Puppet key={'sx' + k} id={'rdsx' + k} x={lerp(1500 + k * 120, 700 + k * 120, six)} y={300} s={0.95} flip L={k % 2 ? LOOKS.guard : LOOKS.guardS} P={six < 1 ? {walk: T2 * 1.3 + k * 0.2} : {}} /> : null)}
        <Puppet id="rdc" x={lerp(-1200, -80, easeOut(capIn))} y={310} s={1.08} L={LOOKS.captain} P={capIn > 0 && capIn < 1 ? {walk: T2 * 1.2} : T > tCmd && T < L[16] + 1 ? {ra: 90, re: 0, mouth: 4} : T > L[17] && T < L[17] + 2 ? {ra: 160, re: 20} : {}} />
      </Layer>
    </Stage>
    <Labels scene="road" cam={cam} T={T} />
    </>
  );
};

// ---------- 8. The train to Köpenick (L18..L19) ----------
const ROUTE: Pt[] = [[-560, -180], [-420, -120], [-260, -40], [-60, 40], [140, 120], [380, 190], [560, 240]];
export const MapTrain: React.FC<{T: number}> = ({T}) => {
  const cam = camAt(useKeys([{t: L[18] - 1, x: 0, y: 0, z: 0.9}, {t: L[18] + 2, d: 3, x: 80, y: 40, z: 1.05, e: 'io', vz: 0.98}]), T);
  const p = easeIO(prog(T, L[18] + 1.2, L[19] - 0.4));
  const n = ROUTE.length - 1; const fi = p * n; const i = Math.min(n - 1, Math.floor(fi)); const f = fi - i;
  const tr = [lerp(ROUTE[i][0], ROUTE[i + 1][0], f), lerp(ROUTE[i][1], ROUTE[i + 1][1], f)];
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <Ink id="mpp" s={R(-860, -460, 1720, 920)} fill="#efe2bf" sw={3} color={C.madder} rough={0.6} />
        <Ink id="mpp2" s={R(-840, -440, 1680, 880)} sw={1.4} rough={0.6} />
        <Ink id="mpspree" s={Cv([-860, -60], [-600, -100], [-300, 0], [0, 80], [300, 160], [520, 300], [860, 330])} sw={9} color={C.woad} />
        <Ink id="mpdah" s={Cv([300, 160], [420, 60], [600, -20], [860, -60])} sw={6} color={C.woad} />
        <Ink id="mpb" s={Poly([-720, -300], [-480, -360], [-360, -220], [-420, -60], [-640, -40], [-760, -160])} fill={C.stone} sw={2} hatch={{gap: 7, ang: 30, w: 0.7}} />
        <g transform="translate(560 240)"><Ink id="mpk" s={E(0, 0, 150, 110)} fill={BRICK} sw={2} hatch={{gap: 6, ang: 30, w: 0.7}} /></g>
        {[...Array(30)].map((_, k) => <Ink key={k} id={'mpf' + k} s={Poly([-200 + (k % 6) * 120, 260 + Math.floor(k / 6) * 30], [-180 + (k % 6) * 120, 228 + Math.floor(k / 6) * 30], [-160 + (k % 6) * 120, 260 + Math.floor(k / 6) * 30])} fill={C.verdL} sw={1} still />)}
        {/* route drawn as the train goes */}
        {ROUTE.slice(0, i + 2).map((q, k) => k === 0 ? null : <Ink key={k} id={'mpr' + k} s={Ln(ROUTE[k - 1], k === i + 1 ? [tr[0], tr[1]] as Pt : q)} sw={4} color={C.madder} still />)}
        {p > 0 ? <g transform={`translate(${tr[0]} ${tr[1]}) rotate(24)`}>
          <Ink id="mptr" s={R(-46, -28, 64, 30)} fill={C.ink} sw={1.4} /><Ink id="mptc" s={R(18, -40, 20, 42)} fill={C.ink} sw={1.2} />
          <Ink id="mptk" s={R(-30, -50, 12, 22)} fill={C.ink} sw={1} />
          {[-34, -10, 12].map((x, k) => <circle key={k} cx={x} cy={4} r={7} fill={C.madder} stroke={C.ink} strokeWidth={1.4} />)}
          {[0, 1, 2].map((k) => <circle key={'sm' + k} cx={-24 - k * 22} cy={-62 - k * 16 - ((T * 3) % 1) * 8} r={10 + k * 4} fill={C.vellumD} stroke={C.ink} strokeWidth={1.2} opacity={0.8} />)}
        </g> : null}
      </Layer>
    </Stage>
    <Labels scene="map" cam={cam} T={T} />
    </>
  );
};

// ---------- 9. Beer and sausages (L19..L20) ----------
export const Beer: React.FC<{T: number}> = ({T}) => {
  const cam = camAt(useKeys([{t: L[19] - 1, x: 0, y: -40, z: 1.0}, {t: L[19] + 1, d: 4, x: 60, y: -20, z: 1.12, e: 'io'}]), T);
  const toast = T > wt('captain', L[19]) - 0.2;
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <Ink id="bew" s={R(-900, -480, 1800, 780)} fill="#d9c29a" sw={2.2} hatch={{gap: 18, ang: 90, w: 0.5}} />
        {[-500, 0, 500].map((x, k) => <Ink key={k} id={'bewin' + k} s={R(x - 90, -360, 180, 200)} fill="#e9dcb8" sw={2} />)}
        {[0, 1, 2, 3, 4].map((k) => <Puppet key={k} id={'bes' + k} x={-560 + k * 230} y={300} s={0.9} flip={k > 2} L={k % 2 ? LOOKS.guard : LOOKS.guardS} P={{sit: true, ra: toast ? 110 : 40, re: toast ? 40 : 60, hd: toast ? -6 : 4, mouth: toast ? 3 : 1}} />)}
        <Ink id="bet" s={R(-700, 130, 1300, 34)} fill={C.wood} sw={2.2} /><Ink id="betl" s={R(-660, 164, 18, 136)} fill={C.woodD} sw={1.4} /><Ink id="betl2" s={R(560, 164, 18, 136)} fill={C.woodD} sw={1.4} />
        {[...Array(6)].map((_, k) => <g key={k} transform={`translate(${-600 + k * 220} 130)`}>
          <Ink id={'mug' + k} s={R(-18, -60, 36, 60)} fill={C.goldL} sw={1.6} /><Ink id={'mugf' + k} s={E(0, -62, 42, 16)} fill="#fbf6e8" sw={1.4} />
          <Ink id={'pl' + k} s={E(70, -4, 90, 18)} fill="#f4efe2" sw={1.4} /><Ink id={'sau' + k} s={Cv([40, -10], [70, -22], [100, -12])} sw={9} color="#9a5a3a" />
        </g>)}
        <Puppet id="bec" x={760} y={300} s={1.08} flip L={LOOKS.captain} P={{ra: toast ? 150 : 30, re: toast ? 30 : 30, mouth: toast ? 4 : 0}} />
      </Layer>
    </Stage>
    <Labels scene="beer" cam={cam} T={T} />
    </>
  );
};

// ---------- 10. The town hall: march, guards, wires, crowd (L20..L22, L24..L25) ----------
export const Hall: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const tCut = wt('cut', L[21]);
  const cam = camAt(useKeys([
    {t: L[20] - 1, x: -300, y: -60, z: 0.72}, {t: L[20] + 1, d: 3, x: 0, y: -40, z: 0.75, e: 'io'},
    {t: L[21], d: 1, x: 0, y: 0, z: 0.8, e: 'io'}, {t: tCut - 1.6, d: 1, x: 860, y: -80, z: 1.1, e: 'io', vx: 900},
    {t: L[24] - 0.5, x: 0, y: 40, z: 0.85}, {t: L[24] + 3, d: 3, x: 0, y: 60, z: 0.9, e: 'io'},
  ]), T);
  const march = prog(T, L[20] - 0.4, L[21]);
  const posted = T >= L[21];
  const snap = T > tCut;
  const crowd = prog(T, L[24], L[24] + 2.5);
  const kp = easeOut(prog(T, wt('kaiser', L[24]) - 0.3, wt('kaiser', L[24]) + 0.2));
  const POSTS = [[-110, 300], [110, 300], [-430, 300], [430, 300], [-300, 300], [300, 300], [-560, 300], [560, 300]];
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <TownHall id="th" />
        <Cobbles id="hlc" w={3600} />
        {/* telephone pole and wires to Berlin */}
        <g transform="translate(900 300)">
          <Ink id="tpp" s={R(-8, -620, 16, 620)} fill={C.woodD} sw={1.6} /><Ink id="tpx" s={R(-70, -600, 140, 12)} fill={C.woodD} sw={1.4} />
          {[-50, 0, 50].map((x, k) => snap
            ? <Ink key={k} id={'tpw' + k} s={Cv([x, -594], [x + 30, -400], [x + 20, -260])} sw={2} />
            : <Ink key={k} id={'tpw' + k} s={Cv([x, -594], [x + 400, -560], [x + 900, -594])} sw={2} />)}
          {snap ? <Ink id="tpz" s={Poly([40, -600], [60, -640], [70, -610], [96, -650])} sw={3} color={C.gold} op={clamp(1 - (T - tCut) * 2)} /> : null}
        </g>
        {POSTS.map(([px, py], k) => {
          const x = posted ? px : lerp(-1500 - k * 110, px, easeOut(march));
          return <Puppet key={k} id={'hlg' + k} x={x} y={py} s={0.82} flip={px > 0 && posted} L={k % 2 ? LOOKS.guard : LOOKS.guardS} P={!posted && march < 1 ? {walk: T2 * 1.3 + k * 0.3} : {}} />;
        })}
        {T < L[22] ? <Puppet id="hlcap" x={posted ? 0 : lerp(-1700, 0, easeOut(march))} y={320} s={1.0} L={LOOKS.captain} P={!posted ? {walk: T2 * 1.2} : {ra: 80, re: 10}} /> : null}
        {/* the crowd outside */}
        {crowd > 0 ? [...Array(9)].map((_, k) => {
          const look: Look = [LOOKS.townA, LOOKS.townB, LOOKS.townC][k % 3];
          return <Puppet key={k} id={'hlcr' + k} x={-1000 + k * 250 + (k % 2) * 40} y={lerp(700, 470 + (k % 2) * 30, easeOut(crowd))} s={1.1} flip={k > 4} L={{...look, robe: [look.robe, '#6a5a4a', '#3f4a5a'][k % 3]}} P={{hd: -8, ra: T > L[24] + 2 && k % 3 === 0 ? 70 : 10, mouth: k % 2 ? 3 : 1}} />;
        }) : null}
        <Roundel id="hlk" x={300} y={-60} p={kp} r={120}><Puppet id="hlkp" x={-20} y={300} s={1.15} L={LOOKS.kaiser} /></Roundel>
      </Layer>
    </Stage>
    <Labels scene="hall" cam={cam} T={T} />
    </>
  );
};

// ---------- 11. The mayor's office (L22..L24) ----------
export const Office: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const tArr = wt('arrest', L[22]);
  const cam = camAt(useKeys([
    {t: L[22] - 1, x: 0, y: -40, z: 0.95}, {t: tArr - 0.4, d: 0.5, x: 250, y: -80, z: 1.45, e: 'o', vz: 1.40},
    {t: L[23], d: 1.2, x: 100, y: -40, z: 1.0, e: 'io'},
  ]), T);
  const door = easeOut(prog(T, L[22] + 0.2, L[22] + 0.6));
  const inn = prog(T, L[22] + 0.4, L[22] + 2.2);
  const shock = T > tArr - 0.1 && T < L[23] + 0.4;
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <Ink id="ofw" s={R(-900, -480, 1800, 780)} fill="#c9b48a" sw={2.2} hatch={{gap: 26, ang: 90, w: 0.5}} />
        <Ink id="ofwin" s={R(-200, -400, 260, 320)} fill="#dfe6e2" sw={2.2} /><Ink id="ofwx" s={Ln([-70, -400], [-70, -80])} sw={2} /><Ink id="ofwy" s={Ln([-200, -240], [60, -240])} sw={2} />
        {/* portrait of the Kaiser on the wall */}
        <g transform="translate(400 -270)"><Ink id="ofpf" s={R(-90, -110, 180, 220)} fill={C.gold} sw={2.2} /><Ink id="ofpi" s={R(-72, -92, 144, 184)} fill={C.vellumD} sw={1.4} />
          <defs><clipPath id="ofpc"><rect x={-72} y={-92} width={144} height={184} /></clipPath></defs>
          <g clipPath="url(#ofpc)"><Puppet id="ofpk" x={-10} y={250} s={0.85} L={LOOKS.kaiser} /></g></g>
        {/* the door, left */}
        <Ink id="ofdf" s={R(-820, -260, 230, 560)} fill={C.ink} sw={2} />
        <g transform={`translate(-820 0) scale(${1 - door * 0.85} 1)`}><Ink id="ofd" s={R(0, -260, 230, 560)} fill={C.woodD} sw={2} hatch={{gap: 10, ang: 90}} /></g>
        <Puppet id="ofmy" x={420} y={300} s={1.05} flip L={LOOKS.mayor} P={T < tArr - 0.1 ? {sit: true, ra: 40, re: 60} : shock ? {mouth: 6, ra: 60, la: 50, re: 40, le: 40, lean: -6} : {hd: 14, ra: 10, la: 10, mouth: 1}} />
        <Ink id="ofdk" s={R(160, 150, 520, 30)} fill={C.wood} sw={2.2} /><Ink id="ofdkb" s={R(180, 180, 480, 120)} fill={C.woodD} sw={2} hatch={{gap: 9, ang: 90}} />
        <g transform="translate(250 140)"><Doc id="ofpap" w={90} h={24} lines={0} /></g>
        {inn > 0 ? <>
          {[0, 1].map((k) => <Puppet key={k} id={'ofg' + k} x={lerp(-900, -560 + k * 120, easeOut(inn))} y={300} s={0.95} L={LOOKS.guard} P={inn < 1 ? {walk: T2 * 1.3 + k * 0.4} : {}} />)}
          <Puppet id="ofc" x={lerp(-900, -80, easeOut(inn))} y={310} s={1.08} L={LOOKS.captain} P={inn < 1 ? {walk: T2 * 1.2} : T > tArr - 0.3 && T < L[23] + 1 ? {ra: 90, re: 0, mouth: 4} : {ra: 10}} />
        </> : null}
        <Ink id="offl" s={Ln([-900, 300], [900, 300])} sw={2.6} />
      </Layer>
    </Stage>
    <Labels scene="office" cam={cam} T={T} />
    </>
  );
};

// ---------- 12. The cash: count, snack, the sum, the receipt (L25..L29) ----------
export const Cash: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const tDown = wt('downstairs', L[25]);
  const cam = camAt(useKeys([
    {t: L[25] - 1, x: 0, y: -260, z: 1.0}, {t: tDown - 0.4, d: 1.4, x: 0, y: 440, z: 1.0, e: 'io', vy: 520},
    {t: L[26] - 0.2, d: 1.2, x: 0, y: -260, z: 1.25, e: 'io', vy: -120, vz: 1.19},
    {t: L[27] + 2.3, d: 1.2, x: 1500, y: -60, z: 1.0, e: 'io', vy: 40, vz: 0.87},
  ]), T);
  const count = Math.floor(T2 * 4) % 2;
  const stacks = clamp((T - L[25]) / (L[26] - L[25] + 2));
  const takeP = prog(T, L[27], L[27] + 1.2);
  const write = prog(T, L[27] + 2.6, L[28] - 0.2);
  const sign = prog(T, L[28] + 0.2, L[28] + 2.2);
  const wp = easeOut(prog(T, wt('warden', L[28]) - 0.2, wt('warden', L[28]) + 0.3));
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        {/* upper floor: the treasurer's room */}
        <Ink id="cuw" s={R(-900, -720, 1800, 680)} fill="#cdb98f" sw={2.2} hatch={{gap: 22, ang: 90, w: 0.4}} />
        <Ink id="cufl" s={R(-900, -40, 1800, 40)} fill={C.wood} sw={2.2} hatch={{gap: 8, ang: 0}} />
        <Puppet id="ctr" x={-200} y={-40} s={1.0} L={LOOKS.clerk} P={{sit: true, ra: count ? 70 : 50, re: 60, hd: 10}} />
        <Ink id="ctt" s={R(-120, -210, 620, 30)} fill={C.wood} sw={2} /><Ink id="cttb" s={R(-100, -180, 580, 140)} fill={C.woodD} sw={1.8} hatch={{gap: 9, ang: 90}} />
        {[0, 1, 2, 3, 4, 5].map((k) => <Stack key={k} id={'cst' + k} x={-40 + k * 70} y={-216} n={Math.floor(stacks * (6 + (k * 3) % 5)) * (takeP < 0.5 ? 1 : 0)} />)}
        {T > L[26] - 0.3 && takeP < 0.6 ? <g transform="translate(330 -420)" opacity={easeOut(prog(T, L[26] - 0.3, L[26] + 0.3))}>
          <Ink id="cled" s={R(-200, -110, 400, 170)} fill="#f4ead2" sw={2} />
          <text x={0} y={-30} textAnchor="middle" fontFamily={FONT} fontSize={60} fill={C.ink}>4,002 M</text>
          <text x={0} y={30} textAnchor="middle" fontFamily={FONT} fontSize={44} fill={C.madder}>37 Pf.</text>
        </g> : null}
        {T < tDown + 0.5 || T > L[26] ? <Puppet id="ccu" x={T > L[26] ? lerp(800, 560, prog(T, L[26], L[26] + 1)) : lerp(560, 900, prog(T, tDown - 0.8, tDown + 0.3))} y={-40} s={1.0} flip L={LOOKS.captain} P={takeP > 0 ? {ra: 60, re: 40} : {ra: 20}} /> : null}
        {takeP > 0.4 ? <g transform="translate(470 -110)"><Bag id="cbag" s={0.9} /></g> : null}
        {/* stairs and the restaurant below */}
        <Ink id="cstairs" s={Poly([700, -40], [700, 40], [760, 40], [760, 120], [820, 120], [820, 200], [880, 200], [880, 280], [900, 280], [900, -40])} fill={C.wood} sw={2} />
        <Ink id="clw" s={R(-900, 0, 1800, 640)} fill="#b89f78" sw={2.2} hatch={{gap: 30, ang: 90, w: 0.4}} />
        <Ink id="clfl" s={R(-900, 640, 1800, 30)} fill={C.wood} sw={2} />
        <Ink id="clt" s={R(-100, 470, 360, 26)} fill={C.wood} sw={2} /><Ink id="cltl" s={R(60, 496, 20, 144)} fill={C.woodD} sw={1.4} />
        <g transform="translate(60 470)"><Ink id="clpl" s={E(0, -6, 120, 22)} fill="#f4efe2" sw={1.4} /><Ink id="clsa" s={Cv([-40, -12], [0, -28], [40, -14])} sw={11} color="#9a5a3a" /><Ink id="clmg" s={R(80, -60, 36, 60)} fill={C.goldL} sw={1.6} /></g>
        {T > tDown && T < L[26] ? <Puppet id="ccd" x={-140} y={640} s={1.0} L={LOOKS.captain} P={{sit: true, ra: Math.floor(T2 * 2) % 2 ? 70 : 40, re: 70, mouth: 2}} /> : null}
        {/* the receipt */}
        <g transform="translate(1500 -60)">
          <Ink id="crc" s={R(-330, -380, 660, 760)} fill="#f6eedb" sw={2.6} />
          <text x={0} y={-290} textAnchor="middle" fontFamily={FONT} fontSize={56} fill={C.ink}>Quittung</text>
          {[0, 1, 2, 3, 4].map((k) => { const p = clamp(write * 5 - k); return p > 0 ? <Ink key={k} id={'crl' + k} s={Ln([-260, -190 + k * 70], [-260 + 480 * p * (k === 4 ? 0.6 : 1), -190 + k * 70])} sw={2.2} still /> : null; })}
          <text x={-260} y={190} fontFamily={FONT} fontSize={46} fill={C.ink} opacity={clamp(write * 3 - 2)}>4,002 M 37 Pf.</text>
          {sign > 0 ? <path d="M -220 300 q 30 -60 50 0 t 40 -10 q 20 -50 40 10 t 50 -20 q 30 -30 40 20 t 60 -10" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - easeOut(sign)} stroke={C.woad} strokeWidth={5} fill="none" strokeLinecap="round" /> : null}
          <Roundel id="cwd" x={230} y={-420} p={wp} r={120}><Puppet id="cwdp" x={-10} y={300} s={1.15} L={{...LOOKS.clerk, hat: 'peaked', hatC: '#3b4a3f'}} P={{hd: 4}} /></Roundel>
        </g>
      </Layer>
    </Stage>
    <Labels scene="cash" cam={cam} T={T} />
    </>
  );
};

// ---------- 13. Escort, the station, gone (L29..L31) ----------
export const Escape: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const tCh = wt('changes', L[30]);
  const cam = camAt(useKeys([
    {t: L[29] - 1, x: 0, y: -40, z: 0.8}, {t: L[29] + 2, d: 3, x: -300, y: -40, z: 0.85, e: 'io'},
    {t: L[30] - 0.3, d: 1.4, x: 1500, y: -60, z: 1.0, e: 'io'},
  ]), T);
  const cart = prog(T, L[29] + 0.6, L[30] + 0.5);
  const stroll = prog(T, L[30] - 0.3, tCh - 0.2);
  const puff = prog(T, tCh - 0.5, tCh + 0.6);
  const gone = prog(T, tCh + 1.0, wt('vanishes', L[30]) + 0.5);
  return (
    <>
    <Stage cam={cam}>
      <Layer d={0.7}><g transform="translate(0 0) scale(0.7)"><TownHall id="esth" /></g></Layer>
      <Layer>
        <Cobbles id="esc" w={4400} />
        {/* carriage with the mayor and treasurer */}
        <g transform={`translate(${lerp(-100, -1700, easeIn(cart))} 300)`}>
          <Horse t={T} id="esh" s={1.0} walk={T2 * 1.2} />
          <g transform="translate(-280 0)">
            <Ink id="escb" s={R(-170, -260, 300, 180)} fill="#2a2622" sw={2.2} />
            <Ink id="escw" s={R(-140, -240, 100, 80)} fill="#dfe6e2" sw={1.6} /><Ink id="escw2" s={R(-20, -240, 100, 80)} fill="#dfe6e2" sw={1.6} />
            <g opacity={0.9}><circle cx={-90} cy={-200} r={18} fill={C.skin} stroke={C.ink} /><circle cx={30} cy={-200} r={18} fill={C.skin} stroke={C.ink} /></g>
            {[-120, 80].map((x, k) => <g key={k}><Ink id={'escwh' + k} s={E(x, -50, 100, 100)} sw={4} /><Ink id={'escwx' + k} s={Ln([x - 50, -50], [x + 50, -50])} sw={2} /></g>)}
          </g>
          {[0, 1].map((k) => <Puppet key={k} id={'esg' + k} x={-560 - k * 140} y={0} s={0.9} flip L={LOOKS.guard} P={{walk: T2 * 1.3 + k * 0.4}} />)}
        </g>
        {[300, 450].map((x, k) => <Puppet key={k} id={'esp' + k} x={x} y={300} s={0.82} L={LOOKS.guardS} P={{}} />)}
        {/* the station */}
        <g transform="translate(1700 300)">
          <Ink id="ess" s={R(-360, -360, 720, 360)} fill={C.vellumD} sw={2.4} hatch={{gap: 14, ang: 0, w: 0.4}} />
          <Ink id="essr" s={Poly([-400, -360], [0, -470], [400, -360])} fill={SLATE} sw={2.2} />
          <Ink id="essc" s={E(0, -400, 60, 60)} fill="#f4efe2" sw={1.8} />
          {[-220, 0, 220].map((x, k) => <Ink key={k} id={'essa' + k} s={Poly([x - 50, 0], [x - 50, -180], [x, -230], [x + 50, -180], [x + 50, 0])} fill={C.ink} sw={1.8} />)}
          <Ink id="esspl" s={R(240, -260, 60, 260)} fill={C.stone} sw={2} />
        </g>
        {T < tCh ? <Puppet id="esc1" x={lerp(700, 1540, easeIO(stroll))} y={310} s={1.0} L={LOOKS.captain} P={stroll > 0 && stroll < 1 ? {walk: T2 * 1.0, ra: 20} : {}} /> : null}
        {T >= tCh ? <Puppet id="esc2" x={lerp(1540, 1800, gone)} y={310} s={1.0} L={LOOKS.voigt} P={gone > 0 && gone < 1 ? {walk: T2 * 1.0} : {}} op={1 - gone} /> : null}
        <Puff id="espf" x={1540} y={300} p={puff} />
      </Layer>
    </Stage>
    <Labels scene="escape" cam={cam} T={T} />
    </>
  );
};

// ---------- 14. The world laughs (L31..L32) ----------
const PAPERS = [
  {h: 'DER HAUPTMANN VON KÖPENICK', x: -420, y: -160, r: -8},
  {h: 'THE CAPTAIN OF KOEPENICK', x: 380, y: -220, r: 6},
  {h: 'LE CAPITAINE DE KOEPENICK', x: -300, y: 230, r: 5},
  {h: 'IL CAPITANO DI KÖPENICK', x: 430, y: 200, r: -5},
];
export const News: React.FC<{T: number}> = ({T}) => {
  const cam = camAt(useKeys([{t: L[31] - 1, x: 0, y: 0, z: 0.95, vz: 1.09}, {t: L[31] + 2, d: 5, x: 0, y: 0, z: 1.05, e: 'io', vz: 1.20}]), T);
  const army = easeOut(prog(T, wt('mightiest', L[31]) - 0.2, wt('mightiest', L[31]) + 0.6));
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        {PAPERS.map((p, k) => { const q = easeOut(prog(T, L[31] + k * 0.6, L[31] + k * 0.6 + 0.55)); if (q <= 0) return null;
          return <g key={k} transform={`translate(${p.x} ${p.y}) rotate(${p.r + (1 - q) * 360}) scale(${q})`} opacity={1 - army * 0.6}>
            <Ink id={'np' + k} s={R(-330, -190, 660, 380)} fill="#f2ead6" sw={2.2} />
            <text x={0} y={-110} textAnchor="middle" fontFamily={FONT} fontSize={40} fill={C.ink}>{p.h}</text>
            <Ink id={'npl' + k} s={Ln([-300, -80], [300, -80])} sw={2} still />
            {[0, 1, 2, 3, 4, 5].map((j) => <Ink key={j} id={'npt' + k + j} s={Ln([j % 2 ? 20 : -300, -40 + Math.floor(j / 2) * 50], [j % 2 ? 300 : -20, -40 + Math.floor(j / 2) * 50])} sw={1.2} still />)}
          </g>; })}
        {army > 0 ? <g opacity={army}>
          <Ink id="nsc" s={Ln([-600, 300], [600, 300])} sw={2.6} />
          {[...Array(8)].map((_, k) => <Puppet key={k} id={'nar' + k} x={-560 + k * 70} y={300} s={0.55} flip L={k % 2 ? LOOKS.guard : LOOKS.guardS} P={salute(true)} />)}
          <Puppet id="nvg" x={300} y={300} s={1.2} L={LOOKS.captain} P={{ra: 30, mouth: 3}} />
        </g> : null}
      </Layer>
    </Stage>
    <Labels scene="news" cam={cam} T={T} />
    </>
  );
};

// ---------- 15. Caught, sentenced, loved, pardoned (L32..L34) ----------
export const Court: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const t4 = wt('four', L[32]);
  const tPard = wt('pardoned', L[33]);
  const cam = camAt(useKeys([
    {t: L[32] - 1, x: -500, y: -40, z: 1.0}, {t: t4 - 0.6, d: 1.0, x: 300, y: -60, z: 1.0, e: 'io'},
    {t: L[33], d: 1.2, x: 1700, y: -40, z: 0.9, e: 'io'}, {t: tPard - 1.0, d: 1.0, x: 1900, y: -40, z: 1.15, e: 'io'},
  ]), T);
  const gavel = T > t4 - 0.2 && T < t4 + 0.3;
  const kp = easeOut(prog(T, wt('kaiser', L[33]) - 0.3, wt('kaiser', L[33]) + 0.2));
  const seal = easeOut(prog(T, tPard - 0.4, tPard + 0.2));
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <Ground id="ctg" w={4400} />
        {/* the cellmate points him out */}
        <Puppet id="ctcm" x={-760} y={300} s={1.0} L={LOOKS.townB} P={{ra: 95, re: 0, mouth: 3}} />
        <Puppet id="ctvp" x={-300} y={300} s={1.0} flip L={LOOKS.voigt} P={{hd: 10}} />
        <Puppet id="ctpl" x={-180} y={300} s={1.0} flip L={{...LOOKS.guardS, prop: 'none'}} P={{la: 60, le: 40}} />
        {/* the court */}
        <g transform="translate(260 0)">
          <Ink id="ctb" s={R(-160, 40, 420, 260)} fill={C.woodD} sw={2.2} hatch={{gap: 9, ang: 90}} />
          <Puppet id="ctj" x={50} y={140} s={1.0} L={{...LOOKS.mayor, robe: '#1c1916', hat: 'cap', hatC: '#1c1916'}} P={{ra: gavel ? 120 : 70, re: 40}} />
          <Ink id="ctbt" s={R(-180, 20, 460, 30)} fill={C.wood} sw={2} />
          {[0, 1, 2, 3].map((k) => T > t4 + k * 0.15 ? <Ink key={k} id={'ct4' + k} s={Ln([-90 + k * 30, -300], [-86 + k * 30, -200])} sw={7} color={C.madder} /> : null)}
        </g>
        {/* the public, the Kaiser, the pardon */}
        <g transform="translate(1800 0)">
          {[...Array(7)].map((_, k) => <Puppet key={k} id={'ctpub' + k} x={-560 + k * 170} y={300 + (k % 2) * 20} s={0.95} L={[LOOKS.townA, LOOKS.townB, LOOKS.townC][k % 3]} P={{ra: Math.floor(T2 * 3 + k) % 2 ? 150 : 110, re: 20, mouth: 3}} />)}
          <Roundel id="ctk" x={-300} y={-380} p={kp} r={130}><Puppet id="ctkp" x={-20} y={330} s={1.2} L={LOOKS.kaiser} P={{mouth: 4, hd: Math.floor(T2 * 4) % 2 ? -6 : 0}} /></Roundel>
          {seal > 0 ? <g transform={`translate(250 -360) scale(${seal})`}><Doc id="ctpd" w={300} h={380} lines={8} seal /><text x={0} y={-130} textAnchor="middle" fontFamily={FONT} fontSize={40} fill={C.ink}>Begnadigung</text></g> : null}
        </g>
      </Layer>
    </Stage>
    <Labels scene="court" cam={cam} T={T} />
    </>
  );
};

// ---------- 16. A celebrity: wax figure, tours, memoir, passport (L34..L35) ----------
export const Fame: React.FC<{T: number}> = ({T}) => {
  const cam = camAt(useKeys([{t: L[34] - 1, x: 0, y: -40, z: 0.95, vz: 0.92}, {t: wt('luxembourg', L[34]) - 0.6, d: 1.2, x: 420, y: -80, z: 1.3, e: 'io', vz: 1.33}]), T);
  const it = (k: number) => easeOut(prog(T, wt(['wax', 'tours', 'memoir', 'passport'][k], L[34]) - 0.2, wt(['wax', 'tours', 'memoir', 'passport'][k], L[34]) + 0.3));
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <Ground id="fmg" />
        <Puppet id="fmv" x={0} y={300} s={1.15} L={{...LOOKS.voigt, hat: 'bowler'}} P={{ra: 30, la: 20, mouth: 2}} />
        {it(0) > 0 ? <g opacity={it(0)}><Ink id="fmpl" s={R(-640, 230, 240, 70)} fill={C.stone} sw={2} /><Puppet id="fmwx" x={-520} y={230} s={1.0} L={{...LOOKS.captain, robe: '#c9c3b6', robe2: '#b3ad9f', hatC: '#c9c3b6', collar: '#d8d2c6'}} P={{ra: 80, re: 0}} /></g> : null}
        {it(1) > 0 ? <g transform={`translate(-320 -330) rotate(-4) scale(${it(1)})`}><Ink id="fmps" s={R(-140, -180, 280, 360)} fill="#e7c26a" sw={2.2} /><g transform="translate(0 160) scale(0.7)"><Puppet id="fmpsv" L={LOOKS.captain} P={{ra: 80, re: 0}} /></g></g> : null}
        {it(2) > 0 ? <g transform={`translate(330 -300) rotate(5) scale(${it(2)})`}><Ink id="fmbk" s={R(-110, -150, 220, 300)} fill={C.madder} sw={2.4} /><Ink id="fmbs" s={R(-110, -150, 26, 300)} fill={C.madderD} sw={1.8} /><Ink id="fmbt" s={R(-60, -100, 140, 50)} fill={C.goldL} sw={1.4} /></g> : null}
        {it(3) > 0 ? <g transform={`translate(520 40) rotate(-6) scale(${it(3)})`}><Ink id="fmpp" s={R(-90, -120, 180, 240)} fill="#3c5a4a" sw={2.4} /><Ink id="fmpc" s={E(0, -20, 90, 90)} sw={3} color={C.gold} /><Ink id="fmpl2" s={Ln([-50, 70], [50, 70])} sw={3} color={C.gold} /></g> : null}
      </Layer>
    </Stage>
    <Labels scene="fame" cam={cam} T={T} />
    </>
  );
};

// ---------- 17. The statue today; the man inside (L35..END) ----------
export const Statue: React.FC<{T: number}> = ({T}) => {
  const cam = camAt(useKeys([
    {t: L[35] - 1, x: 0, y: -120, z: 0.62}, {t: L[35] + 2, d: 4, x: 0, y: 40, z: 0.8, e: 'io'},
    {t: L[36], d: 1.4, x: 0, y: 60, z: 1.0, e: 'io'}, {t: L[37] - 0.5, d: 4, x: 20, y: 110, z: 2.0, e: 'io', vz: 2.03, vy: 200},
  ]), T);
  const ghosts = easeOut(prog(T, L[36] + 0.4, L[36] + 1.4)) * (1 - easeIO(prog(T, L[37] - 0.6, L[37] + 0.2)));
  const real = easeIO(prog(T, wt('man', L[37]) - 0.6, wt('man', L[37]) + 0.6));
  const BR: Look = {...LOOKS.captain, robe: '#5E7F5A', robe2: '#3F5A3E', hatC: '#5E7F5A', collar: '#6f9a6a', hair: '#4f6b4c'};
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <TownHall id="th" />
        <Cobbles id="stc" w={3600} />
        <g transform="translate(0 420)">
          <Ink id="stpl" s={R(-110, -60, 220, 60)} fill={C.stone} sw={2.2} hatch={{gap: 9, ang: 30, w: 0.6}} />
          <Puppet id="stb" x={0} y={-60} s={1.0} L={BR} P={{ra: 20}} op={1 - real} />
          {real > 0 ? <Puppet id="str" x={0} y={-60} s={1.0} L={LOOKS.captain} P={{ra: 20, hd: 4}} op={real} /> : null}
        </g>
        {ghosts > 0 ? <g opacity={ghosts}>
          {[-560, -420, 420, 560].map((x, k) => <Puppet key={k} id={'stg' + k} x={x} y={360} s={0.85} flip={x > 0} L={k % 2 ? LOOKS.guard : LOOKS.guardS} P={salute(true)} />)}
          <Puppet id="stmy" x={-260} y={380} s={0.9} L={LOOKS.mayor} P={{hd: 12}} />
        </g> : null}
      </Layer>
    </Stage>
    <Labels scene="statue" cam={cam} T={T} />
    </>
  );
};
