// Our own 2D cast for the toon-world channel (not copied from any channel): drawn as SVG, turned into textures so
// they stand in the 3D set and take its light. Big round heads, soft cel shading, a thick warm-black outline.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
export const OUT = '#1c1622';
export type Expr = 'calm' | 'worried' | 'grin' | 'blink';
type Look = {skin: string; hair: string; coat: string; coat2: string; hat?: string; scarf?: string; hood?: boolean};
export const CAST: Record<string, Look> = {
  juno: {skin: '#f4d2b4', hair: '#2b2230', coat: '#f2b632', coat2: '#d18f1c', scarf: '#d9483b'},
  teo: {skin: '#e9b892', hair: '#5a3622', coat: '#4e7d5b', coat2: '#38604a', hat: '#c23b4a'},
};
const Face: React.FC<{e: Expr; mouth?: number; look?: number}> = ({e, mouth = 0, look = 0}) => {
  const eye = (x: number) => e === 'blink' ? <path d={`M${x - 22} 0 Q${x} 10 ${x + 22} 0`} stroke={OUT} strokeWidth={8} fill="none" strokeLinecap="round" />
    : <g><ellipse cx={x} cy={0} rx={26} ry={e === 'worried' ? 32 : 29} fill="#fff" stroke={OUT} strokeWidth={7} /><circle cx={x + 3 + look * 9} cy={4} r={e === 'worried' ? 13 : 15} fill="#3b6fb6" /><circle cx={x + 3 + look * 9} cy={4} r={7} fill={OUT} /><circle cx={x + 9 + look * 9} cy={-4} r={5} fill="#fff" /></g>;
  return (
    <g>
      {eye(-48)}{eye(48)}
      {e === 'worried' ? <path d="M-78 -36 L-26 -54 M26 -54 L78 -36" stroke={OUT} strokeWidth={9} strokeLinecap="round" /> : <path d="M-74 -46 Q-48 -58 -22 -46 M22 -46 Q48 -58 74 -46" stroke={OUT} strokeWidth={9} fill="none" strokeLinecap="round" />}
      <ellipse cx={-86} cy={44} rx={22} ry={13} fill="#ff8f8f" opacity={0.55} /><ellipse cx={86} cy={44} rx={22} ry={13} fill="#ff8f8f" opacity={0.55} />
      {mouth > 0 ? <g><ellipse cx={0} cy={66} rx={mouth > 1 ? 26 : 19} ry={mouth > 1 ? 24 : 12} fill="#7b2a33" stroke={OUT} strokeWidth={7} />{mouth > 1 ? <ellipse cx={0} cy={80} rx={14} ry={7} fill="#e5737c" /> : null}</g>
        : e === 'grin' ? <path d="M-36 52 Q0 96 36 52 Z" fill="#7b2a33" stroke={OUT} strokeWidth={7} strokeLinejoin="round" />
        : e === 'worried' ? <path d="M-26 66 q9 -10 17 0 q9 10 17 0 q9 -10 17 0" stroke={OUT} strokeWidth={7} fill="none" strokeLinecap="round" />
        : <path d="M-24 58 Q0 72 24 58" stroke={OUT} strokeWidth={7} fill="none" strokeLinecap="round" />}
      {e === 'worried' ? <path d="M120 -70 q16 26 0 36 q-16 -10 0 -36 Z" fill="#8fd3ff" stroke={OUT} strokeWidth={5} /> : null}
    </g>
  );
};
// a standing figure, 600 x 1000 box, feet at the bottom centre
export const Figure: React.FC<{who: string; e: Expr}> = ({who, e}) => {
  const L = CAST[who];
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={600} height={1000} viewBox="-300 -1000 600 1000">
      <defs>
        <radialGradient id="sk" cx="40%" cy="35%" r="70%"><stop offset="0.6" stopColor={L.skin} /><stop offset="1" stopColor="#c99a7e" /></radialGradient>
      </defs>
      <g strokeLinejoin="round" strokeLinecap="round">
        {/* legs and shoes */}
        <path d="M-60 -250 L-66 -40 M60 -250 L66 -40" stroke="#2c2a3a" strokeWidth={46} />
        <path d="M-66 -40 L-66 -40" stroke={OUT} strokeWidth={0} />
        <ellipse cx={-74} cy={-26} rx={52} ry={26} fill="#3a2b2a" stroke={OUT} strokeWidth={9} /><ellipse cx={74} cy={-26} rx={52} ry={26} fill="#3a2b2a" stroke={OUT} strokeWidth={9} />
        {/* coat */}
        <path d="M-120 -560 Q-150 -380 -140 -230 L140 -230 Q150 -380 120 -560 Q0 -600 -120 -560 Z" fill={L.coat} stroke={OUT} strokeWidth={11} />
        <path d="M30 -560 Q60 -380 70 -232 L140 -230 Q150 -380 120 -560 Z" fill={L.coat2} opacity={0.9} />
        <path d="M0 -560 L0 -232" stroke={OUT} strokeWidth={6} opacity={0.6} />
        {[-470, -400, -330].map((y) => <circle key={y} cx={-22} cy={y} r={9} fill={OUT} opacity={0.7} />)}
        {/* arms */}
        <path d="M-120 -530 Q-175 -420 -160 -300" stroke={OUT} strokeWidth={56} fill="none" /><path d="M-120 -530 Q-175 -420 -160 -300" stroke={L.coat} strokeWidth={40} fill="none" />
        <path d="M120 -530 Q175 -420 160 -300" stroke={OUT} strokeWidth={56} fill="none" /><path d="M120 -530 Q175 -420 160 -300" stroke={L.coat2} strokeWidth={40} fill="none" />
        <circle cx={-160} cy={-292} r={26} fill={L.skin} stroke={OUT} strokeWidth={8} /><circle cx={160} cy={-292} r={26} fill={L.skin} stroke={OUT} strokeWidth={8} />
        {L.scarf ? <path d="M-110 -575 Q0 -520 110 -575 L104 -540 Q0 -488 -104 -540 Z M40 -540 L70 -430 L30 -428 L10 -530 Z" fill={L.scarf} stroke={OUT} strokeWidth={8} /> : null}
        {/* head */}
        <g transform="translate(0 -760)">
          {who === 'juno' ? <path d="M-185 -40 Q-200 120 -150 150 L-120 60 Z M185 -40 Q200 120 150 150 L120 60 Z" fill={L.hair} stroke={OUT} strokeWidth={9} /> : null}
          <circle r={190} fill="url(#sk)" stroke={OUT} strokeWidth={12} />
          {who === 'juno' ? <path d="M-188 -20 Q-190 -200 0 -196 Q190 -200 188 -20 Q120 -110 40 -100 Q20 -60 -20 -96 Q-120 -110 -188 -20 Z" fill={L.hair} stroke={OUT} strokeWidth={10} /> : null}
          {L.hat ? <><path d="M-196 -40 Q-200 -230 0 -226 Q200 -230 196 -40 Z" fill={L.hat} stroke={OUT} strokeWidth={11} /><rect x={-206} y={-70} width={412} height={56} rx={22} fill={L.hat} stroke={OUT} strokeWidth={10} /><path d="M-180 -48 L180 -48" stroke="#8f2734" strokeWidth={6} /><circle cy={-236} r={30} fill={L.hat} stroke={OUT} strokeWidth={9} /></> : null}
          {who === 'teo' ? <path d="M-150 -20 Q-120 20 -90 -12 M-60 -16 Q-40 10 -20 -16" stroke={L.hair} strokeWidth={14} fill="none" /> : null}
          <g transform="translate(0 30)"><Face e={e} /></g>
        </g>
      </g>
    </svg>
  );
};
// the rig: the same drawing split into parts on the same 600 x 1000 sheet, so parts line up when stacked
export type Part = 'legL' | 'legR' | 'armB' | 'armF' | 'body' | 'head';
export const PIVOT: Record<Part, [number, number]> = {legL: [-60, -250], legR: [60, -250], armB: [120, -530], armF: [-120, -530], body: [0, -240], head: [0, -600]};
export const PartArt: React.FC<{who: string; part: Part; e?: Expr; mouth?: number; look?: number}> = ({who, part, e = 'calm', mouth = 0, look = 0}) => {
  const L = CAST[who];
  const leg = (x: number) => <g><path d={`M${x} -250 L${x * 1.1} -40`} stroke="#2c2a3a" strokeWidth={46} strokeLinecap="round" /><ellipse cx={x * 1.23} cy={-26} rx={52} ry={26} fill="#3a2b2a" stroke={OUT} strokeWidth={9} /></g>;
  const arm = (s: number, c: string) => <g><path d={`M${120 * s} -530 Q${175 * s} -420 ${160 * s} -300`} stroke={OUT} strokeWidth={56} fill="none" strokeLinecap="round" /><path d={`M${120 * s} -530 Q${175 * s} -420 ${160 * s} -300`} stroke={c} strokeWidth={40} fill="none" strokeLinecap="round" /><circle cx={160 * s} cy={-292} r={26} fill={L.skin} stroke={OUT} strokeWidth={8} /></g>;
  const body = <g strokeLinejoin="round">
    <path d="M-120 -560 Q-150 -380 -140 -230 L140 -230 Q150 -380 120 -560 Q0 -600 -120 -560 Z" fill={L.coat} stroke={OUT} strokeWidth={11} />
    <path d="M30 -560 Q60 -380 70 -232 L140 -230 Q150 -380 120 -560 Z" fill={L.coat2} opacity={0.9} />
    <path d="M0 -560 L0 -232" stroke={OUT} strokeWidth={6} opacity={0.6} />
    {[-470, -400, -330].map((y) => <circle key={y} cx={-22} cy={y} r={9} fill={OUT} opacity={0.7} />)}
    {L.scarf ? <path d="M-110 -575 Q0 -520 110 -575 L104 -540 Q0 -488 -104 -540 Z M40 -540 L70 -430 L30 -428 L10 -530 Z" fill={L.scarf} stroke={OUT} strokeWidth={8} /> : null}
  </g>;
  const head = <g transform="translate(0 -760)" strokeLinejoin="round" strokeLinecap="round">
    {who === 'juno' ? <path d="M-185 -40 Q-200 120 -150 150 L-120 60 Z M185 -40 Q200 120 150 150 L120 60 Z" fill={L.hair} stroke={OUT} strokeWidth={9} /> : null}
    <circle r={190} fill="url(#sk)" stroke={OUT} strokeWidth={12} />
    {who === 'juno' ? <path d="M-188 -20 Q-190 -200 0 -196 Q190 -200 188 -20 Q120 -110 40 -100 Q20 -60 -20 -96 Q-120 -110 -188 -20 Z" fill={L.hair} stroke={OUT} strokeWidth={10} /> : null}
    {L.hat ? <><path d="M-196 -40 Q-200 -230 0 -226 Q200 -230 196 -40 Z" fill={L.hat} stroke={OUT} strokeWidth={11} /><rect x={-206} y={-70} width={412} height={56} rx={22} fill={L.hat} stroke={OUT} strokeWidth={10} /><path d="M-180 -48 L180 -48" stroke="#8f2734" strokeWidth={6} /><circle cy={-236} r={30} fill={L.hat} stroke={OUT} strokeWidth={9} /></> : null}
    <g transform={`translate(${look * 16} 30)`}><Face e={e} mouth={mouth} look={look} /></g>
  </g>;
  const art = part === 'legL' ? leg(-60) : part === 'legR' ? leg(60) : part === 'armF' ? arm(-1, L.coat) : part === 'armB' ? arm(1, L.coat2) : part === 'body' ? body : head;
  return (<svg xmlns="http://www.w3.org/2000/svg" width={600} height={1000} viewBox="-300 -1000 600 1000"><defs><radialGradient id="sk" cx="40%" cy="35%" r="70%"><stop offset="0.6" stopColor={L.skin} /><stop offset="1" stopColor="#c99a7e" /></radialGradient></defs>{art}</svg>);
};
export const partUrl = (who: string, part: Part, e: Expr = 'calm', mouth = 0, look = 0) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(renderToStaticMarkup(<PartArt who={who} part={part} e={e} mouth={mouth} look={look} />));
export const figureUrl = (who: string, e: Expr) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(renderToStaticMarkup(<Figure who={who} e={e} />));
