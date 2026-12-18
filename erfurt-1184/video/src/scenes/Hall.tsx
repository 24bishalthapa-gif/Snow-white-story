// The cutaway building beside St Mary's: hall upstairs, storeroom below, cesspit under it all.
// Everything is a function of voice time T, so the same set plays the arrival, the collapse and the aftermath.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ink, C, Poly, E, R, Ln, Cv, rnd, clamp, lerp, easeOut, easeIn, easeIO, prog} from '../lib/ink';
import {Stage, Layer, camAt, Key} from '../lib/cam';
import {Puppet, LOOKS, noble, Look} from '../lib/puppet';
import {Labels} from '../lib/labels';
import {Scroll, Barrel, Church, House, Ring, Splinter} from '../lib/props';

const FLOOR = -300, CEIL = -640, LOW = 0, SURF = 300, PITB = 560, PITL = -620, PITR = 400, NICHE_L = 440;
const SEGW = 127, NSEG = 9;
let SHOCK = false;
const SAG0 = 97.3, FALL0 = 99.55, LAND1 = 100.95, BREAK2 = 104.1, X0 = -130;

type Seg = {dx: number; dy: number; rot: number};
const segX = (i: number) => -700 + i * SEGW + SEGW / 2;
function hallSeg(i: number, T: number): Seg {
  const xc = segX(i), dist = Math.abs(xc - X0) / 700, R0 = rnd(i * 13 + 5);
  const side = Math.sign(xc - X0) || 1;
  const s1 = easeOut(prog(T, SAG0, SAG0 + 0.6));
  let dy = s1 * 46 * (1 - dist * 0.8), rot = s1 * side * -5 * (1 - dist), dx = 0;
  const d1 = dist * 0.3, fallT = LAND1 - FALL0 - d1;
  const p2 = clamp((T - FALL0 - d1) / fallT);
  dy += easeIn(p2) * (252 - dy); rot += p2 * (R0() - 0.5) * 16;
  const p3 = prog(T, BREAK2 + R0() * 0.25, BREAK2 + 1.1 + R0() * 0.2);
  const tx = clamp(xc, PITL + 80, PITR - 80);
  dx += (tx - xc) * easeIO(p3); dy += easeIn(p3) * (SURF + 40); rot += easeIn(p3) * (R0() - 0.5) * 50;
  return {dx, dy, rot};
}
function lowSeg(i: number, T: number): Seg {
  const xc = segX(i), R0 = rnd(i * 29 + 7);
  const p = prog(T, BREAK2 + 0.05 + R0() * 0.15, BREAK2 + 1.15);
  const tx = clamp(xc, PITL + 60, PITR - 60);
  return {dx: (tx - xc) * easeIO(p), dy: easeIn(p) * (SURF - 30 + R0() * 30), rot: easeIn(p) * (R0() - 0.5) * 70};
}

// the crowd
type Person = {i: number; L: Look; row: number; x: number; s: number; enter: number; seg: number; late?: boolean};
const crowd: Person[] = (() => {
  const out: Person[] = [];
  const rows = [{y: -8, s: 0.72}, {y: 0, s: 0.78}, {y: 7, s: 0.84}];
  let i = 0;
  for (let k = 0; k < 30; k++) {
    const row = k % 3, col = Math.floor(k / 3);
    const x = -620 + col * 104 + row * 34;
    const L = noble(k);
    if (k % 7 === 3) { L.hat = 'tonsure'; L.robe = '#2f2a26'; L.robe2 = '#2f2a26'; L.trim = undefined; L.beard = false; }
    if (k % 6 === 5) { L.mail = true; L.hat = 'coif'; }
    out.push({i: i++, L, row, x, s: rows[row].s, enter: 48.0 + k * 0.28, seg: 0});
  }
  for (let k = 0; k < 8; k++) {
    const row = k % 2 ? 2 : 1;
    out.push({i: i++, L: noble(40 + k), row, x: -560 + k * 120 + 52, s: rows[row].s, enter: 87.4 + k * 0.22, seg: 0, late: true});
  }
  out.forEach((p) => (p.seg = clamp(Math.floor((p.x + 700) / SEGW), 0, NSEG - 1)));
  return out.sort((a, b) => a.row - b.row);
})();
const ROWY = [-8, 0, 7];

const Splash: React.FC<{x: number; t: number; big?: number; id: string}> = ({x, t, big = 1, id}) => {
  if (t < 0 || t > 1.1) return null;
  const R0 = rnd(Math.round(x * 7) + 3);
  const drops = [...Array(9)].map(() => ({vx: (R0() - 0.5) * 420 * big, vy: (260 + R0() * 360) * big, r: 7 + R0() * 9}));
  return (
    <g>
      {drops.map((d, k) => {
        const px = x + d.vx * t, py = SURF - d.vy * t + 0.5 * 1500 * t * t;
        if (py > SURF + 4) return null;
        return <Ink key={k} id={id + 'd' + k} s={E(px, py, d.r * (1 - t * 0.5), d.r * 1.4 * (1 - t * 0.5))} fill={C.verdL} sw={1.4} />;
      })}
      <Ink id={id + 'rp' + Math.floor(t * 10)} s={E(x, SURF + 4, 60 + t * 260 * big, 10 + t * 30)} sw={2} op={1 - t} />
    </g>
  );
};

export const Hall: React.FC<{T: number; keys: Key[]; labels?: boolean; shock?: boolean}> = ({T, keys, labels = true, shock = false}) => {
  SHOCK = shock;
  const frame = useCurrentFrame();
  const T2 = Math.floor(frame / 2) * 2 / 30 + (T - frame / 30); // time on twos for puppet motion
  const cam0 = camAt(keys, T);
  // impact shakes
  const shake = (ti: number, a: number) => (T > ti ? a * Math.exp(-(T - ti) * 5) : 0);
  const sh = shake(SAG0, 8) + shake(LAND1, 18) + shake(BREAK2 + 1.0, 14);
  const cam = {...cam0, x: cam0.x + Math.sin(frame * 2.1) * sh, y: cam0.y + Math.cos(frame * 2.9) * sh};
  const after = T > 140; // aftermath: floors gone, people gone
  const facade = 1 - easeIO(prog(T, 45.2, 46.6)); // front wall lifting away
  const pitGlow = after ? 0.8 : clamp(prog(T, 74.3, 79.8) + (T > 96 ? 1 : 0)) * (T > 89.3 && T < 96 ? 0.6 : 1);
  const pitCover = T > 96 ? 0 : 1 - easeIO(prog(T, 74.3, 77.0));
  const freeze = T >= 96.2;
  const argue = (T > 67.1 && T < 68.4) || (T > 85.3 && T < 96.2);
  const Tg = freeze ? 96.2 : T2;

  // ---------- static set pieces ----------
  const stoneBlocks = [];
  for (let y = CEIL - 40; y < 40; y += 44) for (let x = NICHE_L + ((y / 44) % 2 ? 0 : 40); x < 760; x += 82) {
    if (y > -600 && y < -330 && x < 640) continue; // the niche itself
    stoneBlocks.push(<Ink key={x + '_' + y} id={'sb' + x + '_' + y} s={R(x, y, 80, 42)} sw={1.3} rough={0.8} />);
  }
  return (
    <>
    <Stage cam={cam}>
      {/* far: St Mary's and town */}
      <Layer d={0.55}>
        <g transform="translate(-860 -40)"><Ink id="hill" s={Poly([-900, 0], [-600, -120], [-200, -170], [300, -120], [600, 0], [600, 400], [-900, 400])} fill={C.vellumD} sw={2} hatch={{gap: 12, ang: 10, w: 0.7}} /><g transform="translate(-160 -160) scale(0.9)"><Church id="ch" /></g></g>
        {[[1250, 'a'], [1500, 'b'], [1750, 'c'], [2000, 'd']].map(([x, k]: any, i) => <g key={k} transform={`translate(${x} -40) scale(${0.9 + (i % 2) * 0.2})`}><House id={'hh' + k} w={140} h={150} roof={i % 2 ? C.madderD : C.woadD} /></g>)}
      </Layer>
      <Layer d={1}>
        {/* ground and earth */}
        <Ink id="earth" s={Poly([-2400, LOW], [2400, LOW], [2400, 1400], [-2400, 1400])} fill="#c9b68f" sw={0} hatch={{gap: 10, ang: -35, w: 0.9}} off={[0, 0]} />
        <Ink id="groundline" s={Ln([-2400, LOW], [-760, LOW])} sw={3} /><Ink id="groundline2" s={Ln([760, LOW], [2400, LOW])} sw={3} />
        {/* pit shaft */}
        <Ink id="pitwallL" s={R(PITL - 60, LOW, 60, PITB - LOW + 40)} fill={C.stoneD} sw={2} hatch={{gap: 8, style: 'cross-hatch', w: 0.6}} />
        <Ink id="pitwallR" s={R(PITR, LOW, 60, PITB - LOW + 40)} fill={C.stoneD} sw={2} hatch={{gap: 8, style: 'cross-hatch', w: 0.6}} />
        <Ink id="pitbot" s={R(PITL - 60, PITB, PITR - PITL + 120, 40)} fill={C.stoneD} sw={2} hatch={{gap: 8, style: 'cross-hatch', w: 0.6}} />
        <Ink id="pitair" s={R(PITL, LOW, PITR - PITL, SURF - LOW)} fill="#3b3a2c" sw={0} off={[0, 0]} />
        <Ink id="pitairh" s={R(PITL, LOW, PITR - PITL, SURF - LOW)} sw={0} hatch={{gap: 6, ang: -50, c: '#151210', w: 1}} />
        <defs>
          <radialGradient id="pg" cx="0.5" cy="0.9" r="0.7"><stop offset="0" stopColor="#9fc08a" stopOpacity="0.85" /><stop offset="1" stopColor="#9fc08a" stopOpacity="0" /></radialGradient>
          <radialGradient id="wg" cx="0.5" cy="0.3" r="0.6"><stop offset="0" stopColor="#ffe9a8" stopOpacity="0.9" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        </defs>
        <rect x={PITL} y={LOW} width={PITR - PITL} height={SURF - LOW} fill="url(#pg)" opacity={pitGlow * 0.55} />
        {/* fumes */}
        {pitGlow > 0.05 ? [...Array(7)].map((_, k) => {
          const ph = (T * 0.25 + k / 7) % 1; const x = PITL + 80 + k * 140 + Math.sin(T + k) * 20; const y = SURF - ph * 260;
          return <Ink key={k} id={'fume' + k} s={Cv([x, y], [x + 20, y - 30], [x - 10, y - 60], [x + 15, y - 90])} sw={2.2} color={C.verdL} op={pitGlow * Math.sin(ph * Math.PI) * 0.8} />;
        }) : null}
        {/* the liquid (back part) */}
        <Ink id="liq" s={R(PITL, SURF, PITR - PITL, PITB - SURF)} fill={C.verdD} sw={0} off={[0, 0]} />

        {/* building shell */}
        <Ink id="foundL" s={R(-760, LOW - 10, 60, 60)} fill={C.stoneD} sw={2} />
        <Ink id="backwall" s={R(-700, CEIL, NICHE_L + 700, LOW - CEIL)} fill="#e3d3b0" sw={0} off={[0, 0]} />
        {[-640, -400, -160, 80, 320].map((x, k) => <g key={k}><Ink id={'post' + k} s={R(x, CEIL, 22, FLOOR - CEIL)} fill={C.woodD} sw={1.6} /><Ink id={'brace' + k} s={Ln([x + 22, FLOOR - 20], [x + 130, CEIL + 20])} sw={5} color={C.woodD} /><Ink id={'postl' + k} s={R(x, FLOOR + 40, 22, LOW - FLOOR - 40)} fill={C.woodD} sw={1.6} /></g>)}
        <Ink id="lowshade" s={R(-700, FLOOR, NICHE_L + 700, LOW - FLOOR)} sw={0} hatch={{gap: 7, ang: -45, w: 0.8}} />
        <Ink id="wallL" s={R(-760, CEIL, 60, LOW - CEIL)} fill={C.wood} sw={2.2} hatch={{gap: 8, ang: 80}} />
        <Ink id="doorL" s={R(-760, FLOOR - 230, 60, 230)} fill="#2a211a" sw={2} />
        <Ink id="ceil" s={R(-760, CEIL - 26, 1520, 26)} fill={C.woodD} sw={2} />
        <Ink id="roof" s={Poly([-840, CEIL - 20], [0, CEIL - 330], [840, CEIL - 20])} fill={C.madderD} sw={2.6} hatch={{gap: 7, ang: 15}} />
        <Ink id="roofin" s={Poly([-700, CEIL - 30], [0, CEIL - 290], [700, CEIL - 30])} fill="#3a2c22" sw={1.6} hatch={{gap: 6, ang: -15, c: '#120e0b'}} />
        {[-500, -250, 0, 250, 500].map((x, k) => <Ink key={k} id={'rafter' + k} s={Ln([x, CEIL - 30], [x * 0.2, CEIL - 280 + Math.abs(x) * 0.3])} sw={3} color={C.woodD} />)}
        {/* stone pier and window niche */}
        <Ink id="pier" s={R(NICHE_L, CEIL - 20, 320, LOW - CEIL + 70)} fill={C.stone} sw={2.6} />
        {stoneBlocks}
        <Ink id="niche" s={Poly([NICHE_L, -330], [NICHE_L, -560], [NICHE_L + 30, -600], [610, -600], [640, -560], [640, -330])} fill="#8f8167" sw={2.6} hatch={{gap: 7, ang: -60, w: 0.8}} />
        <Ink id="nwin" s={Poly([560, -420], [560, -540], [585, -575], [610, -540], [610, -420])} fill="#e9eef0" sw={2.2} />
        <Ink id="nwinm" s={Ln([585, -572], [585, -420])} sw={2.4} />
        <Ink id="nledge" s={R(NICHE_L - 10, -336, 210, 16)} fill={C.stoneD} sw={2} />
        <Ink id="nbench" s={R(NICHE_L + 20, -420, 160, 84)} fill={C.stoneD} sw={2} hatch={{gap: 8, style: 'cross-hatch', w: 0.6}} />
        <rect x={NICHE_L - 80} y={-640} width={380} height={420} fill="url(#wg)" opacity={T > 170 ? 0.35 + easeIO(prog(T, 178.3, 179.6)) * 0.5 : 0.25} />

        {/* lower storey contents */}
        {!after ? <g>
          {[[-560, 'b1'], [-470, 'b2'], [180, 'b3']].map(([x, k]: any, j) => { const sg = lowSeg(Math.floor((x + 700) / SEGW), T); return <g key={k} transform={`translate(${x + sg.dx} ${LOW + sg.dy}) rotate(${sg.rot})`}><Barrel id={k} /></g>; })}
        </g> : null}
        {/* lower floor */}
        {[...Array(NSEG)].map((_, i) => {
          if (after) return null;
          const g = lowSeg(i, T), x = -700 + i * SEGW, cx = x + SEGW / 2;
          return (
            <g key={i} transform={`translate(${g.dx} ${g.dy}) rotate(${g.rot} ${cx} ${LOW + 20})`}>
              <Ink id={'lf' + i} s={R(x, LOW, SEGW + 1, 14)} fill={C.wood} sw={1.8} />
              <Ink id={'lb' + i} s={R(x + 40, LOW + 14, 40, 34)} fill={C.woodD} sw={1.6} hatch={{gap: 5, ang: 60, w: 0.7}} />
            </g>
          );
        })}
        {/* hall floor (beams under planks) */}
        {[...Array(NSEG)].map((_, i) => {
          if (after) return null;
          const g = hallSeg(i, T), x = -700 + i * SEGW, cx = x + SEGW / 2;
          return (
            <g key={i} transform={`translate(${g.dx} ${g.dy}) rotate(${g.rot} ${cx} ${FLOOR + 20})`}>
              <Ink id={'hf' + i} s={R(x, FLOOR, SEGW + 1, 14)} fill={C.wood} sw={1.8} hatch={{gap: 9, ang: 0, w: 0.6}} />
              <Ink id={'hb' + i} s={R(x + 44, FLOOR + 14, 40, 36)} fill={C.woodD} sw={1.6} hatch={{gap: 5, ang: 60, w: 0.7}} />
            </g>
          );
        })}
        {/* the crack */}
        {T > 96.5 && T < FALL0 + 0.2 ? <Ink id={'crack' + Math.floor(prog(T, 96.5, 97.3) * 8)} s={Ln(...[...Array(1 + Math.floor(prog(T, 96.5, 97.3) * 8))].map((_, k): [number, number] => [X0 + (k % 2 ? 1 : -1) * k * 60, FLOOR + 2 + (k % 3) * 4]))} sw={3.4} /> : null}
        {/* broken stubs after */}
        {T > FALL0 ? <g><Ink id="stubL" s={Poly([-700, FLOOR], [-640, FLOOR], [-655, FLOOR + 14], [-700, FLOOR + 14])} fill={C.wood} sw={1.6} /><Ink id="stubR" s={Poly([NICHE_L - 50, FLOOR + 3], [NICHE_L, FLOOR], [NICHE_L, FLOOR + 14], [NICHE_L - 30, FLOOR + 14])} fill={C.wood} sw={1.6} /></g> : null}

        {/* people in the niche */}
        {niche(T, T2)}
        {/* crowd */}
        {!after ? crowd.map((p) => person(p, T, Tg, argue, freeze)) : null}
        {/* second wave and rings during "fall straight through into the pit" */}
        {T > 108.2 && T < 140 ? [0, 1, 2, 3, 4].map((k) => {
          const t0 = 108.3 + k * 0.32, x = -470 + k * 190, tl = 0.95;
          const tt = T - t0; if (tt < 0) return null;
          const y = tt < tl ? -380 + (SURF + 40 + 380) * easeIn(tt / tl) : SURF + 40 + Math.sin(T * 3 + k) * 4;
          const L = noble(60 + k);
          return <Puppet key={'w' + k} id={'w' + k} x={x} y={y} s={0.78} L={L} P={tt < tl ? {fall: (k % 2 ? 1 : -1) * tt * 180, la: 160, ra: 150} : {la: 150 + Math.sin(T2 * 6 + k) * 20, ra: 160, hd: -10}} />;
        }) : null}
        {T > 106.7 && T < 140 ? [0, 1, 2, 3, 4, 5].map((k) => {
          const t0 = 106.8 + k * 0.25, x = -420 + k * 150; const tt = T - t0; if (tt < 0) return null;
          const y = Math.min(SURF + 20, -200 + 0.5 * 900 * tt * tt) + (tt > 1.9 ? (tt - 1.9) * 30 : 0);
          return <g key={'r' + k} transform={`translate(${x + Math.sin(tt * 3 + k) * 20} ${y}) rotate(${tt * 260 + k * 40})`}><Ring s={0.9} id={'rg' + k} /></g>;
        }) : null}
        {/* floating debris after */}
        {after ? <g>
          {[[-480, 8, 'a'], [-150, -6, 'b'], [180, 12, 'c'], [-330, 2, 'd']].map(([x, r, k]: any) => <g key={k} transform={`translate(${x} ${SURF - 6 + Math.sin(T * 1.3 + x) * 3}) rotate(${r})`}><Ink id={'deb' + k} s={R(-70, -8, 140, 16)} fill={C.wood} sw={1.6} /></g>)}
        </g> : null}
        {/* liquid front: hides what is under the surface */}
        <Ink id="liqf" s={R(PITL, SURF, PITR - PITL, PITB - SURF)} fill={C.verdD} fillOp={0.94} sw={0} off={[0, 0]} />
        <Ink id="liqh" s={R(PITL, SURF + 10, PITR - PITL, PITB - SURF - 10)} sw={0} hatch={{gap: 8, ang: 0, c: '#24341f', w: 1}} />
        <Ink id={'surf'} s={Cv(...[...Array(12)].map((_, k): [number, number] => [PITL + k * (PITR - PITL) / 11, SURF + Math.sin(k * 1.7 + Math.floor(T * 4)) * 3]))} sw={2.6} />
        <Ink id="pitsludge" s={R(PITL, PITB - 70, PITR - PITL, 70)} sw={0} hatch={{gap: 4, style: 'dots', c: '#1c2618', w: 1}} />
        {pitGlow > 0.3 ? [...Array(6)].map((_, k) => { const ph = (T * 0.4 + k * 0.17) % 1; return <Ink key={'bub' + k} id={'bub' + k} s={E(PITL + 90 + k * 160, PITB - 40 - ph * (PITB - SURF - 50), 9, 9)} sw={1.6} color={C.verdL} />; }) : null}
        {pitCover > 0.001 ? <g opacity={pitCover}><Ink id="pitcover" s={R(PITL - 62, LOW + 2, PITR - PITL + 124, PITB - LOW + 44)} fill="#c9b68f" sw={0} hatch={{gap: 10, ang: -35, w: 0.9}} off={[0, 0]} /></g> : null}
        {/* splashes */}
        {[-430, -250, -60, 120, 300].map((x, k) => <Splash key={'s1' + k} id={'s1' + k} x={x} t={T - (BREAK2 + 1.05 + k * 0.05)} big={1.2} />)}
        {[0, 1, 2, 3, 4].map((k) => <Splash key={'s2' + k} id={'s2' + k} x={-470 + k * 190} t={T - (108.3 + k * 0.32 + 0.95)} big={0.8} />)}
        {/* splinters at impacts */}
        {T > LAND1 && T < LAND1 + 1 ? [...Array(10)].map((_, k) => { const R0 = rnd(k + 90); const tt = T - LAND1; return <g key={'sp' + k} transform={`translate(${-600 + k * 110 + (R0() - 0.5) * 300 * tt} ${LOW - 60 - (200 + R0() * 200) * tt + 700 * tt * tt}) rotate(${R0() * 360 + tt * 400})`}><Splinter id={'spl' + k} /></g>; }) : null}
        {/* front facade lifts away */}
        {facade > 0.001 ? <g transform={`translate(0 ${-(1 - facade) * 1400})`}>
          <Ink id="fac" s={R(-770, CEIL - 10, 1540, LOW - CEIL + 20)} fill="#d8c59c" sw={3} />
          {[-560, -280, 0, 280].map((x, k) => <Ink key={k} id={'fw' + k} s={Poly([x - 40, -380], [x - 40, -520], [x, -560], [x + 40, -520], [x + 40, -380])} fill={C.ink} sw={2} />)}
          {[-600, -300, 0, 300, 600].map((x, k) => <Ink key={k} id={'fp' + k} s={R(x - 12, CEIL, 24, LOW - CEIL)} fill={C.woodD} sw={1.6} />)}
          <Ink id="fbeam" s={R(-770, FLOOR - 10, 1540, 24)} fill={C.woodD} sw={1.8} />
          <Ink id="fdoor" s={Poly([-90, LOW], [-90, -150], [0, -200], [90, -150], [90, LOW])} fill="#2a211a" sw={2.2} />
        </g> : null}
      </Layer>
    </Stage>
    {labels ? <Labels scene="hall" cam={cam} T={T} /> : null}
    </>
  );
};

function niche(T: number, T2: number) {
  const clinging = T > SAG0;
  const henryIn = T > 58.4 || T > 140;
  const conradIn = T > 61.3 || T > 140;
  const hP0 = clinging ? {la: 165, le: 15, ra: -25, re: -10, hd: -8} : {sit: true, ra: 18, re: 30};
  const cP0 = clinging ? {la: 160, le: 20, ra: -20, re: -15, hd: 6} : {sit: true, ra: 10, re: 50};
  const hP = SHOCK ? {...hP0, mouth: 6} : hP0, cP = SHOCK ? {...cP0, mouth: 6} : cP0;
  const slide = (t0: number) => easeOut(prog(T, t0, t0 + 0.5));
  return (
    <g>
      {conradIn ? <g opacity={T > 140 ? 1 : slide(61.3)}><Puppet id="nconrad" x={clinging ? 600 : 610} y={clinging ? -336 : -336} s={0.82} flip L={LOOKS.conrad} P={cP} /></g> : null}
      {henryIn ? <g opacity={T > 140 ? 1 : slide(58.4)}><Puppet id="nhenry" x={clinging ? 500 : 540} y={-336} s={0.92} flip L={LOOKS.henry} P={hP} /></g> : null}
    </g>
  );
}

function person(p: Person, T: number, Tg: number, argue: boolean, freeze: boolean) {
  const door = -820, R0 = rnd(p.i * 17 + 1);
  if (T < p.enter) return null;
  const dist = p.x - door, dur = dist / 300;
  const pw = clamp((T - p.enter) / dur);
  const walking = pw < 1 && !freeze;
  let x = lerp(door, p.x, pw), y = FLOOR + ROWY[p.row];
  let flip = !walking && p.x > -60 + (p.i % 3) * 40;
  let P: any = walking ? {walk: (Tg - p.enter) * 1.6} : {};
  if (!walking) {
    const k = Math.floor(Tg * 2.2 + R0() * 4) % 4;
    if (argue) P = [{ra: 70, re: 40}, {ra: 30, re: 80, mouth: 3}, {ra: 100, re: 10, mouth: 2}, {ra: 10, re: 20, la: 30}][k];
    else P = [{}, {ra: 8, re: 30}, {la: 20}, {}][k];
  }
  // collapse
  const segI = p.seg; const g = hallSeg(segI, T);
  const pivotUp = 140 * p.s;
  let rot = 0, px = x, py = y - pivotUp;
  if (T > SAG0) {
    py += g.dy; px += g.dx;
    const pf = prog(T, FALL0, LAND1 + 0.2);
    const dir = R0() > 0.5 ? 1 : -1;
    rot = dir * (8 + R0() * 18) * easeOut(prog(T, SAG0, SAG0 + 0.4)) + dir * (60 + R0() * 40) * easeIO(pf);
    py += (pivotUp - 30) * easeIn(pf) * (1 - prog(T, BREAK2, BREAK2 + 0.2));
    P = {la: 120 + R0() * 50, ra: 140 + R0() * 40, le: -20, re: -30, hd: -15, mouth: SHOCK ? 6 : 0};
    const pin = prog(T, BREAK2 + 0.9, BREAK2 + 1.2);
    if (pin > 0) { rot = lerp(rot, (R0() - 0.5) * 30, pin); py = lerp(py, SURF + 24 + R0() * 30, pin); P = {la: 150 + Math.sin(Tg * 5 + p.i) * 25, ra: 160 + Math.cos(Tg * 4 + p.i) * 20, hd: -12, mouth: SHOCK ? 6 : 0}; }
    if (T > BREAK2 + 3.5 && p.row === 0) return null; // keep the pit readable
  }
  return (
    <g key={'p' + p.i} transform={`rotate(${rot} ${px} ${py})`}>
      <Puppet id={'c' + p.i} x={px} y={py + pivotUp} s={p.s} flip={flip} L={p.L} P={P} />
    </g>
  );
}
