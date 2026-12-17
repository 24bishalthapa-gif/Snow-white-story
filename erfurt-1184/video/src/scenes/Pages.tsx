// The "page" scenes: everything that is not inside the cutaway building.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ink, C, Poly, E, R, Ln, Cv, Pt, rnd, clamp, lerp, easeOut, easeIn, easeIO, prog} from '../lib/ink';
import {Stage, Layer, camAt, Key, useVertical} from '../lib/cam';
import {Puppet, LOOKS, noble, Sword} from '../lib/puppet';
import {Labels} from '../lib/labels';
import {Crown, Shield, Flame, House, Church, Horse, Candle, Ring, Scroll} from '../lib/props';

const useT2 = (T: number) => { const f = useCurrentFrame(); return Math.floor(f / 2) * 2 / 30 + (T - f / 30); };
const shakeOf = (T: number, ti: number, a: number, f: number) => (T > ti ? a * Math.exp(-(T - ti) * 7) * Math.sin(f * 2.4) : 0);

// a manuscript page frame in world space
export const PageFrame: React.FC<{w?: number; h?: number; id: string}> = ({w = 1760, h = 960, id}) => (
  <g>
    <Ink id={id + 'r1'} s={R(-w / 2, -h / 2, w, h)} sw={3} color={C.madder} rough={0.6} />
    <Ink id={id + 'r2'} s={R(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32)} sw={1.6} rough={0.6} />
    {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy], i) => <Ink key={i} id={id + 'c' + i} s={R(sx * w / 2 - 18, sy * h / 2 - 18, 36, 36)} fill={C.gold} sw={1.8} />)}
  </g>
);

// ---------------- A: opening page (and its reprise) ----------------
const SWX = [40, 130, 225, 320, 410, 505, 600, 690];
export const Opening: React.FC<{T: number; reprise?: boolean}> = ({T, reprise}) => {
  const f = useCurrentFrame(); const T2 = useT2(T);
  const V = useVertical();
  const keys: Key[] = V ? (reprise
    ? [{t: 0, x: 100, y: 120, z: 1.4}, {t: 165.1, d: 4.6, x: 600, y: 110, z: 1.4, e: 'io'}, {t: 169.8, d: 1.3, x: 380, y: 40, z: 0.95, e: 'io'}]
    : [{t: -2, x: -617, y: -165, z: 3.0}, {t: 0.5, d: 4.6, x: -540, y: -60, z: 1.15, e: 'io'}, {t: 5.4, d: 1.8, x: 200, y: -20, z: 1.0, e: 'io'}, {t: 7.3, d: 1.3, x: 520, y: 40, z: 1.5, e: 'io'}, {t: 10.3, d: 1.0, x: 380, y: 40, z: 1.1, e: 'io'}])
    : reprise
    ? [{t: 0, x: -120, y: 120, z: 1.55}, {t: 165.1, d: 4.6, x: 560, y: 110, z: 1.55, e: 'io'}, {t: 169.8, d: 1.3, x: 330, y: 40, z: 1.0, e: 'io'}]
    : [{t: -2, x: -617, y: -165, z: 3.0}, {t: 0.5, d: 4.6, x: -60, y: -20, z: 1.0, e: 'io'}, {t: 7.3, d: 1.3, x: 470, y: 60, z: 1.7, e: 'io'}, {t: 10.3, d: 1.0, x: 300, y: 60, z: 1.15, e: 'io'}];
  const cam = camAt(keys, T);
  const dim = reprise ? 1 : easeIO(prog(T, 8.6, 10.0));
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <PageFrame id="op" />
        <Ink id="opground" s={Ln([-860, 210], [860, 210])} sw={2.6} />
        {[...Array(30)].map((_, i) => <Ink key={i} id={'gt' + i} s={Ln([-840 + i * 57, 214], [-850 + i * 57, 236])} sw={1.2} />)}
        {/* the hall, drawn small */}
        <g transform="translate(560 210)">
          <House id="ophall" w={380} h={260} roof={C.madderD} />
          <Ink id="ophallwin" s={R(-120, -210, 240, 40)} fill={C.ink} sw={1.6} op={0.7} />
          {dim > 0 ? <Ink id="ophalldim" s={R(-190, -260, 380, 260)} sw={0} hatch={{gap: 5, style: 'cross-hatch', w: 1}} op={dim * 0.85} /> : null}
        </g>
        {!reprise ? <Puppet id="ophenry" x={-620} y={210} s={1.3} L={LOOKS.henry} P={{ra: T > 2.6 ? 85 : 8, re: T > 2.6 ? 5 : 14, hd: T > 2.6 ? 4 : 0}} /> : null}
        {/* procession into the hall */}
        {!reprise ? [...Array(8)].map((_, k) => {
          const t0 = 1.0 + k * 0.55, p = clamp((T - t0) / 5.2);
          if (p <= 0 || p >= 1) return null;
          const x = lerp(-420, 470, p);
          const L = k === 2 ? LOOKS.conrad : k === 5 ? LOOKS.louis : noble(k + 3);
          return <Puppet key={k} id={'pr' + k} x={x} y={210} s={0.62} L={L} P={{walk: T2 * 1.5 + k * 0.3}} op={1 - prog(p, 0.93, 1)} />;
        }) : null}
        {/* swords drop and stick */}
        {SWX.map((x, k) => {
          const t0 = reprise ? -99 : 10.4 + k * 0.22; const tt = T - t0;
          if (tt < 0) return null;
          const fall = 0.42; const y = tt < fall ? lerp(-700, 210, easeIn(tt / fall)) : 210;
          const rot = (k % 2 ? 7 : -6) + (tt < fall ? (1 - tt / fall) * 40 : Math.sin(Math.min(tt - fall, 0.6) * 30) * 5 * Math.exp(-(tt - fall) * 6));
          return <g key={k} transform={`translate(${x} ${y + 30}) rotate(${rot}) translate(0 -150)`}><Sword /></g>;
        })}
      </Layer>
    </Stage>
    <Labels scene={reprise ? 'none' : 'opening'} cam={cam} T={T} />
    </>
  );
};

// ---------------- B: Erfurt and young Henry ----------------
export const Erfurt: React.FC<{T: number}> = ({T}) => {
  const f = useCurrentFrame();
  const V = useVertical();
  const keys: Key[] = V ? [{t: 0, x: -400, y: -60, z: 0.9}, {t: 13.1, d: 1.7, x: -420, y: -40, z: 0.98, e: 'io'}, {t: 14.8, d: 1.1, x: 610, y: 150, z: 1.0, e: 'io'},
    {t: 18.0, d: 1.0, x: 700, y: -60, z: 0.95, e: 'io'}, {t: 20.7, d: 1.0, x: 607, y: 110, z: 2.6, e: 'io'}] : [{t: 0, x: -360, y: -120, z: 0.82}, {t: 13.1, d: 1.7, x: -380, y: -100, z: 0.92, e: 'io'}, {t: 14.8, d: 1.1, x: 520, y: 20, z: 1.05, e: 'io'},
    {t: 18.0, d: 1.0, x: 640, y: -90, z: 0.95, e: 'io'}, {t: 20.7, d: 1.0, x: 610, y: 30, z: 2.4, e: 'io'}];
  const cam = camAt(keys, T);
  const roundel = easeOut(prog(T, 18.0, 18.5));
  return (
    <>
    <Stage cam={cam}>
      <Layer d={0.7}>
        <Ink id="erhill" s={Cv([-1500, 280], [-1000, 60], [-500, -60], [0, 40], [500, 260])} sw={3} />
        <Ink id="erhillf" s={Poly([-1500, 280], [-1000, 60], [-500, -60], [0, 40], [500, 260], [500, 600], [-1500, 600])} fill={C.vellumD} sw={0} hatch={{gap: 11, ang: 12, w: 0.7}} />
        <g transform="translate(-560 -30) scale(0.85)"><Church id="erch" /></g>
        <g transform="translate(-60 40) scale(0.5)"><Church id="erch2" /></g>
      </Layer>
      <Layer>
        {[...Array(11)].map((_, i) => <g key={i} transform={`translate(${-1150 + i * 150} ${300 + (i % 2) * 8}) scale(${0.75 + (i % 3) * 0.12})`}><House id={'eh' + i} w={130} h={140} roof={[C.madderD, C.woadD, C.woodD][i % 3]} /></g>)}
        <Ink id="erwall" s={R(-1300, 300, 2000, 70)} fill={C.stone} sw={2.4} hatch={{gap: 9, style: 'cross-hatch', w: 0.6}} />
        {[...Array(20)].map((_, i) => <Ink key={i} id={'ercr' + i} s={R(-1290 + i * 100, 270, 50, 30)} fill={C.stone} sw={1.8} />)}
        {/* throne, too small for him */}
        <g transform="translate(700 470)">
          <Ink id="thr" s={R(-140, -230, 34, 230)} fill={C.gold} sw={2} />
          <Ink id="thrs" s={R(-150, -120, 140, 30)} fill={C.madderD} sw={2} />
          <Ink id="thrl" s={R(-24, -100, 16, 100)} fill={C.gold} sw={1.8} />
        </g>
        <Puppet id="erhenry" x={610} y={470} s={1.45} flip L={LOOKS.henry} P={{sit: true, ra: T > 15.6 ? 25 : 10, re: 40, hd: T > 21.3 ? 8 : 0}} />
        {roundel > 0 ? (
          <g transform={`translate(880 -300) scale(${roundel * 1.45})`}>
            <defs><clipPath id="rcl"><circle cx={0} cy={0} r={120} /></clipPath></defs>
            <circle r={120} fill={C.vellumD} />
            <g clipPath="url(#rcl)"><Puppet id="barb" x={-10} y={330} s={1.25} L={{robe: C.madder, robe2: C.madderD, trim: C.gold, hat: 'crown', hair: '#b5501f', beard: true}} /></g>
            <Ink id="rring" s={E(0, 0, 250, 250)} sw={10} color={C.gold} still />
            <Ink id="rring2" s={E(0, 0, 262, 262)} sw={2} />
          </g>
        ) : null}
      </Layer>
    </Stage>
    <Labels scene="erfurt" cam={cam} T={T} />
    </>
  );
};

// ---------------- C: the two rivals ----------------
export const Rivals: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const V = useVertical();
  const keys: Key[] = V ? [{t: 0, x: -640, y: 100, z: 1.2}, {t: 22.6, d: 4.5, x: -660, y: 90, z: 1.28}, {t: 27.9, d: 1.0, x: 640, y: 100, z: 1.2, e: 'io'}, {t: 30.9, d: 1.5, x: 620, y: 90, z: 1.05, e: 'io'}] : [{t: 0, x: -600, y: 30, z: 1.42}, {t: 22.6, d: 4.5, x: -640, y: 20, z: 1.52}, {t: 27.9, d: 1.0, x: 600, y: 30, z: 1.42, e: 'io'}, {t: 30.9, d: 1.5, x: 0, y: 30, z: 0.86, e: 'io'}];
  const cam = camAt(keys, T);
  const raiseC = T > 27.0, raiseL = T > 31.5;
  return (
    <>
    <Stage cam={cam}>
      <Layer d={0.6}>
        <Ink id="rvh" s={Cv([-1400, 250], [-700, 120], [0, 180], [700, 100], [1400, 240])} sw={2.4} />
        <g transform="translate(0 150)"><Ink id="rvcas" s={Poly([-120, 0], [-120, -140], [-90, -140], [-90, -110], [-60, -110], [-60, -170], [-20, -170], [-20, -200], [20, -200], [20, -170], [60, -170], [60, -110], [90, -110], [90, -140], [120, -140], [120, 0])} fill={C.stone} sw={2.4} hatch={{gap: 8, ang: -30, w: 0.7}} /></g>
      </Layer>
      <Layer>
        <Ink id="rvg" s={Ln([-1400, 320], [1400, 320])} sw={2.6} />
        {[-1, 1].map((sd) => (
          <g key={sd} transform={`translate(${sd * 1000} 320)`}>
            <Ink id={'pole' + sd} s={R(-4, -560, 8, 560)} fill={C.woodD} sw={1.6} />
            <Ink id={'pen' + sd} s={Poly([sd * -4, -560], [sd * -4 + sd * -170, -520], [sd * -4, -480])} fill={sd < 0 ? C.madder : C.woad} sw={2} />
          </g>
        ))}
        {[0, 1, 2, 3].map((k) => <Puppet key={'rs' + k} id={'rs' + k} x={-760 - k * 95} y={320 - (k % 2) * 10} s={0.95} L={LOOKS.soldierR} P={{ra: raiseC ? 40 : 10, re: raiseC ? 60 : 70, hd: raiseC ? -4 : 0}} />)}
        <Puppet id="rvconrad" x={-570} y={320} s={1.15} L={LOOKS.conrad} P={{ra: raiseC ? 45 : 18, re: raiseC ? 50 : 40, la: T > 24.3 ? 25 : 8}} />
        {[0, 1, 2, 3].map((k) => <Puppet key={'bs' + k} id={'bs' + k} x={760 + k * 95} y={320 - (k % 2) * 10} s={0.95} flip L={LOOKS.soldierB} P={{ra: raiseL ? 40 : 10, re: raiseL ? 60 : 70}} />)}
        <Puppet id="rvlouis" x={570} y={320} s={1.12} flip L={LOOKS.louis} P={{ra: raiseL ? 80 : 10, re: raiseL ? 10 : 20, la: T > 29.4 ? 30 : 8, hd: T > 28.8 ? -5 : 0}} />
      </Layer>
    </Stage>
    <Labels scene="rivals" cam={cam} T={T} />
    </>
  );
};

// ---------------- D: the map ----------------
const VIL: Pt[] = [[-520, -180], [-300, 160], [-120, -60], [80, 200], [180, -220], [360, 60], [560, -120], [-40, 330], [-700, 220], [700, 260]];
export const MapScene: React.FC<{T: number}> = ({T}) => {
  const V = useVertical();
  const cam = camAt(V ? [{t: 0, x: 0, y: 20, z: 0.72}, {t: 33.1, d: 4.6, x: 0, y: 20, z: 0.84, e: 'io'}] : [{t: 0, x: 0, y: 20, z: 0.95}, {t: 33.1, d: 4.6, x: 0, y: 20, z: 1.18, e: 'io'}], T);
  const pr = easeIO(prog(T, 33.2, 37.4)), pb = easeIO(prog(T, 33.5, 37.6));
  const blob = (cx: number, r: number, seed: number) => { const R0 = rnd(seed); return [...Array(36)].map((_, i): Pt => { const a = (i / 36) * Math.PI * 2; const rr = r * (0.85 + R0() * 0.3); return [cx + Math.cos(a) * rr, Math.sin(a) * rr * 0.8]; }); };
  const rr = pr * 880, rb = pb * 880;
  const burning = (v: Pt) => (Math.hypot(v[0] + 980, v[1] / 0.8) < rr - 60 || Math.hypot(v[0] - 980, v[1] / 0.8) < rb - 60);
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <defs><clipPath id="mapclip"><rect x={-860} y={-470} width={1720} height={940} /></clipPath></defs>
        <PageFrame id="mp" />
        <Ink id="river" s={Cv([-200, -480], [-140, -250], [-220, 0], [-90, 200], [-160, 480])} sw={7} color={C.woad} />
        {[...Array(9)].map((_, i) => <Ink key={i} id={'mh' + i} s={Cv([-760 + i * 190, -340 + (i % 3) * 30], [-730 + i * 190, -380 + (i % 3) * 30], [-700 + i * 190, -340 + (i % 3) * 30])} sw={2.2} />)}
        {[...Array(14)].map((_, i) => { const x = -780 + ((i * 137) % 1560), y = 380 - (i % 4) * 22; return <g key={i}><Ink id={'tr' + i} s={E(x, y - 22, 34, 34)} fill={C.verd} sw={1.6} /><Ink id={'trt' + i} s={Ln([x, y - 6], [x, y + 8])} sw={2} /></g>; })}
        <g clipPath="url(#mapclip)">
          {rr > 5 ? <Ink id={'rb' + Math.floor(rr / 20)} s={Poly(...blob(-980, rr, 11))} fill={C.madder} fillOp={0.82} sw={2} hatch={{c: C.madderD, gap: 9, ang: 30, w: 0.8}} still /> : null}
          {rb > 5 ? <Ink id={'bb' + Math.floor(rb / 20)} s={Poly(...blob(980, rb, 23))} fill={C.woad} fillOp={0.82} sw={2} hatch={{c: C.woadD, gap: 9, ang: -30, w: 0.8}} still /> : null}
        </g>
        {VIL.map((v, i) => (
          <g key={i} transform={`translate(${v[0]} ${v[1]}) scale(0.42)`}>
            <House id={'mv' + i} w={110} h={90} roof={C.woodD} timber={false} />
            {burning(v) && T > 35.0 ? <g transform="translate(0 -150) scale(2)"><Flame t={T} seed={i} /></g> : null}
          </g>
        ))}
        {[[-640, -40], [640, -10]].map(([x, y], i) => <g key={'ca' + i} transform={`translate(${x} ${y}) scale(0.5)`}><Ink id={'mca' + i} s={Poly([-80, 0], [-80, -100], [-50, -100], [-50, -70], [-20, -70], [-20, -130], [20, -130], [20, -70], [50, -70], [50, -100], [80, -100], [80, 0])} fill={C.stone} sw={3} /></g>)}
      </Layer>
    </Stage>
    <Labels scene="map" cam={cam} T={T} />
    </>
  );
};

// ---------------- E: the seal ----------------
export const Seal: React.FC<{T: number}> = ({T}) => {
  const f = useCurrentFrame();
  const ST = 40.85; // stamp lands
  const V = useVertical();
  const cam0 = camAt(V ? [{t: 0, x: 60, y: 0, z: 1.15}, {t: 38.0, d: 2.4, x: 80, y: 20, z: 1.25, e: 'io'}, {t: 42.3, d: 1.2, x: 0, y: 0, z: 1.0, e: 'io'}] : [{t: 0, x: 0, y: 0, z: 1.0}, {t: 38.0, d: 2.4, x: 0, y: 20, z: 1.1, e: 'io'}, {t: 42.3, d: 1.2, x: 0, y: 0, z: 0.9, e: 'io'}], T);
  const cam = {...cam0, y: cam0.y + shakeOf(T, ST, 10, f)};
  const armY = T < 40.3 ? -760 : T < ST ? lerp(-760, -150, easeIn(prog(T, 40.3, ST))) : T < 41.6 ? -150 - easeOut(prog(T, 41.2, 41.6)) * 0 : lerp(-150, -900, easeIO(prog(T, 41.6, 42.3)));
  const stamped = T > ST;
  const fly = easeIO(prog(T, 42.2, 43.5));
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <Ink id="tbl" s={R(-1100, 60, 2200, 700)} fill={C.woodD} sw={3} hatch={{gap: 8, ang: 4, c: '#3b2a1a', w: 1}} />
        <Ink id="tble" s={Ln([-1100, 60], [1100, 60])} sw={3} />
        <g transform="translate(-640 220)"><Candle t={T} /></g>
        {/* the letter */}
        {fly < 0.02 ? <g>
          <Ink id="letter" s={Poly([-360, -300], [360, -310], [370, 320], [-350, 330])} fill={C.vellum} sw={2.4} />
          {[...Array(9)].map((_, i) => <path key={i} d={`M ${-290} ${-230 + i * 48} q 30 -10 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 40 0`} stroke={C.ink} strokeWidth={2.4} fill="none" opacity={0.75} />)}
          <Ink id="initial" s={R(-300, -250, 50, 60)} fill={C.madder} sw={1.6} />
        </g> : null}
        {stamped && fly < 0.02 ? <g transform="translate(160 230)">
          <Ink id="wax" s={Poly(...[...Array(16)].map((_, i): Pt => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * (70 + (i % 3) * 8), Math.sin(a) * (62 + (i % 2) * 8)]; }))} fill={C.madder} sw={2} />
          <Ink id="waxi" s={E(0, 0, 90, 80)} sw={2} color={C.madderD} />
          <g transform="scale(0.38) translate(0 10)"><Crown /></g>
          {[...Array(6)].map((_, i) => { const tt = T - ST; const a = (i / 6) * Math.PI * 2; const d = 60 + easeOut(clamp(tt * 4)) * 60; return tt < 0.6 ? <Ink key={i} id={'wd' + i} s={E(Math.cos(a) * d, Math.sin(a) * d * 0.8, 14, 12)} fill={C.madder} sw={1.4} /> : null; })}
        </g> : null}
        {/* rolled summonses flying out to both men */}
        {fly > 0.01 ? [-1, 1].map((sd) => (
          <g key={sd} transform={`translate(${sd * fly * 1300} ${-40 - Math.sin(fly * Math.PI) * 160}) rotate(${sd * fly * 30})`}>
            <Ink id={'rol' + sd} s={R(-160, -36, 320, 72)} fill={C.vellum} sw={2.2} />
            <Ink id={'rolc' + sd} s={E(-160, 0, 30, 72)} fill={C.vellumD} sw={2} />
            <Ink id={'rolw' + sd} s={E(40, 0, 50, 46)} fill={C.madder} sw={1.6} />
          </g>
        )) : null}
        {/* the king's arm and seal matrix */}
        <g transform={`translate(160 ${armY})`}>
          <Ink id="bigsleeve" s={Poly([-90, -700], [90, -700], [70, -80], [-70, -80])} fill={C.madder} sw={3} />
          <Ink id="bigsleeveh" s={Poly([-90, -700], [-30, -700], [-35, -80], [-70, -80])} sw={0} hatch={{gap: 7, ang: 60}} />
          <Ink id="bigcuff" s={R(-76, -110, 152, 34)} fill={C.gold} sw={2.4} />
          <Ink id="bighand" s={E(0, -40, 120, 90)} fill={C.skin} sw={2.6} />
          <Ink id="matrix" s={R(-26, -20, 52, 50)} fill={C.gold} sw={2.4} />
          <Ink id="matrixb" s={E(0, 40, 110, 40)} fill={C.goldL} sw={2.4} />
        </g>
      </Layer>
    </Stage>
    <Labels scene="seal" cam={cam} T={T} />
    </>
  );
};

// ---------------- the beam joint, close up ----------------
export const Beam: React.FC<{T: number}> = ({T}) => {
  const f = useCurrentFrame();
  const cam = camAt([{t: 0, x: 0, y: 0, z: 1.0}, {t: 89.6, d: 6.5, x: 40, y: 30, z: 1.32, e: 'io'}], T);
  const cracks = [91.1, 92.1, 94.1, 95.3].filter((t) => T > t).length;
  const cr = (k: number, len: number, y: number, dir: number) => {
    const n = Math.floor(clamp((T - [91.1, 92.1, 94.1, 95.3][k]) / 0.5) * 8);
    if (n < 1) return null;
    return <Ink id={'bcr' + k + '_' + n} s={Ln(...[...Array(n + 1)].map((_, i): Pt => [dir * (40 + i * len / 8), y + (i % 2 ? 6 : -6) + i * 2]))} sw={3.4} still />;
  };
  const damp = easeIO(prog(T, 93.7, 94.8));
  return (
    <Stage cam={{...cam, x: cam.x + (T > 95.3 ? Math.sin(f * 3) * 3 : 0)}}>
      <Layer>
        <rect x={-1400} y={-900} width={2800} height={1800} fill="#2a2119" />
        <Ink id="dark" s={R(-1400, 140, 2800, 800)} sw={0} hatch={{gap: 6, ang: -45, c: '#120e0b', w: 1.2}} />
        <defs><radialGradient id="bpg" cx="0.5" cy="1" r="0.8"><stop offset="0" stopColor="#9fc08a" stopOpacity="0.8" /><stop offset="1" stopColor="#9fc08a" stopOpacity="0" /></radialGradient></defs>
        <rect x={-1400} y={100} width={2800} height={800} fill="url(#bpg)" opacity={damp * 0.6} />
        {/* floorboards and feet above */}
        <Ink id="boards" s={R(-1400, -330, 2800, 50)} fill={C.wood} sw={2.4} hatch={{gap: 10, ang: 0, w: 0.7}} />
        {[...Array(13)].map((_, k) => { const x = -1150 + k * 190 + (k % 2) * 40; const lift = Math.floor(T * 3 + k) % 3 === 0 ? -6 : 0; return <g key={k} transform={`translate(${x} ${-330 + lift})`}><Ink id={'shoe' + k} s={Poly([-40, 0], [-40, -30], [10, -34], [50, -6], [50, 0])} fill={C.woodD} sw={2} /><Ink id={'leg' + k} s={R(-34, -160, 30, 130)} fill={[C.madder, C.woad, C.verd, '#7a5a3a'][k % 4]} sw={2} /></g>; })}
        {/* the post and the beam */}
        <Ink id="post" s={R(-90, -280, 180, 120)} fill={C.wood} sw={3} hatch={{gap: 7, ang: 90, w: 0.8}} />
        <Ink id="beam" s={R(-1400, -160, 2800, 300)} fill={C.wood} sw={3.2} />
        {[...Array(14)].map((_, i) => <Ink key={i} id={'grain' + i} s={Cv([-1400, -140 + i * 20], [-700, -130 + i * 20 + (i % 3) * 6], [0, -144 + i * 20], [700, -128 + i * 20], [1400, -140 + i * 20])} sw={1.3} color={C.woodD} />)}
        <Ink id="knot" s={E(-500, -40, 90, 50)} sw={2} color={C.woodD} />
        <Ink id="peg" s={E(0, -100, 50, 50)} fill={C.woodD} sw={2.4} />
        {cr(0, 300, -60, 1)}{cr(1, 420, 10, -1)}{cr(2, 520, 70, 1)}{cr(3, 640, -20, -1)}
        {/* dust trickling from the cracks */}
        {cracks > 0 ? [...Array(10 * cracks)].map((_, k) => { const ph = (T * 0.9 + k * 0.137) % 1; const x = ((k * 97) % 600) - 300; return <circle key={k} cx={x} cy={140 + ph * 380} r={2.4} fill={C.vellumD} opacity={1 - ph} />; }) : null}
      </Layer>
    </Stage>
  );
};

// ---------------- the pit, as a chronicler's diagram ----------------
export const Diagram: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const V = useVertical();
  const cam = V ? camAt([{t: 0, x: 0, y: 40, z: 0.92}, {t: 113.2, d: 2.5, x: 0, y: 40, z: 0.95, e: 'io'}, {t: 120.2, d: 1.2, x: 0, y: 120, z: 1.05, e: 'io'}, {t: 128.0, d: 1.0, x: 0, y: 40, z: 0.95, e: 'io'}], T) : camAt([{t: 0, x: 0, y: 0, z: 0.92}, {t: 113.2, d: 2.5, x: 0, y: 10, z: 0.98, e: 'io'}, {t: 120.2, d: 1.2, x: 0, y: 90, z: 1.18, e: 'io'}, {t: 128.0, d: 1.0, x: 0, y: 0, z: 0.98, e: 'io'}], T);
  const W = 420, TOP = -300, SURF = -40, BOT = 340;
  const ticks = Math.floor(clamp(prog(T, 115.5, 116.4)) * 13);
  const sludge = easeIO(prog(T, 116.4, 117.1));
  const fumes = easeIO(prog(T, 117.8, 118.6));
  // stacked men: bottom layer lands first
  const men = [
    {x: -200, y: 260, r: 84, t: 120.6, L: 1}, {x: 40, y: 270, r: -80, t: 120.8, L: 2}, {x: 230, y: 250, r: 95, t: 121.0, L: 3},
    {x: -110, y: 150, r: -70, t: 121.3, L: 4}, {x: 150, y: 150, r: 75, t: 121.5, L: 5},
    {x: -300, y: 40, r: -15, t: 121.8, L: 6, top: true}, {x: -30, y: 30, r: 10, t: 122.0, L: 7, top: true}, {x: 290, y: 40, r: 20, t: 122.2, L: 8, top: true},
  ];
  const pinned = T > 123.2 ? 0.5 + 0.5 * Math.sin((T - 123.2) * 6) : 0;
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <PageFrame id="dg" />
        {/* ground and the shaft */}
        <Ink id="dgg" s={Ln([-860, TOP], [-W - 60, TOP])} sw={2.6} /><Ink id="dgg2" s={Ln([W + 60, TOP], [860, TOP])} sw={2.6} />
        {[...Array(12)].map((_, i) => <Ink key={i} id={'dgt' + i} s={Ln([-840 + i * 30 + (i > 5 ? 1270 : 0), TOP], [-848 + i * 30 + (i > 5 ? 1270 : 0), TOP - 14])} sw={1.4} />)}
        <Ink id="dgwl" s={R(-W - 60, TOP, 60, BOT - TOP + 40)} fill={C.stone} sw={2.4} hatch={{gap: 8, style: 'cross-hatch', w: 0.6}} />
        <Ink id="dgwr" s={R(W, TOP, 60, BOT - TOP + 40)} fill={C.stone} sw={2.4} hatch={{gap: 8, style: 'cross-hatch', w: 0.6}} />
        <Ink id="dgb" s={R(-W - 60, BOT, 2 * W + 120, 40)} fill={C.stone} sw={2.4} />
        {/* wet, smooth walls */}
        {[...Array(6)].map((_, i) => <Ink key={i} id={'wet' + i} s={Ln([-W + 6, TOP + 40 + i * 50], [-W + 6, TOP + 70 + i * 50])} sw={2} color={C.verdL} />)}
        {[...Array(6)].map((_, i) => <Ink key={i} id={'wetr' + i} s={Ln([W - 6, TOP + 60 + i * 50], [W - 6, TOP + 90 + i * 50])} sw={2} color={C.verdL} />)}
        <Ink id="dgair" s={R(-W, TOP, 2 * W, SURF - TOP)} sw={0} hatch={{gap: 9, ang: -50, w: 0.8}} />
        <Ink id="dgliq" s={R(-W, SURF, 2 * W, BOT - SURF)} fill={C.verd} sw={0} off={[0, 0]} />
        {/* the men, landing in order */}
        {men.map((m, k) => {
          const tt = T - m.t; if (tt < 0) return null;
          const y = tt < 0.4 ? lerp(TOP - 200, m.y, easeIn(tt / 0.4)) : m.y;
          const reach = m.top ? (T > 127.0 ? Math.sin(T2 * 5 + k) * 20 : 0) : 0;
          const P = m.top ? {la: 150 + reach, ra: 165 - reach, hd: -10} : {la: 20, ra: 160, hd: 0};
          return <g key={k} transform={`rotate(${m.r} ${m.x} ${y})`}><Puppet id={'dm' + k} x={m.x} y={y + 120} s={0.85} L={noble(m.L + 20)} P={P} /></g>;
        })}
        {pinned > 0 ? <Ink id="pinned" s={E(30, 230, 640, 200)} sw={4} color={C.madder} op={0.4 + pinned * 0.5} /> : null}
        {/* falling timbers, as silhouettes */}
        {[0, 1, 2, 3].map((k) => {
          const t0 = 128.3 + k * 0.35, tt = T - t0; if (tt < 0) return null;
          const y = Math.min(SURF - 10 + k * 6, TOP - 500 + 0.5 * 2600 * tt * tt);
          return <g key={'bm' + k} transform={`translate(${-240 + k * 170} ${y}) rotate(${(k % 2 ? 1 : -1) * (12 + Math.min(tt, 0.7) * 30)})`}><Ink id={'dbm' + k} s={R(-150, -22, 300, 44)} fill={C.ink} sw={2} /></g>;
        })}
        {/* the liquid in front */}
        <Ink id="dgliqf" s={R(-W, SURF, 2 * W, BOT - SURF)} fill={C.verdD} fillOp={0.9} sw={0} off={[0, 0]} />
        <Ink id="dgliqh" s={R(-W, SURF + 6, 2 * W, BOT - SURF - 6)} sw={0} hatch={{gap: 10, ang: 0, w: 0.9, c: '#24341f'}} />
        <Ink id="dgsurf" s={Ln([-W, SURF], [W, SURF])} sw={3} />
        {sludge > 0 ? <g opacity={sludge}><Ink id="dgsl" s={R(-W, BOT - 110, 2 * W, 110)} fill="#3a3524" sw={0} off={[0, 0]} /><Ink id="dgsld" s={R(-W, BOT - 110, 2 * W, 110)} sw={2} hatch={{gap: 5, style: 'dots', w: 1.4, c: '#d8caa6'}} /></g> : null}
        {/* depth ruler */}
        <Ink id="ruler" s={Ln([-W - 120, TOP], [-W - 120, BOT])} sw={2.4} op={ticks > 0 ? 1 : 0} />
        {[...Array(ticks)].map((_, i) => <Ink key={i} id={'tk' + i} s={Ln([-W - 120, TOP + i * 50], [-W - (i % 2 ? 150 : 170), TOP + i * 50])} sw={2.2} />)}
        {/* fumes */}
        {fumes > 0 ? [...Array(6)].map((_, k) => { const ph = (T * 0.3 + k / 6) % 1; const x = -300 + k * 120; const y = SURF - 10 - ph * 240; return <Ink key={k} id={'dfu' + k} s={Cv([x, y], [x + 24, y - 30], [x - 10, y - 60], [x + 20, y - 90])} sw={3} color={C.verd} op={fumes * Math.sin(ph * Math.PI)} />; }) : null}
      </Layer>
    </Stage>
    <Labels scene="diagram" cam={cam} T={T} />
    </>
  );
};

// ---------------- a ring sinking ----------------
export const RingSink: React.FC<{T: number}> = ({T}) => {
  const p = prog(T, 130.6, 136.8);
  const cam = camAt([{t: 0, x: 0, y: 0, z: 1.0}, {t: 130.7, d: 6, x: 0, y: 60, z: 1.12, e: 'io'}], T);
  const ghosts = easeIO(prog(T, 134.3, 135.6));
  return (
    <Stage cam={cam}>
      <Layer>
        <rect x={-1300} y={-800} width={2600} height={1600} fill="#33462f" />
        <Ink id="rsh" s={R(-1300, -800, 2600, 1600)} sw={0} hatch={{gap: 9, ang: 0, w: 0.9, c: '#22301f'}} still />
        {[-300, 120, 420].map((x, i) => <polygon key={i} points={`${x - 60},-800 ${x + 60},-800 ${x + 260},800 ${x + 40},800`} fill="#b9d3a0" opacity={0.08} />)}
        {[...Array(30)].map((_, k) => { const R0 = rnd(k + 5); const ph = (T * 0.08 + R0()) % 1; return <circle key={k} cx={(R0() - 0.5) * 1900} cy={500 - ph * 1100} r={2 + R0() * 3} fill="#c9dcb6" opacity={0.5 * Math.sin(ph * Math.PI)} />; })}
        {ghosts > 0 ? [-700, -420, 520, 760].map((x, i) => <g key={i} opacity={ghosts * 0.35} transform={`translate(${x} ${200 + (i % 2) * 120}) rotate(${(i % 2 ? 1 : -1) * 12})`}><Ink id={'gh' + i} s={Poly([-60, -260], [60, -260], [90, 200], [-90, 200])} fill="#1b2519" sw={0} /><Ink id={'ghh' + i} s={E(0, -300, 70, 84)} fill="#1b2519" sw={0} /></g>) : null}
        <g transform={`translate(${Math.sin(T * 0.9) * 40} ${lerp(-360, 220, p)}) rotate(${T * 18}) scale(4.2)`}><Ring id="bigring" /></g>
      </Layer>
    </Stage>
  );
};

// ---------------- the count of the dead ----------------
export const Tally: React.FC<{T: number}> = ({T}) => {
  const V = useVertical();
  const cam = V ? camAt([{t: 0, x: 0, y: -210, z: 0.66}, {t: 136.7, d: 1.8, x: 0, y: -210, z: 0.7}, {t: 139.4, d: 1.0, x: -480, y: 370, z: 1.25, e: 'io'}, {t: 141.7, d: 0.6, x: 0, y: 370, z: 1.25, e: 'io'}, {t: 143.6, d: 0.6, x: 480, y: 370, z: 1.25, e: 'io'}, {t: 145.4, d: 2, x: 480, y: 350, z: 1.12}], T) : camAt([{t: 0, x: 0, y: -170, z: 1.3}, {t: 136.7, d: 1.8, x: 0, y: -150, z: 1.15, e: 'io'}, {t: 139.1, d: 1.0, x: 0, y: 150, z: 1.15, e: 'io'}, {t: 145.4, d: 2.0, x: 0, y: 20, z: 0.84, e: 'io'}], T);
  const n = Math.floor(clamp(prog(T, 136.8, 138.5)) * 60);
  const marks = [];
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5), j = i % 5, gx = -660 + (g % 6) * 230, gy = g < 6 ? -300 : -130;
    marks.push(j < 4 ? <Ink key={i} id={'tl' + i} s={Ln([gx + j * 30, gy - 50], [gx + j * 30 + 4, gy + 50])} sw={4.4} /> : <Ink key={i} id={'tl' + i} s={Ln([gx - 20, gy + 40], [gx + 120, gy - 40])} sw={4.4} color={C.madder} />);
  }
  const arms = [{x: -480, t: 140.1, f: C.madder, c: C.gold, ch: 'chevron'}, {x: 0, t: 141.7, f: C.woad, c: C.vellum, ch: 'fess'}, {x: 480, t: 143.6, f: C.gold, c: C.verdD, ch: 'pale'}];
  return (
    <>
    <Stage cam={cam}>
      <Layer>
        <PageFrame id="tp" />
        {[...Array(16)].map((_, i) => <Ink key={i} id={'rl' + i} s={Ln([-820, -440 + i * 58], [820, -440 + i * 58])} sw={0.8} color="#b9a57d" rough={0.4} />)}
        {marks}
        {arms.map((a, k) => {
          const p = easeOut(prog(T, a.t, a.t + 0.5)); if (p <= 0) return null;
          const x = easeIO(prog(T, a.t + 1.0, a.t + 1.35));
          return (
            <g key={k} transform={`translate(${a.x} 220)`}>
              <defs><clipPath id={'shc' + k}><rect x={-120} y={-160} width={240} height={330 * p} /></clipPath></defs>
              <g clipPath={`url(#shc${k})`}><Shield id={'sh' + k} fieldC={a.f} chargeC={a.c} charge={a.ch as any} s={1.5} /></g>
              {x > 0 ? <Ink id={'x1' + k + Math.floor(x * 6)} s={Ln([-110, -130], [lerp(-110, 110, x), lerp(-130, 150, x)])} sw={9} still /> : null}
              {x > 0.5 ? <Ink id={'x2' + k + Math.floor(x * 6)} s={Ln([110, -130], [lerp(110, -110, (x - 0.5) * 2), lerp(-130, 150, (x - 0.5) * 2)])} sw={9} still /> : null}
            </g>
          );
        })}
      </Layer>
    </Stage>
    <Labels scene="tally" cam={cam} T={T} />
    </>
  );
};

// ---------------- the road out of Erfurt at dawn ----------------
export const Dawn: React.FC<{T: number}> = ({T}) => {
  const T2 = useT2(T);
  const V = useVertical();
  const cam = V ? camAt([{t: 0, x: -60, y: -60, z: 1.0}, {t: 162.6, d: 2.6, x: 60, y: -40, z: 1.05, e: 'io'}], T) : camAt([{t: 0, x: 0, y: -60, z: 1.0}, {t: 162.6, d: 2.6, x: 120, y: -60, z: 1.06, e: 'io'}], T);
  const p = prog(T, 162.4, 165.4);
  return (
    <>
    <Stage cam={cam}>
      <Layer d={0.5}>
        <circle cx={500} cy={-80} r={110} fill="#f2dfa6" stroke={C.ink} strokeWidth={2} />
        {[...Array(14)].map((_, i) => { const a = (i / 14) * Math.PI * 2; return <Ink key={i} id={'ray' + i} s={Ln([500 + Math.cos(a) * 130, -80 + Math.sin(a) * 130], [500 + Math.cos(a) * 200, -80 + Math.sin(a) * 200])} sw={2} color={C.gold} />; })}
        <g transform="translate(-700 120) scale(0.55)"><Church id="dch" /></g>
        {[...Array(6)].map((_, i) => <g key={i} transform={`translate(${-980 + i * 110} 130) scale(0.6)`}><House id={'dh' + i} w={130} h={120} roof={C.woodD} /></g>)}
      </Layer>
      <Layer>
        <Ink id="dhill" s={Poly([-1400, 140], [-400, 90], [400, 120], [1400, 80], [1400, 700], [-1400, 700])} fill={C.vellumD} sw={2.4} hatch={{gap: 12, ang: 8, w: 0.6}} />
        <Ink id="road" s={Poly([-1000, 140], [-500, 160], [200, 230], [900, 300], [1400, 380], [1400, 520], [800, 420], [100, 320], [-600, 200], [-1000, 160])} fill="#d9c69c" sw={2} />
        <g transform={`translate(${lerp(-420, 380, p)} ${lerp(190, 300, p)}) scale(0.62)`}>
          <Horse t={T} id="dhorse" walk={T2 * 1.8} />
          <Puppet id="drider" x={10} y={-90} s={0.8} L={LOOKS.henry} P={{sit: true, ra: 30, re: 40, hd: -4}} />
        </g>
      </Layer>
    </Stage>
    <Labels scene="dawn" cam={cam} T={T} />
    </>
  );
};
